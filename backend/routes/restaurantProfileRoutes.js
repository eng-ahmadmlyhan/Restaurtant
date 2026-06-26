import express from 'express';
import { protectRestaurant } from '../middleware/restaurantAuthMiddleware.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

const uploadsDir = path.join(__dirname, '../uploads');
const restaurantsDir = path.join(uploadsDir, 'restaurants');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(restaurantsDir)) {
  fs.mkdirSync(restaurantsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, restaurantsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `restaurant-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: fileFilter
});

import {
  getRestaurantProfile,
  updateRestaurantProfile,
  updateSocialMedia,
  updateLocation,
  updatePrepaymentSettings,
  changeRestaurantPassword,
  uploadRestaurantImage,
  uploadGalleryImages,
  deleteGalleryImage,
  setPrimaryImage,
  deleteMainImage
} from '../controllers/restaurantProfileController.js';

router.get('/', protectRestaurant, getRestaurantProfile);

router.put('/', protectRestaurant, updateRestaurantProfile);

router.put('/social', protectRestaurant, updateSocialMedia);

router.put('/location', protectRestaurant, updateLocation);

router.put('/prepayment', protectRestaurant, updatePrepaymentSettings);

router.post('/change-password', protectRestaurant, changeRestaurantPassword);

router.delete('/main-image', protectRestaurant, deleteMainImage);

router.post('/upload-image', protectRestaurant, upload.single('image'), async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;
    const Restaurant = (await import('../models/Restaurant.js')).default;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image file'
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant) {
      if (req.file.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    if (restaurant.image && restaurant.image !== '/uploads/restaurants/default-restaurant.jpg') {
      let oldImagePath = null;
      
      if (restaurant.image.startsWith('/uploads')) {
        oldImagePath = path.join(__dirname, '..', restaurant.image);
      } else if (!restaurant.image.startsWith('http')) {
        oldImagePath = path.join(restaurantsDir, path.basename(restaurant.image));
      }
      
      if (oldImagePath && fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
        console.log('Old image deleted:', oldImagePath);
      }
    }

    const imagePath = `/uploads/restaurants/${req.file.filename}`;
    restaurant.image = imagePath;
    
    if (!restaurant.gallery) {
      restaurant.gallery = [];
    }
    
    restaurant.gallery.forEach(img => img.isPrimary = false);
    restaurant.gallery.unshift({
      url: imagePath,
      caption: 'Main Restaurant Image',
      isPrimary: true,
      uploadedAt: new Date(),
      uploadedBy: restaurantId
    });
    
    await restaurant.save();

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const fullImageUrl = `${baseUrl}${imagePath}`;

    res.status(200).json({
      success: true,
      message: 'Restaurant image uploaded successfully',
      data: {
        imageUrl: fullImageUrl,
        imagePath: imagePath
      }
    });

  } catch (error) {
    console.error('Upload restaurant image error:', error);
    
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    res.status(500).json({
      success: false,
      message: 'Error uploading image',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.post('/gallery/upload', protectRestaurant, upload.array('images', 10), async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;
    const Restaurant = (await import('../models/Restaurant.js')).default;

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please upload at least one image'
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant) {
      req.files.forEach(file => {
        if (file.path && fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    if (!restaurant.gallery) {
      restaurant.gallery = [];
    }

    const uploadedImages = [];

    for (const file of req.files) {
      const imagePath = `/uploads/restaurants/${file.filename}`;
      
      const newImage = {
        url: imagePath,
        caption: '',
        isPrimary: restaurant.gallery.length === 0 && uploadedImages.length === 0,
        uploadedAt: new Date(),
        uploadedBy: restaurantId
      };
      
      restaurant.gallery.push(newImage);
      uploadedImages.push(imagePath);
      
      if (restaurant.gallery.length === 1 && uploadedImages.length === 1) {
        restaurant.image = imagePath;
      }
    }

    await restaurant.save();

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const imageUrls = uploadedImages.map(img => `${baseUrl}${img}`);

    res.status(200).json({
      success: true,
      message: `${uploadedImages.length} images uploaded successfully`,
      data: {
        images: imageUrls,
        total: restaurant.gallery.length
      }
    });

  } catch (error) {
    console.error('Upload gallery error:', error);
    
    if (req.files) {
      req.files.forEach(file => {
        if (file.path && fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Error uploading gallery images'
    });
  }
});

router.delete('/gallery/:imageId', protectRestaurant, async (req, res) => {
  try {
    const { imageId } = req.params;
    const restaurantId = req.restaurant._id;
    const mongoose = await import('mongoose');
    const Restaurant = (await import('../models/Restaurant.js')).default;

    if (!mongoose.Types.ObjectId.isValid(imageId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image ID format'
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const imageIndex = restaurant.gallery.findIndex(img => img._id.toString() === imageId);
    
    if (imageIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Image not found'
      });
    }

    const imageToDelete = restaurant.gallery[imageIndex];

    if (imageToDelete.url && !imageToDelete.url.startsWith('http')) {
      const imagePath = path.join(__dirname, '..', imageToDelete.url);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    const wasPrimary = imageToDelete.isPrimary;
    restaurant.gallery.splice(imageIndex, 1);

    if (wasPrimary && restaurant.gallery.length > 0) {
      restaurant.gallery[0].isPrimary = true;
      restaurant.image = restaurant.gallery[0].url;
    } else if (wasPrimary && restaurant.gallery.length === 0) {
      restaurant.image = '/uploads/restaurants/default-restaurant.jpg';
    }

    await restaurant.save();

    res.status(200).json({
      success: true,
      message: 'Image deleted successfully',
      data: {
        remainingImages: restaurant.gallery.length
      }
    });

  } catch (error) {
    console.error('Delete gallery image error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting image'
    });
  }
});

router.patch('/gallery/:imageId/primary', protectRestaurant, async (req, res) => {
  try {
    const { imageId } = req.params;
    const restaurantId = req.restaurant._id;
    const mongoose = await import('mongoose');
    const Restaurant = (await import('../models/Restaurant.js')).default;

    if (!mongoose.Types.ObjectId.isValid(imageId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image ID format'
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    let primaryImage = null;
    
    restaurant.gallery.forEach(img => {
      const isPrimary = img._id.toString() === imageId;
      img.isPrimary = isPrimary;
      if (isPrimary) {
        primaryImage = img;
      }
    });

    if (!primaryImage) {
      return res.status(404).json({
        success: false,
        message: 'Image not found'
      });
    }

    restaurant.image = primaryImage.url;
    await restaurant.save();

    res.status(200).json({
      success: true,
      message: 'Primary image updated successfully',
      data: {
        imageUrl: primaryImage.url
      }
    });

  } catch (error) {
    console.error('Set primary image error:', error);
    res.status(500).json({
      success: false,
      message: 'Error setting primary image'
    });
  }
});

export default router;