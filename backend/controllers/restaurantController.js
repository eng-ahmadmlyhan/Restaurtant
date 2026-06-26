import Restaurant from '../models/Restaurant.js';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const getRestaurants = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      city,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      minRating,
      maxRating,
      minRevenue,
      maxRevenue,
      fromDate,
      toDate,
      prepaymentEnabled,
      minPrepayment,
      maxPrepayment
    } = req.query;

    const filter = { deletedAt: null };

    if (status && status !== 'all') {
      const statusArray = status.split(',');
      filter.status = { $in: statusArray };
    }

    if (city && city !== 'all') {
      const cityArray = city.split(',');
      filter.city = { $in: cityArray };
    }

    if (minRating || maxRating) {
      filter.rating = {};
      if (minRating) filter.rating.$gte = parseFloat(minRating);
      if (maxRating) filter.rating.$lte = parseFloat(maxRating);
    }

    if (minRevenue || maxRevenue) {
      filter.revenue = {};
      if (minRevenue) filter.revenue.$gte = parseFloat(minRevenue);
      if (maxRevenue) filter.revenue.$lte = parseFloat(maxRevenue);
    }

    if (prepaymentEnabled === 'true') {
      filter['prepayment.enabled'] = true;
    }
    if (prepaymentEnabled === 'false') {
      filter['prepayment.enabled'] = false;
    }
    if (minPrepayment) {
      filter['prepayment.amount'] = { $gte: parseFloat(minPrepayment) };
    }
    if (maxPrepayment) {
      filter['prepayment.amount'] = { ...filter['prepayment.amount'], $lte: parseFloat(maxPrepayment) };
    }

    if (fromDate || toDate) {
      filter.createdAt = {};
      if (fromDate) {
        const startDate = new Date(fromDate);
        startDate.setHours(0, 0, 0, 0);
        filter.createdAt.$gte = startDate;
      }
      if (toDate) {
        const endDate = new Date(toDate);
        endDate.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = endDate;
      }
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { owner: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } }
      ];
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const restaurants = await Restaurant.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limitNum)
      .populate('createdBy', 'name email avatar')
      .populate('updatedBy', 'name email avatar')
      .select('-password -refreshToken -passwordResetToken -passwordResetExpires')
      .lean();

    const total = await Restaurant.countDocuments(filter);

    const cities = await Restaurant.distinct('city', { deletedAt: null });
    
    const categories = await Restaurant.distinct('category', { deletedAt: null });

    const statusCounts = await Restaurant.aggregate([
      { $match: { deletedAt: null } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const stats = await Restaurant.aggregate([
      { $match: { deletedAt: null } },
      {
        $group: {
          _id: null,
          totalRestaurants: { $sum: 1 },
          activeRestaurants: {
            $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
          },
          pendingRestaurants: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
          },
          inactiveRestaurants: {
            $sum: { $cond: [{ $eq: ['$status', 'inactive'] }, 1, 0] }
          },
          closedRestaurants: {
            $sum: { $cond: [{ $eq: ['$status', 'closed'] }, 1, 0] }
          },
          totalRevenue: { $sum: '$revenue' },
          totalBookings: { $sum: '$totalBookings' },
          averageRating: { $avg: '$rating' },
          totalRatings: { $sum: '$totalRatings' },
          totalReviews: { $sum: '$reviewsCount' },
          totalCommission: { $sum: '$commission' },
          averageRevenue: { $avg: '$revenue' },
          maxRevenue: { $max: '$revenue' },
          minRevenue: { $min: '$revenue' },
          restaurantsWithRatings: {
            $sum: { $cond: [{ $gt: ['$rating', 0] }, 1, 0] }
          },
          restaurantsWithPrepayment: {
            $sum: { $cond: [{ $eq: ['$prepayment.enabled', true] }, 1, 0] }
          },
          totalPrepaymentAmount: {
            $sum: { $cond: [{ $eq: ['$prepayment.enabled', true] }, '$prepayment.amount', 0] }
          },
          avgPrepaymentAmount: {
            $avg: { $cond: [{ $eq: ['$prepayment.enabled', true] }, '$prepayment.amount', null] }
          }
        }
      }
    ]);

    const ratingDistribution = await Restaurant.aggregate([
      { $match: { deletedAt: null } },
      {
        $group: {
          _id: null,
          '5': { $sum: '$ratingBreakdown.5' },
          '4': { $sum: '$ratingBreakdown.4' },
          '3': { $sum: '$ratingBreakdown.3' },
          '2': { $sum: '$ratingBreakdown.2' },
          '1': { $sum: '$ratingBreakdown.1' }
        }
      }
    ]);

    const statusCountMap = {};
    statusCounts.forEach(item => {
      statusCountMap[item._id] = item.count;
    });

    res.status(200).json({
      success: true,
      data: restaurants,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1
      },
      filters: {
        cities: cities.filter(c => c && c.trim()),
        categories: categories.filter(c => c && c.trim()),
        statusCounts: statusCountMap
      },
      stats: {
        ...(stats[0] || {
          totalRestaurants: total,
          activeRestaurants: 0,
          pendingRestaurants: 0,
          inactiveRestaurants: 0,
          closedRestaurants: 0,
          totalRevenue: 0,
          totalBookings: 0,
          averageRating: 0,
          totalRatings: 0,
          totalReviews: 0,
          totalCommission: 0,
          averageRevenue: 0,
          maxRevenue: 0,
          minRevenue: 0,
          restaurantsWithRatings: 0,
          restaurantsWithPrepayment: 0,
          totalPrepaymentAmount: 0,
          avgPrepaymentAmount: 0
        }),
        ratingDistribution: ratingDistribution[0] || { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 }
      }
    });

  } catch (error) {
    console.error('Get restaurants error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching restaurants',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getRestaurantById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    const restaurant = await Restaurant.findById(id)
      .select('-password -refreshToken -passwordResetToken -passwordResetExpires -loginAttempts -lockUntil')
      .populate('createdBy', 'name email avatar role')
      .populate('updatedBy', 'name email avatar role')
      .populate({
        path: 'reviews.user',
        select: 'name avatar email'
      })
      .lean();

    if (!restaurant || restaurant.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const stats = await Restaurant.aggregate([
      { $match: { _id: new mongoose.Types.ObjectId(id) } },
      {
        $lookup: {
          from: 'bookings',
          localField: '_id',
          foreignField: 'restaurant',
          as: 'bookings'
        }
      },
      {
        $project: {
          totalBookings: { $size: '$bookings' },
          completedBookings: {
            $size: {
              $filter: {
                input: '$bookings',
                as: 'booking',
                cond: { $eq: ['$$booking.status', 'completed'] }
              }
            }
          },
          cancelledBookings: {
            $size: {
              $filter: {
                input: '$bookings',
                as: 'booking',
                cond: { $eq: ['$$booking.status', 'cancelled'] }
              }
            }
          },
          totalRevenue: '$revenue',
          averageRating: '$rating',
          totalReviews: { $size: '$reviews' },
          approvedReviews: {
            $size: {
              $filter: {
                input: '$reviews',
                as: 'review',
                cond: { $eq: ['$$review.status', 'approved'] }
              }
            }
          },
          pendingReviews: {
            $size: {
              $filter: {
                input: '$reviews',
                as: 'review',
                cond: { $eq: ['$$review.status', 'pending'] }
              }
            }
          }
        }
      }
    ]);

    const ratingDistribution = [];
    for (let i = 5; i >= 1; i--) {
      const count = restaurant.ratingBreakdown?.[i.toString()] || 0;
      const percentage = restaurant.totalRatings > 0 ? (count / restaurant.totalRatings) * 100 : 0;
      ratingDistribution.push({
        rating: i,
        count,
        percentage: Math.round(percentage)
      });
    }

    res.status(200).json({
      success: true,
      data: {
        ...restaurant,
        ratingDistribution,
        prepayment: restaurant.prepayment || { enabled: false, amount: 0, updatedAt: null },
        stats: stats[0] || {
          totalBookings: 0,
          completedBookings: 0,
          cancelledBookings: 0,
          totalRevenue: 0,
          averageRating: 0,
          totalReviews: 0,
          approvedReviews: 0,
          pendingReviews: 0
        }
      }
    });

  } catch (error) {
    console.error('Get restaurant by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching restaurant',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const createRestaurant = async (req, res) => {
  try {
    const restaurantData = { ...req.body };

    console.log('Received restaurant data:', restaurantData);
    console.log('User from request:', req.user);

    if (!req.user || !req.user._id) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    const requiredFields = ['name', 'location', 'city', 'category', 'owner', 'email', 'phone', 'tables', 'openingHours', 'password'];
    const missingFields = requiredFields.filter(field => !restaurantData[field]);
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
        missingFields
      });
    }

    if (restaurantData.password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }

    if (!restaurantData.reviews || !Array.isArray(restaurantData.reviews)) {
      restaurantData.reviews = [];
    }

    if (!restaurantData.gallery) {
      restaurantData.gallery = [];
    }

    if (restaurantData.features) {
      if (typeof restaurantData.features === 'string') {
        restaurantData.features = restaurantData.features
          .split(',')
          .map(f => f.trim())
          .filter(f => f);
      }
    }

    restaurantData.createdBy = req.user._id;

    restaurantData.tables = parseInt(restaurantData.tables) || 0;
    restaurantData.rating = parseFloat(restaurantData.rating) || 0;
    restaurantData.revenue = parseFloat(restaurantData.revenue) || 0;
    restaurantData.commission = parseFloat(restaurantData.commission) || 0;
    restaurantData.totalBookings = parseInt(restaurantData.totalBookings) || 0;
    
    restaurantData.ratingBreakdown = { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 };
    restaurantData.totalRatings = 0;
    restaurantData.reviewsCount = parseInt(restaurantData.reviewsCount) || 0;

    if (!restaurantData.prepayment) {
      restaurantData.prepayment = {
        enabled: false,
        amount: 0,
        updatedAt: new Date()
      };
    } else {
      restaurantData.prepayment.updatedAt = new Date();
    }

    if (!restaurantData.image) {
      restaurantData.image = '/uploads/restaurants/default-restaurant.jpg';
    }

    const restaurant = await Restaurant.create(restaurantData);

    const restaurantResponse = restaurant.toObject();
    delete restaurantResponse.password;
    delete restaurantResponse.refreshToken;

    res.status(201).json({
      success: true,
      message: 'Restaurant created successfully',
      data: restaurantResponse
    });

  } catch (error) {
    console.error('Create restaurant error:', error);
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `Restaurant with this ${field} already exists`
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
      message: 'Error creating restaurant',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const updateRestaurant = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    const updateData = { ...req.body };

    const existingRestaurant = await Restaurant.findById(id);
    if (!existingRestaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    if (updateData.password) {
      if (updateData.password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 6 characters'
        });
      }
    } else {
      delete updateData.password;
    }

    if (updateData.features) {
      if (typeof updateData.features === 'string') {
        updateData.features = updateData.features
          .split(',')
          .map(f => f.trim())
          .filter(f => f);
      }
    }

    if (updateData.prepayment) {
      updateData.prepayment = {
        enabled: updateData.prepayment.enabled === true,
        amount: parseFloat(updateData.prepayment.amount) || 0,
        updatedAt: new Date()
      };
    }

    updateData.updatedBy = req.user._id;
    updateData.updatedAt = Date.now();

    if (updateData.email) {
      const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
      if (!emailRegex.test(updateData.email)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid email format'
        });
      }
    }

    if (updateData.phone) {
      const phoneRegex = /^[\+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,9}$/;
      if (!phoneRegex.test(updateData.phone)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid phone number format'
        });
      }
    }

    if (updateData.tables && updateData.tables < 1) {
      return res.status(400).json({
        success: false,
        message: 'Number of tables must be at least 1'
      });
    }

    if (updateData.rating !== undefined) {
      updateData.rating = parseFloat(updateData.rating);
      if (updateData.rating < 0 || updateData.rating > 5) {
        return res.status(400).json({
          success: false,
          message: 'Rating must be between 0 and 5'
        });
      }
    }

    if (updateData.reviewsCount !== undefined) {
      updateData.reviewsCount = parseInt(updateData.reviewsCount);
      if (updateData.reviewsCount < 0) {
        return res.status(400).json({
          success: false,
          message: 'Reviews count cannot be negative'
        });
      }
    }

    const restaurant = await Restaurant.findByIdAndUpdate(
      id,
      updateData,
      { 
        new: true, 
        runValidators: true,
        context: 'query'
      }
    )
    .select('-password -refreshToken -passwordResetToken -passwordResetExpires -loginAttempts -lockUntil')
    .populate('createdBy', 'name email avatar')
    .populate('updatedBy', 'name email avatar');

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Restaurant updated successfully',
      data: restaurant
    });

  } catch (error) {
    console.error('Update restaurant error:', error);
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        success: false,
        message: `Restaurant with this ${field} already exists`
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
      message: 'Error updating restaurant',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const deleteRestaurant = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    const restaurant = await Restaurant.findById(id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const Booking = mongoose.model('Booking');
    const hasBookings = await Booking.exists({ restaurant: id });

    if (hasBookings) {
      restaurant.deletedAt = new Date();
      restaurant.status = 'closed';
      restaurant.updatedBy = req.user._id;
      await restaurant.save();

      return res.status(200).json({
        success: true,
        message: 'Restaurant soft deleted successfully (has associated bookings)',
        data: {
          id: restaurant._id,
          name: restaurant.name,
          status: restaurant.status,
          deletedAt: restaurant.deletedAt
        }
      });
    }

    if (restaurant.image && restaurant.image !== '/uploads/restaurants/default-restaurant.jpg') {
      const imagePath = path.join(__dirname, '..', restaurant.image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    if (restaurant.gallery && restaurant.gallery.length > 0) {
      restaurant.gallery.forEach(img => {
        if (img.url && img.url !== '/uploads/restaurants/default-restaurant.jpg') {
          const imgPath = path.join(__dirname, '..', img.url);
          if (fs.existsSync(imgPath)) {
            fs.unlinkSync(imgPath);
          }
        }
      });
    }

    await Restaurant.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Restaurant permanently deleted successfully',
      data: {
        id: restaurant._id,
        name: restaurant.name
      }
    });

  } catch (error) {
    console.error('Delete restaurant error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting restaurant',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getRestaurantStats = async (req, res) => {
  try {
    const { period = 'month', startDate, endDate } = req.query;

    let dateFilter = {};
    
    if (startDate && endDate && startDate !== 'undefined' && endDate !== 'undefined') {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateFilter = {
        createdAt: {
          $gte: start,
          $lte: end
        }
      };
    } else {
      const now = new Date();
      let startDateObj;
      
      switch (period) {
        case 'day':
          startDateObj = new Date(now);
          startDateObj.setDate(now.getDate() - 1);
          break;
        case 'week':
          startDateObj = new Date(now);
          startDateObj.setDate(now.getDate() - 7);
          break;
        case 'month':
          startDateObj = new Date(now);
          startDateObj.setMonth(now.getMonth() - 1);
          break;
        case 'quarter':
          startDateObj = new Date(now);
          startDateObj.setMonth(now.getMonth() - 3);
          break;
        case 'year':
          startDateObj = new Date(now);
          startDateObj.setFullYear(now.getFullYear() - 1);
          break;
        default:
          startDateObj = new Date(now);
          startDateObj.setMonth(now.getMonth() - 1);
      }
      
      dateFilter = {
        createdAt: { $gte: startDateObj }
      };
    }

    const stats = await Restaurant.aggregate([
      { $match: { deletedAt: null, ...dateFilter } },
      {
        $facet: {
          overview: [
            {
              $group: {
                _id: null,
                totalRestaurants: { $sum: 1 },
                activeRestaurants: {
                  $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
                },
                pendingRestaurants: {
                  $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
                },
                inactiveRestaurants: {
                  $sum: { $cond: [{ $eq: ['$status', 'inactive'] }, 1, 0] }
                },
                closedRestaurants: {
                  $sum: { $cond: [{ $eq: ['$status', 'closed'] }, 1, 0] }
                },
                totalRevenue: { $sum: '$revenue' },
                totalBookings: { $sum: '$totalBookings' },
                avgRating: { $avg: '$rating' },
                totalRatings: { $sum: '$totalRatings' },
                totalReviews: { $sum: '$reviewsCount' },
                totalCommission: { $sum: '$commission' },
                avgRevenue: { $avg: '$revenue' },
                restaurantsWithPrepayment: {
                  $sum: { $cond: [{ $eq: ['$prepayment.enabled', true] }, 1, 0] }
                },
                totalPrepaymentAmount: {
                  $sum: { $cond: [{ $eq: ['$prepayment.enabled', true] }, '$prepayment.amount', 0] }
                }
              }
            }
          ],
          statusDistribution: [
            {
              $group: {
                _id: '$status',
                count: { $sum: 1 }
              }
            }
          ],
          ratingDistribution: [
            {
              $group: {
                _id: null,
                '5star': { $sum: '$ratingBreakdown.5' },
                '4star': { $sum: '$ratingBreakdown.4' },
                '3star': { $sum: '$ratingBreakdown.3' },
                '2star': { $sum: '$ratingBreakdown.2' },
                '1star': { $sum: '$ratingBreakdown.1' }
              }
            }
          ],
          topByRevenue: [
            { $sort: { revenue: -1 } },
            { $limit: 5 },
            {
              $project: {
                name: 1,
                city: 1,
                revenue: 1,
                rating: 1,
                image: 1
              }
            }
          ],
          topByRating: [
            { $match: { rating: { $gt: 0 } } },
            { $sort: { rating: -1, reviewsCount: -1 } },
            { $limit: 5 },
            {
              $project: {
                name: 1,
                city: 1,
                rating: 1,
                reviewsCount: 1,
                image: 1
              }
            }
          ]
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: stats[0],
      period
    });

  } catch (error) {
    console.error('Get restaurant stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching restaurant statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getRestaurantFullDetails = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    const restaurant = await Restaurant.findById(id)
      .populate('createdBy', 'name email avatar role')
      .populate('updatedBy', 'name email avatar role')
      .populate({
        path: 'reviews.user',
        select: 'name avatar email phone',
        populate: {
          path: 'user',
          select: 'name avatar'
        }
      })
      .select('-password -refreshToken -passwordResetToken -passwordResetExpires')
      .lean();

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const Booking = mongoose.model('Booking');
    const bookings = await Booking.aggregate([
      { $match: { restaurant: new mongoose.Types.ObjectId(id) } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          revenue: { $sum: '$totalPrice' }
        }
      }
    ]);

    const monthlyTrends = await Booking.aggregate([
      { $match: { restaurant: new mongoose.Types.ObjectId(id) } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          bookings: { $sum: 1 },
          revenue: { $sum: '$totalPrice' }
        }
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 }
    ]);

    const popularTimes = await Booking.aggregate([
      { $match: { restaurant: new mongoose.Types.ObjectId(id) } },
      {
        $group: {
          _id: '$time',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    const reviewsAnalysis = {
      total: restaurant.reviews?.length || 0,
      approved: restaurant.reviews?.filter(r => r.status === 'approved').length || 0,
      pending: restaurant.reviews?.filter(r => r.status === 'pending').length || 0,
      rejected: restaurant.reviews?.filter(r => r.status === 'rejected').length || 0,
      withReplies: restaurant.reviews?.filter(r => r.reply).length || 0,
      averageRating: restaurant.rating || 0,
      ratingDistribution: []
    };

    for (let i = 5; i >= 1; i--) {
      const count = restaurant.reviews?.filter(r => r.rating === i && r.status === 'approved').length || 0;
      const percentage = reviewsAnalysis.approved > 0 ? (count / reviewsAnalysis.approved) * 100 : 0;
      reviewsAnalysis.ratingDistribution.push({
        rating: i,
        count,
        percentage: Math.round(percentage)
      });
    }

    res.status(200).json({
      success: true,
      data: {
        ...restaurant,
        prepayment: restaurant.prepayment || { enabled: false, amount: 0, updatedAt: null },
        analytics: {
          bookings: bookings,
          monthlyTrends,
          popularTimes
        },
        reviewsAnalysis
      }
    });

  } catch (error) {
    console.error('Get restaurant full details error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching restaurant details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const toggleRestaurantStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    const validStatuses = ['active', 'pending', 'inactive', 'closed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: ' + validStatuses.join(', ')
      });
    }

    const restaurant = await Restaurant.findById(id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const oldStatus = restaurant.status;
    restaurant.status = status;
    restaurant.updatedBy = req.user._id;
    
    if (!restaurant.notes) restaurant.notes = [];
    restaurant.notes.push({
      type: 'status_change',
      from: oldStatus,
      to: status,
      reason: reason || 'Status updated by admin',
      changedBy: req.user._id,
      changedAt: new Date()
    });

    await restaurant.save();

    res.status(200).json({
      success: true,
      message: `Restaurant status updated to ${status}`,
      data: {
        id: restaurant._id,
        name: restaurant.name,
        status: restaurant.status,
        oldStatus,
        updatedBy: req.user.name
      }
    });

  } catch (error) {
    console.error('Toggle restaurant status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating restaurant status',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const bulkUpdateRestaurants = async (req, res) => {
  try {
    const { ids, action, data } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide restaurant IDs array'
      });
    }

    if (!action) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an action'
      });
    }

    const invalidIds = ids.filter(id => !mongoose.Types.ObjectId.isValid(id));
    if (invalidIds.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format',
        invalidIds
      });
    }

    let updateData = { 
      updatedBy: req.user._id,
      updatedAt: Date.now()
    };

    switch (action) {
      case 'status':
        if (!data?.status) {
          return res.status(400).json({
            success: false,
            message: 'Status is required for status update'
          });
        }
        const validStatuses = ['active', 'pending', 'inactive', 'closed'];
        if (!validStatuses.includes(data.status)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid status. Must be one of: ' + validStatuses.join(', ')
          });
        }
        updateData.status = data.status;
        break;

      case 'city':
        if (!data?.city) {
          return res.status(400).json({
            success: false,
            message: 'City is required'
          });
        }
        updateData.city = data.city;
        break;

      case 'category':
        if (!data?.category) {
          return res.status(400).json({
            success: false,
            message: 'Category is required'
          });
        }
        updateData.category = data.category;
        break;

      case 'rating':
        if (data?.rating === undefined) {
          return res.status(400).json({
            success: false,
            message: 'Rating is required'
          });
        }
        const rating = parseFloat(data.rating);
        if (rating < 0 || rating > 5) {
          return res.status(400).json({
            success: false,
            message: 'Rating must be between 0 and 5'
          });
        }
        updateData.rating = rating;
        break;

      case 'prepayment':
        if (data?.prepaymentEnabled === undefined) {
          return res.status(400).json({
            success: false,
            message: 'Prepayment enabled status is required'
          });
        }
        updateData['prepayment.enabled'] = data.prepaymentEnabled === true;
        if (data.prepaymentAmount !== undefined) {
          updateData['prepayment.amount'] = parseFloat(data.prepaymentAmount) || 0;
        }
        updateData['prepayment.updatedAt'] = new Date();
        break;

      case 'resetRatings':
        updateData.rating = 0;
        updateData.ratingBreakdown = { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 };
        updateData.totalRatings = 0;
        updateData.reviewsCount = 0;
        updateData.reviews = [];
        break;

      case 'delete':
        const Booking = mongoose.model('Booking');
        const restaurantsWithBookings = await Booking.distinct('restaurant', { 
          restaurant: { $in: ids } 
        });

        if (restaurantsWithBookings.length > 0) {
          const softDeleteResult = await Restaurant.updateMany(
            { _id: { $in: restaurantsWithBookings } },
            { 
              $set: { 
                deletedAt: new Date(),
                status: 'closed',
                updatedBy: req.user._id
              }
            }
          );

          const idsWithoutBookings = ids.filter(id => !restaurantsWithBookings.includes(id));
          let hardDeleteResult = { deletedCount: 0 };
          
          if (idsWithoutBookings.length > 0) {
            const restaurantsToDelete = await Restaurant.find({ _id: { $in: idsWithoutBookings } });
            restaurantsToDelete.forEach(restaurant => {
              if (restaurant.image && restaurant.image !== '/uploads/restaurants/default-restaurant.jpg') {
                const imagePath = path.join(__dirname, '..', restaurant.image);
                if (fs.existsSync(imagePath)) {
                  fs.unlinkSync(imagePath);
                }
              }
              if (restaurant.gallery && restaurant.gallery.length > 0) {
                restaurant.gallery.forEach(img => {
                  if (img.url && img.url !== '/uploads/restaurants/default-restaurant.jpg') {
                    const imgPath = path.join(__dirname, '..', img.url);
                    if (fs.existsSync(imgPath)) {
                      fs.unlinkSync(imgPath);
                    }
                  }
                });
              }
            });

            hardDeleteResult = await Restaurant.deleteMany({ _id: { $in: idsWithoutBookings } });
          }

          return res.status(200).json({
            success: true,
            message: `${softDeleteResult.modifiedCount} restaurants closed (soft deleted), ${hardDeleteResult.deletedCount} restaurants permanently deleted`,
            details: {
              softDeleted: softDeleteResult.modifiedCount,
              hardDeleted: hardDeleteResult.deletedCount,
              total: ids.length
            }
          });
        } else {
          const restaurantsToDelete = await Restaurant.find({ _id: { $in: ids } });
          restaurantsToDelete.forEach(restaurant => {
            if (restaurant.image && restaurant.image !== '/uploads/restaurants/default-restaurant.jpg') {
              const imagePath = path.join(__dirname, '..', restaurant.image);
              if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
              }
            }
            if (restaurant.gallery && restaurant.gallery.length > 0) {
              restaurant.gallery.forEach(img => {
                if (img.url && img.url !== '/uploads/restaurants/default-restaurant.jpg') {
                  const imgPath = path.join(__dirname, '..', img.url);
                  if (fs.existsSync(imgPath)) {
                    fs.unlinkSync(imgPath);
                  }
                }
              });
            }
          });

          const deleteResult = await Restaurant.deleteMany({ _id: { $in: ids } });

          return res.status(200).json({
            success: true,
            message: `${deleteResult.deletedCount} restaurants deleted successfully`
          });
        }

      case 'commission':
        if (!data?.commissionRate) {
          return res.status(400).json({
            success: false,
            message: 'Commission rate is required'
          });
        }
        const restaurants = await Restaurant.find({ _id: { $in: ids } });
        for (const restaurant of restaurants) {
          restaurant.commission = restaurant.revenue * (data.commissionRate / 100);
          restaurant.updatedBy = req.user._id;
          await restaurant.save();
        }
        
        return res.status(200).json({
          success: true,
          message: `Commission updated for ${restaurants.length} restaurants`
        });

      default:
        updateData = { ...updateData, ...data };
    }

    const result = await Restaurant.updateMany(
      { _id: { $in: ids } },
      { $set: updateData },
      { runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: `${result.modifiedCount} restaurants updated successfully`,
      details: {
        matched: result.matchedCount,
        modified: result.modifiedCount,
        action
      }
    });

  } catch (error) {
    console.error('Bulk update error:', error);
    res.status(500).json({
      success: false,
      message: 'Error in bulk update',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const uploadRestaurantImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image'
      });
    }

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      return res.status(400).json({
        success: false,
        message: 'Invalid file type. Only JPG, PNG, GIF and WEBP are allowed'
      });
    }

    const maxSize = 5 * 1024 * 1024;
    if (req.file.size > maxSize) {
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum size is 5MB'
      });
    }

    const imageUrl = `/uploads/restaurants/${req.file.filename}`;
    const { restaurantId, isPrimary, caption } = req.body;

    if (restaurantId && mongoose.Types.ObjectId.isValid(restaurantId)) {
      const restaurant = await Restaurant.findById(restaurantId);
      
      if (restaurant) {
        const newImage = {
          url: imageUrl,
          caption: caption || '',
          isPrimary: isPrimary === 'true',
          uploadedAt: new Date(),
          uploadedBy: req.user._id
        };

        if (!restaurant.gallery) {
          restaurant.gallery = [];
        }

        if (isPrimary === 'true') {
          restaurant.gallery.forEach(img => img.isPrimary = false);
          restaurant.image = imageUrl;
        }

        if (restaurant.gallery.length === 0) {
          newImage.isPrimary = true;
          restaurant.image = imageUrl;
        }

        restaurant.gallery.push(newImage);
        restaurant.updatedBy = req.user._id;
        await restaurant.save();
      }
    }

    res.status(200).json({
      success: true,
      message: 'Image uploaded successfully',
      data: {
        imageUrl,
        filename: req.file.filename,
        size: req.file.size,
        mimetype: req.file.mimetype
      }
    });

  } catch (error) {
    console.error('Upload image error:', error);
    
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({
      success: false,
      message: 'Error uploading image',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const uploadRestaurantGallery = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please upload at least one image'
      });
    }

    const restaurant = await Restaurant.findById(id);
    if (!restaurant) {
      req.files.forEach(file => {
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
      
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const { captions, setPrimary } = req.body;
    const uploadedImages = [];
    const isFirstImage = !restaurant.gallery || restaurant.gallery.length === 0;

    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const imageUrl = `/uploads/restaurants/${file.filename}`;
      const caption = captions && captions[i] ? captions[i] : '';

      let isPrimary = false;
      if (setPrimary === 'first' && i === 0) {
        isPrimary = true;
      } else if (setPrimary === 'last' && i === req.files.length - 1) {
        isPrimary = true;
      } else if (setPrimary === 'all') {
        isPrimary = true;
      } else if (isFirstImage && i === 0) {
        isPrimary = true;
      }

      const newImage = {
        url: imageUrl,
        caption,
        isPrimary,
        uploadedAt: new Date(),
        uploadedBy: req.user._id
      };

      uploadedImages.push(newImage);
    }

    if (!restaurant.gallery) {
      restaurant.gallery = [];
    }

    if (uploadedImages.some(img => img.isPrimary)) {
      restaurant.gallery.forEach(img => img.isPrimary = false);
      
      const primaryImage = uploadedImages.find(img => img.isPrimary);
      if (primaryImage) {
        restaurant.image = primaryImage.url;
      }
    }

    restaurant.gallery.push(...uploadedImages);
    restaurant.updatedBy = req.user._id;
    await restaurant.save();

    res.status(200).json({
      success: true,
      message: `${uploadedImages.length} images uploaded successfully`,
      data: {
        uploadedCount: uploadedImages.length,
        images: uploadedImages,
        restaurant: {
          id: restaurant._id,
          name: restaurant.name,
          image: restaurant.image,
          galleryCount: restaurant.gallery.length
        }
      }
    });

  } catch (error) {
    console.error('Upload gallery error:', error);
    
    if (req.files) {
      req.files.forEach(file => {
        if (file.path && fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error uploading gallery images',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const deleteMainImage = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    const restaurant = await Restaurant.findById(id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    if (!restaurant.image || restaurant.image === '/uploads/restaurants/default-restaurant.jpg') {
      return res.status(400).json({
        success: false,
        message: 'No main image to delete'
      });
    }

    if (restaurant.image && !restaurant.image.startsWith('http')) {
      const imagePath = path.join(__dirname, '..', restaurant.image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    restaurant.image = '/uploads/restaurants/default-restaurant.jpg';

    if (restaurant.gallery && restaurant.gallery.length > 0) {
      restaurant.gallery = restaurant.gallery.filter(img => {
        if (img.isPrimary && img.url === restaurant.image) {
          return false;
        }
        return true;
      });

      if (restaurant.gallery.length > 0) {
        restaurant.gallery[0].isPrimary = true;
        restaurant.image = restaurant.gallery[0].url;
      }
    }

    restaurant.updatedBy = req.user._id;
    await restaurant.save();

    res.status(200).json({
      success: true,
      message: 'Main image deleted successfully',
      data: {
        restaurantId: restaurant._id,
        image: restaurant.image,
        galleryCount: restaurant.gallery?.length || 0
      }
    });

  } catch (error) {
    console.error('Delete main image error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting main image',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const deleteGalleryImage = async (req, res) => {
  try {
    const { id, imageId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(imageId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image ID format'
      });
    }

    const restaurant = await Restaurant.findById(id);
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const imageIndex = restaurant.gallery.findIndex(img => img._id.toString() === imageId);
    if (imageIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Image not found'
      });
    }

    const imageToDelete = restaurant.gallery[imageIndex];

    if (imageToDelete.url && !imageToDelete.url.startsWith('http')) {
      const imagePath = path.join(__dirname, '..', imageToDelete.url);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    const wasPrimary = imageToDelete.isPrimary;

    restaurant.gallery.splice(imageIndex, 1);

    if (wasPrimary) {
      if (restaurant.gallery.length > 0) {
        restaurant.gallery[0].isPrimary = true;
        restaurant.image = restaurant.gallery[0].url;
      } else {
        restaurant.image = '/uploads/restaurants/default-restaurant.jpg';
      }
    }

    restaurant.updatedBy = req.user._id;
    await restaurant.save();

    res.status(200).json({
      success: true,
      message: 'Image deleted successfully',
      data: {
        restaurantId: restaurant._id,
        imageId,
        galleryCount: restaurant.gallery.length,
        primaryImage: restaurant.image
      }
    });

  } catch (error) {
    console.error('Delete gallery image error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting image',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const setPrimaryImage = async (req, res) => {
  try {
    const { id, imageId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(imageId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image ID format'
      });
    }

    const restaurant = await Restaurant.findById(id);
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const imageToSet = restaurant.gallery.find(img => img._id.toString() === imageId);
    if (!imageToSet) {
      return res.status(404).json({
        success: false,
        message: 'Image not found'
      });
    }

    restaurant.gallery.forEach(img => img.isPrimary = false);
    imageToSet.isPrimary = true;
    restaurant.image = imageToSet.url;
    restaurant.updatedBy = req.user._id;

    await restaurant.save();

    res.status(200).json({
      success: true,
      message: 'Primary image updated successfully',
      data: {
        restaurantId: restaurant._id,
        imageId,
        primaryImage: restaurant.image
      }
    });

  } catch (error) {
    console.error('Set primary image error:', error);
    res.status(500).json({
      success: false,
      message: 'Error setting primary image',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const updateImageCaption = async (req, res) => {
  try {
    const { id, imageId } = req.params;
    const { caption } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(imageId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image ID format'
      });
    }

    const restaurant = await Restaurant.findById(id);
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const image = restaurant.gallery.find(img => img._id.toString() === imageId);
    if (!image) {
      return res.status(404).json({
        success: false,
        message: 'Image not found'
      });
    }

    image.caption = caption || '';
    restaurant.updatedBy = req.user._id;

    await restaurant.save();

    res.status(200).json({
      success: true,
      message: 'Image caption updated successfully',
      data: {
        restaurantId: restaurant._id,
        imageId,
        caption: image.caption
      }
    });

  } catch (error) {
    console.error('Update image caption error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating image caption',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const exportRestaurants = async (req, res) => {
  try {
    const { format = 'json' } = req.query;

    const restaurants = await Restaurant.find({ deletedAt: null })
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .select('-password -refreshToken -passwordResetToken -passwordResetExpires')
      .lean();

    if (format === 'csv') {
      const headers = [
        'ID', 'Name', 'Location', 'City', 'Category', 'Status', 
        'Rating', 'Reviews Count', 'Total Ratings', 'Owner', 'Email', 
        'Phone', 'Total Bookings', 'Revenue', 'Commission', 
        'Tables', 'Opening Hours', 'Gallery Count', 'Created At', 'Updated At',
        'Prepayment Enabled', 'Prepayment Amount'
      ];

      const csvRows = [];
      csvRows.push(headers.join(','));

      for (const restaurant of restaurants) {
        const row = [
          restaurant._id,
          `"${restaurant.name}"`,
          `"${restaurant.location}"`,
          `"${restaurant.city}"`,
          `"${restaurant.category}"`,
          restaurant.status,
          restaurant.rating,
          restaurant.reviewsCount || 0,
          restaurant.totalRatings || 0,
          `"${restaurant.owner}"`,
          restaurant.email,
          `"${restaurant.phone}"`,
          restaurant.totalBookings,
          restaurant.revenue,
          restaurant.commission,
          restaurant.tables,
          `"${restaurant.openingHours}"`,
          restaurant.gallery?.length || 0,
          restaurant.createdAt,
          restaurant.updatedAt,
          restaurant.prepayment?.enabled ? 'Yes' : 'No',
          restaurant.prepayment?.amount || 0
        ];
        csvRows.push(row.join(','));
      }

      const csvContent = csvRows.join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=restaurants.csv');
      
      return res.send(csvContent);
    }

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=restaurants.json');
    
    res.status(200).json({
      success: true,
      count: restaurants.length,
      data: restaurants
    });

  } catch (error) {
    console.error('Export restaurants error:', error);
    res.status(500).json({
      success: false,
      message: 'Error exporting restaurants',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const changeRestaurantPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword, confirmPassword, securityCode } = req.body;

    console.log('📝 [changeRestaurantPassword] Starting password change process...');
    console.log('📝 Restaurant ID:', id);
    console.log('📝 New password length:', newPassword?.length);
    console.log('📝 Security code provided:', !!securityCode);

    if (!id) {
      console.log('❌ Restaurant ID is required');
      return res.status(400).json({
        success: false,
        message: 'Restaurant ID is required'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.log('❌ Invalid restaurant ID format:', id);
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    if (!newPassword || !confirmPassword) {
      console.log('❌ New password or confirm password missing');
      return res.status(400).json({
        success: false,
        message: 'New password and confirm password are required'
      });
    }

    if (newPassword.length < 6) {
      console.log('❌ Password too short:', newPassword.length);
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }

    if (newPassword !== confirmPassword) {
      console.log('❌ Passwords do not match');
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match'
      });
    }

    const expectedCode = process.env.MASTER_SECURITY_CODE;
    console.log('🔐 Expected security code exists:', !!expectedCode);
    
    if (!securityCode) {
      console.log('❌ Security code not provided');
      return res.status(400).json({
        success: false,
        message: 'Master security code is required to change restaurant password',
        requiresVerification: true
      });
    }

    if (securityCode !== expectedCode) {
      console.log('❌ Invalid security code provided');
      return res.status(403).json({
        success: false,
        message: 'Invalid security code. Password change not allowed.'
      });
    }

    console.log('🔐 Security code verified successfully');

    const restaurant = await Restaurant.findById(id).select('+password');
    
    if (!restaurant || restaurant.deletedAt) {
      console.log('❌ Restaurant not found or deleted:', id);
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    console.log('✅ Restaurant found:', {
      id: restaurant._id,
      name: restaurant.name,
      email: restaurant.email,
      hasPassword: !!restaurant.password
    });

    const isSame = await bcrypt.compare(newPassword, restaurant.password);
    if (isSame) {
      console.log('⚠️ New password is same as old password');
      return res.status(400).json({
        success: false,
        message: 'New password must be different from current password'
      });
    }

    console.log('✅ Password is different from old password');

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    
    console.log('🔐 Generated new password hash:', hashedPassword.substring(0, 30) + '...');

    restaurant.password = hashedPassword;
    restaurant.passwordChangedAt = new Date();
    restaurant.refreshToken = undefined;
    
    await restaurant.save();
    
    console.log('✅ Password saved successfully for restaurant:', restaurant.name);

    const verifyRestaurant = await Restaurant.findById(id).select('+password');
    console.log('🔐 Verifying saved password...');
    const verifyMatch = await bcrypt.compare(newPassword, verifyRestaurant.password);
    console.log('🔐 Password verification result:', verifyMatch ? '✅ SUCCESS' : '❌ FAILED');

    try {
      const Admin = mongoose.model('Admin');
      if (req.user && req.user._id) {
        const admin = await Admin.findById(req.user._id);
        if (admin && admin.logActivity) {
          await admin.logActivity(
            `Changed password for restaurant: ${restaurant.name} (${restaurant.email})`,
            req.ip,
            req.headers['user-agent'],
            { restaurantId: restaurant._id, restaurantName: restaurant.name }
          );
          console.log('✅ Activity logged successfully');
        }
      }
    } catch (logError) {
      console.warn('⚠️ Could not log activity:', logError.message);
    }

    res.status(200).json({
      success: true,
      message: `Password for ${restaurant.name} has been changed successfully. The restaurant owner will need to login with the new password.`
    });

  } catch (error) {
    console.error('❌ Change restaurant password error:', error);
    res.status(500).json({
      success: false,
      message: 'Error changing restaurant password',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const resetRestaurantPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { securityCode } = req.body;

    console.log('📝 [resetRestaurantPassword] Starting password reset process...');
    console.log('📝 Restaurant ID:', id);

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Restaurant ID is required'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    const expectedCode = process.env.MASTER_SECURITY_CODE;
    if (!securityCode) {
      return res.status(400).json({
        success: false,
        message: 'Master security code is required to reset restaurant password',
        requiresVerification: true
      });
    }

    if (securityCode !== expectedCode) {
      return res.status(403).json({
        success: false,
        message: 'Invalid security code. Password reset not allowed.'
      });
    }

    const restaurant = await Restaurant.findById(id).select('+password');
    
    if (!restaurant || restaurant.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    console.log('✅ Restaurant found for reset:', {
      id: restaurant._id,
      name: restaurant.name,
      email: restaurant.email
    });

    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let randomPassword = '';
    for (let i = 0; i < 12; i++) {
      randomPassword += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    console.log('🔐 Generated random password length:', randomPassword.length);
    
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(randomPassword, salt);
    
    restaurant.password = hashedPassword;
    restaurant.passwordChangedAt = new Date();
    restaurant.refreshToken = undefined;
    restaurant.forcePasswordChange = true;
    
    await restaurant.save();

    console.log('✅ Password reset successfully for restaurant:', restaurant.name);

    try {
      const Admin = mongoose.model('Admin');
      if (req.user && req.user._id) {
        const admin = await Admin.findById(req.user._id);
        if (admin && admin.logActivity) {
          await admin.logActivity(
            `Reset password for restaurant: ${restaurant.name} (${restaurant.email})`,
            req.ip,
            req.headers['user-agent'],
            { restaurantId: restaurant._id, restaurantName: restaurant.name }
          );
          console.log('✅ Activity logged successfully');
        }
      }
    } catch (logError) {
      console.warn('⚠️ Could not log activity:', logError.message);
    }

    res.status(200).json({
      success: true,
      message: `Password for ${restaurant.name} has been reset successfully.`,
      data: {
        newPassword: randomPassword,
        restaurantName: restaurant.name,
        restaurantEmail: restaurant.email
      }
    });

  } catch (error) {
    console.error('❌ Reset restaurant password error:', error);
    res.status(500).json({
      success: false,
      message: 'Error resetting restaurant password',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const updateRestaurantPrepayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { prepayment } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    if (!prepayment) {
      return res.status(400).json({
        success: false,
        message: 'Prepayment data is required'
      });
    }

    if (prepayment.enabled && (!prepayment.amount || prepayment.amount <= 0)) {
      return res.status(400).json({
        success: false,
        message: 'Prepayment amount must be greater than 0 when enabled'
      });
    }

    if (prepayment.amount > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Prepayment amount cannot exceed $1000'
      });
    }

    const restaurant = await Restaurant.findByIdAndUpdate(
      id,
      {
        $set: {
          prepayment: {
            enabled: prepayment.enabled || false,
            amount: prepayment.amount || 0,
            updatedAt: new Date()
          }
        }
      },
      { new: true }
    ).select('prepayment name email');

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Prepayment settings updated successfully',
      data: restaurant.prepayment
    });

  } catch (error) {
    console.error('Update restaurant prepayment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating prepayment settings',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getRestaurantPrepayment = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    const restaurant = await Restaurant.findById(id).select('prepayment name');

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        prepayment: restaurant.prepayment || { enabled: false, amount: 0, updatedAt: null },
        restaurantName: restaurant.name
      }
    });

  } catch (error) {
    console.error('Get restaurant prepayment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching prepayment settings',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};