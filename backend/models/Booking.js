import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  bookingNumber: {
    type: String,
    unique: true,
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true,
    index: true
  },
  restaurantName: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    required: [true, 'Booking date is required'],
    index: true
  },
  time: {
    type: String,
    required: [true, 'Booking time is required']
  },
  guests: {
    type: Number,
    required: [true, 'Number of guests is required'],
    min: 1,
    max: 50
  },
  tableType: {
    type: String,
    enum: ['regular', 'vip', 'private', 'terrace', 'outdoor', 'family'],
    default: 'regular'
  },
  tableNumber: {
    type: String
  },
  tableId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Table'
  },
  specialRequests: {
    type: String,
    maxlength: 1000
  },
  occasion: {
    type: String,
    enum: ['none', 'birthday', 'anniversary', 'business', 'date', 'other'],
    default: 'none'
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'completed', 'no-show', 'prepaid'],
    default: 'pending',
    index: true
  },
  
  foodTotal: {
    type: Number,
    default: 0,
    min: 0,
    description: 'Total cost of food items only'
  },
  grandTotal: {
    type: Number,
    default: 0,
    min: 0,
    description: 'Total including tax and service charge'
  },
  remainingBalance: {
    type: Number,
    default: 0,
    min: 0,
    description: 'Remaining amount to be paid at restaurant'
  },
  
  prepaymentInfo: {
    required: {
      type: Boolean,
      default: false
    },
    amount: {
      type: Number,
      default: 0,
      min: 0
    },
    processed: {
      type: Boolean,
      default: false
    },
    transactionId: {
      type: String
    },
    processedAt: {
      type: Date
    },
    paymentMethod: {
      type: String,
      enum: ['card', 'manual', 'wallet', 'paypal'],
      default: 'card'
    }
  },
  
  payment: {
    method: {
      type: String,
      enum: ['cash', 'card', 'wallet', 'bank_transfer', 'manual', 'paypal'],
      default: 'cash'
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'prepaid', 'failed', 'refunded', 'cancelled', 'pending_verification'],
      default: 'pending'
    },
    amount: {
      type: Number,
      default: 0,
      min: 0
    },
    remainingDue: {
      type: Number,
      default: 0,
      min: 0
    },
    currency: {
      type: String,
      default: 'USD'
    },
    transactionId: {
      type: String
    },
    paidAt: {
      type: Date
    },
    refundedAt: {
      type: Date
    },
    manualPayment: {
      receiptNumber: String,
      receiptImage: String,
      bankName: String,
      accountNumber: String,
      transferDate: Date,
      notes: String,
      amount: {
        type: Number,
        default: 0
      },
      verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
      },
      verifiedAt: Date,
      verificationNotes: String,
      status: {
        type: String,
        enum: ['pending', 'verified', 'rejected'],
        default: 'pending'
      }
    },
    cardDetails: {
      last4: String,
      brand: String,
      cardholderName: String,
      expiryDate: String,
      transactionId: String
    },
    walletDetails: {
      provider: String,
      walletNumber: String,
      transactionId: String
    },
    paypalDetails: {
      orderId: { type: String },
      payerEmail: { type: String },
      payerName: { type: String },
      payerPhone: { type: String },
      notes: { type: String },
      transactionId: { type: String },
      status: { type: String },
      processedAt: { type: Date }
    }
  },
  
  customerInfo: {
    name: {
      type: String,
      trim: true
    },
    email: {
      type: String,
      lowercase: true,
      trim: true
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
      country: String
    }
  },
  
  preOrders: [{
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem'
    },
    name: {
      type: String,
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    total: {
      type: Number,
      default: 0
    },
    specialInstructions: {
      type: String,
      maxlength: 200
    }
  }],
  
  totals: {
    subtotal: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    serviceCharge: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    discountReason: { type: String },
    total: { type: Number, default: 0 }
  },
  
  cancellation: {
    reason: String,
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'cancellation.cancelledByModel'
    },
    cancelledByModel: {
      type: String,
      enum: ['User', 'Admin', 'Restaurant']
    },
    cancelledAt: Date,
    refundProcessed: { type: Boolean, default: false },
    refundAmount: { type: Number, default: 0 },
    refundTransactionId: String,
    cancellationFee: { type: Number, default: 0 }
  },
  
  confirmedAt: Date,
  completedAt: Date,
  
  review: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comment: {
      type: String,
      maxlength: 500
    },
    submittedAt: Date,
    editedAt: Date,
    helpful: {
      type: Number,
      default: 0
    }
  },
  
  source: {
    type: String,
    enum: ['web', 'mobile', 'walk_in', 'phone', 'admin'],
    default: 'web'
  },
  
  notifications: {
    emailSent: { type: Boolean, default: false },
    smsSent: { type: Boolean, default: false },
    reminderSent: { type: Boolean, default: false },
    emailSentAt: Date,
    smsSentAt: Date,
    reminderSentAt: Date,
    reminderCount: { type: Number, default: 0 }
  },
  
  internalNotes: [{
    note: {
      type: String,
      required: true
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'internalNotes.addedByModel'
    },
    addedByModel: {
      type: String,
      enum: ['Admin', 'Restaurant', 'User']
    },
    addedByName: String,
    createdAt: {
      type: Date,
      default: Date.now
    },
    isPrivate: {
      type: Boolean,
      default: false
    }
  }],
  
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: {}
  },
  
  statusHistory: [{
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'prepaid', 'cancelled', 'completed', 'no-show']
    },
    changedAt: {
      type: Date,
      default: Date.now
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'statusHistory.changedByModel'
    },
    changedByModel: {
      type: String,
      enum: ['User', 'Admin', 'Restaurant', 'System']
    },
    notes: String
  }],
  
  seatingInfo: {
    seatedAt: Date,
    seatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff'
    },
    leftAt: Date,
    duration: Number,
    tableStatusAtSeating: String
  },
  
  recurringInfo: {
    isRecurring: { type: Boolean, default: false },
    parentBookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking'
    },
    recurrencePattern: {
      type: String,
      enum: ['daily', 'weekly', 'biweekly', 'monthly']
    },
    recurrenceEndDate: Date,
    recurrenceCount: Number
  }
}, {
  timestamps: true
});

