import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  getMenuItems,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  toggleItemAvailability,
  duplicateMenuItem,
  uploadMenuItemImage,
  exportMenu
} from '../controllers/menuController.js';
import { protectRestaurant } from '../middleware/restaurantAuthMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

const uploadsDir = path.join(__dirname, '../uploads/menu');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('✅ Created menu uploads directory');
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `menu-${uniqueSuffix}${ext}`);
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

const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File is too large. Maximum size is 5MB'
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

router.use(protectRestaurant);

router.get('/export', exportMenu);

router.post('/duplicate/:id', duplicateMenuItem);

router.route('/')
  .get(getMenuItems)
  .post(upload.single('image'), handleMulterError, createMenuItem);

router.route('/:id')
  .get(getMenuItemById)
  .put(upload.single('image'), handleMulterError, updateMenuItem)
  .delete(deleteMenuItem);

router.patch('/:id/availability', toggleItemAvailability);

router.post('/:id/image', upload.single('image'), handleMulterError, uploadMenuItemImage);

router.get('/health/check', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Menu routes are working',
    uploadsDir: uploadsDir,
    restaurantId: req.restaurant?._id
  });
});

export default router;