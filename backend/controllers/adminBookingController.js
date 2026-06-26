import Booking from '../models/Booking.js';
import Restaurant from '../models/Restaurant.js';
import User from '../models/User.js';
import mongoose from 'mongoose';

export const getAllBookings = async (req, res) => {
  try {
    const {
      status,
      restaurantId,
      userId,
      startDate,
      endDate,
      page = 1,
      limit = 20,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const filter = {};
    
    if (status && status !== 'all' && status !== 'undefined' && status !== 'null' && status.trim() !== '') {
      if (status.includes(',')) {
        const statusArray = status.split(',').filter(s => s.trim());
        filter.status = { $in: statusArray };
      } else {
        filter.status = status;
      }
    }
    
    if (restaurantId && restaurantId !== 'all' && mongoose.Types.ObjectId.isValid(restaurantId)) {
      filter.restaurant = new mongoose.Types.ObjectId(restaurantId);
    }
    
    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      filter.user = new mongoose.Types.ObjectId(userId);
    }
    
    if (startDate || endDate) {
      filter.date = {};
      if (startDate && startDate !== 'undefined' && startDate !== 'null' && startDate.trim() !== '') {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        filter.date.$gte = start;
      }
      if (endDate && endDate !== 'undefined' && endDate !== 'null' && endDate.trim() !== '') {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }

    if (search && search !== 'undefined' && search !== 'null' && search.trim() !== '') {
      const searchRegex = new RegExp(search, 'i');
      const restaurantIds = await Restaurant.find({ name: searchRegex }).distinct('_id');
      const userIds = await User.find({ 
        $or: [
          { name: searchRegex },
          { email: searchRegex },
          { phone: searchRegex }
        ] 
      }).distinct('_id');
      
      filter.$or = [
        { bookingNumber: searchRegex },
        { restaurant: { $in: restaurantIds } },
        { user: { $in: userIds } },
        { restaurantName: searchRegex },
        { 'customerInfo.name': searchRegex },
        { 'customerInfo.email': searchRegex },
        { 'customerInfo.phone': searchRegex }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const bookings = await Booking.find(filter)
      .populate('user', 'name email phone avatar')
      .populate('restaurant', 'name image cuisine location')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await Booking.countDocuments(filter);

    const stats = await Booking.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          revenue: { $sum: '$totals.total' }
        }
      }
    ]);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayFilter = {
      date: { $gte: today, $lt: tomorrow }
    };
    
    if (restaurantId && restaurantId !== 'all' && mongoose.Types.ObjectId.isValid(restaurantId)) {
      todayFilter.restaurant = new mongoose.Types.ObjectId(restaurantId);
    }

    const todayStats = await Booking.aggregate([
      { $match: todayFilter },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          confirmed: {
            $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] }
          },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          totalGuests: { $sum: '$guests' },
          totalRevenue: { $sum: '$totals.total' }
        }
      }
    ]);

    const allStatsFilter = { ...filter };
    delete allStatsFilter.status;
    
    const allStats = await Booking.aggregate([
      { $match: allStatsFilter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          revenue: { $sum: '$totals.total' }
        }
      }
    ]);

    const statsMap = stats.reduce((acc, curr) => {
      acc[curr._id] = {
        count: curr.count,
        revenue: curr.revenue
      };
      return acc;
    }, {});

    const allStatsMap = allStats.reduce((acc, curr) => {
      acc[curr._id] = {
        count: curr.count,
        revenue: curr.revenue
      };
      return acc;
    }, {});

    const totalRevenue = allStats.reduce((sum, stat) => sum + (stat.revenue || 0), 0);
    const confirmedRevenue = allStatsMap.confirmed?.revenue || 0;
    const completedRevenue = allStatsMap.completed?.revenue || 0;

    res.status(200).json({
      success: true,
      data: bookings,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      },
      stats: {
        total: allStats.reduce((sum, stat) => sum + (stat.count || 0), 0),
        confirmed: allStatsMap.confirmed?.count || 0,
        completed: allStatsMap.completed?.count || 0,
        revenue: {
          total: totalRevenue,
          confirmed: confirmedRevenue,
          completed: completedRevenue,
          averagePerBooking: total > 0 ? totalRevenue / total : 0
        }
      },
      todayStats: todayStats[0] || {
        total: 0,
        confirmed: 0,
        completed: 0,
        totalGuests: 0,
        totalRevenue: 0,
        averagePerGuest: 0
      }
    });

  } catch (error) {
    console.error('Get all bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching bookings',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getAdminBookingById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID'
      });
    }

    const booking = await Booking.findById(id)
      .populate('user', 'name email phone avatar createdAt')
      .populate('restaurant', 'name image cuisine location phone email')
      .populate('preOrders.item', 'name image price category')
      .populate('internalNotes.addedBy', 'name email role')
      .lean();

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    res.status(200).json({
      success: true,
      data: booking
    });

  } catch (error) {
    console.error('Get admin booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching booking'
    });
  }
};