bookingSchema.pre('save', async function(next) {
  if (!this.bookingNumber) {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    const timestamp = Date.now().toString().slice(-4);
    this.bookingNumber = `BK-${year}${month}${day}-${random}${timestamp}`;
  }
  next();
});

bookingSchema.pre('save', function(next) {
  if (this.preOrders && this.preOrders.length > 0) {
    this.calculateTotal();
  }
  next();
});

bookingSchema.pre('save', function(next) {
  if (this.isModified('status')) {
    this.statusHistory.push({
      status: this.status,
      changedAt: new Date(),
      changedBy: this.metadata?.lastChangedBy || null,
      changedByModel: this.metadata?.lastChangedByModel || 'System',
      notes: this.metadata?.statusChangeNotes
    });
  }
  next();
});

bookingSchema.methods.calculateTotal = function() {
  let subtotal = 0;
  
  if (this.preOrders && this.preOrders.length > 0) {
    this.preOrders.forEach(item => {
      item.total = item.quantity * item.price;
      subtotal += item.total;
    });
  }
  
  const finalSubtotal = this.foodTotal || subtotal;
  
  this.totals.subtotal = finalSubtotal;
  this.totals.tax = finalSubtotal * 0.15;
  this.totals.serviceCharge = finalSubtotal * 0.05;
  this.totals.total = this.totals.subtotal + this.totals.tax + this.totals.serviceCharge - this.totals.discount;
  
  this.foodTotal = finalSubtotal;
  this.grandTotal = this.totals.total;
  
  return this.totals;
};

