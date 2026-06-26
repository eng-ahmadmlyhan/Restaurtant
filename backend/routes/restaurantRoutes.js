import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  getRestaurants,
  getRestaurantById,
  getRestaurantFullDetails,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
  toggleRestaurantStatus,
  getRestaurantStats,
  bulkUpdateRestaurants,
  uploadRestaurantImage,
  uploadRestaurantGallery,
  deleteGalleryImage,
  setPrimaryImage,
  updateImageCaption,
  exportRestaurants,
  changeRestaurantPassword,
  resetRestaurantPassword,
  updateRestaurantPrepayment,
  getRestaurantPrepayment
} from '../controllers/restaurantController.js';
import { protect } from '../middleware/authMiddleware.js';
import { 
  authorize, 
  hasPermission
} from '../middleware/authMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

const uploadsBaseDir = path.join(__dirname, '../uploads');
const uploadsRestaurantsDir = path.join(uploadsBaseDir, 'restaurants');

if (!fs.existsSync(uploadsBaseDir)) {
  fs.mkdirSync(uploadsBaseDir, { recursive: true });
}

if (!fs.existsSync(uploadsRestaurantsDir)) {
  fs.mkdirSync(uploadsRestaurantsDir, { recursive: true });
}

const defaultImagePath = path.join(uploadsRestaurantsDir, 'default-restaurant.jpg');
if (!fs.existsSync(defaultImagePath)) {
  console.log('⚠️ Default restaurant image not found. Please add one at:', defaultImagePath);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsRestaurantsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `restaurant-${uniqueSuffix}${ext}`);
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
  limits: { 
    fileSize: 5 * 1024 * 1024,
    files: 10
  },
  fileFilter
});

const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum size is 5MB'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files. Maximum is 10 files'
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message
    });
  } else if (err) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }
  next();
};

router.use(protect);

router.get(
  '/stats/overview',
  hasPermission('view_reports'),
  getRestaurantStats
);

router.get(
  '/export',
  hasPermission('export_reports'),
  exportRestaurants
);

router.patch(
  '/bulk',
  authorize('super_admin'),
  hasPermission('delete_restaurants'),
  bulkUpdateRestaurants
);

router.post(
  '/upload-image',
  hasPermission('edit_restaurants'),
  upload.single('image'),
  handleMulterError,
  uploadRestaurantImage
);

router.post(
  '/:id/gallery',
  hasPermission('edit_restaurants'),
  upload.array('images', 10),
  handleMulterError,
  uploadRestaurantGallery
);

router.delete(
  '/:id/gallery/:imageId',
  hasPermission('edit_restaurants'),
  deleteGalleryImage
);

router.patch(
  '/:id/gallery/:imageId/primary',
  hasPermission('edit_restaurants'),
  setPrimaryImage
);

router.patch(
  '/:id/gallery/:imageId/caption',
  hasPermission('edit_restaurants'),
  updateImageCaption
);

router.post(
  '/:id/change-password',
  hasPermission('edit_restaurants'),
  changeRestaurantPassword
);

router.post(
  '/:id/reset-password',
  hasPermission('edit_restaurants'),
  resetRestaurantPassword
);

router.get(
  '/:id/prepayment',
  hasPermission('view_restaurants'),
  getRestaurantPrepayment
);

router.put(
  '/:id/prepayment',
  hasPermission('edit_restaurants'),
  updateRestaurantPrepayment
);

router.route('/')
  .get(
    hasPermission('view_restaurants'),
    getRestaurants
  )
  .post(
    hasPermission('create_restaurants'),
    createRestaurant
  );

router.get(
  '/:id/full',
  hasPermission('view_restaurants'),
  getRestaurantFullDetails
);

router.route('/:id')
  .get(
    hasPermission('view_restaurants'),
    getRestaurantById
  )
  .put(
    hasPermission('edit_restaurants'),
    updateRestaurant
  )
  .delete(
    hasPermission('delete_restaurants'),
    deleteRestaurant
  );

router.patch(
  '/:id/status',
  hasPermission('toggle_restaurant_status'),
  toggleRestaurantStatus
);

export default router;