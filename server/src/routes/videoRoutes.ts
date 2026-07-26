import { Router } from 'express';
import { getVideos, uploadVideo, deleteVideo } from '../controllers/videoController';
import { protect } from '../middleware/auth';
import { uploadVideoMiddleware } from '../middleware/multer';
import { validate } from '../middleware/validate';
import { uploadVideoSchema, deleteVideoSchema } from '../validators/videoValidator';

const router = Router();

// Protect all video routes under active JWT validation
router.get('/', protect, getVideos);
router.post('/upload', protect, uploadVideoMiddleware.single('video'), validate(uploadVideoSchema), uploadVideo);
router.delete('/:id', protect, validate(deleteVideoSchema), deleteVideo);

export default router;