bookingSchema.methods.updatePaymentStatus = function(status, paymentData = {}) {
  this.payment.status = status;
  
  if (status === 'paid' || status === 'prepaid') {
    this.payment.paidAt = new Date();
  }
  
  if (status === 'refunded') {
    this.payment.refundedAt = new Date();
  }
  
  if (paymentData.method) this.payment.method = paymentData.method;
  if (paymentData.transactionId) this.payment.transactionId = paymentData.transactionId;
  if (paymentData.amount !== undefined) {
    this.payment.amount = paymentData.amount;
    this.remainingBalance = Math.max(0, (this.foodTotal || 0) - paymentData.amount);
    this.payment.remainingDue = this.remainingBalance;
  }
  
  if (paymentData.manualPayment) {
    this.payment.manualPayment = { 
      ...this.payment.manualPayment, 
      ...paymentData.manualPayment,
      status: 'pending'
    };
  }
  
  if (paymentData.cardDetails) {
    this.payment.cardDetails = { ...this.payment.cardDetails, ...paymentData.cardDetails };
  }
  
  if (paymentData.paypalDetails) {
    this.payment.paypalDetails = { ...this.payment.paypalDetails, ...paymentData.paypalDetails };
  }
  
  if (paymentData.isPrepayment) {
    this.prepaymentInfo = {
      required: true,
      amount: paymentData.amount || 0,
      processed: status === 'prepaid',
      transactionId: paymentData.transactionId,
      processedAt: status === 'prepaid' ? new Date() : null,
      paymentMethod: paymentData.method || 'card'
    };
  }
  
  return this.save();
};

bookingSchema.methods.addInternalNote = function(note, addedBy, addedByModel, addedByName = null, isPrivate = false) {
  this.internalNotes.push({ 
    note, 
    addedBy, 
    addedByModel, 
    addedByName,
    createdAt: new Date(),
    isPrivate
  });
  return this.save();
};

bookingSchema.methods.updateStatus = function(newStatus, changedBy, changedByModel, notes = '') {
  const oldStatus = this.status;
  this.status = newStatus;
  
  if (newStatus === 'confirmed') this.confirmedAt = new Date();
  if (newStatus === 'completed') this.completedAt = new Date();
  if (newStatus === 'cancelled') {
    this.cancellation = {
      ...this.cancellation,
      cancelledAt: new Date(),
      cancelledBy: changedBy,
      cancelledByModel: changedByModel,
      reason: notes
    };
  }
  
  this.metadata = this.metadata || {};
  this.metadata.lastStatusChange = {
    from: oldStatus,
    to: newStatus,
    at: new Date(),
    by: changedBy,
    byModel: changedByModel,
    notes
  };
  
  return this.save();
};

bookingSchema.methods.canCancel = function() {
  const bookingDate = new Date(this.date);
  const now = new Date();
  const hoursDiff = (bookingDate - now) / (1000 * 60 * 60);
  
  if (this.status === 'cancelled') return false;
  if (this.status === 'completed') return false;
  if (hoursDiff < 2) return false;
  
  return true;
};

bookingSchema.methods.getCancellationFee = function() {
  const bookingDate = new Date(this.date);
  const now = new Date();
  const hoursDiff = (bookingDate - now) / (1000 * 60 * 60);
  
  if (hoursDiff >= 48) return 0;
  if (hoursDiff >= 24) return this.prepaymentInfo?.amount * 0.5 || 0;
  return this.prepaymentInfo?.amount || 0;
};

bookingSchema.methods.processRefund = async function(reason) {
  if (this.payment.status !== 'prepaid' && this.payment.status !== 'paid') {
    return { success: false, message: 'No prepayment to refund' };
  }
  
  const cancellationFee = this.getCancellationFee();
  const refundAmount = (this.payment.amount || 0) - cancellationFee;
  
  this.cancellation = {
    ...this.cancellation,
    reason: reason || this.cancellation?.reason || 'Cancelled',
    cancelledAt: new Date(),
    refundProcessed: true,
    refundAmount: refundAmount,
    cancellationFee: cancellationFee
  };
  
  this.payment.status = 'refunded';
  this.payment.refundedAt = new Date();
  this.status = 'cancelled';
  
  await this.save();
  
  return {
    success: true,
    refundAmount,
    cancellationFee,
    message: `Refund of $${refundAmount} processed successfully`
  };
};

bookingSchema.methods.getPaymentSummary = function() {
  return {
    foodTotal: this.foodTotal || 0,
    tax: this.totals.tax || 0,
    serviceCharge: this.totals.serviceCharge || 0,
    discount: this.totals.discount || 0,
    grandTotal: this.grandTotal || this.totals.total || 0,
    paidAmount: this.payment.amount || 0,
    remainingDue: this.remainingBalance || this.payment.remainingDue || 0,
    prepaymentRequired: this.prepaymentInfo?.required || false,
    prepaymentAmount: this.prepaymentInfo?.amount || 0,
    prepaymentProcessed: this.prepaymentInfo?.processed || false,
    currency: this.payment.currency || 'USD'
  };
};

