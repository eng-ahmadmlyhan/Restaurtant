import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const reviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: {
    type: String,
    required: true
  },
  userAvatar: {
    type: String,
    default: null
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  comment: {
    type: String,
    required: true,
    trim: true,
    maxlength: [500, 'Comment cannot exceed 500 characters']
  },
  date: {
    type: Date,
    default: Date.now
  },
  reply: {
    text: String,
    date: Date,
    repliedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin'
    }
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  helpful: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  reported: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: String,
    date: Date
  }]
}, {
  timestamps: true
});

const menuItemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  category: {
    type: String,
    trim: true
  },
  image: {
    type: String,
    default: null
  },
  isAvailable: {
    type: Boolean,
    default: true
  }
});

const dayHoursSchema = {
  isOpen: { type: Boolean, default: true },
  openTime: { type: String, default: '09:00' },
  closeTime: { type: String, default: '23:00' },
  breakStart: { type: String, default: null },
  breakEnd: { type: String, default: null }
};

const socialMediaSchema = {
  instagram: { type: String, default: '', trim: true },
  facebook: { type: String, default: '', trim: true },
  twitter: { type: String, default: '', trim: true },
  tiktok: { type: String, default: '', trim: true },
  snapchat: { type: String, default: '', trim: true },
  whatsapp: { type: String, default: '', trim: true },
  website: { type: String, default: '', trim: true },
  youtube: { type: String, default: '', trim: true },
  linkedin: { type: String, default: '', trim: true },
  tripadvisor: { type: String, default: '', trim: true }
};

const restaurantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Restaurant name is required'],
    trim: true,
    minlength: [3, 'Name must be at least 3 characters'],
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  location: {
    type: String,
    required: [true, 'Location is required'],
    trim: true
  },
  city: {
    type: String,
    required: [true, 'City is required'],
    trim: true,
    index: true
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    trim: true
  },
  status: {
    type: String,
    default: 'pending',
    index: true
  },
  
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5,
    set: function(val) {
      return Math.round(val * 10) / 10;
    }
  },
  ratingBreakdown: {
    '5': { type: Number, default: 0 },
    '4': { type: Number, default: 0 },
    '3': { type: Number, default: 0 },
    '2': { type: Number, default: 0 },
    '1': { type: Number, default: 0 }
  },
  totalRatings: {
    type: Number,
    default: 0
  },
  reviewsCount: {
    type: Number,
    default: 0
  },
  reviews: [reviewSchema],
  
  image: {
    type: String,
    default: '/uploads/restaurants/default-restaurant.jpg'
  },
  
  mapImage: {
    type: String,
    default: null
  },
  
  gallery: [{
    url: {
      type: String,
      required: true
    },
    caption: {
      type: String,
      default: ''
    },
    isPrimary: {
      type: Boolean,
      default: false
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin'
    }
  }],
  
  joinedDate: {
    type: Date,
    default: Date.now
  },
  owner: {
    type: String,
    required: [true, 'Owner name is required'],
    trim: true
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
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true
  },
  totalBookings: {
    type: Number,
    default: 0
  },
  revenue: {
    type: Number,
    default: 0
  },
  commission: {
    type: Number,
    default: 0
  },
  tables: {
    type: Number,
    required: [true, 'Number of tables is required'],
    min: 1
  },
  
  openingHours: {
    type: String,
    default: '09:00 - 23:00'
  },
  
  workingHours: {
    monday: dayHoursSchema,
    tuesday: dayHoursSchema,
    wednesday: dayHoursSchema,
    thursday: dayHoursSchema,
    friday: dayHoursSchema,
    saturday: dayHoursSchema,
    sunday: dayHoursSchema
  },
  
  description: {
    type: String,
    maxlength: [5000, 'Description cannot exceed 5000 characters']
  },
  address: {
    city: { type: String, default: '' },
    country: { type: String, default: 'Saudi Arabia' }
  },
  coordinates: {
    lat: { type: Number, default: 0 },
    lng: { type: Number, default: 0 }
  },
  features: [{
    type: String
  }],
  
  socialMedia: socialMediaSchema,
  
  prepayment: {
    enabled: {
      type: Boolean,
      default: false
    },
    amount: {
      type: Number,
      default: 0,
      min: 0
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  },
  
  menu: [menuItemSchema],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  
  totalViews: {
    type: Number,
    default: 0
  },
  uniqueVisitors: {
    type: Number,
    default: 0
  },
  popularTimes: [{
    day: String,
    hour: Number,
    count: Number
  }],
  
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
  loginAttempts: {
    type: Number,
    default: 0,
    select: false
  },
  lockUntil: {
    type: Date,
    default: null,
    select: false
  },
  lastLogin: {
    type: Date,
    default: null
  },
  lastLoginIP: {
    type: String,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  },
  deletedAt: {
    type: Date,
    default: null
  },
  
  establishedYear: {
    type: Number,
    min: 1900,
    max: new Date().getFullYear()
  },
  averageCostForTwo: {
    type: Number,
    default: 0,
    min: 0
  },
  deliveryAvailable: {
    type: Boolean,
    default: false
  },
  takeawayAvailable: {
    type: Boolean,
    default: false
  },
  reservationRequired: {
    type: Boolean,
    default: false
  },
  dressCode: {
    type: String,
    default: 'casual'
  },
  parkingAvailable: {
    type: Boolean,
    default: false
  },
  languagesSpoken: [{
    type: String,
    default: ['English', 'Arabic']
  }]
}, {
  timestamps: true
});

