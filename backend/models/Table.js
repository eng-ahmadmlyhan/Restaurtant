import mongoose from 'mongoose';

const tableSchema = new mongoose.Schema({
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: [true, 'Restaurant ID is required'],
    index: true
  },
  number: {
    type: String,
    required: [true, 'Table number is required'],
    trim: true
  },
  capacity: {
    type: Number,
    required: [true, 'Table capacity is required'],
    min: 1,
    max: 20
  },
  status: {
    type: String,
    default: 'available',
    index: true
  },
  section: {
    type: String,
    required: [true, 'Section is required'],
    default: 'main',
    index: true
  },
  type: {
    type: String,
    default: 'regular'
  },
  shape: {
    type: String,
    default: 'square'
  },
  position: {
    x: { type: Number, default: 0 },
    y: { type: Number, default: 0 }
  },
  features: [{
    type: String
  }],
  pricePerPerson: {
    type: Number,
    default: 0,
    min: 0
  },
  minimumSpend: {
    type: Number,
    default: 0,
    min: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  }
}, {
  timestamps: true
});

tableSchema.index({ restaurantId: 1, number: 1 }, { unique: true });

tableSchema.virtual('sectionInfo').get(function() {
  const sections = {
    main: { name: 'Main Hall', color: 'blue' },
    vip: { name: 'VIP Section', color: 'purple' },
    terrace: { name: 'Terrace', color: 'green' },
    outdoor: { name: 'Outdoor', color: 'yellow' },
    private: { name: 'Private Room', color: 'red' },
    bar: { name: 'Bar Area', color: 'orange' }
  };
  return sections[this.section] || { name: this.section, color: 'gray' };
});

tableSchema.virtual('typeInfo').get(function() {
  const types = {
    regular: { name: 'Regular Table', icon: 'table' },
    vip: { name: 'VIP Table', icon: 'crown' },
    private: { name: 'Private Room', icon: 'door' },
    terrace: { name: 'Terrace Table', icon: 'sun' },
    outdoor: { name: 'Outdoor Table', icon: 'tree' },
    family: { name: 'Family Table', icon: 'users' }
  };
  return types[this.type] || { name: this.type, icon: 'table' };
});

const Table = mongoose.model('Table', tableSchema);

export default Table;