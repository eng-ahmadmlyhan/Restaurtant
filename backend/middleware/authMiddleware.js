import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';

export const protect = async (req, res, next) => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (!token && req.cookies.token) {
      token = req.cookies.token;
    }
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      const admin = await Admin.findById(decoded.id)
        .select('-password -refreshToken')
        .lean();
      
      if (!admin) {
        return res.status(401).json({
          success: false,
          message: 'Admin not found'
        });
      }
      
      if (admin.status === 'banned') {
        return res.status(401).json({
          success: false,
          message: 'Your account has been banned'
        });
      }
      
      if (admin.status === 'inactive') {
        return res.status(401).json({
          success: false,
          message: 'Your account is inactive'
        });
      }
      
      if (admin.deletedAt) {
        return res.status(401).json({
          success: false,
          message: 'This account has been deleted'
        });
      }
      
      req.user = {
        ...admin,
        role: 'super_admin',
        permissions: ['all'],
        isAdmin: true
      };
      req.userId = admin._id;
      req.userRole = 'super_admin';
      
      next();
      
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Token expired. Please login again.'
        });
      }
      
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          message: 'Invalid token. Please login again.'
        });
      }
      
      throw error;
    }
    
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred in authentication'
    });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    next();
  };
};

export const hasPermission = (permission) => {
  return (req, res, next) => {
    next();
  };
};

export const hasAnyPermission = (permissions) => {
  return (req, res, next) => {
    next();
  };
};

export const hasAllPermissions = (permissions) => {
  return (req, res, next) => {
    next();
  };
};

export const isAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized'
    });
  }
  next();
};

export const optionalAuth = async (req, res, next) => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        const admin = await Admin.findById(decoded.id)
          .select('-password -refreshToken')
          .lean();
        
        if (admin && admin.isActive && !admin.deletedAt) {
          req.user = {
            ...admin,
            role: 'super_admin',
            permissions: ['all'],
            isAdmin: true
          };
          req.userId = admin._id;
        }
      } catch (error) {
      }
    }
    
    next();
  } catch (error) {
    next();
  }
};

export const logAccess = (req, res, next) => {
  const startTime = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms - ${req.user?.email || 'Unauthenticated'}`);
  });
  
  next();
};

const requestCounts = new Map();

export const rateLimit = (maxRequests = 100, windowMs = 15 * 60 * 1000) => {
  return (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    
    if (requestCounts.has(ip)) {
      const userRequests = requestCounts.get(ip).filter(timestamp => now - timestamp < windowMs);
      requestCounts.set(ip, userRequests);
    }
    
    const userRequests = requestCounts.get(ip) || [];
    
    if (userRequests.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        message: 'Too many requests, please try again later.'
      });
    }
    
    userRequests.push(now);
    requestCounts.set(ip, userRequests);
    
    next();
  };
};

export default {
  protect,
  authorize,
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  isAdmin,
  optionalAuth,
  logAccess,
  rateLimit
};