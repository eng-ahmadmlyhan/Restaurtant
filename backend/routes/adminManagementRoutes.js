import express from 'express';
import {
  getAllAdmins,
  getAdminById,
  createAdmin,
  updateAdmin,
  deleteAdmin,
  changeAdminPassword,
  toggleAdminStatus,
  getAdminActivities,
  getMyAdminProfile,
  updateMyAdminProfile,
  changeMyPassword
} from '../controllers/adminManagementController.js';

const router = express.Router();

router.get('/', getAllAdmins);

router.get('/:id', getAdminById);

router.post('/', createAdmin);

router.put('/:id', updateAdmin);

router.delete('/:id', deleteAdmin);

router.post('/:id/change-password', changeAdminPassword);

router.patch('/:id/toggle-status', toggleAdminStatus);

router.get('/profile/me', getMyAdminProfile);

router.put('/profile/me', updateMyAdminProfile);

router.post('/profile/change-password', changeMyPassword);

router.get('/:id/activities', getAdminActivities);

export default router;