import Restaurant from '../models/Restaurant.js';

export const getWorkingHours = async (req, res) => {
  try {
    const restaurantId = req.restaurantId || req.restaurant?._id;
    
    const restaurant = await Restaurant.findById(restaurantId).select('workingHours openingHours name');
    
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: {
        workingHours: restaurant.workingHours || {},
        openingHours: restaurant.openingHours,
        restaurantName: restaurant.name
      }
    });
    
  } catch (error) {
    console.error('Get working hours error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching working hours'
    });
  }
};

export const updateWorkingHours = async (req, res) => {
  try {
    const restaurantId = req.restaurantId || req.restaurant?._id;
    const { workingHours } = req.body;
    
    if (!workingHours) {
      return res.status(400).json({
        success: false,
        message: 'Working hours data is required'
      });
    }
    
    const restaurant = await Restaurant.findById(restaurantId);
    
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }
    
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    
    for (const day of days) {
      if (workingHours[day]) {
        const dayData = workingHours[day];
        
        const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
        
        if (dayData.isOpen) {
          if (dayData.openTime && !timeRegex.test(dayData.openTime)) {
            return res.status(400).json({
              success: false,
              message: `Invalid open time format for ${day}. Use HH:MM format`
            });
          }
          if (dayData.closeTime && !timeRegex.test(dayData.closeTime)) {
            return res.status(400).json({
              success: false,
              message: `Invalid close time format for ${day}. Use HH:MM format`
            });
          }
          if (dayData.breakStart && !timeRegex.test(dayData.breakStart)) {
            return res.status(400).json({
              success: false,
              message: `Invalid break start time format for ${day}. Use HH:MM format`
            });
          }
          if (dayData.breakEnd && !timeRegex.test(dayData.breakEnd)) {
            return res.status(400).json({
              success: false,
              message: `Invalid break end time format for ${day}. Use HH:MM format`
            });
          }
        }
      }
    }
    
    restaurant.workingHours = workingHours;
    
    const formattedHours = restaurant.getFormattedWorkingHours();
    const openingHoursArray = [];
    
    for (const [day, hours] of Object.entries(formattedHours)) {
      openingHoursArray.push(`${day}: ${hours}`);
    }
    restaurant.openingHours = openingHoursArray.join(' · ');
    
    await restaurant.save();
    
    res.status(200).json({
      success: true,
      message: 'Working hours updated successfully',
      data: {
        workingHours: restaurant.workingHours,
        openingHours: restaurant.openingHours
      }
    });
    
  } catch (error) {
    console.error('Update working hours error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating working hours'
    });
  }
};

export const updateDayHours = async (req, res) => {
  try {
    const restaurantId = req.restaurantId || req.restaurant?._id;
    const { day } = req.params;
    const { isOpen, openTime, closeTime, breakStart, breakEnd } = req.body;
    
    const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    
    if (!validDays.includes(day.toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid day. Must be one of: ' + validDays.join(', ')
      });
    }
    
    const restaurant = await Restaurant.findById(restaurantId);
    
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }
    
    if (!restaurant.workingHours) {
      restaurant.workingHours = {};
    }
    
    if (!restaurant.workingHours[day]) {
      restaurant.workingHours[day] = {
        isOpen: true,
        openTime: '09:00',
        closeTime: '23:00',
        breakStart: null,
        breakEnd: null
      };
    }
    
    if (isOpen !== undefined) restaurant.workingHours[day].isOpen = isOpen;
    if (openTime !== undefined) restaurant.workingHours[day].openTime = openTime;
    if (closeTime !== undefined) restaurant.workingHours[day].closeTime = closeTime;
    if (breakStart !== undefined) restaurant.workingHours[day].breakStart = breakStart || null;
    if (breakEnd !== undefined) restaurant.workingHours[day].breakEnd = breakEnd || null;
    
    const formattedHours = restaurant.getFormattedWorkingHours();
    const openingHoursArray = [];
    
    for (const [dayName, hours] of Object.entries(formattedHours)) {
      openingHoursArray.push(`${dayName}: ${hours}`);
    }
    restaurant.openingHours = openingHoursArray.join(' · ');
    
    await restaurant.save();
    
    res.status(200).json({
      success: true,
      message: `${day} working hours updated successfully`,
      data: {
        day,
        hours: restaurant.workingHours[day],
        openingHours: restaurant.openingHours
      }
    });
    
  } catch (error) {
    console.error('Update day hours error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating day hours'
    });
  }
};

export const checkRestaurantOpen = async (req, res) => {
  try {
    const { restaurantId, date, time } = req.body;
    
    if (!restaurantId || !date || !time) {
      return res.status(400).json({
        success: false,
        message: 'Restaurant ID, date, and time are required'
      });
    }
    
    const restaurant = await Restaurant.findById(restaurantId).select('workingHours name status');
    
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }
    
    const bookingDate = new Date(date);
    const isOpen = restaurant.isOpenAt(bookingDate, time);
    
    res.status(200).json({
      success: true,
      data: {
        isOpen,
        restaurantName: restaurant.name,
        message: isOpen ? 'Restaurant is open at this time' : 'Restaurant is closed at this time'
      }
    });
    
  } catch (error) {
    console.error('Check restaurant open error:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking restaurant hours'
    });
  }
};