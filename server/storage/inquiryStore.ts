import crypto from 'crypto';
import { Pool, PoolClient } from 'pg';
import { InquiryFormData } from '../../src/types';
import { InquiryPage, InquiryStats, StoredInquiry } from '../types/backend';

interface InquiryRow {
  id: string;
  reference: string;
  fullName: string;
  companyName: string;
  phoneNumber: string;
  emailAddress: string;
  serviceRequired: string;
  message: string;
  plantCapacity: string;
  locationCity: string;
  urgencyLevel: string;
  status: StoredInquiry['status'];
  createdAt: Date | string;
}

const INQUIRY_FIELDS = `
  id, reference, full_name AS "fullName", company_name AS "companyName",
  phone_number AS "phoneNumber", email_address AS "emailAddress",
  service_required AS "serviceRequired", message,
  plant_capacity AS "plantCapacity", location_city AS "locationCity",
  urgency_level AS "urgencyLevel", status, created_at AS "createdAt"
`;

function mapInquiry(row: InquiryRow): StoredInquiry {
  return {
    id: row.id,
    reference: row.reference,
    fullName: row.fullName,
    companyName: row.companyName,
    phoneNumber: row.phoneNumber,
    emailAddress: row.emailAddress,
    serviceRequired: row.serviceRequired as InquiryFormData['serviceRequired'],
    message: row.message,
    plantCapacity: row.plantCapacity,
    locationCity: row.locationCity,
    urgencyLevel: row.urgencyLevel,
    status: row.status,
    createdAt: row.createdAt instanceof Date
      ? row.createdAt.toISOString()
      : new Date(row.createdAt).toISOString(),
  };
}

async function withTransaction<T>(pool: Pool, action: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await action(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export class InquiryRepository {
  constructor(private readonly pool: Pool) {}

  public async add(
    formData: InquiryFormData,
    dedupeKey: string
  ): Promise<{ inquiry: StoredInquiry; duplicate: boolean }> {
    const lockBits = BigInt(`0x${dedupeKey.slice(0, 16)}`);
    const lockId = lockBits >= 0x8000000000000000n
      ? lockBits - 0x10000000000000000n
      : lockBits;

    return withTransaction(this.pool, async (client) => {
      await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [lockId.toString()]);
      const recent = await client.query<InquiryRow>(
        `SELECT ${INQUIRY_FIELDS}
         FROM inquiries
         WHERE dedupe_key = $1 AND created_at >= now() - interval '15 minutes'
         ORDER BY created_at DESC
         LIMIT 1`,
        [dedupeKey]
      );
      if (recent.rows[0]) {
        return { inquiry: mapInquiry(recent.rows[0]), duplicate: true };
      }

      const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
      const reference = `INQ-MANYA-${Date.now().toString(36).toUpperCase()}-${suffix}`;
      const inserted = await client.query<InquiryRow>(
        `INSERT INTO inquiries (
           id, reference, full_name, company_name, phone_number, email_address,
           service_required, message, plant_capacity, location_city, urgency_level, dedupe_key
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         RETURNING ${INQUIRY_FIELDS}`,
        [
          crypto.randomUUID(), reference, formData.fullName, formData.companyName,
          formData.phoneNumber, formData.emailAddress, formData.serviceRequired,
          formData.message || '', formData.plantCapacity || '', formData.locationCity || '',
          formData.urgencyLevel || '', dedupeKey,
        ]
      );
      return { inquiry: mapInquiry(inserted.rows[0]), duplicate: false };
    });
  }

  public async list(options: {
    limit: number;
    offset: number;
    status?: StoredInquiry['status'];
    search?: string;
  }): Promise<InquiryPage> {
    const values: unknown[] = [];
    const filters: string[] = [];
    if (options.status) {
      values.push(options.status);
      filters.push(`status = $${values.length}`);
    }
    if (options.search) {
      values.push(`%${options.search}%`);
      const index = values.length;
      filters.push(`(
        full_name ILIKE $${index} OR company_name ILIKE $${index} OR
        email_address ILIKE $${index} OR phone_number ILIKE $${index} OR
        reference ILIKE $${index}
      )`);
    }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const countResult = await this.pool.query<{ total: string }>(
      `SELECT count(*)::text AS total FROM inquiries ${where}`,
      values
    );
    const total = Number(countResult.rows[0]?.total || 0);
    const queryValues = [...values, options.limit, options.offset];
    const rows = await this.pool.query<InquiryRow>(
      `SELECT ${INQUIRY_FIELDS} FROM inquiries ${where}
       ORDER BY created_at DESC LIMIT $${queryValues.length - 1} OFFSET $${queryValues.length}`,
      queryValues
    );
    return {
      data: rows.rows.map(mapInquiry),
      total,
      limit: options.limit,
      offset: options.offset,
    };
  }

  public async getById(id: string): Promise<StoredInquiry | null> {
    const result = await this.pool.query<InquiryRow>(
      `SELECT ${INQUIRY_FIELDS} FROM inquiries WHERE id = $1`,
      [id]
    );
    return result.rows[0] ? mapInquiry(result.rows[0]) : null;
  }

  public async stats(): Promise<InquiryStats> {
    const [totalResult, recentResult, servicesResult] = await Promise.all([
      this.pool.query<{ total: string }>('SELECT count(*)::text AS total FROM inquiries'),
      this.pool.query<{ total: string }>(
        `SELECT count(*)::text AS total FROM inquiries WHERE created_at >= now() - interval '48 hours'`
      ),
      this.pool.query<{ service: string; total: string }>(
        `SELECT service_required AS service, count(*)::text AS total
         FROM inquiries GROUP BY service_required ORDER BY service_required`
      ),
    ]);
    return {
      total: Number(totalResult.rows[0]?.total || 0),
      recentCount: Number(recentResult.rows[0]?.total || 0),
      byService: Object.fromEntries(servicesResult.rows.map((row) => [row.service, Number(row.total)])),
    };
  }

  public async setStatus(
    id: string,
    status: StoredInquiry['status'],
    actorId: string,
    requestId: string
  ): Promise<StoredInquiry | null> {
    return withTransaction(this.pool, async (client) => {
      const result = await client.query<InquiryRow>(
        `UPDATE inquiries SET status = $2, updated_at = now() WHERE id = $1
         RETURNING ${INQUIRY_FIELDS}`,
        [id, status]
      );
      if (!result.rows[0]) return null;
      await this.audit(client, actorId, 'inquiry.status_changed', id, requestId);
      return mapInquiry(result.rows[0]);
    });
  }

  public async delete(id: string, actorId: string, requestId: string): Promise<boolean> {
    return withTransaction(this.pool, async (client) => {
      const result = await client.query('DELETE FROM inquiries WHERE id = $1', [id]);
      if (!result.rowCount) return false;
      await this.audit(client, actorId, 'inquiry.deleted', id, requestId);
      return true;
    });
  }

  public async audit(
    client: PoolClient,
    actorId: string | null,
    action: string,
    targetId: string | null,
    requestId: string
  ): Promise<void> {
    await client.query(
      `INSERT INTO admin_audit_events (actor_id, action, target_id, request_id)
       VALUES ($1, $2, $3, $4)`,
      [actorId, action, targetId, requestId]
    );
  }
}
