import express from 'express';
import {
  getTables,
  getTableById,
  createTable,
  updateTable,
  updateTableStatus,
  deleteTable,
  rearrangeTables,
  getTableStats
} from '../controllers/tableController.js';
import { protectRestaurant } from '../middleware/restaurantAuthMiddleware.js';

const router = express.Router();

router.use(protectRestaurant);

router.get('/stats/overview', getTableStats);

router.post('/bulk/rearrange', rearrangeTables);

router.route('/')
  .get(getTables)
  .post(createTable);

router.route('/:id')
  .get(getTableById)
  .put(updateTable)
  .delete(deleteTable);

router.patch('/:id/status', updateTableStatus);

export default router;