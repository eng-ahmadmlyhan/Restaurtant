import express from 'express';
import {
  getRestaurantBookings,
  getRestaurantBookingById,
  updateBookingStatus,
  updatePaymentStatus,
  addBookingNote,
  getBookingStats,
  confirmBooking,
  cancelConfirmedBooking,
  completeBooking
} from '../controllers/restaurantBookingController.js';
import { protectRestaurant } from '../middleware/restaurantAuthMiddleware.js';

const router = express.Router();

console.log('📋 Registering restaurant booking routes...');

router.use(protectRestaurant);

router.get('/stats', getBookingStats);
router.get('/', getRestaurantBookings);
router.get('/:id', getRestaurantBookingById);

router.put('/:id/status', updateBookingStatus);
router.put('/:id/payment', updatePaymentStatus);
router.post('/:id/notes', addBookingNote);

router.put('/:id/confirm', confirmBooking);
router.put('/:id/cancel-confirmed', cancelConfirmedBooking);
router.put('/:id/complete', completeBooking);

console.log('✅ Restaurant booking routes registered');
console.log('   ✅ GET  /api/restaurants/bookings');
console.log('   ✅ GET  /api/restaurants/bookings/stats');
console.log('   ✅ GET  /api/restaurants/bookings/:id');
console.log('   ✅ PUT  /api/restaurants/bookings/:id/status');
console.log('   ✅ PUT  /api/restaurants/bookings/:id/payment');
console.log('   ✅ POST /api/restaurants/bookings/:id/notes');
console.log('   ✅ PUT  /api/restaurants/bookings/:id/confirm');
console.log('   ✅ PUT  /api/restaurants/bookings/:id/cancel-confirmed');
console.log('   ✅ PUT  /api/restaurants/bookings/:id/complete');

export default router;