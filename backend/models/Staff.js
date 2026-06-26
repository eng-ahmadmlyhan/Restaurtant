import mongoose from 'mongoose';

const staffSchema = new mongoose.Schema({
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: [true, 'Restaurant ID is required'],
    index: true
  },
  name: {
    type: String,
    required: [true, 'Staff name is required'],
    trim: true,
    minlength: [3, 'Name must be at least 3 characters'],
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  role: {
    type: String,
    required: [true, 'Role is required'],
    trim: true
  },
  department: {
    type: String,
    required: [true, 'Department is required'],
    enum: ['kitchen', 'service', 'finance', 'management', 'bar', 'cleaning'],
    default: 'service',
    index: true
  },
  shift: {
    type: String,
    required: [true, 'Shift is required'],
    enum: ['morning', 'evening', 'night', 'custom'],
    default: 'morning'
  },
  shiftTiming: {
    start: { type: String, default: '08:00' },
    end: { type: String, default: '16:00' }
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 4.0
  },
  idNumber: {
    type: String,
    required: [true, 'ID number is required'],
    unique: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'on_leave', 'terminated'],
    default: 'active',
    index: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    lowercase: true,
    trim: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true
  },
  joinDate: {
    type: Date,
    default: Date.now
  },
  dateOfBirth: Date,
  address: {
    street: { type: String, default: '' },
    city: { type: String, default: 'Riyadh' },
    state: { type: String, default: '' },
    zipCode: { type: String, default: '' },
    country: { type: String, default: 'Saudi Arabia' }
  },
  emergencyContact: {
    name: { type: String, default: '' },
    phone: { type: String, default: '' },
    relation: { type: String, default: '' }
  },
  qualifications: [{
    title: String,
    institution: String,
    year: Number,
    certificate: String
  }],
  salary: {
    amount: { type: Number, default: 0 },
    currency: { type: String, default: 'SAR' },
    paymentMethod: { type: String, enum: ['bank', 'cash', 'cheque'], default: 'bank' }
  },
  bankDetails: {
    bankName: { type: String, default: '' },
    accountNumber: { type: String, default: '' },
    iban: { type: String, default: '' }
  },
  documents: [{
    type: { type: String, enum: ['id', 'visa', 'contract', 'certificate'] },
    url: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  attendance: [{
    date: Date,
    checkIn: Date,
    checkOut: Date,
    status: { type: String, enum: ['present', 'absent', 'late', 'half_day'] },
    hours: Number,
    notes: String
  }],
  performance: [{
    date: Date,
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
    rating: Number,
    feedback: String,
    category: String
  }],
  permissions: [{
    module: String,
    actions: [String]
  }],
  avatar: {
    type: String,
    default: function() {
      return `https://ui-avatars.com/api/?name=${encodeURIComponent(this.name)}&background=3b82f6&color=fff&bold=true`;
    }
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

staffSchema.index({ name: 'text', email: 'text', role: 'text' });
staffSchema.index({ restaurantId: 1, department: 1 });
staffSchema.index({ restaurantId: 1, status: 1 });
staffSchema.index({ idNumber: 1 }, { unique: true });

staffSchema.pre('save', async function(next) {
  if (!this.idNumber) {
    const count = await mongoose.model('Staff').countDocuments({ restaurantId: this.restaurantId });
    this.idNumber = `#${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

const Staff = mongoose.model('Staff', staffSchema);
export default Staff;