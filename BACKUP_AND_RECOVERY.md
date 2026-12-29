# Backup and Recovery

## Current State

The repository now has PostgreSQL persistence, but no production database/provider is configured in this workspace. Therefore no automated backup schedule, remote encrypted storage, restore, RPO, or RTO is verified. Do not rely on an untested backup command as evidence of recoverability.

## Establish the Policy

Agree with the business owner and database provider on recovery point objective (maximum acceptable lost submissions), recovery time objective (maximum outage), privacy/legal retention, regional requirements, encryption key ownership, and backup retention. Until those targets are agreed, this guide makes no numeric RPO/RTO promise.

Recommended starting policy for a small inquiry portal, subject to owner approval: provider-managed point-in-time recovery plus a daily encrypted logical export; retain daily exports for 30 days and monthly exports for 12 months. Restrict backup access to the database operator role and store copies outside the application account/region where supported.

## Logical Backup

Install PostgreSQL client tools compatible with the server. Configure a protected `PGSERVICEFILE` containing host/port/database/user/SSL settings (no password) and a `PGPASSFILE` with mode `0600`, or provider IAM authentication. Do not pass a password-bearing connection URL as a command argument. Keep `BACKUP_DIR` on an access-controlled encrypted volume.

```sh
umask 077
mkdir -p "$BACKUP_DIR"
file="$BACKUP_DIR/manya-$(date -u +%Y%m%dT%H%M%SZ).dump"
pg_dump --format=custom --no-owner --no-acl --dbname="service=manya_backup" --file="$file"
pg_restore --list "$file" >/dev/null
```

Set `PGSERVICEFILE` and `PGPASSFILE` to protected configuration files. The service entry must require TLS and certificate verification for remote databases.

If policy requires client-side encryption, encrypt the file using the organization's approved KMS/age/GPG process before transferring it to separate storage. Ensure any plaintext temporary file is on encrypted storage, tightly permissioned, and removed after encryption succeeds. Upload only the encrypted artifact. Alert on command, integrity, or upload failures. This command has not been run against a configured database.

## Scheduling and Retention

Prefer managed-provider automated backups/PITR. Otherwise schedule the vetted backup command daily using the host's scheduler, with a service account restricted to read-only backup operations. Keep backup logs free of credentials and inquiry content. Apply retention through the backup destination's lifecycle policy, not an unrestricted filesystem delete command. Periodically verify encrypted object checksum and retrieval permissions.

## Restore Test

1. Select an isolated staging database; verify it contains no production-critical data that will be overwritten.
2. Download/decrypt a chosen backup with an audited operator identity.
3. Create a fresh empty database and restore there:

```sh
createdb --maintenance-db="service=manya_restore_admin" manya_restore_test
pg_restore --exit-on-error --no-owner --no-acl \
  --dbname="service=manya_restore" "$BACKUP_FILE"
```

Configure the restore service/password files with the same restrictive permissions; do not use password-bearing URLs on the command line.

4. Run row-count, migration-version, constraint, application health, and admin authorization checks. Verify that decrypted files are removed from temporary storage.
5. Record duration and outcome, then remove the isolated test database only after confirming its name and that it is the disposable restore-test database. Never point restore commands at production without an approved incident/change plan.

## Incident Recovery

Declare incident owner and target recovery point; pause application writes if necessary; preserve logs; select the recovery timestamp; restore to a new database; validate schema and representative records; update the application secret-manager connection only after approval; verify health and inquiry/admin flows; retain the old database read-only until reconciliation completes. Roll back application revision independently; do not blindly reverse schema changes.
