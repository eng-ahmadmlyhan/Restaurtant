import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const adminSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [3, 'Name must be at least 3 characters'],
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please enter a valid email'
    ]
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  role: {
    type: String,
    enum: ['super_admin'],
    default: 'super_admin'
  },
  permissions: {
    type: [String],
    default: ['all']
  },
  avatar: {
    type: String,
    default: function() {
      return `https://ui-avatars.com/api/?name=${encodeURIComponent(this.name)}&background=3b82f6&color=fff&bold=true`;
    }
  },
  lastLogin: {
    type: Date,
    default: null
  },
  lastLoginIP: {
    type: String,
    default: null
  },
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: {
    type: Date,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  },
  refreshToken: {
    type: String,
    select: false
  },
  passwordChangedAt: {
    type: Date,
    default: null
  },
  passwordResetToken: {
    type: String,
    select: false
  },
  passwordResetExpires: {
    type: Date,
    select: false
  },
  phone: {
    type: String,
    trim: true,
    default: ''
  },
  department: {
    type: String,
    enum: ['management', 'support', 'finance', 'operations', 'marketing'],
    default: 'management'
  },
  accessLevel: {
    type: Number,
    default: 5,
    min: 1,
    max: 5
  },
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: {
    type: String,
    select: false
  },
  notificationPreferences: {
    email: { type: Boolean, default: true },
    push: { type: Boolean, default: true },
    sms: { type: Boolean, default: false }
  },
  activityLog: [{
    action: {
      type: String,
      required: true
    },
    ip: {
      type: String,
      default: null
    },
    userAgent: {
      type: String,
      default: null
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    timestamp: { 
      type: Date, 
      default: Date.now 
    }
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  },
  deletedAt: {
    type: Date,
    default: null
  },
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  },
  lastPasswordChange: {
    type: Date,
    default: null
  },
  forcePasswordChange: {
    type: Boolean,
    default: false
  },
  loginCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

adminSchema.index({ email: 1 });
adminSchema.index({ isActive: 1 });
adminSchema.index({ createdAt: -1 });
adminSchema.index({ department: 1 });
adminSchema.index({ 'activityLog.timestamp': -1 });

adminSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

adminSchema.pre('save', function(next) {
  if (!this.isModified('password') || this.isNew) return next();
  
  this.passwordChangedAt = Date.now() - 1000;
  this.lastPasswordChange = new Date();
  next();
});

adminSchema.pre('save', function(next) {
  if (this.isModified('name') && this.avatar && this.avatar.includes('ui-avatars.com')) {
    this.avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(this.name)}&background=3b82f6&color=fff&bold=true`;
  }
  this.role = 'super_admin';
  this.permissions = ['all'];
  this.accessLevel = 5;
  next();
});

adminSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

adminSchema.methods.isLocked = function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

adminSchema.methods.getLockTimeRemaining = function() {
  if (!this.lockUntil || this.lockUntil <= Date.now()) return 0;
  return Math.ceil((this.lockUntil - Date.now()) / (60 * 1000));
};

adminSchema.methods.incrementLoginAttempts = function() {
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $set: { loginAttempts: 1 },
      $unset: { lockUntil: 1 }
    });
  }
  
  const updates = { $inc: { loginAttempts: 1 } };
  
  if (this.loginAttempts + 1 >= 5 && !this.isLocked()) {
    updates.$set = { lockUntil: Date.now() + 60 * 60 * 1000 };
  }
  
  return this.updateOne(updates);
};

adminSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({
    $set: { loginAttempts: 0 },
    $unset: { lockUntil: 1 }
  });
};

adminSchema.methods.hasPermission = function(permission) {
  return true;
};

adminSchema.methods.hasAnyPermission = function(permissions) {
  return true;
};

adminSchema.methods.hasAllPermissions = function(permissions) {
  return true;
};

adminSchema.methods.logActivity = function(action, ip, userAgent, details = null) {
  this.activityLog.push({
    action,
    ip: ip || null,
    userAgent: userAgent || null,
    details,
    timestamp: new Date()
  });
  
  if (this.activityLog.length > 200) {
    this.activityLog = this.activityLog.slice(-200);
  }
  
  return this.save();
};

adminSchema.methods.getRecentActivities = function(limit = 50) {
  return this.activityLog.slice().reverse().slice(0, limit);
};

adminSchema.methods.softDelete = function(deletedBy) {
  this.deletedAt = new Date();
  this.isActive = false;
  this.updatedBy = deletedBy;
  this.deletedBy = deletedBy;
  return this.save();
};

adminSchema.methods.restore = function(restoredBy) {
  this.deletedAt = null;
  this.isActive = true;
  this.updatedBy = restoredBy;
  this.deletedBy = null;
  return this.save();
};

adminSchema.methods.updateLastLogin = function(ip) {
  this.lastLogin = new Date();
  this.lastLoginIP = ip;
  this.loginCount = (this.loginCount || 0) + 1;
  return this.save();
};

adminSchema.methods.generatePasswordResetToken = function() {
  const resetToken = crypto.randomBytes(32).toString('hex');
  
  this.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
  
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000;
  
  return resetToken;
};

adminSchema.methods.clearPasswordResetToken = function() {
  this.passwordResetToken = undefined;
  this.passwordResetExpires = undefined;
  return this.save();
};

adminSchema.methods.isPasswordChangeRequired = function() {
  if (this.forcePasswordChange) return true;
  
  if (this.lastPasswordChange) {
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    if (this.lastPasswordChange < ninetyDaysAgo) return true;
  }
  
  return false;
};

adminSchema.statics.findActive = function() {
  return this.find({ isActive: true, deletedAt: null });
};

adminSchema.statics.findByEmail = function(email) {
  return this.findOne({ email: email.toLowerCase(), deletedAt: null });
};

adminSchema.statics.getStats = async function() {
  const stats = await this.aggregate([
    { $match: { deletedAt: null } },
    {
      $facet: {
        total: [{ $count: 'count' }],
        byDepartment: [
          { $group: { _id: '$department', count: { $sum: 1 } } }
        ],
        activeInactive: [
          {
            $group: {
              _id: '$isActive',
              count: { $sum: 1 }
            }
          }
        ],
        recentJoins: [
          { $match: { createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
          { $count: 'count' }
        ],
        recentLogins: [
          { $match: { lastLogin: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } },
          { $count: 'count' }
        ]
      }
    }
  ]);
  
  const result = stats[0];
  
  return {
    total: result.total[0]?.count || 0,
    byDepartment: result.byDepartment.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {}),
    active: result.activeInactive.find(a => a._id === true)?.count || 0,
    inactive: result.activeInactive.find(a => a._id === false)?.count || 0,
    recentJoins: result.recentJoins[0]?.count || 0,
    recentLogins: result.recentLogins[0]?.count || 0
  };
};

adminSchema.statics.createDefaultAdmins = async function() {
  try {
    const count = await this.countDocuments();
    
    if (count === 0) {
      const defaultAdmins = [
        {
          name: 'Ahmed Mohammed',
          email: 'admin@smarttable.com',
          password: 'admin123',
          department: 'management',
          isActive: true
        },
        {
          name: 'Sara Ahmed',
          email: 'manager@smarttable.com',
          password: 'manager123',
          department: 'management',
          isActive: true
        },
        {
          name: 'Khaled Ali',
          email: 'support@smarttable.com',
          password: 'support123',
          department: 'support',
          isActive: true
        }
      ];
      
      for (const adminData of defaultAdmins) {
        await this.create(adminData);
      }
      console.log('✅ Default admin accounts created successfully');
    }
  } catch (error) {
    console.error('Error creating default admins:', error);
  }
};

adminSchema.virtual('fullName').get(function() {
  return `${this.name} (Super Admin)`;
});

adminSchema.virtual('initials').get(function() {
  return this.name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
});

adminSchema.virtual('accountAge').get(function() {
  const diffTime = Math.abs(Date.now() - this.createdAt);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

adminSchema.virtual('isRecentlyActive').get(function() {
  if (!this.lastLogin) return false;
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  return this.lastLogin > thirtyDaysAgo;
});

adminSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.password;
    delete ret.refreshToken;
    delete ret.passwordResetToken;
    delete ret.passwordResetExpires;
    delete ret.twoFactorSecret;
    delete ret.__v;
    delete ret.activityLog;
    return ret;
  }
});

adminSchema.set('toObject', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.password;
    delete ret.refreshToken;
    delete ret.passwordResetToken;
    delete ret.passwordResetExpires;
    delete ret.twoFactorSecret;
    delete ret.__v;
    return ret;
  }
});

const Admin = mongoose.model('Admin', adminSchema);

setTimeout(() => {
  Admin.createDefaultAdmins().catch(console.error);
}, 1000);

export default Admin;