import Admin from '../models/Admin.js';
import mongoose from 'mongoose';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const verifyMasterSecurityCode = (code) => {
  const expectedCode = process.env.MASTER_SECURITY_CODE;
  return code === expectedCode;
};

export const getAllAdmins = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search,
      isActive,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const filter = { deletedAt: null };

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    if (isActive !== undefined && isActive !== 'all') {
      filter.isActive = isActive === 'true';
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const admins = await Admin.find(filter)
      .select('-password -refreshToken -passwordResetToken -passwordResetExpires -twoFactorSecret')
      .sort(sort)
      .skip(skip)
      .limit(limitNum)
      .lean();

    const total = await Admin.countDocuments(filter);

    const stats = await Admin.aggregate([
      { $match: { deletedAt: null } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          active: { $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] } },
          inactive: { $sum: { $cond: [{ $eq: ['$isActive', false] }, 1, 0] } }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: admins,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1
      },
      stats: {
        total,
        activeCount: admins.filter(a => a.isActive).length,
        inactiveCount: admins.filter(a => !a.isActive).length
      }
    });

  } catch (error) {
    console.error('Get all admins error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching admins',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getAdminById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid admin ID format'
      });
    }

    const admin = await Admin.findById(id)
      .select('-password -refreshToken -passwordResetToken -passwordResetExpires -twoFactorSecret')
      .lean();

    if (!admin || admin.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    res.status(200).json({
      success: true,
      data: admin
    });

  } catch (error) {
    console.error('Get admin by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching admin'
    });
  }
};

export const createAdmin = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      department,
      phone,
      securityCode
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }

    if (!securityCode) {
      return res.status(400).json({
        success: false,
        message: 'Master security code is required to create a new admin',
        requiresVerification: true
      });
    }

    const isValid = verifyMasterSecurityCode(securityCode);
    if (!isValid) {
      return res.status(403).json({
        success: false,
        message: 'Invalid security code. Admin creation not allowed.'
      });
    }

    const existingAdmin = await Admin.findOne({ email: email.toLowerCase() });
    if (existingAdmin) {
      return res.status(400).json({
        success: false,
        message: 'Admin with this email already exists'
      });
    }

    const admin = await Admin.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: 'super_admin',
      permissions: ['all'],
      department: department || 'management',
      accessLevel: 5,
      phone: phone || '',
      createdBy: req.user?._id || null,
      isActive: true
    });

    await admin.logActivity('Admin created', req.ip, req.headers['user-agent']);

    const adminData = admin.toObject();
    delete adminData.password;
    delete adminData.refreshToken;

    res.status(201).json({
      success: true,
      message: 'Admin created successfully',
      data: adminData
    });

  } catch (error) {
    console.error('Create admin error:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Admin with this email already exists'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error creating admin'
    });
  }
};

export const updateAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      email,
      department,
      phone,
      isActive,
      securityCode
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid admin ID format'
      });
    }

    if (!securityCode) {
      return res.status(400).json({
        success: false,
        message: 'Master security code is required to update admin',
        requiresVerification: true
      });
    }

    const isValid = verifyMasterSecurityCode(securityCode);
    if (!isValid) {
      return res.status(403).json({
        success: false,
        message: 'Invalid security code. Update not allowed.'
      });
    }

    const admin = await Admin.findById(id);
    if (!admin || admin.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    if (email && email !== admin.email) {
      const existingAdmin = await Admin.findOne({ email: email.toLowerCase(), _id: { $ne: id } });
      if (existingAdmin) {
        return res.status(400).json({
          success: false,
          message: 'Email already in use by another admin'
        });
      }
      admin.email = email.toLowerCase().trim();
    }

    if (name) admin.name = name.trim();
    if (department) admin.department = department;
    if (phone !== undefined) admin.phone = phone;
    if (isActive !== undefined) admin.isActive = isActive;
    
    admin.role = 'super_admin';
    admin.permissions = ['all'];
    admin.accessLevel = 5;
    
    await admin.save();

    await admin.logActivity('Admin updated', req.ip, req.headers['user-agent']);

    const adminData = admin.toObject();
    delete adminData.password;
    delete adminData.refreshToken;

    res.status(200).json({
      success: true,
      message: 'Admin updated successfully',
      data: adminData
    });

  } catch (error) {
    console.error('Update admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating admin'
    });
  }
};

export const changeAdminPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword, securityCode } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid admin ID format'
      });
    }

    if (!newPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password is required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters'
      });
    }

    if (!securityCode) {
      return res.status(400).json({
        success: false,
        message: 'Master security code is required to change password',
        requiresVerification: true
      });
    }

    const isValid = verifyMasterSecurityCode(securityCode);
    if (!isValid) {
      return res.status(403).json({
        success: false,
        message: 'Invalid security code. Password change not allowed.'
      });
    }

    const admin = await Admin.findById(id).select('+password +refreshToken');
    if (!admin || admin.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    admin.password = newPassword;
    admin.passwordChangedAt = new Date();
    admin.refreshToken = undefined;
    await admin.save();

    await admin.logActivity('Password changed', req.ip, req.headers['user-agent']);

    res.status(200).json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Change admin password error:', error);
    res.status(500).json({
      success: false,
      message: 'Error changing password'
    });
  }
};

