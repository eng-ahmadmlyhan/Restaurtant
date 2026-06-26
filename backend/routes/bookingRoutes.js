import express from 'express';
import {
  createBooking,
  getMyBookings,
  getBookingById,
  updateBooking,
  cancelBooking,
  updateBookingPayment,
  addBookingReview,
  getAvailableTables,
  getTableById,
  checkTableAvailability
} from '../controllers/bookingController.js';
import { protect } from '../middleware/userAuthMiddleware.js';

const router = express.Router();

router.get('/available-tables/:restaurantId', getAvailableTables);
router.get('/tables/:tableId', getTableById);
router.post('/check-table-availability', checkTableAvailability);

router.use(protect);

router.get('/my-bookings', getMyBookings);

router.post('/', createBooking);

router.get('/:id', getBookingById);
router.put('/:id', updateBooking);
router.put('/:id/cancel', cancelBooking);
router.post('/:id/payment', updateBookingPayment);
router.post('/:id/review', addBookingReview);

export default router;