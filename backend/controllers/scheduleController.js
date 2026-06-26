import Schedule from '../models/Schedule.js';
import Staff from '../models/Staff.js';
import mongoose from 'mongoose';

function getWeekLabel(start, end) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const startMonth = months[start.getMonth()];
  const endMonth = months[end.getMonth()];
  if (startMonth === endMonth) {
    return `${startMonth} ${start.getDate()} - ${end.getDate()}, ${end.getFullYear()}`;
  }
  return `${startMonth} ${start.getDate()} - ${endMonth} ${end.getDate()}, ${end.getFullYear()}`;
}

function getDateForDay(startOfWeek, dayName) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayIndex = days.indexOf(dayName);
  const date = new Date(startOfWeek);
  date.setDate(startOfWeek.getDate() + (dayIndex - 1));
  return date;
}

function checkTimeOverlap(start1, end1, start2, end2) {
  const toMinutes = (time) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };
  const s1 = toMinutes(start1);
  const e1 = toMinutes(end1);
  const s2 = toMinutes(start2);
  const e2 = toMinutes(end2);
  return (s1 < e2 && s2 < e1);
}

export const getCurrentSchedule = async (req, res) => {
  try {
    if (!req.restaurantId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay() + 1);
    startOfWeek.setHours(0, 0, 0, 0);
    
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    const weekLabel = getWeekLabel(startOfWeek, endOfWeek);

    let schedule = await Schedule.findOne({
      restaurantId: req.restaurantId,
      'week.startDate': startOfWeek,
      'week.endDate': endOfWeek
    }).lean();

    const staff = await Staff.find({ restaurantId: req.restaurantId, isActive: true, status: 'active' })
      .select('name role department shift shiftTiming avatar')
      .lean();

    if (!schedule) {
      schedule = {
        week: { startDate: startOfWeek, endDate: endOfWeek, label: weekLabel },
        assignments: [],
        published: false
      };
    }

    const assignmentsByDayZone = {};
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const zones = ['Dining A', 'Dining B', 'Kitchen', 'Cashier', 'VIP', 'Prep', 'Bar'];

    days.forEach(day => {
      assignmentsByDayZone[day] = {};
      zones.forEach(zone => {
        assignmentsByDayZone[day][zone] = schedule.assignments.filter(a => a.day === day && a.zone === zone);
      });
    });

    const availableStaff = {
      morning: staff.filter(s => s.shift === 'morning' || s.shift === 'custom'),
      evening: staff.filter(s => s.shift === 'evening' || s.shift === 'custom'),
      night: staff.filter(s => s.shift === 'night' || s.shift === 'custom')
    };

    res.status(200).json({
      success: true,
      data: { ...schedule, assignmentsByDayZone },
      staff,
      availableStaff,
      weekRange: {
        start: startOfWeek,
        end: endOfWeek,
        label: weekLabel,
        days: days.map(day => ({ name: day, date: getDateForDay(startOfWeek, day) }))
      },
      zones
    });

  } catch (error) {
    console.error('getCurrentSchedule error:', error);
    res.status(500).json({ success: false, message: 'Error fetching schedule' });
  }
};

export const getScheduleByWeek = async (req, res) => {
  try {
    const { weekStart } = req.params;
    if (!req.restaurantId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const startDate = new Date(weekStart);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 6);

    const schedule = await Schedule.findOne({
      restaurantId: req.restaurantId,
      'week.startDate': startDate,
      'week.endDate': endDate
    })
    .populate('assignments.staffId', 'name role avatar department shift')
    .lean();

    const staff = await Staff.find({ restaurantId: req.restaurantId, isActive: true })
      .select('name role department shift shiftTiming avatar')
      .lean();

    res.status(200).json({
      success: true,
      data: schedule || { assignments: [] },
      staff,
      weekRange: { start: startDate, end: endDate, label: getWeekLabel(startDate, endDate) }
    });

  } catch (error) {
    console.error('getScheduleByWeek error:', error);
    res.status(500).json({ success: false, message: 'Error fetching schedule' });
  }
};

