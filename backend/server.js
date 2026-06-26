import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import xss from 'xss-clean';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

import connectDB from './config/database.js';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import restaurantRoutes from './routes/restaurantRoutes.js';
import publicRestaurantRoutes from './routes/publicRestaurantRoutes.js';
import adminUserRoutes from './routes/adminUserRoutes.js';
import restaurantAuthRoutes from './routes/restaurantAuthRoutes.js';
import tableRoutes from './routes/tableRoutes.js';
import menuRoutes from './routes/menuRoutes.js';
import publicMenuRoutes from './routes/publicMenuRoutes.js';
import staffRoutes from './routes/staffRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import restaurantBookingRoutes from './routes/restaurantBookingRoutes.js';
import adminBookingRoutes from './routes/adminBookingRoutes.js';
import adminManagementRoutes from './routes/adminManagementRoutes.js';
import restaurantWorkingHoursRoutes from './routes/restaurantWorkingHoursRoutes.js';
import restaurantProfileRoutes from './routes/restaurantProfileRoutes.js';

import { protectRestaurant } from './middleware/restaurantAuthMiddleware.js';
import { protect } from './middleware/authMiddleware.js';

const uploadsDirs = [
  'uploads',
  'uploads/restaurants',
  'uploads/menu',
  'uploads/restaurant-maps',
  'uploads/avatars'
];

uploadsDirs.forEach(dir => {
  const fullPath = path.join(__dirname, dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
    console.log(`✅ Created directory: ${dir}`);
  }
});

