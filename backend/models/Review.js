import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema({
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: [true, 'Restaurant ID is required'],
    index: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    index: true
  },
  userName: {
    type: String,
    required: [true, 'User name is required'],
    trim: true
  },
  userAvatar: {
    type: String,
    default: null
  },
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: 1,
    max: 5
  },
  comment: {
    type: String,
    required: [true, 'Review comment is required'],
    trim: true,
    minlength: [5, 'Comment must be at least 5 characters'],
    maxlength: [500, 'Comment cannot exceed 500 characters']
  },
  images: [{
    type: String
    // تم إزالة التحقق (validation) للسماح بأي رابط صورة
  }],
  likes: {
    type: Number,
    default: 0
  },
  likedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  dislikes: {
    type: Number,
    default: 0
  },
  dislikedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  reply: {
    text: {
      type: String,
      trim: true,
      maxlength: [300, 'Reply cannot exceed 300 characters']
    },
    date: {
      type: Date
    },
    repliedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant'
    }
  },
  reports: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: {
      type: String,
      required: true
    },
    date: {
      type: Date,
      default: Date.now
    }
  }],
  reportCount: {
    type: Number,
    default: 0
  },
  verified: {
    type: Boolean,
    default: false
  },
  visitDate: {
    type: Date,
    default: Date.now
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  deletedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

reviewSchema.index({ restaurant: 1, createdAt: -1 });
reviewSchema.index({ user: 1, createdAt: -1 });
reviewSchema.index({ rating: -1 });
reviewSchema.index({ likes: -1 });

reviewSchema.virtual('url').get(function() {
  return `/reviews/${this._id}`;
});

reviewSchema.methods.isLikedBy = function(userId) {
  return this.likedBy && this.likedBy.includes(userId);
};

reviewSchema.methods.isDislikedBy = function(userId) {
  return this.dislikedBy && this.dislikedBy.includes(userId);
};

reviewSchema.methods.addLike = async function(userId) {
  if (!this.likedBy.includes(userId)) {
    this.likedBy.push(userId);
    this.likes = this.likedBy.length;
    
    const dislikeIndex = this.dislikedBy.indexOf(userId);
    if (dislikeIndex > -1) {
      this.dislikedBy.splice(dislikeIndex, 1);
      this.dislikes = this.dislikedBy.length;
    }
    
    await this.save();
  }
  return this;
};

reviewSchema.methods.removeLike = async function(userId) {
  const likeIndex = this.likedBy.indexOf(userId);
  if (likeIndex > -1) {
    this.likedBy.splice(likeIndex, 1);
    this.likes = this.likedBy.length;
    await this.save();
  }
  return this;
};

reviewSchema.methods.addDislike = async function(userId) {
  if (!this.dislikedBy.includes(userId)) {
    this.dislikedBy.push(userId);
    this.dislikes = this.dislikedBy.length;
    
    const likeIndex = this.likedBy.indexOf(userId);
    if (likeIndex > -1) {
      this.likedBy.splice(likeIndex, 1);
      this.likes = this.likedBy.length;
    }
    
    await this.save();
  }
  return this;
};

reviewSchema.methods.removeDislike = async function(userId) {
  const dislikeIndex = this.dislikedBy.indexOf(userId);
  if (dislikeIndex > -1) {
    this.dislikedBy.splice(dislikeIndex, 1);
    this.dislikes = this.dislikedBy.length;
    await this.save();
  }
  return this;
};

reviewSchema.methods.addReport = async function(userId, reason) {
  const existingReport = this.reports.find(r => r.user.toString() === userId.toString());
  if (!existingReport) {
    this.reports.push({
      user: userId,
      reason,
      date: new Date()
    });
    this.reportCount = this.reports.length;
    await this.save();
  }
  return this;
};

reviewSchema.statics.getRestaurantStats = async function(restaurantId) {
  const stats = await this.aggregate([
    { $match: { restaurant: new mongoose.Types.ObjectId(restaurantId) } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
        ratingDistribution: {
          $push: '$rating'
        },
        totalLikes: { $sum: '$likes' },
        reviewsWithImages: {
          $sum: { $cond: [{ $gt: [{ $size: { $ifNull: ['$images', []] } }, 0] }, 1, 0] }
        }
      }
    }
  ]);

  if (stats.length === 0) {
    return {
      averageRating: 0,
      totalReviews: 0,
      ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
      totalLikes: 0,
      reviewsWithImages: 0
    };
  }

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  stats[0].ratingDistribution.forEach(rating => {
    const roundedRating = Math.floor(rating);
    if (roundedRating >= 1 && roundedRating <= 5) {
      distribution[roundedRating]++;
    }
  });

  return {
    averageRating: stats[0].averageRating || 0,
    totalReviews: stats[0].totalReviews || 0,
    ratingDistribution: distribution,
    totalLikes: stats[0].totalLikes || 0,
    reviewsWithImages: stats[0].reviewsWithImages || 0
  };
};

reviewSchema.set('toJSON', {
  transform: function(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

const Review = mongoose.model('Review', reviewSchema);

export default Review;