// ============================================
// 🔥 INDEXES
// ============================================
restaurantSchema.index({ name: 'text', location: 'text', city: 'text', category: 'text' });
restaurantSchema.index({ rating: -1 });
restaurantSchema.index({ revenue: -1 });
restaurantSchema.index({ createdAt: -1 });
restaurantSchema.index({ email: 1 });
restaurantSchema.index({ status: 1 });
restaurantSchema.index({ 'reviews.status': 1 });
restaurantSchema.index({ totalRatings: -1 });
restaurantSchema.index({ reviewsCount: -1 });
restaurantSchema.index({ isActive: 1, deletedAt: 1 });
restaurantSchema.index({ city: 1, status: 1 });
restaurantSchema.index({ 'prepayment.enabled': 1 });

// ============================================
// 🔥 PRE-SAVE HOOK - مع إصلاح مشكلة التشفير المزدوج
// ============================================
restaurantSchema.pre('save', async function(next) {
  // ✅ فقط قم بتشفير كلمة المرور إذا تم تعديلها
  if (!this.isModified('password')) {
    console.log('🔐 [Restaurant Model] Password not modified, skipping hash');
    return next();
  }
  
  try {
    console.log('🔐 [Restaurant Model] Password is being hashed...');
    console.log('🔐 [Restaurant Model] Password length:', this.password.length);
    
    // ✅ التحقق من أن كلمة المرور ليست مشفرة بالفعل
    // كلمة المرور المشفرة تبدأ بـ $2a$ أو $2b$ أو $2y$
    const isAlreadyHashed = this.password.startsWith('$2a$') || 
                           this.password.startsWith('$2b$') || 
                           this.password.startsWith('$2y$');
    
    if (isAlreadyHashed) {
      console.log('🔐 [Restaurant Model] Password appears to be already hashed, skipping');
      return next();
    }
    
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    console.log('🔐 [Restaurant Model] Password hashed successfully');
    console.log('🔐 [Restaurant Model] New hash:', this.password.substring(0, 30) + '...');
    next();
  } catch (error) {
    console.error('❌ [Restaurant Model] Error hashing password:', error);
    next(error);
  }
});

restaurantSchema.pre('save', function(next) {
  if (!this.isModified('password') || this.isNew) return next();
  this.passwordChangedAt = Date.now() - 1000;
  next();
});

restaurantSchema.pre('save', function(next) {
  if (this.isModified('city') && this.address && this.address.city !== this.city) {
    this.address.city = this.city;
  }
  next();
});

restaurantSchema.pre('save', function(next) {
  if (this.isModified('prepayment')) {
    this.prepayment.updatedAt = new Date();
  }
  next();
});

// ============================================
// 🔥 METHODS
// ============================================

restaurantSchema.methods.getFormattedWorkingHours = function() {
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const dayNames = {
    monday: 'Monday',
    tuesday: 'Tuesday',
    wednesday: 'Wednesday',
    thursday: 'Thursday',
    friday: 'Friday',
    saturday: 'Saturday',
    sunday: 'Sunday'
  };
  
  const hours = {};
  
  days.forEach(day => {
    const dayData = this.workingHours?.[day] || { isOpen: true, openTime: '09:00', closeTime: '23:00' };
    
    if (dayData.isOpen) {
      let hoursText = `${dayData.openTime} - ${dayData.closeTime}`;
      if (dayData.breakStart && dayData.breakEnd) {
        hoursText += ` (Break: ${dayData.breakStart} - ${dayData.breakEnd})`;
      }
      hours[dayNames[day]] = hoursText;
    } else {
      hours[dayNames[day]] = 'Closed';
    }
  });
  
  return hours;
};

