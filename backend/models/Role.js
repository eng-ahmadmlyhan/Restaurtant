import mongoose from 'mongoose';

const permissionSchema = new mongoose.Schema({
  module: {
    type: String,
    enum: ['menu', 'inventory', 'orders', 'tables', 'staff', 'schedule', 'reports', 'finance', 'settings', 'dashboard'],
    required: true
  },
  actions: [{
    type: String,
    enum: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'import', 'assign', 'manage']
  }],
  restrictions: {
    departments: [{
      type: String,
      enum: ['kitchen', 'service', 'finance', 'management', 'bar', 'cleaning']
    }],
    maxAmount: Number,
    requireApproval: Boolean
  }
}, { _id: false });

const roleSchema = new mongoose.Schema({
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: [true, 'Restaurant ID is required'],
    index: true
  },
  name: {
    type: String,
    required: [true, 'Role name is required'],
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  department: {
    type: String,
    enum: ['kitchen', 'service', 'finance', 'management', 'bar', 'cleaning', 'all'],
    default: 'all'
  },
  level: {
    type: Number,
    default: 1,
    min: 1,
    max: 10
  },
  permissions: [permissionSchema],
  staffCount: {
    type: Number,
    default: 0
  },
  isDefault: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff'
  }
}, {
  timestamps: true
});

roleSchema.index({ restaurantId: 1, name: 1 }, { unique: true });

roleSchema.methods.hasPermission = function(module, action) {
  const permission = this.permissions.find(p => p.module === module);
  if (!permission) return false;
  return permission.actions.includes(action);
};

roleSchema.methods.getPermissionsMap = function() {
  const permissionsMap = {};
  this.permissions.forEach(p => { 
    permissionsMap[p.module] = p.actions; 
  });
  return permissionsMap;
};

roleSchema.statics.createDefaultRoles = async function(restaurantId) {
  const defaultRoles = [
    {
      name: 'Owner',
      department: 'management',
      level: 10,
      isDefault: true,
      description: 'Full access to all restaurant features',
      permissions: [
        { module: 'dashboard', actions: ['view'] },
        { module: 'menu', actions: ['view', 'create', 'edit', 'delete', 'manage'] },
        { module: 'inventory', actions: ['view', 'create', 'edit', 'delete', 'manage'] },
        { module: 'orders', actions: ['view', 'create', 'edit', 'delete', 'approve'] },
        { module: 'tables', actions: ['view', 'create', 'edit', 'delete', 'manage'] },
        { module: 'staff', actions: ['view', 'create', 'edit', 'delete', 'manage'] },
        { module: 'schedule', actions: ['view', 'create', 'edit', 'delete', 'assign', 'manage'] },
        { module: 'reports', actions: ['view', 'export', 'manage'] },
        { module: 'finance', actions: ['view', 'manage'] },
        { module: 'settings', actions: ['view', 'edit', 'manage'] }
      ]
    },
    {
      name: 'Manager',
      department: 'management',
      level: 8,
      isDefault: true,
      description: 'Manage daily operations and staff',
      permissions: [
        { module: 'dashboard', actions: ['view'] },
        { module: 'menu', actions: ['view', 'create', 'edit', 'delete'] },
        { module: 'inventory', actions: ['view', 'create', 'edit'] },
        { module: 'orders', actions: ['view', 'create', 'edit', 'approve'] },
        { module: 'tables', actions: ['view', 'create', 'edit'] },
        { module: 'staff', actions: ['view', 'create', 'edit'] },
        { module: 'schedule', actions: ['view', 'create', 'edit', 'assign'] },
        { module: 'reports', actions: ['view', 'export'] },
        { module: 'finance', actions: ['view'] }
      ]
    },
    {
      name: 'Chef',
      department: 'kitchen',
      level: 5,
      isDefault: true,
      description: 'Manage kitchen operations and menu',
      permissions: [
        { module: 'dashboard', actions: ['view'] },
        { module: 'menu', actions: ['view', 'edit'] },
        { module: 'inventory', actions: ['view', 'edit'] },
        { module: 'orders', actions: ['view'] },
        { module: 'reports', actions: ['view'] }
      ]
    },
    {
      name: 'Waiter',
      department: 'service',
      level: 3,
      isDefault: true,
      description: 'Serve customers and manage tables',
      permissions: [
        { module: 'dashboard', actions: ['view'] },
        { module: 'tables', actions: ['view', 'edit'] },
        { module: 'orders', actions: ['view', 'create', 'edit'] },
        { module: 'menu', actions: ['view'] }
      ]
    },
    {
      name: 'Cashier',
      department: 'finance',
      level: 4,
      isDefault: true,
      description: 'Handle payments and financial transactions',
      permissions: [
        { module: 'dashboard', actions: ['view'] },
        { module: 'finance', actions: ['view', 'edit'] },
        { module: 'orders', actions: ['view'] },
        { module: 'reports', actions: ['view'] }
      ]
    }
  ];

  for (const roleData of defaultRoles) {
    try {
      await this.findOneAndUpdate(
        { restaurantId: restaurantId, name: roleData.name },
        { ...roleData, restaurantId: restaurantId },
        { upsert: true, new: true }
      );
    } catch (error) {
      console.error(`Error creating default role ${roleData.name}:`, error.message);
    }
  }
};

const Role = mongoose.model('Role', roleSchema);
export default Role;