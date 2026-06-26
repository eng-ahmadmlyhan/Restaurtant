import express from 'express';
import mongoose from 'mongoose';
import Restaurant from '../models/Restaurant.js';
import Review from '../models/Review.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      city,
      cuisine,
      search,
      sortBy = 'rating',
      sortOrder = 'desc',
      featured,
      minRating
    } = req.query;

    const filter = { status: 'active', deletedAt: null };

    if (city && city !== 'all') {
      filter.city = { $regex: city, $options: 'i' };
    }

    if (cuisine && cuisine !== 'all') {
      filter.cuisine = { $in: [new RegExp(cuisine, 'i')] };
    }

    if (minRating) {
      filter.rating = { $gte: parseFloat(minRating) };
    }

    if (featured === 'true') {
      filter.rating = { $gte: 4.5 };
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { cuisine: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const restaurants = await Restaurant.find(filter)
      .select('-createdBy -updatedBy -__v -password -refreshToken -passwordResetToken -passwordResetExpires -loginAttempts -lockUntil -reviews')
      .sort(sort)
      .skip(skip)
      .limit(limitNum)
      .lean();

    const total = await Restaurant.countDocuments(filter);

    const cities = await Restaurant.distinct('city', { status: 'active', deletedAt: null });
    
    const cuisineAggregation = await Restaurant.aggregate([
      { $match: { status: 'active', deletedAt: null } },
      { $unwind: '$cuisine' },
      { $group: { _id: '$cuisine', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    const cuisineCounts = {};
    cuisineAggregation.forEach(item => {
      cuisineCounts[item._id.toLowerCase()] = item.count;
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
        cuisines: Object.keys(cuisineCounts)
      },
      cuisineCounts
    });

  } catch (error) {
    console.error('Error fetching public restaurants:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching restaurants',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.get('/:id/map', async (req, res) => {
  try {
    const { id } = req.params;

    console.log(`📌 Fetching map for restaurant ID: ${id}`);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    const restaurant = await Restaurant.findById(id).select('mapImage name status deletedAt');

    if (!restaurant || restaurant.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    if (restaurant.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'This restaurant is not currently available'
      });
    }

    let fullImageUrl = null;
    if (restaurant.mapImage) {
      if (restaurant.mapImage.startsWith('http')) {
        fullImageUrl = restaurant.mapImage;
      } else {
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        fullImageUrl = `${baseUrl}${restaurant.mapImage}`;
      }
    }

    console.log(`✅ Map image found: ${fullImageUrl ? 'Yes' : 'No'}`);

    res.status(200).json({
      success: true,
      data: {
        mapImage: fullImageUrl,
        restaurantName: restaurant.name,
        hasMap: !!fullImageUrl
      }
    });

  } catch (error) {
    console.error('Error fetching public restaurant map:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching restaurant map',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.get('/:id/working-hours', async (req, res) => {
  try {
    const { id } = req.params;

    console.log(`📌 Fetching working hours for restaurant ID: ${id}`);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    const restaurant = await Restaurant.findById(id).select('workingHours openingHours name status deletedAt');

    if (!restaurant || restaurant.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    if (restaurant.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'This restaurant is not currently available'
      });
    }

    const defaultDayHours = {
      isOpen: true,
      openTime: '09:00',
      closeTime: '23:00',
      breakStart: null,
      breakEnd: null
    };

    const workingHours = restaurant.workingHours || {};
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    
    days.forEach(day => {
      if (!workingHours[day]) {
        workingHours[day] = { ...defaultDayHours };
      }
    });

    const dayNames = {
      monday: 'Monday',
      tuesday: 'Tuesday',
      wednesday: 'Wednesday',
      thursday: 'Thursday',
      friday: 'Friday',
      saturday: 'Saturday',
      sunday: 'Sunday'
    };

    const formattedHours = {};
    const simpleHours = [];

    for (const day of days) {
      const dayData = workingHours[day];
      const dayName = dayNames[day];
      
      if (dayData.isOpen) {
        let hoursText = `${dayData.openTime} - ${dayData.closeTime}`;
        if (dayData.breakStart && dayData.breakEnd) {
          hoursText += ` (Break: ${dayData.breakStart} - ${dayData.breakEnd})`;
        }
        formattedHours[dayName] = hoursText;
        simpleHours.push(`${dayName}: ${hoursText}`);
      } else {
        formattedHours[dayName] = 'Closed';
        simpleHours.push(`${dayName}: Closed`);
      }
    }

    const isOpenAt = (date, time) => {
      const dayOfWeek = days[date.getDay() === 0 ? 6 : date.getDay() - 1];
      const dayData = workingHours[dayOfWeek];
      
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

    res.status(200).json({
      success: true,
      data: {
        workingHours: workingHours,
        formattedHours: formattedHours,
        openingHours: restaurant.openingHours || simpleHours.join(' · '),
        restaurantName: restaurant.name,
        status: restaurant.status,
        isOpenNow: isOpenAt(new Date(), new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }))
      }
    });

  } catch (error) {
    console.error('Error fetching restaurant working hours:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching working hours',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const reservedPaths = ['tables', 'auth', 'profile', 'stats', 'menu', 'bookings', 'favorites', 'reviews', 'map', 'working-hours'];
    
    if (reservedPaths.includes(id)) {
      console.log(`⚠️ Reserved path "${id}" detected in restaurant route - skipping`);
      return next();
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    const restaurant = await Restaurant.findById(id)
      .select('-createdBy -updatedBy -__v -password -refreshToken -passwordResetToken -passwordResetExpires -loginAttempts -lockUntil')
      .lean();

    if (!restaurant || restaurant.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    if (restaurant.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'This restaurant is not currently available'
      });
    }

    const reviewStats = await Review.aggregate([
      { $match: { restaurant: new mongoose.Types.ObjectId(id) } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
          ratings: { $push: '$rating' }
        }
      }
    ]);

    if (reviewStats.length > 0) {
      restaurant.rating = reviewStats[0].averageRating || restaurant.rating;
      restaurant.reviewsCount = reviewStats[0].totalReviews;
      
      const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      reviewStats[0].ratings.forEach(rating => {
        const roundedRating = Math.floor(rating);
        if (roundedRating >= 1 && roundedRating <= 5) {
          distribution[roundedRating]++;
        }
      });
      restaurant.ratingDistribution = distribution;
      restaurant.totalRatings = reviewStats[0].totalReviews;
    } else {
      restaurant.ratingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      restaurant.totalRatings = 0;
    }

    const defaultDayHours = {
      isOpen: true,
      openTime: '09:00',
      closeTime: '23:00',
      breakStart: null,
      breakEnd: null
    };
    
    const workingHours = restaurant.workingHours || {};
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
    
    days.forEach(day => {
      if (!workingHours[day]) {
        workingHours[day] = { ...defaultDayHours };
      }
    });
    
    restaurant.workingHours = workingHours;

    res.status(200).json({
      success: true,
      data: restaurant
    });

  } catch (error) {
    console.error('Error fetching restaurant:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching restaurant',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

export default router;