const restaurantsUploadDir = path.join(__dirname, 'uploads/restaurants');
const menuUploadDir = path.join(__dirname, 'uploads/menu');
const mapsUploadDir = path.join(__dirname, 'uploads/restaurant-maps');
const avatarsUploadDir = path.join(__dirname, 'uploads/avatars');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (req.url.includes('/upload-image')) {
      cb(null, restaurantsUploadDir);
    } else if (req.url.includes('/map/upload')) {
      cb(null, mapsUploadDir);
    } else if (req.url.includes('/menu')) {
      cb(null, menuUploadDir);
    } else if (req.url.includes('/avatar')) {
      cb(null, avatarsUploadDir);
    } else {
      cb(null, restaurantsUploadDir);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname).toLowerCase();
    const prefix = req.url.includes('/upload-image') ? 'restaurant' : 
                   req.url.includes('/map') ? 'map' : 
                   req.url.includes('/menu') ? 'menu' : 'image';
    cb(null, `${prefix}-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only image files (JPEG, PNG, GIF, WEBP) are allowed'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: fileFilter
});

const app = express();

connectDB();

const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
  'http://localhost:5000',
  'http://127.0.0.1:5000',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  
  if (process.env.NODE_ENV === 'development') {
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
  } else if (allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept, Origin');
  res.setHeader('Access-Control-Expose-Headers', 'set-cookie, Content-Length, Content-Type');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  next();
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginOpenerPolicy: { policy: "unsafe-none" },
  contentSecurityPolicy: false
}));

app.use('/uploads', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Cache-Control', 'public, max-age=31536000');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  next();
}, express.static(path.join(__dirname, 'uploads'), {
  setHeaders: (res, filepath) => {
    const ext = path.extname(filepath).toLowerCase();
    const mimeTypes = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml'
    };
    
    const contentType = mimeTypes[ext] || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'public, max-age=31536000');
  }
}));

app.use(mongoSanitize());

app.use(xss());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: 'Too many requests from this IP, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health' || req.path === '/test-cors'
});

app.use('/api', limiter);

app.use((req, res, next) => {
  console.log(`📨 ${req.method} ${req.url}`);
  next();
});

console.log('\n📋 Registering routes in order:');

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV || 'development',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

app.get('/test-cors', (req, res) => {
  res.json({ 
    message: 'CORS is working!',
    origin: req.headers.origin,
    method: req.method
  });
});

app.use('/api/reviews', reviewRoutes);
console.log('   ✅ /api/reviews');

app.use('/api/public', publicMenuRoutes);
console.log('   ✅ /api/public');

app.use('/api/auth', authRoutes);
console.log('   ✅ /api/auth');

app.use('/api/users', userRoutes);
console.log('   ✅ /api/users');

app.use('/api/restaurants', publicRestaurantRoutes);
console.log('   ✅ /api/restaurants (Public)');

app.use('/api/public/admins', adminManagementRoutes);
console.log('   ✅ /api/public/admins');

app.use('/api/admin/users', adminUserRoutes);
console.log('   ✅ /api/admin/users');

app.use('/api/admin/restaurants', restaurantRoutes);
console.log('   ✅ /api/admin/restaurants');

app.use('/api/admin/bookings', adminBookingRoutes);
console.log('   ✅ /api/admin/bookings');

app.use('/api/admin/admins', adminManagementRoutes);
console.log('   ✅ /api/admin/admins');

app.use('/api/restaurants/auth', restaurantAuthRoutes);
console.log('   ✅ /api/restaurants/auth');

app.use('/api/restaurants/bookings', restaurantBookingRoutes);
console.log('   ✅ /api/restaurants/bookings');

app.use('/api/restaurants/tables', tableRoutes);
console.log('   ✅ /api/restaurants/tables');

app.use('/api/restaurants/staff', staffRoutes);
console.log('   ✅ /api/restaurants/staff');

app.use('/api/restaurants/menu', menuRoutes);
console.log('   ✅ /api/restaurants/menu');

app.use('/api/restaurants/working-hours', restaurantWorkingHoursRoutes);
console.log('   ✅ /api/restaurants/working-hours');

app.use('/api/restaurants/profile', restaurantProfileRoutes);
console.log('   ✅ /api/restaurants/profile');

app.get('/api/restaurants/map', protectRestaurant, async (req, res) => {
  try {
    const Restaurant = mongoose.model('Restaurant');
    const restaurant = await Restaurant.findById(req.restaurant._id).select('mapImage name');

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    let fullImageUrl = null;
    if (restaurant.mapImage) {
      if (restaurant.mapImage.startsWith('/uploads')) {
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        fullImageUrl = `${baseUrl}${restaurant.mapImage}`;
      } else if (restaurant.mapImage.startsWith('http')) {
        fullImageUrl = restaurant.mapImage;
      } else {
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        fullImageUrl = `${baseUrl}/uploads/restaurant-maps/${restaurant.mapImage}`;
      }
    }

    res.status(200).json({ success: true, data: { mapImage: fullImageUrl, restaurantName: restaurant.name } });
  } catch (error) {
    console.error('Get restaurant map error:', error);
    res.status(500).json({ success: false, message: 'Error fetching restaurant map' });
  }
});

app.post('/api/restaurants/map/upload', protectRestaurant, upload.single('mapImage'), async (req, res) => {
  try {
    const Restaurant = mongoose.model('Restaurant');
    const restaurant = await Restaurant.findById(req.restaurant._id);

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image file' });
    }

    if (!restaurant) {
      if (req.file.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    if (restaurant.mapImage) {
      let oldImagePath = null;
      if (restaurant.mapImage.startsWith('/uploads')) {
        oldImagePath = path.join(__dirname, restaurant.mapImage);
      } else if (!restaurant.mapImage.startsWith('http')) {
        oldImagePath = path.join(mapsUploadDir, restaurant.mapImage);
      }
      if (oldImagePath && fs.existsSync(oldImagePath)) fs.unlinkSync(oldImagePath);
    }

    const imagePath = `/uploads/restaurant-maps/${req.file.filename}`;
    restaurant.mapImage = imagePath;
    await restaurant.save();

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    res.status(200).json({ success: true, message: 'Map uploaded successfully', data: { mapImage: `${baseUrl}${imagePath}` } });
  } catch (error) {
    console.error('Upload map error:', error);
    if (req.file && req.file.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ success: false, message: 'Error uploading map' });
  }
});

app.delete('/api/restaurants/map', protectRestaurant, async (req, res) => {
  try {
    const Restaurant = mongoose.model('Restaurant');
    const restaurant = await Restaurant.findById(req.restaurant._id);

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    if (restaurant.mapImage) {
      let imagePath = null;
      if (restaurant.mapImage.startsWith('/uploads')) {
        imagePath = path.join(__dirname, restaurant.mapImage);
      } else if (!restaurant.mapImage.startsWith('http')) {
        imagePath = path.join(mapsUploadDir, restaurant.mapImage);
      }
      if (imagePath && fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
      restaurant.mapImage = null;
      await restaurant.save();
    }

    res.status(200).json({ success: true, message: 'Map removed successfully' });
  } catch (error) {
    console.error('Delete map error:', error);
    res.status(500).json({ success: false, message: 'Error deleting map' });
  }
});

app.post('/api/restaurants/upload-image', protectRestaurant, upload.single('image'), async (req, res) => {
  try {
    const Restaurant = mongoose.model('Restaurant');
    const restaurant = await Restaurant.findById(req.restaurant._id);

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image file' });
    }

    if (!restaurant) {
      if (req.file.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    if (restaurant.image && restaurant.image !== '/uploads/restaurants/default-restaurant.jpg') {
      const oldImagePath = path.join(__dirname, restaurant.image);
      if (fs.existsSync(oldImagePath)) fs.unlinkSync(oldImagePath);
    }

    const imagePath = `/uploads/restaurants/${req.file.filename}`;
    restaurant.image = imagePath;

    if (!restaurant.gallery) restaurant.gallery = [];
    restaurant.gallery.forEach(img => img.isPrimary = false);
    restaurant.gallery.unshift({
      url: imagePath,
      caption: 'Main Restaurant Image',
      isPrimary: true,
      uploadedAt: new Date(),
      uploadedBy: restaurant._id
    });

    await restaurant.save();

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    res.status(200).json({
      success: true,
      message: 'Image uploaded successfully',
      data: { imageUrl: `${baseUrl}${imagePath}` }
    });
  } catch (error) {
    console.error('Upload image error:', error);
    if (req.file && req.file.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ success: false, message: 'Error uploading image' });
  }
});

app.post('/api/restaurants/gallery/upload', protectRestaurant, upload.array('images', 10), async (req, res) => {
  try {
    const Restaurant = mongoose.model('Restaurant');
    const restaurant = await Restaurant.findById(req.restaurant._id);

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'Please upload at least one image' });
    }

    if (!restaurant) {
      req.files.forEach(file => { if (file.path && fs.existsSync(file.path)) fs.unlinkSync(file.path); });
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    if (!restaurant.gallery) restaurant.gallery = [];

    for (const file of req.files) {
      const imagePath = `/uploads/restaurants/${file.filename}`;
      restaurant.gallery.push({
        url: imagePath,
        caption: '',
        isPrimary: restaurant.gallery.length === 0,
        uploadedAt: new Date(),
        uploadedBy: restaurant._id
      });
      if (restaurant.gallery.length === 1) restaurant.image = imagePath;
    }

    await restaurant.save();
    res.status(200).json({ success: true, message: `${req.files.length} images uploaded successfully` });
  } catch (error) {
    console.error('Upload gallery error:', error);
    if (req.files) {
      req.files.forEach(file => { if (file.path && fs.existsSync(file.path)) fs.unlinkSync(file.path); });
    }
    res.status(500).json({ success: false, message: 'Error uploading gallery images' });
  }
});

app.delete('/api/restaurants/gallery/:imageId', protectRestaurant, async (req, res) => {
  try {
    const { imageId } = req.params;
    const Restaurant = mongoose.model('Restaurant');
    const restaurant = await Restaurant.findById(req.restaurant._id);

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    const imageIndex = restaurant.gallery.findIndex(img => img._id.toString() === imageId);
    if (imageIndex === -1) {
      return res.status(404).json({ success: false, message: 'Image not found' });
    }

    const imageToDelete = restaurant.gallery[imageIndex];
    if (imageToDelete.url && !imageToDelete.url.startsWith('http')) {
      const imagePath = path.join(__dirname, imageToDelete.url);
      if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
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
    res.status(200).json({ success: true, message: 'Image deleted successfully' });
  } catch (error) {
    console.error('Delete gallery image error:', error);
    res.status(500).json({ success: false, message: 'Error deleting image' });
  }
});

app.patch('/api/restaurants/gallery/:imageId/primary', protectRestaurant, async (req, res) => {
  try {
    const { imageId } = req.params;
    const Restaurant = mongoose.model('Restaurant');
    const restaurant = await Restaurant.findById(req.restaurant._id);

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    let primaryImage = null;
    restaurant.gallery.forEach(img => {
      const isPrimary = img._id.toString() === imageId;
      img.isPrimary = isPrimary;
      if (isPrimary) primaryImage = img;
    });

    if (!primaryImage) {
      return res.status(404).json({ success: false, message: 'Image not found' });
    }

    restaurant.image = primaryImage.url;
    await restaurant.save();
    res.status(200).json({ success: true, message: 'Primary image updated successfully' });
  } catch (error) {
    console.error('Set primary image error:', error);
    res.status(500).json({ success: false, message: 'Error setting primary image' });
  }
});

app.use('/api/bookings', bookingRoutes);
console.log('   ✅ /api/bookings');

app.get('/api/test/bookings', async (req, res) => {
  try {
    const Booking = mongoose.model('Booking');
    const bookings = await Booking.find().limit(5).lean();
    res.json({ success: true, count: bookings.length, bookings });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/test/admins', async (req, res) => {
  try {
    const Admin = mongoose.model('Admin');
    const admins = await Admin.find({ deletedAt: null }).select('-password -refreshToken');
    res.json({ success: true, count: admins.length, admins });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.use('*', (req, res) => {
  console.log(`❌ 404 - Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    availableRoutes: [
      '/api/restaurants/upload-image',
      '/api/restaurants/gallery/upload',
      '/api/restaurants/gallery/:imageId',
      '/api/restaurants/gallery/:imageId/primary',
      '/api/restaurants/map',
      '/api/restaurants/map/upload',
      '/api/restaurants/profile',
      '/api/restaurants/bookings',
      '/api/restaurants/tables',
      '/api/restaurants/staff',
      '/api/restaurants/menu',
      '/api/restaurants/working-hours',
      '/api/restaurants/auth/login',
      '/api/admin/admins',
      '/api/admin/bookings',
      '/api/bookings',
      '/api/reviews',
      '/health'
    ]
  });
});

