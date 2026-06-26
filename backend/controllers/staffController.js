import Staff from '../models/Staff.js';
import Role from '../models/Role.js';
import mongoose from 'mongoose';

export const getStaff = async (req, res) => {
  try {
    const restaurantId = req.restaurant?._id || req.restaurantId;
    
    if (!restaurantId) {
      console.error('❌ getStaff - No restaurant ID found');
      return res.status(400).json({
        success: false,
        message: 'Restaurant ID is required'
      });
    }

    console.log('📋 getStaff - Restaurant ID:', restaurantId.toString());

    const {
      department,
      status,
      search,
      sortBy = 'name',
      sortOrder = 'asc'
    } = req.query;

    const filter = { 
      restaurantId: restaurantId, 
      isActive: true 
    };

    if (department && department !== 'all') {
      filter.department = department;
    }

    if (status) {
      filter.status = status;
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { role: { $regex: search, $options: 'i' } },
        { idNumber: { $regex: search, $options: 'i' } }
      ];
    }

    console.log('📋 getStaff - Filter:', filter);

    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const staff = await Staff.find(filter)
      .sort(sort)
      .lean();

    console.log('📋 getStaff - Found staff:', staff.length);

    const stats = {
      total: staff.length,
      onDuty: staff.filter(s => s.status === 'active').length,
      avgRating: staff.length > 0 
        ? (staff.reduce((acc, s) => acc + (s.rating || 4.0), 0) / staff.length).toFixed(1)
        : 0,
      departments: {}
    };

    staff.forEach(s => {
      if (s.department) {
        stats.departments[s.department] = (stats.departments[s.department] || 0) + 1;
      }
    });

    res.status(200).json({
      success: true,
      data: staff,
      stats,
      count: staff.length
    });

  } catch (error) {
    console.error('❌ getStaff error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching staff',
      error: error.message
    });
  }
};

export const getStaffById = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurantId = req.restaurant?._id || req.restaurantId;
    
    if (!restaurantId) {
      console.error('❌ getStaffById - No restaurant ID found');
      return res.status(400).json({
        success: false,
        message: 'Restaurant ID is required'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid staff ID format'
      });
    }

    const staff = await Staff.findOne({ 
      _id: id, 
      restaurantId: restaurantId,
      isActive: true 
    }).lean();

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found'
      });
    }

    res.status(200).json({
      success: true,
      data: staff
    });

  } catch (error) {
    console.error('❌ getStaffById error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching staff member'
    });
  }
};

