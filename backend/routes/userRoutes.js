import express from 'express';
import {
  register,
  login,
  refreshToken,
  logout,
  getProfile,
  updateProfile,
  changePassword,
  uploadAvatar,
  getUserActivities,
  forgotPassword,
  resetPassword,
  verifyEmail,
  deleteAccount
} from '../controllers/userController.js';
import { protect } from '../middleware/userAuthMiddleware.js';
import { upload } from '../controllers/userController.js';
import { handleUploadError } from '../middleware/uploadErrorHandler.js';

const router = express.Router();

router.post('/register', register);

router.post('/login', login);

router.post('/refresh-token', refreshToken);

router.post('/forgot-password', forgotPassword);

router.post('/reset-password/:token', resetPassword);

router.get('/verify-email/:token', verifyEmail);

router.post('/logout', protect, logout);

router.get('/profile', protect, getProfile);

router.put('/profile', protect, updateProfile);

router.post('/change-password', protect, changePassword);

router.post('/upload-avatar', protect, (req, res, next) => {
  upload.single('avatar')(req, res, (err) => {
    if (err) {
      return handleUploadError(err, req, res, next);
    }
    next();
  });
}, uploadAvatar);

router.get('/activities', protect, getUserActivities);

router.delete('/account', protect, deleteAccount);

export default router;