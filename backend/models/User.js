import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const userSchema = new mongoose.Schema({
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
    enum: ['customer', 'restaurant_owner', 'admin'],
    default: 'customer'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'banned', 'deleted'],
    default: 'active'
  },
  avatar: {
    type: String,
    default: function() {
      return `https://ui-avatars.com/api/?name=${encodeURIComponent(this.name)}&background=3b82f6&color=fff&bold=true`;
    }
  },
  phone: {
    type: String,
    trim: true
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: {
      type: String,
      default: 'USA'
    }
  },
  
  bookings: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking'
  }],
  
  stats: {
    totalBookings: {
      type: Number,
      default: 0
    },
    completedBookings: {
      type: Number,
      default: 0
    },
    cancelledBookings: {
      type: Number,
      default: 0
    },
    totalSpent: {
      type: Number,
      default: 0
    },
    favoriteCuisines: [{
      type: String,
      trim: true
    }],
    favoriteRestaurants: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant'
    }]
  },
  
  preferences: {
    language: {
      type: String,
      enum: ['en', 'ar', 'fr'],
      default: 'en'
    },
    currency: {
      type: String,
      default: 'SAR'
    },
    notifications: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: false },
      push: { type: Boolean, default: true }
    },
    emailPromotions: { type: Boolean, default: false }
  },
  
  dateOfBirth: {
    type: Date
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'prefer_not_to_say'],
    default: 'prefer_not_to_say'
  },
  preferredPaymentMethod: {
    type: String,
    enum: ['cash', 'card', 'wallet'],
    default: 'card'
  },
  
  favorites: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant'
  }],
  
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
  passwordResetToken: String,
  passwordResetExpires: Date,
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  
  socialLogin: {
    googleId: String,
    facebookId: String,
    appleId: String,
    provider: {
      type: String,
      enum: ['local', 'google', 'facebook', 'apple'],
      default: 'local'
    }
  },
  
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  deletedAt: {
    type: Date,
    default: null
  },
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  referralCode: {
    type: String,
    unique: true,
    sparse: true
  },
  referredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  referralCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ status: 1 });
userSchema.index({ 'address.city': 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ lastLogin: -1 });
userSchema.index({ referralCode: 1 });
userSchema.index({ 'stats.totalBookings': -1 });
userSchema.index({ 'stats.totalSpent': -1 });

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

userSchema.pre('save', function(next) {
  if (!this.isModified('password') || this.isNew) return next();
  this.passwordChangedAt = Date.now() - 1000;
  next();
});

