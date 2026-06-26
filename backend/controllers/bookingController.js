import Booking from '../models/Booking.js';
import Restaurant from '../models/Restaurant.js';
import MenuItem from '../models/MenuItem.js';
import Table from '../models/Table.js';
import User from '../models/User.js';
import mongoose from 'mongoose';

const generateBookingNumber = () => {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  const timestamp = Date.now().toString().slice(-4);
  
  return `BK-${year}${month}${day}-${random}${timestamp}`;
};

const calculateTotals = (subtotal, discount = 0) => {
  const tax = subtotal * 0.15;
  const serviceCharge = subtotal * 0.05;
  const total = subtotal + tax + serviceCharge - discount;
  
  return {
    subtotal,
    tax,
    serviceCharge,
    discount,
    total
  };
};

export const createBooking = async (req, res) => {
  try {
    const {
      restaurantId,
      date,
      time,
      guests,
      tableType,
      specialRequests,
      occasion,
      paymentMethod,
      preOrders,
      tableId,
      foodTotal,
      grandTotal,
      prepayment,
      receipt,
      paymentDetails,
      manualPayment,
      customerInfo
    } = req.body;

    console.log('📝 [BACKEND] Creating booking with data:', {
      restaurantId,
      date,
      time,
      guests,
      foodTotal: foodTotal || 0,
      grandTotal: grandTotal || 0,
      paymentMethod,
      prepayment: prepayment || null,
      userId: req.user?._id
    });

    if (!req.user || !req.user._id) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const bookingDate = new Date(date);
    bookingDate.setHours(0, 0, 0, 0);
    
    let tableNumber = null;
    let selectedTable = null;
    
    if (tableId) {
      selectedTable = await Table.findOne({
        _id: tableId,
        restaurantId,
        isActive: true
      });

      if (!selectedTable) {
        return res.status(404).json({
          success: false,
          message: 'Selected table not found'
        });
      }

      if (selectedTable.status !== 'available') {
        return res.status(400).json({
          success: false,
          message: `Table ${selectedTable.number} is currently ${selectedTable.status}. Please select another table.`
        });
      }

      tableNumber = selectedTable.number;

      const existingBooking = await Booking.findOne({
        restaurant: restaurantId,
        date: {
          $gte: bookingDate,
          $lt: new Date(bookingDate.getTime() + 24 * 60 * 60 * 1000)
        },
        time: time,
        tableNumber: selectedTable.number,
        status: { $in: ['pending', 'confirmed', 'prepaid'] }
      });

      if (existingBooking) {
        return res.status(400).json({
          success: false,
          message: 'Selected table is not available for this time slot'
        });
      }
    }

    let subtotal = foodTotal || 0;
    let preOrdersData = [];
    
    if (preOrders && preOrders.length > 0) {
      const itemIds = preOrders.map(item => item.menuItemId || item.itemId);
      const menuItems = await MenuItem.find({ 
        _id: { $in: itemIds },
        restaurantId
      });

      preOrdersData = preOrders.map(order => {
        const itemId = order.menuItemId || order.itemId;
        const menuItem = menuItems.find(item => item._id.toString() === itemId);
        if (!menuItem) return null;
        
        const total = menuItem.price * order.quantity;
        
        return {
          item: menuItem._id,
          name: menuItem.title || menuItem.name,
          quantity: order.quantity,
          price: menuItem.price,
          total
        };
      }).filter(Boolean);
      
      if (!foodTotal) {
        subtotal = preOrdersData.reduce((sum, item) => sum + item.total, 0);
      }
    }

    const totals = calculateTotals(subtotal, 0);
    
    let paymentStatus = 'pending';
    let paidAmount = 0;
    let remainingBalance = subtotal;
    let transactionId = null;
    
    if (paymentMethod === 'paypal' && prepayment?.processed) {
      paymentStatus = 'prepaid';
      paidAmount = prepayment.amount || 0;
      remainingBalance = Math.max(0, subtotal - paidAmount);
      transactionId = prepayment.transactionId || paymentDetails?.transactionId;
    } else if (paymentMethod === 'card' && prepayment?.processed) {
      paymentStatus = 'prepaid';
      paidAmount = prepayment.amount || 0;
      remainingBalance = Math.max(0, subtotal - paidAmount);
      transactionId = prepayment.transactionId || paymentDetails?.transactionId;
    } else if (paymentMethod === 'manual' && manualPayment) {
      paymentStatus = 'pending_verification';
      paidAmount = manualPayment.amount || 0;
      remainingBalance = Math.max(0, subtotal - paidAmount);
      transactionId = manualPayment.receiptNumber;
    } else if (paymentMethod === 'cash') {
      paymentStatus = 'pending';
      paidAmount = 0;
      remainingBalance = subtotal;
    }

    const bookingNumber = generateBookingNumber();
    const bookingStatus = 'pending';

    const booking = await Booking.create({
      bookingNumber,
      user: req.user._id,
      restaurant: restaurantId,
      restaurantName: restaurant.name,
      date: bookingDate,
      time,
      guests: parseInt(guests),
      tableType: tableType || 'regular',
      tableNumber,
      tableId: tableId || null,
      specialRequests: specialRequests || '',
      occasion: occasion || 'none',
      preOrders: preOrdersData,
      totals,
      payment: {
        method: paymentMethod,
        status: paymentStatus,
        amount: paidAmount,
        remainingDue: remainingBalance,
        currency: 'USD',
        transactionId: transactionId,
        paidAt: paymentStatus === 'prepaid' ? new Date() : null,
        paypalDetails: paymentMethod === 'paypal' && paymentDetails ? {
          orderId: paymentDetails.orderId,
          payerEmail: paymentDetails.payerEmail,
          payerName: paymentDetails.payerName,
          payerPhone: paymentDetails.payerPhone,
          notes: paymentDetails.notes,
          transactionId: paymentDetails.transactionId || transactionId,
          status: paymentDetails.status || 'COMPLETED',
          processedAt: new Date()
        } : null,
        cardDetails: paymentMethod === 'card' && paymentDetails ? {
          last4: paymentDetails.cardLast4,
          brand: paymentDetails.cardBrand,
          cardholderName: paymentDetails.cardholderName,
          expiryDate: paymentDetails.expiryDate,
          transactionId: paymentDetails.transactionId
        } : null
      },
      customerInfo: customerInfo || {
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone
      },
      source: 'web',
      status: bookingStatus,
      foodTotal: subtotal,
      grandTotal: totals.total,
      remainingBalance: remainingBalance,
      prepaymentInfo: prepayment ? {
        required: prepayment.required || false,
        amount: prepayment.amount || 0,
        processed: prepayment.processed || false,
        transactionId: prepayment.transactionId || null,
        processedAt: prepayment.processed ? new Date() : null,
        paymentMethod: paymentMethod
      } : null,
      metadata: {
        receipt: receipt || null,
        paymentDetails: paymentDetails || null,
        manualPaymentDetails: manualPayment || null,
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip,
        grandTotal: grandTotal || totals.total
      }
    });

    await User.findByIdAndUpdate(req.user._id, {
      $push: { bookings: booking._id }
    });

    console.log('✅ Booking created successfully with status: pending', booking._id);

    res.status(201).json({
      success: true,
      message: 'Booking created successfully. Waiting for restaurant confirmation.',
      data: {
        ...booking.toObject(),
        paymentSummary: {
          foodTotal: subtotal,
          tax: totals.tax,
          serviceCharge: totals.serviceCharge,
          total: totals.total,
          paidNow: paidAmount,
          remainingDue: remainingBalance,
          prepaidAmount: paidAmount,
          currency: 'USD'
        }
      }
    });

  } catch (error) {
    console.error('❌ Create booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating booking',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getMyBookings = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    
    const filter = { user: req.user._id };
    
    if (status && status !== 'all') {
      filter.status = status;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const bookings = await Booking.find(filter)
      .populate('restaurant', 'name image cuisine address')
      .sort({ date: -1, time: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await Booking.countDocuments(filter);

    const stats = await Booking.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: bookings,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      },
      stats: stats.reduce((acc, curr) => {
        acc[curr._id] = curr.count;
        return acc;
      }, {})
    });

  } catch (error) {
    console.error('Get my bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching bookings'
    });
  }
};

