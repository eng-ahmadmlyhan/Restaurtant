import express from 'express';
import {
  getWorkingHours,
  updateWorkingHours,
  updateDayHours,
  checkRestaurantOpen
} from '../controllers/restaurantWorkingHoursController.js';
import { protectRestaurant } from '../middleware/restaurantAuthMiddleware.js';

const router = express.Router();

router.post('/check', checkRestaurantOpen);

router.use(protectRestaurant);

router.get('/', getWorkingHours);

router.put('/', updateWorkingHours);

router.patch('/:day', updateDayHours);

export default router;