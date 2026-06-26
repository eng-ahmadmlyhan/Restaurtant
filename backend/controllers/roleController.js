import Role from '../models/Role.js';
import Staff from '../models/Staff.js';
import mongoose from 'mongoose';

const AVAILABLE_MODULES = [
  { id: 'dashboard', name: 'Dashboard', description: 'Access to dashboard and overview', actions: ['view'] },
  { id: 'menu', name: 'Menu Management', description: 'Manage menu items, categories, and prices', actions: ['view', 'create', 'edit', 'delete', 'manage'] },
  { id: 'inventory', name: 'Inventory', description: 'Manage stock, ingredients, and supplies', actions: ['view', 'create', 'edit', 'delete', 'manage'] },
  { id: 'orders', name: 'Orders', description: 'View and manage customer orders', actions: ['view', 'create', 'edit', 'delete', 'approve'] },
  { id: 'tables', name: 'Table Management', description: 'Manage table assignments and reservations', actions: ['view', 'create', 'edit', 'delete', 'assign'] },
  { id: 'staff', name: 'Staff Management', description: 'Manage staff profiles and information', actions: ['view', 'create', 'edit', 'delete', 'manage'] },
  { id: 'schedule', name: 'Schedule', description: 'Create and manage staff schedules', actions: ['view', 'create', 'edit', 'delete', 'assign', 'manage'] },
  { id: 'reports', name: 'Reports', description: 'View and export reports', actions: ['view', 'export', 'manage'] },
  { id: 'finance', name: 'Finance', description: 'View financial data and transactions', actions: ['view', 'manage'] },
  { id: 'settings', name: 'Settings', description: 'Manage restaurant settings', actions: ['view', 'edit', 'manage'] }
];

export const getRoles = async (req, res) => {
  try {
    if (!req.restaurantId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Not authenticated - Restaurant ID not found' 
      });
    }

    console.log('📋 Fetching roles for restaurant:', req.restaurantId.toString());

    let roles = await Role.find({ 
      restaurantId: req.restaurantId, 
      isActive: true 
    })
    .sort({ level: -1, name: 1 })
    .lean();

    console.log(`📋 Found ${roles.length} roles`);

    if (roles.length === 0) {
      console.log('📋 No roles found, creating default roles...');
      await Role.createDefaultRoles(req.restaurantId);
      
      roles = await Role.find({ 
        restaurantId: req.restaurantId, 
        isActive: true 
      })
      .sort({ level: -1, name: 1 })
      .lean();
      
      console.log(`📋 Created ${roles.length} default roles`);
    }

    try {
      const staffByRole = await Staff.aggregate([
        { 
          $match: { 
            restaurantId: req.restaurantId, 
            isActive: true,
            status: { $ne: 'terminated' }
          } 
        },
        {
          $group: {
            _id: '$role',
            count: { $sum: 1 },
            staff: {
              $push: { 
                _id: '$_id', 
                name: '$name', 
                avatar: '$avatar', 
                status: '$status' 
              }
            }
          }
        }
      ]);

      const staffCountMap = {};
      const staffListMap = {};
      staffByRole.forEach(item => {
        staffCountMap[item._id] = item.count;
        staffListMap[item._id] = item.staff;
      });

      roles = roles.map(role => ({
        ...role,
        staffCount: staffCountMap[role.name] || 0,
        staffList: staffListMap[role.name] || []
      }));
    } catch (staffError) {
      console.error('⚠️ Error fetching staff counts:', staffError);
    }

    res.status(200).json({
      success: true,
      data: roles,
      availableModules: AVAILABLE_MODULES,
      totalRoles: roles.length
    });

  } catch (error) {
    console.error('❌ getRoles error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching roles', 
      error: error.message 
    });
  }
};

export const createRole = async (req, res) => {
  try {
    if (!req.restaurantId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Not authenticated' 
      });
    }

    const { name, description, department, level, permissions } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ 
        success: false, 
        message: 'Role name is required' 
      });
    }

    const existingRole = await Role.findOne({ 
      restaurantId: req.restaurantId, 
      name: name.trim() 
    });

    if (existingRole) {
      return res.status(400).json({ 
        success: false, 
        message: 'Role with this name already exists' 
      });
    }

    if (permissions && Array.isArray(permissions)) {
      const validModules = AVAILABLE_MODULES.map(m => m.id);
      const validActions = ['view', 'create', 'edit', 'delete', 'approve', 'export', 'import', 'assign', 'manage'];

      for (const perm of permissions) {
        if (!validModules.includes(perm.module)) {
          return res.status(400).json({ 
            success: false, 
            message: `Invalid module: ${perm.module}` 
          });
        }
        if (perm.actions && Array.isArray(perm.actions)) {
          for (const action of perm.actions) {
            if (!validActions.includes(action)) {
              return res.status(400).json({ 
                success: false, 
                message: `Invalid action: ${action}` 
              });
            }
          }
        }
      }
    }

    const roleData = {
      restaurantId: req.restaurantId,
      name: name.trim(),
      description: description || '',
      department: department || 'all',
      level: level || 1,
      permissions: permissions || [],
      isActive: true,
      createdBy: req.staff?._id || null
    };

    const role = await Role.create(roleData);

    res.status(201).json({
      success: true,
      message: 'Role created successfully',
      data: role
    });

  } catch (error) {
    console.error('❌ createRole error:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({ 
        success: false, 
        message: 'Role name already exists' 
      });
    }

    res.status(500).json({ 
      success: false, 
      message: 'Error creating role',
      error: error.message 
    });
  }
};