restaurantSchema.methods.isOpenAt = function(date, time) {
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayOfWeek = dayNames[date.getDay()];
  const dayData = this.workingHours?.[dayOfWeek];
  
  if (!dayData || !dayData.isOpen) return false;
  
  const [openHour, openMinute] = dayData.openTime.split(':').map(Number);
  const [closeHour, closeMinute] = dayData.closeTime.split(':').map(Number);
  const [timeHour, timeMinute] = time.split(':').map(Number);
  
  const timeInMinutes = timeHour * 60 + timeMinute;
  const openInMinutes = openHour * 60 + openMinute;
  const closeInMinutes = closeHour * 60 + closeMinute;
  
  if (timeInMinutes < openInMinutes || timeInMinutes > closeInMinutes) return false;
  
  if (dayData.breakStart && dayData.breakEnd) {
    const [breakStartHour, breakStartMinute] = dayData.breakStart.split(':').map(Number);
    const [breakEndHour, breakEndMinute] = dayData.breakEnd.split(':').map(Number);
    const breakStartInMinutes = breakStartHour * 60 + breakStartMinute;
    const breakEndInMinutes = breakEndHour * 60 + breakEndMinute;
    
    if (timeInMinutes >= breakStartInMinutes && timeInMinutes <= breakEndInMinutes) return false;
  }
  
  return true;
};

restaurantSchema.methods.updateRating = async function() {
  if (this.reviews.length > 0) {
    this.ratingBreakdown = { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 };
    this.totalRatings = 0;
    
    const approvedReviews = this.reviews.filter(review => review.status === 'approved');
    
    if (approvedReviews.length > 0) {
      let totalRating = 0;
      
      approvedReviews.forEach(review => {
        const rating = review.rating;
        totalRating += rating;
        
        if (rating >= 1 && rating <= 5) {
          this.ratingBreakdown[rating.toString()]++;
          this.totalRatings++;
        }
      });
      
      this.rating = totalRating / approvedReviews.length;
      this.reviewsCount = approvedReviews.length;
    } else {
      this.rating = 0;
      this.reviewsCount = 0;
      this.totalRatings = 0;
    }
  } else {
    this.rating = 0;
    this.reviewsCount = 0;
    this.totalRatings = 0;
    this.ratingBreakdown = { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 };
  }
  
  return this.save();
};

restaurantSchema.methods.addReview = async function(userId, userName, userAvatar, rating, comment) {
  const review = {
    user: userId,
    userName,
    userAvatar,
    rating,
    comment,
    date: new Date(),
    status: 'pending'
  };
  
  this.reviews.push(review);
  await this.save();
  await this.updateRating();
  
  return review;
};

restaurantSchema.methods.approveReview = async function(reviewId, adminId) {
  const review = this.reviews.id(reviewId);
  if (review) {
    review.status = 'approved';
    await this.save();
    await this.updateRating();
  }
  return review;
};

restaurantSchema.methods.rejectReview = async function(reviewId, reason) {
  const review = this.reviews.id(reviewId);
  if (review) {
    review.status = 'rejected';
    await this.save();
    await this.updateRating();
  }
  return review;
};

restaurantSchema.methods.replyToReview = async function(reviewId, replyText, adminId) {
  const review = this.reviews.id(reviewId);
  if (review) {
    review.reply = {
      text: replyText,
      date: new Date(),
      repliedBy: adminId
    };
    await this.save();
  }
  return review;
};

restaurantSchema.methods.addGalleryImage = function(imageUrl, caption = '', isPrimary = false, uploadedBy = null) {
  const newImage = {
    url: imageUrl,
    caption,
    isPrimary,
    uploadedAt: new Date(),
    uploadedBy
  };
  
  if (!this.gallery) this.gallery = [];
  
  if (isPrimary) {
    this.gallery.forEach(img => img.isPrimary = false);
    this.image = imageUrl;
  }
  
  if (this.gallery.length === 0 && !isPrimary) {
    newImage.isPrimary = true;
    this.image = imageUrl;
  }
  
  this.gallery.push(newImage);
  return this.save();
};