export const saveSchedule = async (req, res) => {
  try {
    if (!req.restaurantId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const { weekStart, assignments, publish } = req.body;

    const startDate = new Date(weekStart);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 6);
    const weekLabel = getWeekLabel(startDate, endDate);

    for (const assignment of assignments) {
      if (!mongoose.Types.ObjectId.isValid(assignment.staffId)) {
        return res.status(400).json({ success: false, message: 'Invalid staff ID format' });
      }

      const staff = await Staff.findOne({ _id: assignment.staffId, restaurantId: req.restaurantId });
      if (!staff) {
        return res.status(400).json({ success: false, message: `Staff member not found for ID: ${assignment.staffId}` });
      }

      assignment.staffName = staff.name;
      assignment.staffRole = staff.role;
    }

    const conflicts = [];
    for (let i = 0; i < assignments.length; i++) {
      for (let j = i + 1; j < assignments.length; j++) {
        if (assignments[i].staffId === assignments[j].staffId && assignments[i].day === assignments[j].day) {
          const timeOverlap = checkTimeOverlap(
            assignments[i].shift.start, assignments[i].shift.end,
            assignments[j].shift.start, assignments[j].shift.end
          );
          if (timeOverlap) {
            conflicts.push({ staffId: assignments[i].staffId, day: assignments[i].day, shifts: [assignments[i], assignments[j]] });
          }
        }
      }
    }

    if (conflicts.length > 0) {
      return res.status(400).json({ success: false, message: 'Schedule conflicts detected', conflicts });
    }

    const schedule = await Schedule.findOneAndUpdate(
      { restaurantId: req.restaurantId, 'week.startDate': startDate, 'week.endDate': endDate },
      {
        restaurantId: req.restaurantId,
        week: { startDate, endDate, label: weekLabel },
        assignments,
        published: publish || false,
        publishedAt: publish ? new Date() : undefined,
        updatedBy: req.staff?._id || null
      },
      { new: true, upsert: true, runValidators: true }
    ).populate('assignments.staffId', 'name role avatar');

    res.status(200).json({
      success: true,
      message: publish ? 'Schedule published successfully' : 'Schedule saved successfully',
      data: schedule
    });

  } catch (error) {
    console.error('saveSchedule error:', error);
    res.status(500).json({ success: false, message: 'Error saving schedule' });
  }
};

export const addAssignment = async (req, res) => {
  try {
    if (!req.restaurantId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const { weekStart, assignment } = req.body;

    if (!mongoose.Types.ObjectId.isValid(assignment.staffId)) {
      return res.status(400).json({ success: false, message: 'Invalid staff ID format' });
    }

    const staff = await Staff.findOne({ _id: assignment.staffId, restaurantId: req.restaurantId });

    if (!staff) {
      return res.status(400).json({ success: false, message: 'Staff member not found' });
    }

    assignment.staffName = staff.name;
    assignment.staffRole = staff.role;

    const startDate = new Date(weekStart);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 6);

    const existingSchedule = await Schedule.findOne({ restaurantId: req.restaurantId, 'week.startDate': startDate, 'week.endDate': endDate });

    if (existingSchedule) {
      const conflict = existingSchedule.assignments.find(a =>
        a.staffId.toString() === assignment.staffId &&
        a.day === assignment.day &&
        checkTimeOverlap(a.shift.start, a.shift.end, assignment.shift.start, assignment.shift.end)
      );
      if (conflict) {
        return res.status(400).json({ success: false, message: 'Staff member already assigned during this time' });
      }
    }

    const schedule = await Schedule.findOneAndUpdate(
      { restaurantId: req.restaurantId, 'week.startDate': startDate, 'week.endDate': endDate },
      {
        $push: { assignments: { ...assignment, createdAt: new Date() } },
        $setOnInsert: { restaurantId: req.restaurantId, week: { startDate, endDate, label: getWeekLabel(startDate, endDate) } }
      },
      { new: true, upsert: true }
    ).populate('assignments.staffId', 'name role avatar');

    res.status(200).json({ success: true, message: 'Assignment added successfully', data: schedule });

  } catch (error) {
    console.error('addAssignment error:', error);
    res.status(500).json({ success: false, message: 'Error adding assignment' });
  }
};