export const deleteAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { securityCode } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid admin ID format'
      });
    }

    if (!securityCode) {
      return res.status(400).json({
        success: false,
        message: 'Master security code is required to delete an admin',
        requiresVerification: true
      });
    }

    const isValid = verifyMasterSecurityCode(securityCode);
    if (!isValid) {
      return res.status(403).json({
        success: false,
        message: 'Invalid security code. Admin deletion not allowed.'
      });
    }

    const admin = await Admin.findById(id);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    admin.deletedAt = new Date();
    admin.isActive = false;
    await admin.save();

    await admin.logActivity('Admin deleted', req.ip, req.headers['user-agent']);

    res.status(200).json({
      success: true,
      message: 'Admin deleted successfully'
    });

  } catch (error) {
    console.error('Delete admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting admin'
    });
  }
};

export const toggleAdminStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive, securityCode } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid admin ID format'
      });
    }

    if (isActive === undefined) {
      return res.status(400).json({
        success: false,
        message: 'isActive field is required'
      });
    }

    if (!securityCode) {
      return res.status(400).json({
        success: false,
        message: 'Master security code is required to toggle admin status',
        requiresVerification: true
      });
    }

    const isValid = verifyMasterSecurityCode(securityCode);
    if (!isValid) {
      return res.status(403).json({
        success: false,
        message: 'Invalid security code. Status change not allowed.'
      });
    }

    const admin = await Admin.findById(id);
    if (!admin || admin.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    admin.isActive = isActive;
    
    if (!isActive) {
      admin.refreshToken = undefined;
    }
    
    await admin.save();

    await admin.logActivity(`Admin ${isActive ? 'activated' : 'deactivated'}`, req.ip, req.headers['user-agent']);

    res.status(200).json({
      success: true,
      message: `Admin ${isActive ? 'activated' : 'deactivated'} successfully`
    });

  } catch (error) {
    console.error('Toggle admin status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error toggling admin status'
    });
  }
};

export const getMyAdminProfile = async (req, res) => {
  try {
    const { id } = req.query;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Admin ID is required'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid admin ID format'
      });
    }

    const admin = await Admin.findById(id)
      .select('-password -refreshToken -passwordResetToken -passwordResetExpires -twoFactorSecret')
      .lean();

    if (!admin || admin.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    res.status(200).json({
      success: true,
      data: admin
    });

  } catch (error) {
    console.error('Get my admin profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching profile'
    });
  }
};

export const updateMyAdminProfile = async (req, res) => {
  try {
    const { id, name, email, phone, department, securityCode } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Admin ID is required'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid admin ID format'
      });
    }

    if (!securityCode) {
      return res.status(400).json({
        success: false,
        message: 'Master security code is required to update profile',
        requiresVerification: true
      });
    }

    const isValid = verifyMasterSecurityCode(securityCode);
    if (!isValid) {
      return res.status(403).json({
        success: false,
        message: 'Invalid security code. Profile update not allowed.'
      });
    }

    const admin = await Admin.findById(id);
    if (!admin || admin.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    if (email && email !== admin.email) {
      const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({
          success: false,
          message: 'Please enter a valid email address'
        });
      }

      const existingAdmin = await Admin.findOne({ 
        email: email.toLowerCase(), 
        _id: { $ne: id } 
      });
      
      if (existingAdmin) {
        return res.status(400).json({
          success: false,
          message: 'Email is already in use by another admin'
        });
      }
      
      admin.email = email.toLowerCase().trim();
    }

    if (name && name.trim()) {
      admin.name = name.trim();
    }

    if (phone !== undefined) {
      admin.phone = phone;
    }

    if (department) {
      const validDepartments = ['management', 'support', 'finance', 'operations', 'marketing'];
      if (validDepartments.includes(department)) {
        admin.department = department;
      }
    }

    admin.role = 'super_admin';
    admin.permissions = ['all'];
    admin.accessLevel = 5;

    await admin.save();

    await admin.logActivity('Profile updated', req.ip, req.headers['user-agent']);

    const adminData = admin.toObject();
    delete adminData.password;
    delete adminData.refreshToken;

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: adminData
    });

  } catch (error) {
    console.error('Update admin profile error:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Email already in use by another admin'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error updating profile'
    });
  }
};

export const changeMyPassword = async (req, res) => {
  try {
    const { id, currentPassword, newPassword, securityCode } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Admin ID is required'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid admin ID format'
      });
    }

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

    if (!securityCode) {
      return res.status(400).json({
        success: false,
        message: 'Master security code is required to change password',
        requiresVerification: true
      });
    }

    const isValid = verifyMasterSecurityCode(securityCode);
    if (!isValid) {
      return res.status(403).json({
        success: false,
        message: 'Invalid security code. Password change not allowed.'
      });
    }

    const admin = await Admin.findById(id).select('+password +refreshToken');
    if (!admin || admin.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    const isMatch = await admin.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    admin.password = newPassword;
    admin.passwordChangedAt = new Date();
    admin.refreshToken = undefined;
    await admin.save();

    await admin.logActivity('Password changed', req.ip, req.headers['user-agent']);

    res.status(200).json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Error changing password'
    });
  }
};

export const getAdminActivities = async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20 } = req.query;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid admin ID format'
      });
    }

    const admin = await Admin.findById(id).select('activityLog');
    if (!admin || admin.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = pageNum * limitNum;

    const activities = admin.activityLog
      .slice()
      .reverse()
      .slice(startIndex, endIndex);

    const total = admin.activityLog.length;

    res.status(200).json({
      success: true,
      data: activities,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });

  } catch (error) {
    console.error('Get admin activities error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching admin activities'
    });
  }
};