export const getBookingById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID'
      });
    }

    const booking = await Booking.findOne({
      _id: id,
      user: req.user._id
    })
    .populate('restaurant', 'name image cuisine address phone email')
    .populate('preOrders.item', 'title image')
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
    console.error('Get booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching booking'
    });
  }
};

export const updateBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { date, time, guests, specialRequests, occasion } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID'
      });
    }

    const booking = await Booking.findOne({
      _id: id,
      user: req.user._id
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (booking.status === 'confirmed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot update confirmed booking. Please contact the restaurant.'
      });
    }

    if (booking.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot update completed booking'
      });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot update cancelled booking'
      });
    }

    const bookingDate = new Date(booking.date);
    const today = new Date();
    if (bookingDate < today) {
      return res.status(400).json({
        success: false,
        message: 'Cannot update past bookings'
      });
    }

    const newDate = new Date(date);
    if (newDate < today) {
      return res.status(400).json({
        success: false,
        message: 'Cannot book in the past'
      });
    }

    if (booking.tableNumber && (date !== booking.date.toISOString().split('T')[0] || time !== booking.time)) {
      const bookingDateStart = new Date(date);
      bookingDateStart.setHours(0, 0, 0, 0);
      const bookingDateEnd = new Date(bookingDateStart);
      bookingDateEnd.setDate(bookingDateEnd.getDate() + 1);

      const existingBooking = await Booking.findOne({
        _id: { $ne: id },
        restaurant: booking.restaurant,
        date: {
          $gte: bookingDateStart,
          $lt: bookingDateEnd
        },
        time: time,
        tableNumber: booking.tableNumber,
        status: { $in: ['pending', 'confirmed', 'prepaid'] }
      });

      if (existingBooking) {
        return res.status(400).json({
          success: false,
          message: 'Selected table is not available for the new time slot'
        });
      }
    }

    booking.date = new Date(date);
    booking.time = time;
    booking.guests = guests;
    booking.specialRequests = specialRequests || '';
    booking.occasion = occasion || 'none';
    
    booking.status = 'pending';
    booking.metadata = booking.metadata || {};
    booking.metadata.lastStatusChange = {
      from: booking.status,
      to: 'pending',
      at: new Date(),
      reason: 'User updated booking details'
    };

    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Booking updated successfully. Waiting for restaurant confirmation.',
      data: booking
    });

  } catch (error) {
    console.error('Update booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating booking',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID'
      });
    }

    const booking = await Booking.findOne({
      _id: id,
      user: req.user._id
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    const bookingDate = new Date(booking.date);
    const today = new Date();
    const hoursDiff = (bookingDate - today) / (1000 * 60 * 60);

    if (hoursDiff < 2) {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel booking less than 2 hours before the reservation time'
      });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already cancelled'
      });
    }

    if (booking.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel completed booking'
      });
    }

    booking.status = 'cancelled';
    booking.cancellation = {
      reason: reason || 'Cancelled by user',
      cancelledBy: req.user._id,
      cancelledByModel: 'User',
      cancelledAt: new Date()
    };

    if (booking.payment.status === 'prepaid') {
      booking.payment.status = 'refunded';
      booking.cancellation.refundProcessed = true;
      booking.payment.refundedAt = new Date();
    }

    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: booking
    });

  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error cancelling booking'
    });
  }
};