export const getBookingAnalytics = async (req, res) => {
  try {
    const { period = 'month', startDate, endDate, restaurantId } = req.query;

    let dateFilter = {};
    
    if (startDate && endDate && startDate !== 'undefined' && endDate !== 'undefined') {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateFilter = {
        date: {
          $gte: start,
          $lte: end
        }
      };
    }

    const restaurantFilter = restaurantId && restaurantId !== 'all' && mongoose.Types.ObjectId.isValid(restaurantId)
      ? { restaurant: new mongoose.Types.ObjectId(restaurantId) }
      : {};

    const generalStats = await Booking.aggregate([
      { 
        $match: { 
          ...dateFilter,
          ...restaurantFilter
        } 
      },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          totalGuests: { $sum: '$guests' },
          totalRevenue: { $sum: '$totals.total' },
          avgBookingValue: { $avg: '$totals.total' },
          avgGuestsPerBooking: { $avg: '$guests' },
          completedBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          confirmedBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] }
          },
          cancelledBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
          }
        }
      }
    ]);

    const statusDistribution = await Booking.aggregate([
      { 
        $match: { 
          ...dateFilter,
          ...restaurantFilter
        } 
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          revenue: { $sum: '$totals.total' }
        }
      }
    ]);

    const topRestaurants = await Booking.aggregate([
      { 
        $match: { 
          ...dateFilter,
          ...restaurantFilter
        } 
      },
      {
        $group: {
          _id: '$restaurant',
          count: { $sum: 1 },
          guests: { $sum: '$guests' },
          revenue: { $sum: '$totals.total' }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'restaurants',
          localField: '_id',
          foreignField: '_id',
          as: 'restaurantInfo'
        }
      },
      {
        $project: {
          restaurantInfo: { $arrayElemAt: ['$restaurantInfo', 0] },
          count: 1,
          guests: 1,
          revenue: 1
        }
      }
    ]);

    const dayOfWeekStats = await Booking.aggregate([
      { 
        $match: { 
          ...dateFilter,
          ...restaurantFilter
        } 
      },
      {
        $group: {
          _id: { $dayOfWeek: '$date' },
          count: { $sum: 1 },
          guests: { $sum: '$guests' },
          revenue: { $sum: '$totals.total' }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    const hourStats = await Booking.aggregate([
      { 
        $match: { 
          ...dateFilter,
          ...restaurantFilter
        } 
      },
      {
        $group: {
          _id: { $substr: ['$time', 0, 2] },
          count: { $sum: 1 },
          revenue: { $sum: '$totals.total' }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    let monthlyStats = [];
    if (period === 'month') {
      monthlyStats = await Booking.aggregate([
        { 
          $match: { 
            ...dateFilter,
            ...restaurantFilter
          } 
        },
        {
          $group: {
            _id: {
              year: { $year: '$date' },
              month: { $month: '$date' }
            },
            total: { $sum: 1 },
            revenue: { $sum: '$totals.total' }
          }
        },
        { $sort: { '_id.year': -1, '_id.month': -1 } },
        { $limit: 12 }
      ]);
    }

    const statusMap = {};
    statusDistribution.forEach(item => {
      statusMap[item._id] = {
        count: item.count,
        revenue: item.revenue
      };
    });

    res.status(200).json({
      success: true,
      data: {
        general: generalStats[0] || {
          total: 0,
          totalGuests: 0,
          totalRevenue: 0,
          avgBookingValue: 0,
          avgGuestsPerBooking: 0,
          completedBookings: 0,
          confirmedBookings: 0,
          cancelledBookings: 0
        },
        statusDistribution: statusMap,
        topRestaurants,
        dayOfWeekStats,
        hourStats,
        monthlyStats
      }
    });

  } catch (error) {
    console.error('Get booking analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching booking analytics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};