restaurantSchema.methods.removeGalleryImage = async function(imageId) {
  if (!this.gallery) return;
  
  const imageIndex = this.gallery.findIndex(img => img._id.toString() === imageId);
  if (imageIndex === -1) return;
  
  const removedImage = this.gallery[imageIndex];
  
  if (removedImage.isPrimary && this.gallery.length > 1) {
    const newPrimary = this.gallery.find((img, index) => index !== imageIndex);
    if (newPrimary) {
      newPrimary.isPrimary = true;
      this.image = newPrimary.url;
    }
  } else if (removedImage.isPrimary) {
    this.image = '/uploads/restaurants/default-restaurant.jpg';
  }
  
  this.gallery.splice(imageIndex, 1);
  return this.save();
};

restaurantSchema.methods.setPrimaryImage = function(imageId) {
  if (!this.gallery) return;
  
  let newPrimaryImage = null;
  this.gallery.forEach(img => {
    const isPrimary = img._id.toString() === imageId;
    img.isPrimary = isPrimary;
    if (isPrimary) {
      newPrimaryImage = img;
    }
  });
  
  if (newPrimaryImage) {
    this.image = newPrimaryImage.url;
  }
  
  return this.save();
};

restaurantSchema.methods.updateImageCaption = function(imageId, caption) {
  if (!this.gallery) return;
  
  const image = this.gallery.find(img => img._id.toString() === imageId);
  if (image) {
    image.caption = caption;
    return this.save();
  }
  return Promise.resolve(this);
};

// ============================================
// 🔥 COMPARE PASSWORD - مع سجلات للتحقق
// ============================================
restaurantSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) {
    console.log('❌ [comparePassword] No password stored for this restaurant');
    return false;
  }
  
  console.log('🔐 [comparePassword] Comparing passwords...');
  console.log('🔐 [comparePassword] Candidate password length:', candidatePassword?.length);
  console.log('🔐 [comparePassword] Stored hash:', this.password.substring(0, 30) + '...');
  
  try {
    // ✅ التحقق المباشر من bcrypt
    const isMatch = await bcrypt.compare(candidatePassword, this.password);
    console.log('🔐 [comparePassword] Match result:', isMatch ? '✅ SUCCESS' : '❌ FAILED');
    return isMatch;
  } catch (error) {
    console.error('❌ [comparePassword] Error:', error);
    return false;
  }
};

// ============================================
// 🔥 LOCK AND LOGIN METHODS
// ============================================

restaurantSchema.methods.isLocked = function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

