import jwt from 'jsonwebtoken';
import Restaurant from '../models/Restaurant.js';

export const protectRestaurant = async (req, res, next) => {
  try {
    let token;
    
    console.log('\n🔐 ===== RESTAURANT AUTH MIDDLEWARE =====');
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    console.log('🔐 Headers:', {
      authorization: req.headers.authorization ? 'Present' : 'Missing',
      contentType: req.headers['content-type'],
      origin: req.headers.origin
    });
    
    console.log('🔐 Token received:', token ? '✅ Present' : '❌ Missing');
    
    if (!token) {
      console.log('🔐 No token provided');
      return res.status(401).json({
        success: false,
        message: 'Not authorized - No token provided'
      });
    }
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log('🔐 Decoded token:', {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
        iat: decoded.iat,
        exp: decoded.exp
      });
      
      const now = Math.floor(Date.now() / 1000);
      if (decoded.exp && decoded.exp < now) {
        console.log('🔐 Token expired');
        return res.status(401).json({
          success: false,
          message: 'Token expired'
        });
      }
      
      const restaurant = await Restaurant.findById(decoded.id).select('-password -refreshToken');
      
      if (!restaurant) {
        console.log('🔐 Restaurant not found for ID:', decoded.id);
        return res.status(401).json({
          success: false,
          message: 'Restaurant not found'
        });
      }
      
      console.log('🔐 Restaurant found:', {
        id: restaurant._id.toString(),
        name: restaurant.name,
        email: restaurant.email,
        isActive: restaurant.isActive
      });
      
      if (!restaurant.isActive) {
        console.log('🔐 Restaurant account is deactivated');
        return res.status(401).json({
          success: false,
          message: 'Your restaurant account has been deactivated'
        });
      }

      req.restaurant = restaurant;
      req.restaurantId = restaurant._id;
      
      console.log('🔐 Authentication successful for restaurant:', req.restaurantId.toString());
      console.log('🔐 ======================================\n');
      next();
      
    } catch (error) {
      console.error('🔐 Token verification error:', error);
      
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Token expired'
        });
      }
      
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          message: 'Invalid token'
        });
      }
      
      return res.status(401).json({
        success: false,
        message: 'Authentication failed'
      });
    }
    
  } catch (error) {
    console.error('🔐 Auth Middleware Error:', error);
    res.status(500).json({
      success: false,
      message: 'Authentication error'
    });
  }
};

export const optionalRestaurantAuth = async (req, res, next) => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const restaurant = await Restaurant.findById(decoded.id)
          .select('-password -refreshToken');
        
        if (restaurant && restaurant.isActive) {
          req.restaurant = restaurant;
          req.restaurantId = restaurant._id;
          console.log('🔐 Optional auth - restaurant attached:', restaurant._id);
        }
      } catch (error) {
      }
    }
    
    next();
  } catch (error) {
    console.error('Optional restaurant auth error:', error);
    next();
  }
};

export default {
  protectRestaurant,
  optionalRestaurantAuth
};