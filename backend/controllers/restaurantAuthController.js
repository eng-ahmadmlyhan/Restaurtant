import Restaurant from '../models/Restaurant.js';
import { generateToken, generateRefreshToken, verifyToken } from '../utils/generateToken.js';
import crypto from 'crypto';

export const restaurantLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    const restaurant = await Restaurant.findOne({ 
      email: email.toLowerCase(),
      deletedAt: null 
    }).select('+password +loginAttempts +lockUntil +refreshToken');

    if (!restaurant) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    if (!restaurant.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Your restaurant account has been deactivated. Please contact support.'
      });
    }

    if (restaurant.status === 'closed') {
      return res.status(401).json({
        success: false,
        message: 'Your restaurant is closed. Please contact support.'
      });
    }

    if (restaurant.status === 'pending') {
      return res.status(401).json({
        success: false,
        message: 'Your restaurant is pending approval. Please wait for admin approval.'
      });
    }

    if (restaurant.status === 'inactive') {
      return res.status(401).json({
        success: false,
        message: 'Your restaurant account is inactive. Please contact support.'
      });
    }

    if (restaurant.isLocked()) {
      const lockTime = Math.ceil((restaurant.lockUntil - Date.now()) / (60 * 1000));
      return res.status(401).json({
        success: false,
        message: `Account is locked. Please try again after ${lockTime} minutes`
      });
    }

    const isMatch = await restaurant.comparePassword(password);

    if (!isMatch) {
      await restaurant.incrementLoginAttempts();
      
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    restaurant.loginAttempts = 0;
    restaurant.lockUntil = null;
    restaurant.lastLogin = new Date();
    restaurant.lastLoginIP = req.ip || req.connection.remoteAddress;

    const token = generateToken(restaurant._id);
    const refreshToken = generateRefreshToken(restaurant._id);

    restaurant.refreshToken = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    await restaurant.save();

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000
    };

    res.cookie('restaurantRefreshToken', refreshToken, cookieOptions);

    res.status(200).json({
      success: true,
      token,
      restaurant: {
        id: restaurant._id,
        name: restaurant.name,
        email: restaurant.email,
        owner: restaurant.owner,
        phone: restaurant.phone,
        city: restaurant.city,
        category: restaurant.category,
        status: restaurant.status,
        subscription: restaurant.subscription,
        image: restaurant.image,
        tables: restaurant.tables,
        openingHours: restaurant.openingHours,
        lastLogin: restaurant.lastLogin
      }
    });

  } catch (error) {
    console.error('Restaurant login error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred during login'
    });
  }
};

export const refreshRestaurantToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.restaurantRefreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'No refresh token provided'
      });
    }

    const decoded = verifyToken(refreshToken, process.env.JWT_REFRESH_SECRET);

    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token'
      });
    }

    const restaurant = await Restaurant.findById(decoded.id)
      .select('+refreshToken +isActive +status +deletedAt');

    if (!restaurant || restaurant.deletedAt) {
      return res.status(401).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    if (!restaurant.isActive || restaurant.status !== 'active') {
      return res.status(401).json({
        success: false,
        message: 'Restaurant account is not active'
      });
    }

    const hashedToken = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    if (restaurant.refreshToken !== hashedToken) {
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token'
      });
    }

    const newToken = generateToken(restaurant._id);
    const newRefreshToken = generateRefreshToken(restaurant._id);

    restaurant.refreshToken = crypto
      .createHash('sha256')
      .update(newRefreshToken)
      .digest('hex');

    await restaurant.save();

    res.cookie('restaurantRefreshToken', newRefreshToken, {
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
    console.error('Restaurant refresh token error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while refreshing token'
    });
  }
};

export const restaurantLogout = async (req, res) => {
  try {
    if (req.restaurant) {
      await Restaurant.findByIdAndUpdate(req.restaurant._id, {
        $unset: { refreshToken: 1 }
      });
    }

    res.clearCookie('restaurantRefreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    });

    res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });

  } catch (error) {
    console.error('Restaurant logout error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred during logout'
    });
  }
};

export const getRestaurantProfile = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.restaurant._id)
      .select('-password -refreshToken -passwordResetToken -passwordResetExpires -loginAttempts -lockUntil');

    res.status(200).json({
      success: true,
      data: restaurant
    });

  } catch (error) {
    console.error('Get restaurant profile error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while fetching profile'
    });
  }
};

export const changeRestaurantPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters'
      });
    }

    const restaurant = await Restaurant.findById(req.restaurant._id)
      .select('+password');

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const isMatch = await restaurant.comparePassword(currentPassword);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    if (newPassword === currentPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from current password'
      });
    }

    restaurant.password = newPassword;
    restaurant.passwordChangedAt = new Date();
    restaurant.refreshToken = undefined;

    await restaurant.save();

    res.status(200).json({
      success: true,
      message: 'Password changed successfully. Please login again with your new password.'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred while changing password'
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

    const restaurant = await Restaurant.findOne({ 
      email: email.toLowerCase(),
      deletedAt: null 
    });

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    restaurant.loginAttempts = 0;
    restaurant.lockUntil = null;
    await restaurant.save();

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

export const forgotRestaurantPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    const restaurant = await Restaurant.findOne({ 
      email: email.toLowerCase(),
      deletedAt: null 
    });

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'No restaurant found with that email'
      });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');

    restaurant.passwordResetToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    restaurant.passwordResetExpires = Date.now() + 10 * 60 * 1000;

    await restaurant.save();

    res.status(200).json({
      success: true,
      message: 'Password reset email sent',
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

export const resetRestaurantPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'New password is required'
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

    const restaurant = await Restaurant.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
      deletedAt: null
    });

    if (!restaurant) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token'
      });
    }

    restaurant.password = password;
    restaurant.passwordResetToken = undefined;
    restaurant.passwordResetExpires = undefined;
    restaurant.passwordChangedAt = new Date();
    restaurant.refreshToken = undefined;

    await restaurant.save();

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