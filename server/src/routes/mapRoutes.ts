import { Router } from 'express';
import { getMapTrail } from '../controllers/mapController';
import { protect } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { searchQuerySchema } from '../validators/queryValidator';

const router = Router();

router.get('/trail', protect, validate(searchQuerySchema), getMapTrail);
router.get('/config', protect, (req, res) => {
  res.status(200).json({ apiKey: process.env.GOOGLE_MAPS_API_KEY || '' });
});

export default router;