app.use((err, req, res, next) => {
  console.error('❌ Error:', err);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`\n🚀 Server running on port ${PORT}`);
  console.log(`📡 API URL: http://localhost:${PORT}/api`);
  console.log(`\n📋 Image Upload Routes:`);
  console.log(`   ✅ POST   http://localhost:${PORT}/api/restaurants/upload-image`);
  console.log(`   ✅ POST   http://localhost:${PORT}/api/restaurants/gallery/upload`);
  console.log(`   ✅ DELETE http://localhost:${PORT}/api/restaurants/gallery/:imageId`);
  console.log(`   ✅ PATCH  http://localhost:${PORT}/api/restaurants/gallery/:imageId/primary`);
  console.log(`\n📋 Map Routes:`);
  console.log(`   ✅ GET    http://localhost:${PORT}/api/restaurants/map`);
  console.log(`   ✅ POST   http://localhost:${PORT}/api/restaurants/map/upload`);
  console.log(`   ✅ DELETE http://localhost:${PORT}/api/restaurants/map`);
});

process.on('unhandledRejection', (err) => {
  console.log('UNHANDLED REJECTION! 💥 Shutting down...');
  console.log(err.name, err.message);
  server.close(() => process.exit(1));
});

process.on('uncaughtException', (err) => {
  console.log('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  console.log(err.name, err.message);
  server.close(() => process.exit(1));
});

export default app;