import { Router, Request, Response } from 'express';
import { SERVICES_DATA } from '../../src/data/companyData';

const router = Router();

// GET all services
router.get('/', (_req: Request, res: Response) => {
  res.json({
    success: true,
    count: SERVICES_DATA.length,
    data: SERVICES_DATA
  });
});

// GET specific service by id
router.get('/:id', (req: Request, res: Response) => {
  const rawId = typeof req.params.id === 'string' ? req.params.id : '';
  if (!/^[a-z0-9-]{1,64}$/.test(rawId)) {
    res.status(400).json({
      success: false,
      error: 'Invalid service identifier.'
    });
    return;
  }

  const service = SERVICES_DATA.find((s) => s.id === rawId);

  if (!service) {
    res.status(404).json({
      success: false,
      error: 'Service not found.'
    });
    return;
  }

  res.json({
    success: true,
    data: service
  });
});

export default router;