userSchema.pre('save', async function(next) {
  if (!this.referralCode && this.isNew) {
    this.referralCode = this.generateReferralCode();
  }
  next();
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.isLocked = function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

userSchema.methods.incrementLoginAttempts = function() {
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

userSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({
    $set: { loginAttempts: 0 },
    $unset: { lockUntil: 1 }
  });
};

userSchema.methods.updateLastLogin = function(ip) {
  this.lastLogin = new Date();
  this.lastLoginIP = ip;
  return this.save();
};

userSchema.methods.addToFavorites = function(restaurantId) {
  if (!this.favorites.includes(restaurantId)) {
    this.favorites.push(restaurantId);
  }
  return this.save();
};

userSchema.methods.removeFromFavorites = function(restaurantId) {
  this.favorites = this.favorites.filter(
    id => id.toString() !== restaurantId.toString()
  );
  return this.save();
};

userSchema.methods.addBooking = function(bookingId) {
  if (!this.bookings) {
    this.bookings = [];
  }
  if (!this.bookings.includes(bookingId)) {
    this.bookings.push(bookingId);
    this.stats.totalBookings = (this.stats.totalBookings || 0) + 1;
  }
  return this.save();
};

userSchema.methods.removeBooking = function(bookingId) {
  if (this.bookings) {
    this.bookings = this.bookings.filter(
      id => id.toString() !== bookingId.toString()
    );
    this.stats.totalBookings = Math.max(0, (this.stats.totalBookings || 0) - 1);
  }
  return this.save();
};

userSchema.methods.updateBookingStats = async function(booking) {
  if (booking.status === 'completed') {
    this.stats.completedBookings = (this.stats.completedBookings || 0) + 1;
    this.stats.totalSpent = (this.stats.totalSpent || 0) + (booking.payment?.amount || 0);
  }
  if (booking.status === 'cancelled') {
    this.stats.cancelledBookings = (this.stats.cancelledBookings || 0) + 1;
  }
  return this.save();
};

userSchema.methods.addFavoriteCuisine = function(cuisine) {
  if (!this.stats.favoriteCuisines) {
    this.stats.favoriteCuisines = [];
  }
  if (!this.stats.favoriteCuisines.includes(cuisine)) {
    this.stats.favoriteCuisines.push(cuisine);
  }
  return this.save();
};

userSchema.methods.addFavoriteRestaurant = function(restaurantId) {
  if (!this.stats.favoriteRestaurants) {
    this.stats.favoriteRestaurants = [];
  }
  if (!this.stats.favoriteRestaurants.includes(restaurantId)) {
    this.stats.favoriteRestaurants.push(restaurantId);
  }
  return this.save();
};

userSchema.methods.generateReferralCode = function() {
  const prefix = 'REF';
  const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}${randomStr}`;
};

userSchema.methods.createPasswordResetToken = function() {
  const resetToken = crypto.randomBytes(32).toString('hex');
  
  this.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
  
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000;
  
  return resetToken;
};

userSchema.methods.createEmailVerificationToken = function() {
  const verificationToken = crypto.randomBytes(32).toString('hex');
  
  this.emailVerificationToken = crypto
    .createHash('sha256')
    .update(verificationToken)
    .digest('hex');
  
  this.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000;
  
  return verificationToken;
};

userSchema.methods.softDelete = function(deletedBy = null) {
  this.deletedAt = new Date();
  this.isActive = false;
  this.status = 'deleted';
  if (deletedBy) this.deletedBy = deletedBy;
  return this.save();
};

userSchema.methods.restore = function() {
  this.deletedAt = null;
  this.isActive = true;
  this.status = 'active';
  return this.save();
};

userSchema.methods.isDeleted = function() {
  return !!this.deletedAt;
};

userSchema.methods.isAccountActive = function() {
  return this.isActive && this.status === 'active' && !this.deletedAt;
};

userSchema.virtual('fullAddress').get(function() {
  const parts = [];
  if (this.address?.street) parts.push(this.address.street);
  if (this.address?.city) parts.push(this.address.city);
  if (this.address?.state) parts.push(this.address.state);
  if (this.address?.zipCode) parts.push(this.address.zipCode);
  if (this.address?.country) parts.push(this.address.country);
  return parts.join(', ');
});

userSchema.virtual('initials').get(function() {
  return this.name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
});

userSchema.virtual('activeBookingsCount').get(function() {
  return this.bookings?.length || 0;
});

userSchema.virtual('accountAge').get(function() {
  if (!this.createdAt) return 0;
  const diffTime = Math.abs(Date.now() - this.createdAt);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

userSchema.virtual('isNewAccount').get(function() {
  if (!this.createdAt) return false;
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  return this.createdAt > thirtyDaysAgo;
});

userSchema.virtual('lastActivity').get(function() {
  return this.lastLogin || this.createdAt;
});

userSchema.statics.findActive = function() {
  return this.find({ isActive: true, deletedAt: null, status: 'active' });
};

userSchema.statics.findByEmail = function(email) {
  return this.findOne({ email: email.toLowerCase(), deletedAt: null });
};

userSchema.statics.findByReferralCode = function(referralCode) {
  return this.findOne({ referralCode, deletedAt: null });
};

userSchema.statics.getUserStats = async function() {
  const stats = await this.aggregate([
    { $match: { deletedAt: null } },
    {
      $facet: {
        total: [{ $count: 'count' }],
        byRole: [
          { $group: { _id: '$role', count: { $sum: 1 } } }
        ],
        byStatus: [
          { $group: { _id: '$status', count: { $sum: 1 } } }
        ],
        byCity: [
          { $match: { 'address.city': { $exists: true, $ne: null } } },
          { $group: { _id: '$address.city', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 10 }
        ],
        activeUsers: [
          { $match: { isActive: true, status: 'active' } },
          { $count: 'count' }
        ],
        recentJoins: [
          { $match: { createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
          { $count: 'count' }
        ],
        totalSpent: [
          { $group: { _id: null, total: { $sum: '$stats.totalSpent' } } }
        ],
        averageRating: [
          { $group: { _id: null, avg: { $avg: '$stats.avgRating' } } }
        ]
      }
    }
  ]);
  
  const result = stats[0];
  
  return {
    total: result.total[0]?.count || 0,
    byRole: result.byRole.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {}),
    byStatus: result.byStatus.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {}),
    topCities: result.byCity,
    activeUsers: result.activeUsers[0]?.count || 0,
    recentJoins: result.recentJoins[0]?.count || 0,
    totalSpent: result.totalSpent[0]?.total || 0
  };
};

userSchema.statics.createDefaultUsers = async function() {
  try {
    const count = await this.countDocuments();
    
    if (count === 0) {
      const defaultUsers = [
        {
          name: 'John Doe',
          email: 'john@example.com',
          password: 'password123',
          role: 'customer',
          emailVerified: true
        },
        {
          name: 'Jane Smith',
          email: 'jane@example.com',
          password: 'password123',
          role: 'customer',
          emailVerified: true
        }
      ];
      
      for (const userData of defaultUsers) {
        await this.create(userData);
      }
      console.log('✅ Default users created successfully');
    }
  } catch (error) {
    console.error('Error creating default users:', error);
  }
};

userSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.password;
    delete ret.refreshToken;
    delete ret.passwordResetToken;
    delete ret.passwordResetExpires;
    delete ret.emailVerificationToken;
    delete ret.emailVerificationExpires;
    delete ret.loginAttempts;
    delete ret.lockUntil;
    delete ret.__v;
    return ret;
  }
});

userSchema.set('toObject', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.password;
    delete ret.refreshToken;
    delete ret.passwordResetToken;
    delete ret.passwordResetExpires;
    delete ret.emailVerificationToken;
    delete ret.emailVerificationExpires;
    delete ret.loginAttempts;
    delete ret.lockUntil;
    delete ret.__v;
    return ret;
  }
});

const User = mongoose.model('User', userSchema);

setTimeout(() => {
  User.createDefaultUsers().catch(console.error);
}, 1000);

export default User;