restaurantSchema.methods.incrementLoginAttempts = async function() {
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

restaurantSchema.methods.resetLoginAttempts = async function() {
  return this.updateOne({
    $set: { loginAttempts: 0 },
    $unset: { lockUntil: 1 }
  });
};

restaurantSchema.methods.updateLastLogin = function(ip) {
  this.lastLogin = new Date();
  this.lastLoginIP = ip;
  return this.save();
};

restaurantSchema.methods.generatePasswordResetToken = function() {
  const resetToken = crypto.randomBytes(32).toString('hex');
  
  this.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
  
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000;
  
  return resetToken;
};

restaurantSchema.methods.clearPasswordResetToken = function() {
  this.passwordResetToken = undefined;
  this.passwordResetExpires = undefined;
  return this.save();
};

restaurantSchema.methods.incrementViews = function() {
  this.totalViews += 1;
  return this.save();
};

restaurantSchema.methods.addUniqueVisitor = function() {
  this.uniqueVisitors += 1;
  return this.save();
};

restaurantSchema.methods.getSocialMediaLinks = function() {
  const links = {};
  
  if (this.socialMedia?.instagram) links.instagram = this.socialMedia.instagram;
  if (this.socialMedia?.facebook) links.facebook = this.socialMedia.facebook;
  if (this.socialMedia?.twitter) links.twitter = this.socialMedia.twitter;
  if (this.socialMedia?.tiktok) links.tiktok = this.socialMedia.tiktok;
  if (this.socialMedia?.snapchat) links.snapchat = this.socialMedia.snapchat;
  if (this.socialMedia?.whatsapp) links.whatsapp = this.socialMedia.whatsapp;
  if (this.socialMedia?.website) links.website = this.socialMedia.website;
  if (this.socialMedia?.youtube) links.youtube = this.socialMedia.youtube;
  if (this.socialMedia?.linkedin) links.linkedin = this.socialMedia.linkedin;
  if (this.socialMedia?.tripadvisor) links.tripadvisor = this.socialMedia.tripadvisor;
  
  return links;
};

// ============================================
// 🔥 VIRTUALS
// ============================================

restaurantSchema.virtual('url').get(function() {
  return `/restaurant/${this._id}`;
});

restaurantSchema.virtual('galleryImages').get(function() {
  if (!this.gallery) return [];
  return this.gallery.filter(img => !img.isPrimary);
});

restaurantSchema.virtual('primaryImage').get(function() {
  if (!this.gallery || this.gallery.length === 0) return { url: this.image };
  const primary = this.gallery.find(img => img.isPrimary);
  return primary || { url: this.image };
});

restaurantSchema.virtual('ratingDistribution').get(function() {
  const distribution = [];
  for (let i = 5; i >= 1; i--) {
    const count = this.ratingBreakdown[i.toString()] || 0;
    const percentage = this.totalRatings > 0 ? (count / this.totalRatings) * 100 : 0;
    distribution.push({
      rating: i,
      count,
      percentage: Math.round(percentage)
    });
  }
  return distribution;
});

restaurantSchema.virtual('fullAddress').get(function() {
  const parts = [];
  if (this.address?.city) parts.push(this.address.city);
  if (this.address?.country) parts.push(this.address.country);
  if (parts.length === 0 && this.location) parts.push(this.location);
  return parts.join(', ');
});

restaurantSchema.virtual('hasSocialMedia').get(function() {
  return Object.values(this.socialMedia || {}).some(value => value && value.trim() !== '');
});

restaurantSchema.virtual('isNewlyJoined').get(function() {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  return this.createdAt > thirtyDaysAgo;
});

restaurantSchema.virtual('prepaymentInfo').get(function() {
  return {
    enabled: this.prepayment?.enabled || false,
    amount: this.prepayment?.amount || 0,
    updatedAt: this.prepayment?.updatedAt || null
  };
});

// ============================================
// 🔥 STATICS
// ============================================

restaurantSchema.statics.findActive = function() {
  return this.find({ isActive: true, deletedAt: null, status: 'active' });
};

restaurantSchema.statics.findByCity = function(city) {
  return this.find({ city: { $regex: new RegExp(city, 'i') }, isActive: true, deletedAt: null, status: 'active' });
};

restaurantSchema.statics.getTopRated = function(limit = 10) {
  return this.find({ isActive: true, deletedAt: null, status: 'active', rating: { $gt: 0 } })
    .sort({ rating: -1, reviewsCount: -1 })
    .limit(limit);
};

restaurantSchema.statics.getMostBooked = function(limit = 10) {
  return this.find({ isActive: true, deletedAt: null, status: 'active' })
    .sort({ totalBookings: -1 })
    .limit(limit);
};

restaurantSchema.statics.getTopRevenue = function(limit = 10) {
  return this.find({ isActive: true, deletedAt: null, status: 'active' })
    .sort({ revenue: -1 })
    .limit(limit);
};

restaurantSchema.statics.findWithPrepayment = function() {
  return this.find({ 
    isActive: true, 
    deletedAt: null, 
    status: 'active',
    'prepayment.enabled': true,
    'prepayment.amount': { $gt: 0 }
  });
};

// ============================================
// 🔥 TOJSON AND TOOBJECT
// ============================================

restaurantSchema.set('toJSON', {
  transform: function(doc, ret) {
    delete ret.password;
    delete ret.refreshToken;
    delete ret.passwordResetToken;
    delete ret.passwordResetExpires;
    delete ret.loginAttempts;
    delete ret.lockUntil;
    delete ret.__v;
    return ret;
  },
  virtuals: true
});

restaurantSchema.set('toObject', {
  transform: function(doc, ret) {
    delete ret.password;
    delete ret.refreshToken;
    delete ret.passwordResetToken;
    delete ret.passwordResetExpires;
    delete ret.loginAttempts;
    delete ret.lockUntil;
    delete ret.__v;
    return ret;
  },
  virtuals: true
});

// ============================================
// 🔥 MIDDLEWARE - التحقق من تشفير كلمة المرور بعد الإنشاء
// ============================================
restaurantSchema.post('save', function(doc) {
  if (this.isModified('password')) {
    console.log('🔐 [Restaurant Model] Password was modified and saved successfully');
  }
});

// ============================================
// 🔥 EXPORT
// ============================================

const Restaurant = mongoose.model('Restaurant', restaurantSchema);

export default Restaurant;