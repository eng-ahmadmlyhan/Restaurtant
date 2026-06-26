import express from 'express';
import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Restaurant from '../models/Restaurant.js';
import { protect } from '../middleware/userAuthMiddleware.js';

const router = express.Router();

router.get('/restaurant/:restaurantId', async (req, res) => {
  try {
    const { restaurantId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const reviews = await Review.find({ restaurant: restaurantId })
      .populate('user', 'name email avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

    const total = await Review.countDocuments({ restaurant: restaurantId });

    const stats = await Review.getRestaurantStats(restaurantId);

    res.status(200).json({
      success: true,
      data: reviews,
      stats,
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
    console.error('Error fetching reviews:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching reviews',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.get('/user/restaurant/:restaurantId', protect, async (req, res) => {
  try {
    const { restaurantId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    const existingReview = await Review.findOne({
      restaurant: restaurantId,
      user: req.user._id
    }).select('_id rating comment');

    res.status(200).json({
      success: true,
      exists: !!existingReview,
      review: existingReview || null
    });

  } catch (error) {
    console.error('Error checking user review:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking review status',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const { restaurantId, rating, comment, images } = req.body;

    console.log('📝 Creating review:', { restaurantId, rating, comment, userId: req.user._id });

    if (!restaurantId || !rating || !comment) {
      return res.status(400).json({
        success: false,
        message: 'Restaurant ID, rating, and comment are required'
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    if (comment.length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Comment must be at least 5 characters'
      });
    }

    if (comment.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Comment cannot exceed 500 characters'
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    if (restaurant.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Cannot review an inactive restaurant'
      });
    }

    const existingReview = await Review.findOne({
      restaurant: restaurantId,
      user: req.user._id
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this restaurant',
        exists: true,
        reviewId: existingReview._id
      });
    }

    const review = await Review.create({
      restaurant: restaurantId,
      user: req.user._id,
      userName: req.user.name || req.user.username || 'Anonymous User',
      userAvatar: req.user.avatar,
      rating,
      comment,
      images: images || [],
      createdBy: req.user._id,
      visitDate: new Date()
    });

    await review.populate('user', 'name email avatar');

    await updateRestaurantRating(restaurantId);

    console.log('✅ Review created successfully and visible immediately:', review._id);

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully! It is now visible.',
      data: review
    });

  } catch (error) {
    console.error('❌ Error creating review:', error);
    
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
      message: 'Error creating review',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.put('/:reviewId', protect, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { rating, comment, images } = req.body;

    console.log('📝 Updating review:', { reviewId, rating, comment, userId: req.user._id });

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid review ID format'
      });
    }

    if (rating !== undefined && (rating < 1 || rating > 5)) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    if (comment !== undefined) {
      if (comment.length < 5) {
        return res.status(400).json({
          success: false,
          message: 'Comment must be at least 5 characters'
        });
      }

      if (comment.length > 500) {
        return res.status(400).json({
          success: false,
          message: 'Comment cannot exceed 500 characters'
        });
      }
    }

    const review = await Review.findById(reviewId);
    
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this review'
      });
    }

    if (rating !== undefined) review.rating = rating;
    if (comment !== undefined) review.comment = comment;
    if (images !== undefined) review.images = images;
    
    review.updatedBy = req.user._id;
    
    await review.save();
    
    await review.populate('user', 'name email avatar');

    await updateRestaurantRating(review.restaurant);

    console.log('✅ Review updated successfully and visible immediately:', review._id);

    res.status(200).json({
      success: true,
      message: 'Review updated successfully! Changes are now visible.',
      data: review
    });

  } catch (error) {
    console.error('❌ Error updating review:', error);
    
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
      message: 'Error updating review',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.delete('/:reviewId', protect, async (req, res) => {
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

    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this review'
      });
    }

    const restaurantId = review.restaurant;
    await review.deleteOne();

    await updateRestaurantRating(restaurantId);

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting review',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.post('/:reviewId/like', protect, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { liked } = req.body;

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

    if (liked) {
      await review.addLike(req.user._id);
    } else {
      await review.removeLike(req.user._id);
    }

    res.status(200).json({
      success: true,
      message: liked ? 'Review liked' : 'Like removed',
      data: {
        likes: review.likes,
        likedBy: review.likedBy
      }
    });

  } catch (error) {
    console.error('Error liking review:', error);
    res.status(500).json({
      success: false,
      message: 'Error liking review',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.post('/:reviewId/dislike', protect, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { disliked } = req.body;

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

    if (disliked) {
      await review.addDislike(req.user._id);
    } else {
      await review.removeDislike(req.user._id);
    }

    res.status(200).json({
      success: true,
      message: disliked ? 'Review disliked' : 'Dislike removed',
      data: {
        dislikes: review.dislikes,
        dislikedBy: review.dislikedBy
      }
    });

  } catch (error) {
    console.error('Error disliking review:', error);
    res.status(500).json({
      success: false,
      message: 'Error disliking review',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.post('/:reviewId/report', protect, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { reason } = req.body;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid review ID format'
      });
    }

    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a reason for reporting'
      });
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    await review.addReport(req.user._id, reason);

    res.status(200).json({
      success: true,
      message: 'Review reported successfully'
    });

  } catch (error) {
    console.error('Error reporting review:', error);
    res.status(500).json({
      success: false,
      message: 'Error reporting review',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.get('/restaurant/:restaurantId/stats', async (req, res) => {
  try {
    const { restaurantId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid restaurant ID format'
      });
    }

    const stats = await Review.getRestaurantStats(restaurantId);

    res.status(200).json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Error fetching review stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching review statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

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

export default router;