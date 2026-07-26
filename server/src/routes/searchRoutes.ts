import { Router } from 'express';
import { searchDetections } from '../controllers/searchController';
import { protect } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { searchQuerySchema } from '../validators/queryValidator';

const router = Router();

router.get('/', protect, validate(searchQuerySchema), searchDetections);

export default router;
