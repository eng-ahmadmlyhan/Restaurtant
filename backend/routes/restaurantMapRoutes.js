import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  getRestaurantMap,
  uploadRestaurantMap,
  deleteRestaurantMap
} from '../controllers/restaurantMapController.js';
import { protectRestaurant } from '../middleware/restaurantAuthMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

const uploadsMapDir = path.join(__dirname, '../uploads/restaurant-maps');
if (!fs.existsSync(uploadsMapDir)) {
  fs.mkdirSync(uploadsMapDir, { recursive: true });
  console.log('✅ Created restaurant-maps directory:', uploadsMapDir);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsMapDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const restaurantId = req.restaurant?._id || 'unknown';
    cb(null, `map-${restaurantId}-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files (JPEG, JPG, PNG, GIF, WEBP) are allowed'), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter
});

router.get('/map', protectRestaurant, getRestaurantMap);

router.post('/map/upload', protectRestaurant, upload.single('mapImage'), uploadRestaurantMap);

router.delete('/map', protectRestaurant, deleteRestaurantMap);

export default router;