bookingSchema.methods.formatForDisplay = function() {
  return {
    id: this._id,
    bookingNumber: this.bookingNumber,
    restaurant: {
      id: this.restaurant,
      name: this.restaurantName
    },
    date: this.date,
    time: this.time,
    guests: this.guests,
    table: this.tableNumber ? `Table ${this.tableNumber}` : null,
    status: this.status,
    payment: this.getPaymentSummary(),
    customer: this.customerInfo,
    preOrders: this.preOrders,
    createdAt: this.createdAt
  };
};

bookingSchema.virtual('isPrepaid').get(function() {
  return this.payment.status === 'prepaid' || this.prepaymentInfo?.processed === true;
});

bookingSchema.virtual('isFullyPaid').get(function() {
  return this.payment.status === 'paid' || this.remainingBalance === 0;
});

bookingSchema.virtual('hasPreOrders').get(function() {
  return this.preOrders && this.preOrders.length > 0;
});

bookingSchema.virtual('totalPreOrderItems').get(function() {
  if (!this.preOrders) return 0;
  return this.preOrders.reduce((sum, item) => sum + (item.quantity || 0), 0);
});

bookingSchema.virtual('canBeModified').get(function() {
  const bookingDate = new Date(this.date);
  const now = new Date();
  const hoursDiff = (bookingDate - now) / (1000 * 60 * 60);
  return this.status !== 'cancelled' && 
         this.status !== 'completed' && 
         hoursDiff > 2;
});

bookingSchema.virtual('formattedDate').get(function() {
  if (!this.date) return null;
  return this.date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
});

bookingSchema.virtual('formattedTime').get(function() {
  if (!this.time) return null;
  return this.time;
});

bookingSchema.statics.findByUser = function(userId, options = {}) {
  const query = this.find({ user: userId }).sort({ createdAt: -1 });
  if (options.status) query.where('status').equals(options.status);
  if (options.limit) query.limit(options.limit);
  if (options.skip) query.skip(options.skip);
  return query;
};

bookingSchema.statics.findByRestaurant = function(restaurantId, options = {}) {
  const query = this.find({ restaurant: restaurantId }).sort({ date: -1, time: -1 });
  if (options.status) query.where('status').equals(options.status);
  if (options.startDate) query.where('date').gte(options.startDate);
  if (options.endDate) query.where('date').lte(options.endDate);
  if (options.limit) query.limit(options.limit);
  return query;
};

bookingSchema.statics.getRestaurantStats = async function(restaurantId, startDate, endDate) {
  const match = { restaurant: restaurantId };
  if (startDate || endDate) {
    match.date = {};
    if (startDate) match.date.$gte = startDate;
    if (endDate) match.date.$lte = endDate;
  }
  
  const stats = await this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalGuests: { $sum: '$guests' },
        totalRevenue: { $sum: '$payment.amount' }
      }
    }
  ]);
  
  return stats;
};

bookingSchema.statics.getPrepaymentStats = async function(restaurantId) {
  const stats = await this.aggregate([
    { $match: { 
      restaurant: restaurantId,
      'prepaymentInfo.processed': true 
    }},
    {
      $group: {
        _id: null,
        totalPrepaid: { $sum: '$prepaymentInfo.amount' },
        count: { $sum: 1 },
        averagePrepayment: { $avg: '$prepaymentInfo.amount' }
      }
    }
  ]);
  
  return stats[0] || { totalPrepaid: 0, count: 0, averagePrepayment: 0 };
};

bookingSchema.index({ bookingNumber: 1 });
bookingSchema.index({ user: 1, date: -1 });
bookingSchema.index({ restaurant: 1, date: 1, status: 1 });
bookingSchema.index({ 'payment.status': 1 });
bookingSchema.index({ createdAt: -1 });
bookingSchema.index({ restaurant: 1, status: 1, date: 1 });
bookingSchema.index({ 'prepaymentInfo.processed': 1 });
bookingSchema.index({ status: 1, date: 1 });
bookingSchema.index({ 'customerInfo.email': 1 });
bookingSchema.index({ 'customerInfo.phone': 1 });

bookingSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

bookingSchema.set('toObject', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;