export const createStaff = async (req, res) => {
  try {
    const restaurantId = req.restaurant?._id || req.restaurantId;
    
    if (!restaurantId) {
      console.error('❌ createStaff - No restaurant ID found');
      return res.status(400).json({
        success: false,
        message: 'Restaurant ID is required'
      });
    }

    console.log('📝 Creating staff with data:', JSON.stringify(req.body, null, 2));

    const { 
      name, 
      email, 
      phone, 
      role, 
      department, 
      shift, 
      shiftTiming, 
      idNumber, 
      joinDate, 
      status,
      emergencyContact,
      address,
      salary,
      bankDetails
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Name is required'
      });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    if (!phone || !phone.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Phone is required'
      });
    }

    if (!idNumber || !idNumber.trim()) {
      return res.status(400).json({
        success: false,
        message: 'ID number is required'
      });
    }

    const existingEmail = await Staff.findOne({ 
      restaurantId: restaurantId, 
      email: email.toLowerCase() 
    });
    
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists'
      });
    }

    const existingIdNumber = await Staff.findOne({ 
      restaurantId: restaurantId, 
      idNumber: idNumber 
    });
    
    if (existingIdNumber) {
      return res.status(400).json({
        success: false,
        message: 'ID number already exists'
      });
    }

    const staffData = {
      restaurantId: restaurantId,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      role: role || 'Staff',
      department: department || 'service',
      shift: shift || 'morning',
      shiftTiming: shiftTiming || { start: '08:00', end: '16:00' },
      idNumber: idNumber.trim(),
      joinDate: joinDate || new Date(),
      status: status || 'active',
      emergencyContact: emergencyContact || { name: '', phone: '', relation: '' },
      address: address || { street: '', city: 'Riyadh', state: '', zipCode: '', country: 'Saudi Arabia' },
      salary: salary || { amount: 0, currency: 'SAR', paymentMethod: 'bank' },
      bankDetails: bankDetails || { bankName: '', accountNumber: '', iban: '' },
      rating: 4.0,
      isActive: true
    };

    console.log('📝 Processed staff data:', JSON.stringify(staffData, null, 2));

    const staff = await Staff.create(staffData);

    console.log('✅ Staff created successfully:', staff._id);

    res.status(201).json({
      success: true,
      message: 'Staff member created successfully',
      data: staff
    });

  } catch (error) {
    console.error('❌ createStaff error:', error);
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `${field} already exists`
      });
    }

    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => ({
        field: err.path,
        message: err.message
      }));
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error creating staff member',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const updateStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurantId = req.restaurant?._id || req.restaurantId;
    
    if (!restaurantId) {
      console.error('❌ updateStaff - No restaurant ID found');
      return res.status(400).json({
        success: false,
        message: 'Restaurant ID is required'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid staff ID format'
      });
    }

    const staff = await Staff.findOne({ _id: id, restaurantId: restaurantId });
    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found'
      });
    }

    const { email, idNumber } = req.body;

    if (email && email !== staff.email) {
      const existingEmail = await Staff.findOne({ 
        restaurantId: restaurantId, 
        email: email.toLowerCase(),
        _id: { $ne: id }
      });
      
      if (existingEmail) {
        return res.status(400).json({
          success: false,
          message: 'Email already exists'
        });
      }
    }

    if (idNumber && idNumber !== staff.idNumber) {
      const existingIdNumber = await Staff.findOne({ 
        restaurantId: restaurantId, 
        idNumber: idNumber,
        _id: { $ne: id }
      });
      
      if (existingIdNumber) {
        return res.status(400).json({
          success: false,
          message: 'ID number already exists'
        });
      }
    }

    const updateFields = { ...req.body };
    if (updateFields.email) updateFields.email = updateFields.email.toLowerCase();
    
    Object.assign(staff, updateFields);
    await staff.save();

    res.status(200).json({
      success: true,
      message: 'Staff member updated successfully',
      data: staff
    });

  } catch (error) {
    console.error('❌ updateStaff error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating staff member'
    });
  }
};

export const deleteStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurantId = req.restaurant?._id || req.restaurantId;
    
    if (!restaurantId) {
      console.error('❌ deleteStaff - No restaurant ID found');
      return res.status(400).json({
        success: false,
        message: 'Restaurant ID is required'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid staff ID format'
      });
    }

    const staff = await Staff.findOne({ _id: id, restaurantId: restaurantId });
    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found'
      });
    }

    staff.isActive = false;
    staff.status = 'terminated';
    await staff.save();

    await Role.findOneAndUpdate(
      { restaurantId: restaurantId, name: staff.role },
      { $inc: { staffCount: -1 } }
    );

    res.status(200).json({
      success: true,
      message: 'Staff member deleted successfully'
    });

  } catch (error) {
    console.error('❌ deleteStaff error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting staff member'
    });
  }
};

export const updateStaffStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const restaurantId = req.restaurant?._id || req.restaurantId;
    
    if (!restaurantId) {
      console.error('❌ updateStaffStatus - No restaurant ID found');
      return res.status(400).json({
        success: false,
        message: 'Restaurant ID is required'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid staff ID format'
      });
    }

    const validStatuses = ['active', 'inactive', 'on_leave', 'terminated'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const staff = await Staff.findOneAndUpdate(
      { _id: id, restaurantId: restaurantId },
      { status },
      { new: true }
    );

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found'
      });
    }

    res.status(200).json({
      success: true,
      message: `Status updated to ${status}`,
      data: staff
    });

  } catch (error) {
    console.error('❌ updateStaffStatus error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating status'
    });
  }
};