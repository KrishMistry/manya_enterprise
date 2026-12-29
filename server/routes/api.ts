import { Router } from 'express';
import { Pool } from 'pg';
import servicesRouter from './services';
import companyRouter from './company';
import { createHealthRouter } from './health';
import { createInquiriesRouter } from './inquiries';
import { createAdminRouter } from './admin';

export function createApiRouter(pool: Pool | null, appSecret: string, isProduction: boolean): Router {
	const router = Router();

	router.use('/health', createHealthRouter(pool));
	router.use('/company', companyRouter);
	router.use('/services', servicesRouter);
	router.use('/inquiries', createInquiriesRouter(pool, appSecret));
	if (pool) {
		router.use('/admin', createAdminRouter(pool, appSecret, isProduction));
	} else {
		router.use('/admin', (_req, res) => {
			res.status(503).json({ success: false, error: 'Admin service is unavailable.' });
		});
	}

	return router;
}