export const updateRole = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!req.restaurantId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Not authenticated' 
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid role ID format' 
      });
    }

    const { name, description, department, level, permissions, isActive } = req.body;

    if (name) {
      const existingRole = await Role.findOne({
        restaurantId: req.restaurantId,
        name: name.trim(),
        _id: { $ne: id }
      });
      
      if (existingRole) {
        return res.status(400).json({ 
          success: false, 
          message: 'Role with this name already exists' 
        });
      }
    }

    const updateData = {};
    if (name) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description;
    if (department) updateData.department = department;
    if (level) updateData.level = level;
    if (permissions) updateData.permissions = permissions;
    if (isActive !== undefined) updateData.isActive = isActive;
    updateData.updatedBy = req.staff?._id || null;

    const role = await Role.findOneAndUpdate(
      { _id: id, restaurantId: req.restaurantId },
      updateData,
      { new: true, runValidators: true }
    );

    if (!role) {
      return res.status(404).json({ 
        success: false, 
        message: 'Role not found' 
      });
    }

    if (isActive === false) {
      await Staff.updateMany(
        { restaurantId: req.restaurantId, role: role.name },
        { $set: { status: 'inactive', updatedBy: req.staff?._id || null } }
      );
    }

    res.status(200).json({ 
      success: true, 
      message: 'Role updated successfully', 
      data: role 
    });

  } catch (error) {
    console.error('❌ updateRole error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating role' 
    });
  }
};

export const deleteRole = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!req.restaurantId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Not authenticated' 
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid role ID format' 
      });
    }

    const role = await Role.findOne({ 
      _id: id, 
      restaurantId: req.restaurantId 
    });
    
    if (!role) {
      return res.status(404).json({ 
        success: false, 
        message: 'Role not found' 
      });
    }

    if (role.isDefault) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete default role' 
      });
    }

    const staffCount = await Staff.countDocuments({
      restaurantId: req.restaurantId,
      role: role.name,
      isActive: true
    });

    if (staffCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete role with ${staffCount} assigned staff members. Please reassign them first.`,
        staffCount
      });
    }

    role.isActive = false;
    await role.save();

    res.status(200).json({ 
      success: true, 
      message: 'Role deleted successfully' 
    });

  } catch (error) {
    console.error('❌ deleteRole error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error deleting role' 
    });
  }
};

export const getRoleById = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!req.restaurantId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Not authenticated' 
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid role ID format' 
      });
    }

    const role = await Role.findOne({ 
      _id: id, 
      restaurantId: req.restaurantId, 
      isActive: true 
    }).lean();

    if (!role) {
      return res.status(404).json({ 
        success: false, 
        message: 'Role not found' 
      });
    }

    const staff = await Staff.find({ 
      restaurantId: req.restaurantId, 
      role: role.name, 
      isActive: true 
    })
    .select('name email avatar status department')
    .lean();

    res.status(200).json({ 
      success: true, 
      data: { ...role, staff } 
    });

  } catch (error) {
    console.error('❌ getRoleById error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching role' 
    });
  }
};

export const updateRolePermissions = async (req, res) => {
  try {
    const { id } = req.params;
    const { permissions } = req.body;

    if (!req.restaurantId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Not authenticated' 
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid role ID format' 
      });
    }

    if (!permissions || !Array.isArray(permissions)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Permissions array is required' 
      });
    }

    const role = await Role.findOneAndUpdate(
      { _id: id, restaurantId: req.restaurantId },
      { 
        permissions, 
        updatedBy: req.staff?._id || null 
      },
      { new: true }
    );

    if (!role) {
      return res.status(404).json({ 
        success: false, 
        message: 'Role not found' 
      });
    }

    res.status(200).json({ 
      success: true, 
      message: 'Role permissions updated successfully', 
      data: role 
    });

  } catch (error) {
    console.error('❌ updateRolePermissions error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating role permissions' 
    });
  }
};

export const getPermissionsStructure = async (req, res) => {
  try {
    res.status(200).json({ 
      success: true, 
      data: AVAILABLE_MODULES 
    });
  } catch (error) {
    console.error('❌ getPermissionsStructure error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching permissions structure' 
    });
  }
};