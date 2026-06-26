import Booking from '../models/Booking.js';
import Table from '../models/Table.js';
import mongoose from 'mongoose';

export const getRestaurantBookings = async (req, res) => {
  try {
    const restaurantId = req.restaurantId;
    const {
      status, date, startDate, endDate,
      page = 1, limit = 50, search,
      sortBy = 'date', sortOrder = 'desc'
    } = req.query;

    console.log('📊 Fetching bookings for restaurant:', restaurantId);
    console.log('🔍 Query params:', { status, date, search, page, limit });

    const filter = { 
      restaurant: new mongoose.Types.ObjectId(restaurantId) 
    };
    
    if (status && status !== 'all' && status !== 'undefined' && status !== 'null' && status.trim() !== '') {
      filter.status = status;
      console.log('🔍 Filtering by status:', status);
    }
    
    if (date && date !== 'undefined' && date !== 'null' && date !== '') {
      try {
        const searchDate = new Date(date);
        if (!isNaN(searchDate.getTime())) {
          searchDate.setHours(0, 0, 0, 0);
          const nextDay = new Date(searchDate);
          nextDay.setDate(nextDay.getDate() + 1);
          filter.date = { $gte: searchDate, $lt: nextDay };
          console.log('🔍 Filtering by date:', date);
        }
      } catch (e) {
        console.error('❌ Error parsing date:', e);
      }
    }

    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search, 'i');
      filter.$or = [
        { bookingNumber: searchRegex },
        { 'customerInfo.name': searchRegex },
        { 'customerInfo.email': searchRegex },
        { 'customerInfo.phone': searchRegex },
        { restaurantName: searchRegex }
      ];
      console.log('🔍 Searching for:', search);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    console.log('📡 Executing query with filter:', JSON.stringify(filter, null, 2));

    const bookings = await Booking.find(filter)
      .populate('user', 'name email phone avatar')
      .populate('preOrders.item', 'name image price')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await Booking.countDocuments(filter);

    console.log(`✅ Found ${bookings.length} bookings (total: ${total})`);

    const allStats = await Booking.aggregate([
      { 
        $match: { 
          restaurant: new mongoose.Types.ObjectId(restaurantId) 
        } 
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalRevenue: { $sum: '$totals.total' },
          totalPrepaid: { $sum: { $ifNull: ['$prepaymentInfo.amount', 0] } },
          totalFoodAmount: { $sum: { $ifNull: ['$foodTotal', '$totals.subtotal', 0] } }
        }
      }
    ]);

    const totalRevenueAll = allStats.reduce((sum, stat) => sum + (stat.totalRevenue || 0), 0);
    const totalBookingsCount = allStats.reduce((sum, stat) => sum + (stat.count || 0), 0);
    const averageBookingValue = totalBookingsCount > 0 ? totalRevenueAll / totalBookingsCount : 0;
    const totalPrepaidAmount = allStats.reduce((sum, stat) => sum + (stat.totalPrepaid || 0), 0);

    console.log('📊 All stats from aggregate:', allStats);
    console.log('📊 Average booking value:', averageBookingValue);
    console.log('📊 Total prepaid amount:', totalPrepaidAmount);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayStats = await Booking.aggregate([
      {
        $match: {
          restaurant: new mongoose.Types.ObjectId(restaurantId),
          date: { $gte: today, $lt: tomorrow }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          confirmed: { 
            $sum: { 
              $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] 
            } 
          },
          pending: { 
            $sum: { 
              $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] 
            } 
          },
          completed: { 
            $sum: { 
              $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] 
            } 
          },
          cancelled: { 
            $sum: { 
              $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] 
            } 
          },
          'no-show': { 
            $sum: { 
              $cond: [{ $eq: ['$status', 'no-show'] }, 1, 0] 
            } 
          },
          totalGuests: { $sum: '$guests' },
          totalRevenue: { $sum: '$totals.total' },
          totalPrepaidToday: { $sum: { $ifNull: ['$prepaymentInfo.amount', 0] } }
        }
      }
    ]);

    console.log('📊 Today stats from aggregate:', todayStats);

    const statsMap = {
      total: 0,
      pending: 0,
      confirmed: 0,
      cancelled: 0,
      completed: 0,
      'no-show': 0,
      totalRevenue: 0,
      totalPrepaidAmount: totalPrepaidAmount,
      averageBookingValue: averageBookingValue,
      pendingRevenue: 0,
      confirmedRevenue: 0,
      completedRevenue: 0
    };

    allStats.forEach(item => {
      statsMap[item._id] = item.count || 0;
      statsMap[`${item._id}Revenue`] = item.totalRevenue || 0;
      statsMap.totalRevenue += item.totalRevenue || 0;
    });

    statsMap.total = await Booking.countDocuments({ 
      restaurant: new mongoose.Types.ObjectId(restaurantId) 
    });

    console.log('📊 Final stats:', statsMap);

    const formattedBookings = bookings.map(booking => {
      const foodSubtotal = booking.foodTotal || booking.totals?.subtotal || 0;
      const taxAmount = booking.totals?.tax || foodSubtotal * 0.15;
      const serviceChargeAmount = booking.totals?.serviceCharge || foodSubtotal * 0.05;
      const grandTotal = booking.grandTotal || booking.totals?.total || (foodSubtotal + taxAmount + serviceChargeAmount);
      const paidAmount = booking.payment?.amount || booking.prepaymentInfo?.amount || 0;
      const remainingBalance = booking.remainingBalance || Math.max(0, grandTotal - paidAmount);
      
      return {
        ...booking,
        foodTotal: foodSubtotal,
        grandTotal: grandTotal,
        remainingBalance: remainingBalance,
        prepaymentInfo: booking.prepaymentInfo || null,
        taxAmount: taxAmount,
        serviceChargeAmount: serviceChargeAmount,
        payment: {
          ...booking.payment,
          amount: paidAmount,
          remainingDue: remainingBalance
        }
      };
    });

    res.status(200).json({
      success: true,
      data: formattedBookings,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      },
      stats: statsMap,
      todayStats: todayStats[0] || {
        total: 0,
        confirmed: 0,
        pending: 0,
        completed: 0,
        cancelled: 0,
        'no-show': 0,
        totalGuests: 0,
        totalRevenue: 0,
        totalPrepaidToday: 0
      }
    });

  } catch (error) {
    console.error('❌ Get restaurant bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching bookings',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getRestaurantBookingById = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurantId = req.restaurantId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }

    const booking = await Booking.findOne({ _id: id, restaurant: restaurantId })
      .populate('user', 'name email phone avatar')
      .populate('preOrders.item', 'name image price')
      .lean();

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const foodSubtotal = booking.foodTotal || booking.totals?.subtotal || 0;
    const taxAmount = booking.totals?.tax || foodSubtotal * 0.15;
    const serviceChargeAmount = booking.totals?.serviceCharge || foodSubtotal * 0.05;
    const grandTotal = booking.grandTotal || booking.totals?.total || (foodSubtotal + taxAmount + serviceChargeAmount);
    const paidAmount = booking.payment?.amount || booking.prepaymentInfo?.amount || 0;
    const remainingBalance = booking.remainingBalance || Math.max(0, grandTotal - paidAmount);

    const formattedBooking = {
      ...booking,
      foodTotal: foodSubtotal,
      grandTotal: grandTotal,
      remainingBalance: remainingBalance,
      prepaymentInfo: booking.prepaymentInfo || null,
      taxAmount: taxAmount,
      serviceChargeAmount: serviceChargeAmount,
      payment: {
        ...booking.payment,
        amount: paidAmount,
        remainingDue: remainingBalance
      }
    };

    res.status(200).json({ success: true, data: formattedBooking });

  } catch (error) {
    console.error('Get restaurant booking error:', error);
    res.status(500).json({ success: false, message: 'Error fetching booking' });
  }
};

