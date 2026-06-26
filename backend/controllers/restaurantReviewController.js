import Review from '../models/Review.js';
import Restaurant from '../models/Restaurant.js';
import mongoose from 'mongoose';

export const getRestaurantReviews = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const filter = { restaurant: req.restaurantId };
    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      filter.status = status;
    }

    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const reviews = await Review.find(filter)
      .populate('user', 'name email avatar')
      .sort(sort)
      .skip(skip)
      .limit(limitNum);

    const total = await Review.countDocuments(filter);

    const stats = await Review.getRestaurantStats(req.restaurantId);
    const pendingCount = await Review.countDocuments({ 
      restaurant: req.restaurantId, 
      status: 'pending' 
    });

    res.status(200).json({
      success: true,
      data: reviews,
      stats: {
        ...stats,
        pendingReviews: pendingCount
      },
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1
      }
    });

  } catch (error) {
    console.error('Error fetching restaurant reviews:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching reviews',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getPendingReviews = async (req, res) => {
  try {
    const pendingReviews = await Review.find({
      restaurant: req.restaurantId,
      status: 'pending'
    })
    .populate('user', 'name email avatar')
    .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: pendingReviews.length,
      data: pendingReviews
    });

  } catch (error) {
    console.error('Error fetching pending reviews:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching pending reviews',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const approveReview = async (req, res) => {
  try {
    const { reviewId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid review ID format'
      });
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    if (review.restaurant.toString() !== req.restaurantId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to approve this review'
      });
    }

    review.status = 'approved';
    review.updatedBy = req.restaurantId;
    await review.save();

    await updateRestaurantRating(review.restaurant);

    res.status(200).json({
      success: true,
      message: 'Review approved successfully',
      data: review
    });

  } catch (error) {
    console.error('Error approving review:', error);
    res.status(500).json({
      success: false,
      message: 'Error approving review',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const rejectReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { reason } = req.body;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid review ID format'
      });
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    if (review.restaurant.toString() !== req.restaurantId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to reject this review'
      });
    }

    review.status = 'rejected';
    review.updatedBy = req.restaurantId;
    if (reason) {
      review.rejectionReason = reason;
    }
    await review.save();

    res.status(200).json({
      success: true,
      message: 'Review rejected successfully',
      data: review
    });

  } catch (error) {
    console.error('Error rejecting review:', error);
    res.status(500).json({
      success: false,
      message: 'Error rejecting review',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const replyToReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { reply } = req.body;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid review ID format'
      });
    }

    if (!reply || !reply.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Reply text is required'
      });
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    if (review.restaurant.toString() !== req.restaurantId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to reply to this review'
      });
    }

    review.reply = {
      text: reply,
      date: new Date(),
      repliedBy: req.restaurantId
    };
    await review.save();

    res.status(200).json({
      success: true,
      message: 'Reply added successfully',
      data: review
    });

  } catch (error) {
    console.error('Error replying to review:', error);
    res.status(500).json({
      success: false,
      message: 'Error replying to review',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getReviewStats = async (req, res) => {
  try {
    const stats = await Review.getRestaurantStats(req.restaurantId);
    
    const pendingCount = await Review.countDocuments({
      restaurant: req.restaurantId,
      status: 'pending'
    });

    const monthlyStats = await Review.aggregate([
      {
        $match: {
          restaurant: req.restaurantId,
          status: 'approved',
          createdAt: { $gte: new Date(new Date().setDate(new Date().getDate() - 30)) }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
          averageRating: { $avg: '$rating' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json({
      success: true,
      data: {
        ...stats,
        pendingReviews: pendingCount,
        monthlyTrend: monthlyStats
      }
    });

  } catch (error) {
    console.error('Error fetching review stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching review statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

async function updateRestaurantRating(restaurantId) {
  try {
    const stats = await Review.getRestaurantStats(restaurantId);
    
    await Restaurant.findByIdAndUpdate(restaurantId, {
      rating: stats.averageRating,
      reviewsCount: stats.totalReviews,
      totalRatings: stats.totalReviews,
      ratingBreakdown: stats.ratingDistribution
    });
  } catch (error) {
    console.error('Error updating restaurant rating:', error);
  }
}