export const updateBookingPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      paymentMethod, 
      transactionId,
      manualPayment,
      amount,
      paypalDetails
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID'
      });
    }

    const booking = await Booking.findOne({
      _id: id,
      user: req.user._id
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    let paymentStatus = 'pending';
    let paidAmount = amount || 0;
    
    if (paymentMethod === 'cash') {
      paymentStatus = 'pending';
    } else if (paymentMethod === 'manual') {
      paymentStatus = 'pending_verification';
    } else if (paymentMethod === 'card' && transactionId) {
      paymentStatus = 'prepaid';
    } else if (paymentMethod === 'paypal' && transactionId) {
      paymentStatus = 'prepaid';
    } else if (paymentMethod === 'wallet' && transactionId) {
      paymentStatus = 'prepaid';
    }

    await booking.updatePaymentStatus(paymentStatus, {
      method: paymentMethod,
      transactionId,
      manualPayment,
      amount: paidAmount,
      paypalDetails: paypalDetails || null
    });

    booking.remainingBalance = Math.max(0, (booking.foodTotal || 0) - paidAmount);
    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Payment updated successfully',
      data: booking
    });

  } catch (error) {
    console.error('Update payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating payment'
    });
  }
};

export const addBookingReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID'
      });
    }

    const booking = await Booking.findOne({
      _id: id,
      user: req.user._id,
      status: 'completed'
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Completed booking not found'
      });
    }

    if (booking.review && booking.review.submittedAt) {
      return res.status(400).json({
        success: false,
        message: 'Review already submitted for this booking'
      });
    }

    booking.review = {
      rating,
      comment,
      submittedAt: new Date()
    };

    await booking.save();

    const RestaurantModel = mongoose.model('Restaurant');
    await RestaurantModel.findByIdAndUpdate(booking.restaurant, {
      $push: { reviews: { 
        user: req.user._id,
        rating,
        comment,
        date: new Date()
      }}
    });

    res.status(200).json({
      success: true,
      message: 'Review added successfully',
      data: booking
    });

  } catch (error) {
    console.error('Add review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding review'
    });
  }
};