export const updateAssignment = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const { weekStart, updates } = req.body;

    if (!req.restaurantId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const startDate = new Date(weekStart);

    const schedule = await Schedule.findOneAndUpdate(
      { restaurantId: req.restaurantId, 'week.startDate': startDate, 'assignments._id': assignmentId },
      { $set: {
          'assignments.$.zone': updates.zone,
          'assignments.$.shift': updates.shift,
          'assignments.$.status': updates.status,
          'assignments.$.notes': updates.notes
        }
      },
      { new: true }
    ).populate('assignments.staffId', 'name role avatar');

    if (!schedule) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    res.status(200).json({ success: true, message: 'Assignment updated successfully', data: schedule });

  } catch (error) {
    console.error('updateAssignment error:', error);
    res.status(500).json({ success: false, message: 'Error updating assignment' });
  }
};

export const removeAssignment = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const { weekStart } = req.query;

    if (!req.restaurantId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
      return res.status(400).json({ success: false, message: 'Invalid assignment ID format' });
    }

    const startDate = new Date(weekStart);

    const schedule = await Schedule.findOneAndUpdate(
      { restaurantId: req.restaurantId, 'week.startDate': startDate },
      { $pull: { assignments: { _id: assignmentId } } },
      { new: true }
    );

    if (!schedule) {
      return res.status(404).json({ success: false, message: 'Schedule not found' });
    }

    res.status(200).json({ success: true, message: 'Assignment removed successfully', data: schedule });

  } catch (error) {
    console.error('removeAssignment error:', error);
    res.status(500).json({ success: false, message: 'Error removing assignment' });
  }
};

export const getStaffAvailability = async (req, res) => {
  try {
    const { weekStart, staffId } = req.query;

    if (!req.restaurantId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const startDate = new Date(weekStart);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 6);

    const schedule = await Schedule.findOne({ restaurantId: req.restaurantId, 'week.startDate': startDate, 'week.endDate': endDate });

    const staff = await Staff.find({ restaurantId: req.restaurantId, isActive: true, status: 'active' });

    const availability = {};

    staff.forEach(member => {
      if (staffId && member._id.toString() !== staffId) return;

      const assignments = schedule?.assignments.filter(a => a.staffId.toString() === member._id.toString()) || [];

      const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      
      availability[member._id] = {
        staff: member,
        assignments,
        availableSlots: days.map(day => {
          const dayAssignments = assignments.filter(a => a.day === day);
          const isAvailable = dayAssignments.length === 0;
          return {
            day,
            date: getDateForDay(startDate, day),
            isAvailable,
            shifts: isAvailable ? [member.shift] : dayAssignments.map(a => a.shift.type)
          };
        })
      };
    });

    res.status(200).json({ success: true, data: availability });

  } catch (error) {
    console.error('getStaffAvailability error:', error);
    res.status(500).json({ success: false, message: 'Error fetching staff availability' });
  }
};

export const publishSchedule = async (req, res) => {
  try {
    const { weekStart } = req.body;

    if (!req.restaurantId) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const startDate = new Date(weekStart);

    const schedule = await Schedule.findOneAndUpdate(
      { restaurantId: req.restaurantId, 'week.startDate': startDate },
      { published: true, publishedAt: new Date() },
      { new: true }
    );

    if (!schedule) {
      return res.status(404).json({ success: false, message: 'Schedule not found' });
    }

    res.status(200).json({ success: true, message: 'Schedule published successfully', data: schedule });

  } catch (error) {
    console.error('publishSchedule error:', error);
    res.status(500).json({ success: false, message: 'Error publishing schedule' });
  }
};