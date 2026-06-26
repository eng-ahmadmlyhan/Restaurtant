import mongoose from 'mongoose';

const scheduleSchema = new mongoose.Schema({
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: [true, 'Restaurant ID is required'],
    index: true
  },
  week: {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    label: { type: String, required: true }
  },
  assignments: [{
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      required: true
    },
    staffName: { type: String, required: true },
    staffRole: String,
    zone: {
      type: String,
      enum: ['Dining A', 'Dining B', 'Kitchen', 'Cashier', 'VIP', 'Prep', 'Bar'],
      required: true
    },
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      required: true
    },
    date: { type: Date, required: true },
    shift: {
      start: { type: String, required: true, match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/ },
      end: { type: String, required: true, match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/ },
      type: { type: String, enum: ['morning', 'evening', 'night'], required: true }
    },
    status: {
      type: String,
      enum: ['scheduled', 'confirmed', 'completed', 'cancelled'],
      default: 'scheduled'
    },
    notes: String,
    createdAt: { type: Date, default: Date.now }
  }],
  published: { type: Boolean, default: false },
  publishedAt: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' }
}, {
  timestamps: true
});

scheduleSchema.index({ restaurantId: 1, 'week.startDate': 1 }, { unique: true });
scheduleSchema.index({ restaurantId: 1, 'assignments.staffId': 1 });
scheduleSchema.index({ restaurantId: 1, 'assignments.zone': 1 });
scheduleSchema.index({ restaurantId: 1, 'assignments.day': 1 });

scheduleSchema.methods.getAssignmentsByDay = function(day) {
  return this.assignments.filter(a => a.day === day);
};

scheduleSchema.methods.getAssignmentsByZone = function(zone) {
  return this.assignments.filter(a => a.zone === zone);
};

scheduleSchema.methods.isStaffAvailable = function(staffId, day, start, end) {
  return !this.assignments.some(a => 
    a.staffId.toString() === staffId.toString() &&
    a.day === day &&
    ((start >= a.shift.start && start < a.shift.end) ||
     (end > a.shift.start && end <= a.shift.end) ||
     (start <= a.shift.start && end >= a.shift.end))
  );
};

const Schedule = mongoose.model('Schedule', scheduleSchema);
export default Schedule;