export const getAvailableTables = async (req, res) => {
  try {
    const { restaurantId } = req.params;
    const { date, time, guests } = req.query;

    if (!date || !time || !guests) {
      return res.status(400).json({
        success: false,
        message: 'Please provide date, time and guests'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    const bookingDate = new Date(date);
    bookingDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(bookingDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const allTables = await Table.find({ 
      restaurantId,
      isActive: true
    }).lean();

    if (allTables.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          tables: [],
          sections: [],
          totalTables: 0,
          availableTables: 0
        }
      });
    }

    const existingBookings = await Booking.find({
      restaurant: restaurantId,
      date: {
        $gte: bookingDate,
        $lt: nextDay
      },
      time: time,
      status: { $in: ['pending', 'confirmed', 'prepaid'] }
    }).select('tableNumber');

    const bookedTableNumbers = existingBookings.map(b => b.tableNumber).filter(Boolean);

    const availableTables = allTables.filter(table => {
      const hasCapacity = table.capacity >= parseInt(guests);
      const isStatusAvailable = table.status === 'available';
      const isNotBooked = !bookedTableNumbers.includes(table.number);
      return hasCapacity && isStatusAvailable && isNotBooked;
    });

    const tablesBySection = {};
    availableTables.forEach(table => {
      const section = table.section || 'main';
      if (!tablesBySection[section]) {
        tablesBySection[section] = {
          id: section,
          name: getSectionName(section),
          tables: [],
          count: 0
        };
      }
      tablesBySection[section].tables.push({
        id: table._id,
        number: table.number,
        capacity: table.capacity,
        section: table.section,
        shape: table.shape,
        status: table.status,
        features: table.features,
        position: table.position
      });
      tablesBySection[section].count++;
    });

    const sections = Object.values(tablesBySection);

    res.status(200).json({
      success: true,
      data: {
        tables: availableTables,
        sections: sections,
        totalTables: allTables.length,
        availableTables: availableTables.length,
        requestedGuests: parseInt(guests),
        date: date,
        time: time
      }
    });

  } catch (error) {
    console.error('Get available tables error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching available tables',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getTableById = async (req, res) => {
  try {
    const { tableId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(tableId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid table ID format'
      });
    }

    const table = await Table.findById(tableId)
      .populate('restaurantId', 'name location')
      .lean();

    if (!table || !table.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Table not found'
      });
    }

    res.status(200).json({
      success: true,
      data: table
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

export const checkTableAvailability = async (req, res) => {
  try {
    const { tableId, date, time } = req.body;

    if (!tableId || !date || !time) {
      return res.status(400).json({
        success: false,
        message: 'Please provide tableId, date and time'
      });
    }

    const table = await Table.findById(tableId);
    if (!table) {
      return res.status(404).json({
        success: false,
        message: 'Table not found'
      });
    }

    if (table.status !== 'available') {
      return res.status(200).json({
        success: true,
        data: {
          isAvailable: false,
          reason: `Table is currently ${table.status} (manual override)`,
          table: {
            id: table._id,
            number: table.number,
            capacity: table.capacity,
            section: table.section,
            status: table.status
          }
        }
      });
    }

    const bookingDate = new Date(date);
    bookingDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(bookingDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const existingBooking = await Booking.findOne({
      restaurant: table.restaurantId,
      date: {
        $gte: bookingDate,
        $lt: nextDay
      },
      time: time,
      tableNumber: table.number,
      status: { $in: ['pending', 'confirmed', 'prepaid'] }
    });

    const isAvailable = !existingBooking;

    res.status(200).json({
      success: true,
      data: {
        isAvailable,
        reason: isAvailable ? 'Table is available' : 'Table is already booked for this time',
        table: {
          id: table._id,
          number: table.number,
          capacity: table.capacity,
          section: table.section,
          status: table.status
        }
      }
    });

  } catch (error) {
    console.error('Check table availability error:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking table availability',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

function getTableTypeName(type) {
  const names = {
    regular: 'Regular Table',
    vip: 'VIP Table',
    private: 'Private Room',
    terrace: 'Terrace Table',
    outdoor: 'Outdoor Table',
    family: 'Family Table'
  };
  return names[type] || type;
}

function getSectionName(section) {
  const names = {
    main: 'Main Hall',
    vip: 'VIP Area',
    terrace: 'Terrace',
    outdoor: 'Outdoor',
    private: 'Private Rooms',
    bar: 'Bar Area'
  };
  return names[section] || section;
}