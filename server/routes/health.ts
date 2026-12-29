import { Router, Request, Response } from 'express';
import { Pool } from 'pg';

export function createHealthRouter(pool: Pool | null): Router {
  const router = Router();

  router.get('/', async (_req: Request, res: Response) => {
    if (!pool) {
      res.status(503).json({ status: 'degraded', database: 'unconfigured', timestamp: new Date().toISOString() });
      return;
    }
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'online', database: 'ready', timestamp: new Date().toISOString() });
    } catch {
      res.status(503).json({ status: 'degraded', database: 'unavailable', timestamp: new Date().toISOString() });
    }
  });

  return router;
}
