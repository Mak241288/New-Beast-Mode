import { Router } from 'express';
import { syncController } from '../controllers/syncController';
import { protect } from '../middleware/auth';
import { requireAdmin } from '../middleware/adminAuth';

const router = Router();

// Single Source of Truth Cloud State Routes (fast atomic JSONB row per user)
router.get('/cloud-state', protect, syncController.getCloudState);
router.put('/cloud-state', protect, syncController.saveCloudState);

// Full Cloud Sync Routes (User-level legacy fallback)
router.get('/full-pull', protect, syncController.fullPull);
router.post('/full-push', protect, syncController.fullPush);

// Protected admin routes
router.post('/exercises', protect, requireAdmin, syncController.syncExercises);
router.get('/performance-test', protect, requireAdmin, syncController.testPerformance);

export default router;
