import express from 'express';
import {
  getStaff,
  getStaffById,
  createStaff,
  updateStaff,
  deleteStaff,
  updateStaffStatus
} from '../controllers/staffController.js';
import {
  getCurrentSchedule,
  getScheduleByWeek,
  saveSchedule,
  addAssignment,
  updateAssignment,
  removeAssignment,
  getStaffAvailability,
  publishSchedule
} from '../controllers/scheduleController.js';
import {
  getRoles,
  createRole,
  updateRole,
  deleteRole,
  getRoleById,
  updateRolePermissions,
  getPermissionsStructure
} from '../controllers/roleController.js';
import { protectRestaurant } from '../middleware/restaurantAuthMiddleware.js';

const router = express.Router();

router.use(protectRestaurant);

router.get('/roles/permissions/structure', getPermissionsStructure);

router.route('/roles')
  .get(getRoles)
  .post(createRole);

router.route('/roles/:id')
  .get(getRoleById)
  .put(updateRole)
  .delete(deleteRole);

router.patch('/roles/:id/permissions', updateRolePermissions);

router.get('/schedule/current', getCurrentSchedule);
router.get('/schedule/availability', getStaffAvailability);
router.get('/schedule/:weekStart', getScheduleByWeek);
router.post('/schedule', saveSchedule);
router.post('/schedule/publish', publishSchedule);
router.post('/schedule/assignment', addAssignment);
router.put('/schedule/assignment/:assignmentId', updateAssignment);
router.delete('/schedule/assignment/:assignmentId', removeAssignment);

router.route('/')
  .get(getStaff)
  .post(createStaff);

router.route('/:id')
  .get(getStaffById)
  .put(updateStaff)
  .delete(deleteStaff);

router.patch('/:id/status', updateStaffStatus);

export default router;