export const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason, notifyCustomer = true } = req.body;
    const restaurantId = req.restaurantId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }

    const booking = await Booking.findOne({ _id: id, restaurant: restaurantId });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const validTransitions = {
      'pending': ['confirmed', 'cancelled', 'no-show'],
      'prepaid': ['confirmed', 'cancelled', 'no-show'],
      'confirmed': ['completed', 'cancelled', 'no-show'],
      'cancelled': [], 
      'completed': [], 
      'no-show': []
    };

    if (!validTransitions[booking.status]?.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change booking from ${booking.status} to ${status}`
      });
    }

    const oldStatus = booking.status;
    booking.status = status;

    if (status === 'cancelled') {
      booking.cancellation = {
        reason: reason || 'Cancelled by restaurant',
        cancelledBy: restaurantId,
        cancelledByModel: 'Restaurant',
        cancelledAt: new Date()
      };
      
      if (booking.prepaymentInfo?.processed && booking.prepaymentInfo?.amount > 0) {
        booking.payment.status = 'refunded';
        booking.cancellation.refundProcessed = true;
        booking.cancellation.refundAmount = booking.prepaymentInfo.amount;
      }
    }

    if (status === 'completed') {
      booking.completedAt = new Date();
    }
    
    if (status === 'confirmed') {
      booking.confirmedAt = new Date();
    }

    booking.statusHistory = booking.statusHistory || [];
    booking.statusHistory.push({
      status: status,
      changedAt: new Date(),
      changedBy: restaurantId,
      changedByModel: 'Restaurant',
      notes: reason || `Status changed from ${oldStatus} to ${status}`
    });

    await booking.save();

    res.status(200).json({
      success: true,
      message: `Booking ${status} successfully`,
      data: {
        ...booking.toObject(),
        foodTotal: booking.foodTotal || booking.totals?.subtotal || 0,
        grandTotal: booking.grandTotal || booking.totals?.total || 0,
        remainingBalance: booking.remainingBalance || 0
      }
    });

  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({ success: false, message: 'Error updating booking status' });
  }
};

export const updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, method, transactionId, amount } = req.body;
    const restaurantId = req.restaurantId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }

    const booking = await Booking.findOne({ _id: id, restaurant: restaurantId });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const oldPaymentStatus = booking.payment?.status;
    
    booking.payment = booking.payment || {};
    booking.payment.status = status || booking.payment.status;
    if (method) booking.payment.method = method;
    if (transactionId) booking.payment.transactionId = transactionId;
    if (amount !== undefined) {
      booking.payment.amount = amount;
      const grandTotal = booking.grandTotal || booking.totals?.total || 0;
      booking.remainingBalance = Math.max(0, grandTotal - amount);
      booking.payment.remainingDue = booking.remainingBalance;
    }
    
    if (status === 'paid' || status === 'prepaid') {
      booking.payment.paidAt = new Date();
      if (booking.prepaymentInfo) {
        booking.prepaymentInfo.processed = true;
        booking.prepaymentInfo.processedAt = new Date();
      }
    }
    
    if (status === 'refunded') {
      booking.payment.refundedAt = new Date();
    }

    booking.metadata = booking.metadata || {};
    booking.metadata.paymentHistory = booking.metadata.paymentHistory || [];
    booking.metadata.paymentHistory.push({
      oldStatus: oldPaymentStatus,
      newStatus: status,
      changedAt: new Date(),
      changedBy: restaurantId,
      amount: amount || booking.payment.amount
    });

    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Payment status updated successfully',
      data: {
        ...booking.toObject(),
        foodTotal: booking.foodTotal || 0,
        grandTotal: booking.grandTotal || 0,
        remainingBalance: booking.remainingBalance || 0,
        paymentSummary: {
          paidAmount: booking.payment?.amount || 0,
          remainingDue: booking.remainingBalance || 0,
          status: booking.payment?.status,
          method: booking.payment?.method
        }
      }
    });

  } catch (error) {
    console.error('Update payment status error:', error);
    res.status(500).json({ success: false, message: 'Error updating payment status' });
  }
};

export const addBookingNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { note } = req.body;
    const restaurantId = req.restaurantId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }

    if (!note || note.trim() === '') {
      return res.status(400).json({ success: false, message: 'Note is required' });
    }

    const booking = await Booking.findOne({ _id: id, restaurant: restaurantId });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    booking.internalNotes = booking.internalNotes || [];
    booking.internalNotes.push({
      note: note.trim(),
      addedBy: restaurantId,
      addedByModel: 'Restaurant',
      createdAt: new Date()
    });

    await booking.save();

    res.status(200).json({ 
      success: true, 
      message: 'Note added successfully', 
      data: {
        ...booking.toObject(),
        internalNotes: booking.internalNotes
      }
    });

  } catch (error) {
    console.error('Add booking note error:', error);
    res.status(500).json({ success: false, message: 'Error adding note' });
  }
};

export const getBookingStats = async (req, res) => {
  try {
    const restaurantId = req.restaurantId;
    const { period = 'week' } = req.query;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let startDate, endDate, groupBy;

    switch(period) {
      case 'day':
        startDate = today;
        endDate = new Date(today);
        endDate.setDate(endDate.getDate() + 1);
        groupBy = { $hour: '$date' };
        break;
      case 'week':
        startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 7);
        endDate = new Date(today);
        endDate.setDate(endDate.getDate() + 1);
        groupBy = { $dayOfWeek: '$date' };
        break;
      case 'month':
        startDate = new Date(today);
        startDate.setMonth(startDate.getMonth() - 1);
        endDate = new Date(today);
        endDate.setDate(endDate.getDate() + 1);
        groupBy = { $dayOfMonth: '$date' };
        break;
      default:
        startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 7);
        endDate = new Date(today);
        endDate.setDate(endDate.getDate() + 1);
        groupBy = { $dayOfWeek: '$date' };
    }

    const generalStats = await Booking.aggregate([
      { 
        $match: { 
          restaurant: new mongoose.Types.ObjectId(restaurantId) 
        } 
      },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          totalGuests: { $sum: '$guests' },
          totalRevenue: { $sum: '$totals.total' },
          totalPrepaid: { $sum: { $ifNull: ['$prepaymentInfo.amount', 0] } },
          avgGuests: { $avg: '$guests' },
          avgRevenue: { $avg: '$totals.total' },
          avgPrepaid: { $avg: { $ifNull: ['$prepaymentInfo.amount', 0] } }
        }
      }
    ]);

    const statusStats = await Booking.aggregate([
      { 
        $match: { 
          restaurant: new mongoose.Types.ObjectId(restaurantId) 
        } 
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          guests: { $sum: '$guests' },
          revenue: { $sum: '$totals.total' },
          prepaidAmount: { $sum: { $ifNull: ['$prepaymentInfo.amount', 0] } },
          foodTotal: { $sum: { $ifNull: ['$foodTotal', '$totals.subtotal', 0] } }
        }
      }
    ]);

    const periodStats = await Booking.aggregate([
      { 
        $match: { 
          restaurant: new mongoose.Types.ObjectId(restaurantId), 
          date: { $gte: startDate, $lt: endDate } 
        } 
      },
      {
        $group: {
          _id: groupBy,
          count: { $sum: 1 },
          guests: { $sum: '$guests' },
          revenue: { $sum: '$totals.total' },
          prepaidAmount: { $sum: { $ifNull: ['$prepaymentInfo.amount', 0] } }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    const popularTimes = await Booking.aggregate([
      {
        $match: {
          restaurant: new mongoose.Types.ObjectId(restaurantId),
          status: { $in: ['confirmed', 'completed'] }
        }
      },
      {
        $group: {
          _id: '$time',
          count: { $sum: 1 },
          revenue: { $sum: '$totals.total' },
          guests: { $sum: '$guests' }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    const prepaymentStats = await Booking.aggregate([
      {
        $match: {
          restaurant: new mongoose.Types.ObjectId(restaurantId),
          'prepaymentInfo.processed': true
        }
      },
      {
        $group: {
          _id: null,
          totalPrepaid: { $sum: '$prepaymentInfo.amount' },
          count: { $sum: 1 },
          averagePrepayment: { $avg: '$prepaymentInfo.amount' }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        general: generalStats[0] || { 
          total: 0, 
          totalGuests: 0, 
          totalRevenue: 0, 
          totalPrepaid: 0,
          avgGuests: 0, 
          avgRevenue: 0,
          avgPrepaid: 0
        },
        byStatus: statusStats.reduce((acc, curr) => {
          acc[curr._id] = { 
            count: curr.count, 
            guests: curr.guests, 
            revenue: curr.revenue,
            prepaidAmount: curr.prepaidAmount,
            foodTotal: curr.foodTotal
          };
          return acc;
        }, {}),
        periodStats,
        popularTimes,
        prepaymentStats: prepaymentStats[0] || { totalPrepaid: 0, count: 0, averagePrepayment: 0 }
      }
    });

  } catch (error) {
    console.error('Get booking stats error:', error);
    res.status(500).json({ success: false, message: 'Error fetching booking statistics' });
  }
};

export const confirmBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurantId = req.restaurantId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID'
      });
    }

    const booking = await Booking.findOne({ 
      _id: id, 
      restaurant: restaurantId,
      status: { $in: ['pending', 'prepaid'] }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Pending or prepaid booking not found'
      });
    }

    const isPaymentRequired = booking.prepaymentInfo?.required === true;
    const isPaymentProcessed = booking.payment?.status === 'prepaid' || booking.payment?.status === 'paid';
    
    if (isPaymentRequired && !isPaymentProcessed) {
      return res.status(400).json({
        success: false,
        message: 'Cannot confirm booking: Payment not completed yet'
      });
    }

    const oldStatus = booking.status;
    booking.status = 'confirmed';
    booking.confirmedAt = new Date();
    
    booking.statusHistory = booking.statusHistory || [];
    booking.statusHistory.push({
      status: 'confirmed',
      changedAt: new Date(),
      changedBy: restaurantId,
      changedByModel: 'Restaurant',
      notes: 'Booking confirmed by restaurant - Customer will be seated'
    });

    await booking.save();

    let tableUpdated = false;
    let tableNumber = null;

    if (booking.tableNumber) {
      const table = await Table.findOne({
        restaurantId: restaurantId,
        number: booking.tableNumber,
        isActive: true
      });

      if (table) {
        table.status = 'occupied';
        table.updatedBy = restaurantId;
        await table.save();
        tableUpdated = true;
        tableNumber = table.number;
        console.log(`✅ Table ${table.number} status changed to OCCUPIED for booking ${booking.bookingNumber}`);
      } else if (booking.tableId) {
        const tableById = await Table.findOne({
          _id: booking.tableId,
          restaurantId: restaurantId,
          isActive: true
        });
        
        if (tableById) {
          tableById.status = 'occupied';
          tableById.updatedBy = restaurantId;
          await tableById.save();
          tableUpdated = true;
          tableNumber = tableById.number;
          console.log(`✅ Table ${tableById.number} status changed to OCCUPIED for booking ${booking.bookingNumber}`);
        }
      }
    }

    res.status(200).json({
      success: true,
      message: `Booking ${booking.bookingNumber} confirmed successfully. Table ${tableNumber || 'assigned'} is now OCCUPIED.`,
      data: {
        booking: {
          ...booking.toObject(),
          foodTotal: booking.foodTotal || booking.totals?.subtotal || 0,
          grandTotal: booking.grandTotal || booking.totals?.total || 0,
          remainingBalance: booking.remainingBalance || 0
        },
        tableUpdated: tableUpdated,
        tableNumber: tableNumber,
        newTableStatus: 'occupied'
      }
    });

  } catch (error) {
    console.error('Confirm booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error confirming booking',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const cancelConfirmedBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const restaurantId = req.restaurantId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID'
      });
    }

    const booking = await Booking.findOne({ 
      _id: id, 
      restaurant: restaurantId,
      status: 'confirmed'
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Confirmed booking not found'
      });
    }

    booking.status = 'cancelled';
    booking.cancellation = {
      reason: reason || 'Cancelled by restaurant after confirmation',
      cancelledBy: restaurantId,
      cancelledByModel: 'Restaurant',
      cancelledAt: new Date()
    };

    booking.statusHistory = booking.statusHistory || [];
    booking.statusHistory.push({
      status: 'cancelled',
      changedAt: new Date(),
      changedBy: restaurantId,
      changedByModel: 'Restaurant',
      notes: reason || 'Booking cancelled by restaurant after confirmation'
    });

    await booking.save();

    let tableUpdated = false;
    let tableNumber = null;

    if (booking.tableNumber) {
      const table = await Table.findOne({
        restaurantId: restaurantId,
        number: booking.tableNumber,
        isActive: true
      });

      if (table) {
        table.status = 'available';
        table.updatedBy = restaurantId;
        await table.save();
        tableUpdated = true;
        tableNumber = table.number;
        console.log(`✅ Table ${table.number} status changed to AVAILABLE after cancellation of booking ${booking.bookingNumber}`);
      }
    }

    res.status(200).json({
      success: true,
      message: `Booking ${booking.bookingNumber} cancelled. Table ${tableNumber || 'assigned'} is now AVAILABLE.`,
      data: {
        booking: booking,
        tableUpdated: tableUpdated,
        tableNumber: tableNumber,
        newTableStatus: 'available'
      }
    });

  } catch (error) {
    console.error('Cancel confirmed booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error cancelling booking',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const completeBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurantId = req.restaurantId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID'
      });
    }

    const booking = await Booking.findOne({ 
      _id: id, 
      restaurant: restaurantId,
      status: 'confirmed'
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Confirmed booking not found'
      });
    }

    booking.status = 'completed';
    booking.completedAt = new Date();

    booking.statusHistory = booking.statusHistory || [];
    booking.statusHistory.push({
      status: 'completed',
      changedAt: new Date(),
      changedBy: restaurantId,
      changedByModel: 'Restaurant',
      notes: 'Dining completed - Table freed'
    });

    await booking.save();

    let tableUpdated = false;
    let tableNumber = null;

    if (booking.tableNumber) {
      const table = await Table.findOne({
        restaurantId: restaurantId,
        number: booking.tableNumber,
        isActive: true
      });

      if (table) {
        if (table.status === 'occupied') {
          table.status = 'available';
        } else {
          table.status = 'available';
        }
        table.updatedBy = restaurantId;
        await table.save();
        tableUpdated = true;
        tableNumber = table.number;
        console.log(`✅ Table ${table.number} status changed to AVAILABLE after completion of booking ${booking.bookingNumber}`);
      }
    }

    res.status(200).json({
      success: true,
      message: `Booking ${booking.bookingNumber} completed. Table ${tableNumber || 'assigned'} is now AVAILABLE.`,
      data: {
        booking: booking,
        tableUpdated: tableUpdated,
        tableNumber: tableNumber,
        newTableStatus: 'available'
      }
    });

  } catch (error) {
    console.error('Complete booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error completing booking',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};