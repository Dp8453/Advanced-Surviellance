import { Router } from 'express';
import authRoutes from './authRoutes';
import videoRoutes from './videoRoutes';
import searchRoutes from './searchRoutes';
import mapRoutes from './mapRoutes';
import analyticsRoutes from './analyticsRoutes';
import adminRoutes from './adminRoutes';
import notificationRoutes from './notificationRoutes';
import investigationRoutes from './investigationRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/videos', videoRoutes);
router.use('/search', searchRoutes);
router.use('/map', mapRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/admin', adminRoutes);
router.use('/notifications', notificationRoutes);
router.use('/investigations', investigationRoutes);

export default router;
