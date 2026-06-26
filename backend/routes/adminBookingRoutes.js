import express from 'express';
import {
  getAllBookings,
  getAdminBookingById,
  getBookingAnalytics
} from '../controllers/adminBookingController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.use(authorize('super_admin', 'admin', 'manager'));

router.get('/analytics', getBookingAnalytics);

router.get('/', getAllBookings);

router.get('/:id', getAdminBookingById);

export default router;