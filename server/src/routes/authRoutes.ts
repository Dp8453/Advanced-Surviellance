import { Router } from 'express';
import { signup, login, refreshToken, logout, getProfile } from '../controllers/authController';
import { protect } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { signupSchema, loginSchema, refreshTokenSchema } from '../validators/authValidator';

const router = Router();

router.post('/signup', validate(signupSchema), signup);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', validate(refreshTokenSchema), refreshToken);
router.post('/logout', logout);
router.get('/profile', protect, getProfile);

export default router;
