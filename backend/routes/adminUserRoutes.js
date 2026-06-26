import express from 'express';
import {
  getUsers,
  getUserStats,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  bulkDeleteUsers,
  updateUserStatus,
  bulkUpdateUserStatus
} from '../controllers/adminUserController.js';
import { protect, hasPermission } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get(
  '/stats',
  hasPermission('view_users'),
  getUserStats
);

router.delete(
  '/bulk',
  hasPermission('delete_users'),
  bulkDeleteUsers
);

router.patch(
  '/bulk/status',
  hasPermission('edit_users'),
  bulkUpdateUserStatus
);

router.route('/')
  .get(
    hasPermission('view_users'),
    getUsers
  )
  .post(
    hasPermission('create_users'),
    createUser
  );

router.route('/:id')
  .get(
    hasPermission('view_users'),
    getUserById
  )
  .put(
    hasPermission('edit_users'),
    updateUser
  )
  .delete(
    hasPermission('delete_users'),
    deleteUser
  );

router.patch(
  '/:id/status',
  hasPermission('edit_users'),
  updateUserStatus
);

export default router;