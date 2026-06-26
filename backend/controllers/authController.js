import Admin from '../models/Admin.js';
import { generateToken, generateRefreshToken, verifyToken as verifyJWT } from '../utils/generateToken.js';
import crypto from 'crypto';

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }
    
    const admin = await Admin.findOne({ email }).select('+password +loginAttempts +lockUntil +refreshToken');
    
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }
    
    if (!admin.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Your account has been deactivated. Please contact support.'
      });
    }
    
    if (admin.isLocked()) {
      const lockTime = Math.ceil((admin.lockUntil - Date.now()) / (60 * 1000));
      return res.status(401).json({
        success: false,
        message: `Account is locked. Please try again after ${lockTime} minutes`
      });
    }
    
    const isMatch = await admin.comparePassword(password);
    
    if (!isMatch) {
      await admin.incrementLoginAttempts();
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }
    
    admin.loginAttempts = 0;
    admin.lockUntil = null;
    admin.lastLogin = new Date();
    admin.lastLoginIP = req.ip || req.connection.remoteAddress;
    
    const token = generateToken(admin._id);
    const refreshToken = generateRefreshToken(admin._id);
    
    admin.refreshToken = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');
    
    await admin.save();
    
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000
    };
    
    res.cookie('refreshToken', refreshToken, cookieOptions);
    
    res.status(200).json({
      success: true,
      token,
      user: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: 'super_admin',
        permissions: ['all'],
        avatar: admin.avatar,
        lastLogin: admin.lastLogin
      }
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred during login'
    });
  }
};

export const unlockAccount = async (req, res) => {
  try {
    const { email, securityCode } = req.body;
    
    if (!email || !securityCode) {
      return res.status(400).json({
        success: false,
        message: 'Email and security code are required'
      });
    }
    
    const expectedCode = process.env.MASTER_SECURITY_CODE;
    
    if (!expectedCode) {
      console.error('MASTER_SECURITY_CODE not set in environment variables');
      return res.status(500).json({
        success: false,
        message: 'Server configuration error'
      });
    }
    
    if (securityCode !== expectedCode) {
      return res.status(403).json({
        success: false,
        message: 'Invalid security code'
      });
    }
    
    const admin = await Admin.findOne({ email: email.toLowerCase() });
    
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Account not found'
      });
    }
    
    admin.loginAttempts = 0;
    admin.lockUntil = null;
    await admin.save();
    
    await admin.logActivity('Account unlocked', req.ip, req.headers['user-agent']);
    
    res.status(200).json({
      success: true,
      message: 'Account unlocked successfully'
    });
    
  } catch (error) {
    console.error('Unlock account error:', error);
    res.status(500).json({
      success: false,
      message: 'Error unlocking account'
    });
  }
};

export const refreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    
    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'No refresh token provided'
      });
    }
    
    const decoded = verifyJWT(refreshToken, process.env.JWT_REFRESH_SECRET);
    
    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token'
      });
    }
    
    const admin = await Admin.findById(decoded.id).select('+refreshToken');
    
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Admin not found'
      });
    }
    
    const hashedToken = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');
    
    if (admin.refreshToken !== hashedToken) {
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token'
      });
    }
    
    const newToken = generateToken(admin._id);
    const newRefreshToken = generateRefreshToken(admin._id);
    
    admin.refreshToken = crypto
      .createHash('sha256')
      .update(newRefreshToken)
      .digest('hex');
    
    await admin.save();
    
    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000
    });
    
    res.status(200).json({
      success: true,
      token: newToken
    });
    
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while refreshing token'
    });
  }
};

export const verifyToken = async (req, res) => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No token provided'
      });
    }
    
    const decoded = verifyJWT(token, process.env.JWT_SECRET);
    
    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }
    
    const admin = await Admin.findById(decoded.id).select('-password -refreshToken');
    
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Admin not found'
      });
    }
    
    if (!admin.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }
    
    if (admin.deletedAt) {
      return res.status(401).json({
        success: false,
        message: 'Account has been deleted'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Token is valid',
      user: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: 'super_admin',
        permissions: ['all'],
        avatar: admin.avatar
      }
    });
    
  } catch (error) {
    console.error('Token verification error:', error);
    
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
    
    res.status(500).json({
      success: false,
      message: 'An error occurred during token verification'
    });
  }
};

export const logout = async (req, res) => {
  try {
    if (req.user) {
      await Admin.findByIdAndUpdate(req.user._id, {
        $unset: { refreshToken: 1 }
      });
    }
    
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    });
    
    res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });
    
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred during logout'
    });
  }
};

export const getMe = async (req, res) => {
  try {
    const admin = await Admin.findById(req.user._id);
    
    res.status(200).json({
      success: true,
      user: {
        ...admin.toObject(),
        role: 'super_admin',
        permissions: ['all']
      }
    });
    
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching user data'
    });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    const admin = await Admin.findById(req.user._id).select('+password');
    
    const isMatch = await admin.comparePassword(currentPassword);
    
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }
    
    admin.password = newPassword;
    await admin.save();
    
    res.status(200).json({
      success: true,
      message: 'Password changed successfully'
    });
    
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while changing password'
    });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email address'
      });
    }
    
    const admin = await Admin.findOne({ email: email.toLowerCase() });
    
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'No account found with that email'
      });
    }
    
    const resetToken = crypto.randomBytes(32).toString('hex');
    
    admin.passwordResetToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    
    admin.passwordResetExpires = Date.now() + 10 * 60 * 1000;
    
    await admin.save();
    
    res.status(200).json({
      success: true,
      message: 'Password reset instructions have been sent to your email',
      resetToken
    });
    
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while processing your request'
    });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;
    
    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a new password'
      });
    }
    
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }
    
    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');
    
    const admin = await Admin.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }
    });
    
    if (!admin) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token'
      });
    }
    
    admin.password = password;
    admin.passwordResetToken = undefined;
    admin.passwordResetExpires = undefined;
    admin.passwordChangedAt = new Date();
    
    await admin.save();
    
    res.status(200).json({
      success: true,
      message: 'Password reset successfully'
    });
    
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while resetting password'
    });
  }
};