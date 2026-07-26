import { Router } from 'express';
import {
  createInvestigation,
  getUserInvestigations,
  getInvestigationById,
  toggleBookmark,
  exportInvestigationReport,
} from '../controllers/investigationController';
import { protect } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createInvestigationSchema,
  toggleBookmarkSchema,
} from '../validations/investigation.validation';

const router = Router();

router.use(protect);

router.post('/', validate({ body: createInvestigationSchema }), createInvestigation);
router.get('/', getUserInvestigations);
router.get('/:id', getInvestigationById);
router.patch('/:id/bookmark', validate({ body: toggleBookmarkSchema }), toggleBookmark);
router.get('/:id/export', exportInvestigationReport);

export default router;
