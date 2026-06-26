import Table from '../models/Table.js';
import Booking from '../models/Booking.js';
import mongoose from 'mongoose';

export const getTables = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;
    
    const {
      section,
      status,
      capacity,
      search,
      sortBy = 'number',
      sortOrder = 'asc'
    } = req.query;

    const filter = { 
      restaurantId,
      isActive: true 
    };

    if (section && section !== 'all') {
      filter.section = section;
    }

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (capacity) {
      filter.capacity = parseInt(capacity);
    }

    if (search) {
      filter.$or = [
        { number: { $regex: search, $options: 'i' } },
        { section: { $regex: search, $options: 'i' } }
      ];
    }

    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const tables = await Table.find(filter)
      .sort(sort)
      .lean();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const currentTime = new Date();
    const currentHour = currentTime.getHours();
    const currentMinute = currentTime.getMinutes();
    const currentTimeInMinutes = currentHour * 60 + currentMinute;

    const activeBookingsToday = await Booking.find({
      restaurant: restaurantId,
      date: { $gte: today, $lt: tomorrow },
      status: { $in: ['confirmed', 'pending', 'prepaid'] }
    }).select('tableNumber time customerInfo status').sort({ time: 1 });

    const detailedBookingsToday = await Booking.find({
      restaurant: restaurantId,
      date: { $gte: today, $lt: tomorrow },
      status: { $in: ['confirmed', 'pending', 'prepaid'] }
    }).select('tableNumber time date customerInfo status').sort({ date: 1, time: 1 });

    const allBookingsMap = new Map();
    detailedBookingsToday.forEach(booking => {
      if (booking.tableNumber) {
        if (!allBookingsMap.has(booking.tableNumber)) {
          allBookingsMap.set(booking.tableNumber, []);
        }
        allBookingsMap.get(booking.tableNumber).push({
          id: booking._id,
          date: booking.date,
          time: booking.time,
          customerName: booking.customerInfo?.name || 'Guest',
          customerPhone: booking.customerInfo?.phone || 'N/A',
          customerEmail: booking.customerInfo?.email || 'N/A',
          status: booking.status,
          formattedDate: new Date(booking.date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          }),
          fullDate: booking.date
        });
      }
    });

    for (const [tableNumber, bookings] of allBookingsMap.entries()) {
      bookings.sort((a, b) => {
        const [aHour, aMin] = a.time.split(':').map(Number);
        const [bHour, bMin] = b.time.split(':').map(Number);
        return (aHour * 60 + aMin) - (bHour * 60 + bMin);
      });
    }

    const bookedTodayMap = new Map();
    activeBookingsToday.forEach(booking => {
      if (booking.tableNumber) {
        if (!bookedTodayMap.has(booking.tableNumber)) {
          bookedTodayMap.set(booking.tableNumber, []);
        }
        bookedTodayMap.get(booking.tableNumber).push(booking.time);
      }
    });

    const updatedTables = tables.map(table => {
      const todayBookings = bookedTodayMap.get(table.number) || [];
      const allFutureBookings = allBookingsMap.get(table.number) || [];
      
      const isCurrentlyBooked = todayBookings.some(bookingTime => {
        const [bookingHour, bookingMinute] = bookingTime.split(':').map(Number);
        const bookingTimeInMinutes = bookingHour * 60 + bookingMinute;
        const diffMinutes = bookingTimeInMinutes - currentTimeInMinutes;
        return diffMinutes >= -30 && diffMinutes <= 120;
      });
      
      let nextBooking = null;
      if (allFutureBookings.length > 0) {
        nextBooking = allFutureBookings[0];
      }
      
      let displayStatus = table.status;
      let displayLabel = null;
      
      if (table.status === 'available' && isCurrentlyBooked) {
        displayStatus = 'reserved';
        displayLabel = 'Reserved (Booking Today)';
      } else if (table.status === 'available') {
        displayLabel = 'Available';
      } else if (table.status === 'occupied') {
        displayLabel = 'Occupied';
      } else if (table.status === 'reserved') {
        displayLabel = 'Reserved (Manual)';
      } else if (table.status === 'booked') {
        displayLabel = 'Booked';
      } else if (table.status === 'cleaning') {
        displayLabel = 'Cleaning';
      }
      
      return {
        ...table,
        displayStatus: displayStatus,
        displayLabel: displayLabel,
        isCurrentlyBooked: isCurrentlyBooked,
        currentBookings: todayBookings,
        allBookings: allFutureBookings.map(b => ({
          id: b.id,
          date: b.formattedDate,
          fullDate: b.fullDate,
          time: b.time,
          customerName: b.customerName,
          customerPhone: b.customerPhone,
          customerEmail: b.customerEmail,
          status: b.status
        })),
        bookingsDetails: allFutureBookings.map(b => ({
          time: b.time,
          date: b.formattedDate,
          customerName: b.customerName,
          customerPhone: b.customerPhone,
          status: b.status
        })),
        nextBooking: nextBooking ? {
          date: nextBooking.formattedDate,
          time: nextBooking.time,
          customerName: nextBooking.customerName,
          customerPhone: nextBooking.customerPhone
        } : null,
        bookingsCount: allFutureBookings.length,
        totalBookingsCount: allFutureBookings.length,
        currentTime: `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`
      };
    });

    const totalTables = updatedTables.length;
    const availableTables = updatedTables.filter(t => t.status === 'available' && !t.isCurrentlyBooked).length;
    const occupiedTables = updatedTables.filter(t => t.status === 'occupied').length;
    const reservedTables = updatedTables.filter(t => t.isCurrentlyBooked || t.status === 'reserved' || t.status === 'booked').length;
    const cleaningTables = updatedTables.filter(t => t.status === 'cleaning').length;

    const sectionCounts = await Table.aggregate([
      { $match: { restaurantId: new mongoose.Types.ObjectId(restaurantId), isActive: true } },
      { $group: { _id: '$section', count: { $sum: 1 } } }
    ]);

    const sections = sectionCounts.map(s => {
      const sectionTables = updatedTables.filter(t => t.section === s._id);
      const currentlyReserved = sectionTables.filter(t => t.isCurrentlyBooked).length;
      const currentlyOccupied = sectionTables.filter(t => t.status === 'occupied').length;
      const totalInSection = sectionTables.length;
      const occupiedCount = currentlyOccupied + currentlyReserved;
      
      return {
        id: s._id,
        tables: s.count,
        occupancy: totalInSection > 0 ? Math.round((occupiedCount / totalInSection) * 100) : 0
      };
    });

    res.status(200).json({
      success: true,
      data: updatedTables,
      stats: {
        total: totalTables,
        available: availableTables,
        occupied: occupiedTables,
        reserved: reservedTables,
        cleaning: cleaningTables
      },
      sections,
      currentTime: `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`,
      bookingsSummary: {
        totalBookingsToday: activeBookingsToday.length,
        totalFutureBookings: detailedBookingsToday.length,
        tablesWithBookings: allBookingsMap.size
      }
    });

  } catch (error) {
    console.error('Get tables error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching tables',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getTableById = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurantId = req.restaurant._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid table ID format'
      });
    }

    const table = await Table.findOne({ 
      _id: id, 
      restaurantId,
      isActive: true 
    }).lean();

    if (!table) {
      return res.status(404).json({
        success: false,
        message: 'Table not found'
      });
    }

    const allBookings = await Booking.find({
      restaurant: restaurantId,
      tableNumber: table.number,
      status: { $in: ['confirmed', 'pending', 'completed', 'cancelled', 'prepaid'] }
    }).select('time date customerInfo status createdAt').sort({ date: -1, time: -1 }).lean();

    const formattedBookings = allBookings.map(booking => ({
      id: booking._id,
      date: new Date(booking.date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      fullDate: booking.date,
      time: booking.time,
      customerName: booking.customerInfo?.name || 'Guest',
      customerPhone: booking.customerInfo?.phone || 'N/A',
      customerEmail: booking.customerInfo?.email || 'N/A',
      status: booking.status,
      createdAt: booking.createdAt
    }));

    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const upcomingBookings = formattedBookings.filter(b => new Date(b.fullDate) >= now);
    const pastBookings = formattedBookings.filter(b => new Date(b.fullDate) < now);

    res.status(200).json({
      success: true,
      data: {
        ...table,
        allBookings: formattedBookings,
        upcomingBookings: upcomingBookings,
        pastBookings: pastBookings,
        totalBookings: formattedBookings.length,
        upcomingCount: upcomingBookings.length,
        pastCount: pastBookings.length
      }
    });

  } catch (error) {
    console.error('Get table error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching table',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const createTable = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;
    const tableData = { ...req.body, restaurantId };

    const requiredFields = ['number', 'capacity', 'section', 'shape'];
    const missingFields = requiredFields.filter(field => !tableData[field]);
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
        missingFields
      });
    }

    const existingTable = await Table.findOne({
      restaurantId,
      number: tableData.number
    });

    if (existingTable) {
      return res.status(400).json({
        success: false,
        message: `Table number ${tableData.number} already exists`
      });
    }

    if (!tableData.position) {
      const lastTable = await Table.findOne({ restaurantId })
        .sort({ 'position.x': -1, 'position.y': -1 })
        .lean();

      if (lastTable && lastTable.position) {
        tableData.position = {
          x: lastTable.position.x + 20,
          y: lastTable.position.y
        };
      } else {
        tableData.position = { x: 10, y: 20 };
      }
    }

    const table = await Table.create(tableData);

    res.status(201).json({
      success: true,
      message: 'Table created successfully',
      data: table
    });

  } catch (error) {
    console.error('Create table error:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Table number already exists'
      });
    }

    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => ({
        field: err.path,
        message: err.message
      }));
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error creating table',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const updateTable = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurantId = req.restaurant._id;
    const updateData = { ...req.body };

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid table ID format'
      });
    }

    const table = await Table.findOne({ _id: id, restaurantId });
    if (!table) {
      return res.status(404).json({
        success: false,
        message: 'Table not found'
      });
    }

    if (updateData.number && updateData.number !== table.number) {
      const existingTable = await Table.findOne({
        restaurantId,
        number: updateData.number,
        _id: { $ne: id }
      });

      if (existingTable) {
        return res.status(400).json({
          success: false,
          message: `Table number ${updateData.number} already exists`
        });
      }
    }

    Object.assign(table, updateData);
    await table.save();

    res.status(200).json({
      success: true,
      message: 'Table updated successfully',
      data: table
    });

  } catch (error) {
    console.error('Update table error:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Table number already exists'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error updating table',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const updateTableStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const restaurantId = req.restaurant._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid table ID format'
      });
    }

    const validStatuses = ['available', 'occupied', 'reserved', 'booked', 'cleaning'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: ' + validStatuses.join(', ')
      });
    }

    const table = await Table.findOneAndUpdate(
      { _id: id, restaurantId },
      { status },
      { new: true }
    );

    if (!table) {
      return res.status(404).json({
        success: false,
        message: 'Table not found'
      });
    }

    const Admin = mongoose.model('Admin');
    const staffId = req.user?._id || req.staff?._id;
    if (staffId) {
      const admin = await Admin.findById(staffId);
      if (admin && admin.logActivity) {
        await admin.logActivity(
          `Table ${table.number} status changed to ${status}`,
          req.ip,
          req.headers['user-agent'],
          { tableId: table._id, tableNumber: table.number, newStatus: status }
        );
      }
    }

    res.status(200).json({
      success: true,
      message: `Table ${table.number} status updated to ${status}`,
      data: table
    });

  } catch (error) {
    console.error('Update table status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating table status',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const deleteTable = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurantId = req.restaurant._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid table ID format'
      });
    }

    const table = await Table.findOne({ _id: id, restaurantId });
    if (!table) {
      return res.status(404).json({
        success: false,
        message: 'Table not found'
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const futureBookings = await Booking.findOne({
      restaurant: restaurantId,
      tableNumber: table.number,
      date: { $gte: today },
      status: { $in: ['confirmed', 'pending', 'prepaid'] }
    });

    if (futureBookings) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete table with future bookings'
      });
    }

    table.isActive = false;
    await table.save();

    res.status(200).json({
      success: true,
      message: 'Table deleted successfully'
    });

  } catch (error) {
    console.error('Delete table error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting table',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const rearrangeTables = async (req, res) => {
  try {
    const { tables } = req.body;
    const restaurantId = req.restaurant._id;

    if (!tables || !Array.isArray(tables) || tables.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide tables array'
      });
    }

    const operations = tables.map(({ id, position }) => ({
      updateOne: {
        filter: { _id: id, restaurantId },
        update: { $set: { position } }
      }
    }));

    const result = await Table.bulkWrite(operations);

    res.status(200).json({
      success: true,
      message: `${result.modifiedCount} tables rearranged successfully`
    });

  } catch (error) {
    console.error('Rearrange tables error:', error);
    res.status(500).json({
      success: false,
      message: 'Error rearranging tables',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getTableStats = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;

    const allTables = await Table.find({ 
      restaurantId: new mongoose.Types.ObjectId(restaurantId), 
      isActive: true 
    }).lean();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const currentTime = new Date();
    const currentHour = currentTime.getHours();
    const currentMinute = currentTime.getMinutes();
    const currentTimeInMinutes = currentHour * 60 + currentMinute;

    const activeBookings = await Booking.find({
      restaurant: restaurantId,
      date: { $gte: today, $lt: tomorrow },
      status: { $in: ['confirmed', 'pending', 'prepaid'] }
    }).select('tableNumber time customerInfo');

    const bookedTableNumbers = new Set();
    const bookingsWithDetails = [];
    activeBookings.forEach(booking => {
      if (booking.tableNumber) {
        bookedTableNumbers.add(booking.tableNumber);
        bookingsWithDetails.push({
          tableNumber: booking.tableNumber,
          time: booking.time,
          customerName: booking.customerInfo?.name || 'Guest'
        });
      }
    });

    const stats = await Table.aggregate([
      { $match: { restaurantId: new mongoose.Types.ObjectId(restaurantId), isActive: true } },
      {
        $facet: {
          overview: [
            {
              $group: {
                _id: null,
                totalTables: { $sum: 1 },
                totalCapacity: { $sum: '$capacity' },
                avgCapacity: { $avg: '$capacity' },
                availableTables: {
                  $sum: { $cond: [{ $eq: ['$status', 'available'] }, 1, 0] }
                },
                occupiedTables: {
                  $sum: { $cond: [{ $eq: ['$status', 'occupied'] }, 1, 0] }
                },
                reservedTables: {
                  $sum: { $cond: [{ $in: ['$status', ['reserved', 'booked']] }, 1, 0] }
                },
                cleaningTables: {
                  $sum: { $cond: [{ $eq: ['$status', 'cleaning'] }, 1, 0] }
                }
              }
            }
          ],
          bySection: [
            {
              $group: {
                _id: '$section',
                count: { $sum: 1 },
                capacity: { $sum: '$capacity' },
                occupied: {
                  $sum: { $cond: [{ $eq: ['$status', 'occupied'] }, 1, 0] }
                }
              }
            },
            {
              $project: {
                section: '$_id',
                count: 1,
                capacity: 1,
                occupancyRate: {
                  $multiply: [{ $divide: ['$occupied', '$count'] }, 100]
                }
              }
            }
          ],
          byShape: [
            {
              $group: {
                _id: '$shape',
                count: { $sum: 1 }
              }
            }
          ],
          byCapacity: [
            {
              $group: {
                _id: '$capacity',
                count: { $sum: 1 }
              }
            },
            { $sort: { '_id': 1 } }
          ]
        }
      }
    ]);

    const activeReservationsCount = bookedTableNumbers.size;
    const realAvailableTables = allTables.filter(t => 
      t.status === 'available' && !bookedTableNumbers.has(t.number)
    ).length;

    res.status(200).json({
      success: true,
      data: {
        ...stats[0],
        activeReservations: activeReservationsCount,
        realAvailable: realAvailableTables,
        currentTime: `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`,
        todayBookings: activeBookings.length,
        bookingsDetails: bookingsWithDetails
      }
    });

  } catch (error) {
    console.error('Get table stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};