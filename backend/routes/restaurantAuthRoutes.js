import express from 'express';
import {
  restaurantLogin,
  refreshRestaurantToken,
  restaurantLogout,
  getRestaurantProfile,
  changeRestaurantPassword,
  forgotRestaurantPassword,
  resetRestaurantPassword,
  unlockAccount
} from '../controllers/restaurantAuthController.js';
import { protectRestaurant } from '../middleware/restaurantAuthMiddleware.js';

const router = express.Router();

router.post('/login', restaurantLogin);
router.post('/refresh-token', refreshRestaurantToken);
router.post('/forgot-password', forgotRestaurantPassword);
router.post('/reset-password/:token', resetRestaurantPassword);
router.post('/unlock-account', unlockAccount);

router.post('/logout', protectRestaurant, restaurantLogout);
router.get('/profile', protectRestaurant, getRestaurantProfile);
router.post('/change-password', protectRestaurant, changeRestaurantPassword);

export default router;