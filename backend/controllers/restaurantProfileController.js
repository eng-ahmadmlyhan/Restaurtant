import Restaurant from '../models/Restaurant.js';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const getRestaurantProfile = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;

    const restaurant = await Restaurant.findById(restaurantId)
      .select('-password -refreshToken -passwordResetToken -passwordResetExpires -loginAttempts -lockUntil')
      .lean();

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    
    const restaurantWithUrls = {
      ...restaurant,
      imageUrl: restaurant.image ? 
        (restaurant.image.startsWith('http') ? restaurant.image : `${baseUrl}${restaurant.image}`) : null,
      galleryUrls: restaurant.gallery?.map(img => ({
        ...img,
        url: img.url.startsWith('http') ? img.url : `${baseUrl}${img.url}`
      })) || [],
      mapImageUrl: restaurant.mapImage ?
        (restaurant.mapImage.startsWith('http') ? restaurant.mapImage : `${baseUrl}${restaurant.mapImage}`) : null,
      prepayment: restaurant.prepayment || { enabled: false, amount: 0, updatedAt: null }
    };

    res.status(200).json({
      success: true,
      data: restaurantWithUrls
    });

  } catch (error) {
    console.error('Get restaurant profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching restaurant profile'
    });
  }
};

export const updateRestaurantProfile = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;
    const updateData = { ...req.body };
    
    delete updateData._id;
    delete updateData.password;
    delete updateData.refreshToken;
    delete updateData.createdAt;
    delete updateData.updatedAt;
    delete updateData.deletedAt;
    delete updateData.totalBookings;
    delete updateData.revenue;
    delete updateData.commission;

    if (updateData.socialMedia) {
      updateData.socialMedia = {
        instagram: updateData.socialMedia.instagram || '',
        facebook: updateData.socialMedia.facebook || '',
        twitter: updateData.socialMedia.twitter || '',
        tiktok: updateData.socialMedia.tiktok || '',
        snapchat: updateData.socialMedia.snapchat || '',
        whatsapp: updateData.socialMedia.whatsapp || '',
        website: updateData.socialMedia.website || ''
      };
    }

    if (updateData.prepayment) {
      if (updateData.prepayment.enabled && (!updateData.prepayment.amount || updateData.prepayment.amount <= 0)) {
        return res.status(400).json({
          success: false,
          message: 'Prepayment amount must be greater than 0 when enabled'
        });
      }
      
      if (updateData.prepayment.amount > 1000) {
        return res.status(400).json({
          success: false,
          message: 'Prepayment amount cannot exceed $1000'
        });
      }
      
      updateData.prepayment = {
        enabled: updateData.prepayment.enabled === true,
        amount: parseFloat(updateData.prepayment.amount) || 0,
        updatedAt: new Date()
      };
    }

    if (updateData.coordinates) {
      updateData.coordinates = {
        lat: parseFloat(updateData.coordinates.lat) || 0,
        lng: parseFloat(updateData.coordinates.lng) || 0
      };
    }

    if (updateData.address) {
      updateData.address = {
        street: updateData.address.street || '',
        city: updateData.address.city || updateData.city || '',
        state: updateData.address.state || '',
        zipCode: updateData.address.zipCode || '',
        country: updateData.address.country || 'Saudi Arabia'
      };
      
      if (updateData.address.city) {
        updateData.city = updateData.address.city;
      }
    }

    if (updateData.workingHours) {
      const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      days.forEach(day => {
        if (updateData.workingHours[day]) {
          updateData.workingHours[day] = {
            isOpen: updateData.workingHours[day].isOpen !== false,
            openTime: updateData.workingHours[day].openTime || '09:00',
            closeTime: updateData.workingHours[day].closeTime || '23:00',
            breakStart: updateData.workingHours[day].breakStart || null,
            breakEnd: updateData.workingHours[day].breakEnd || null
          };
        }
      });
    }

    const updatedRestaurant = await Restaurant.findByIdAndUpdate(
      restaurantId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select('-password -refreshToken -passwordResetToken -passwordResetExpires');

    if (!updatedRestaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const restaurantWithUrls = {
      ...updatedRestaurant.toObject(),
      imageUrl: updatedRestaurant.image ? 
        (updatedRestaurant.image.startsWith('http') ? updatedRestaurant.image : `${baseUrl}${updatedRestaurant.image}`) : null,
      galleryUrls: updatedRestaurant.gallery?.map(img => ({
        ...img,
        url: img.url.startsWith('http') ? img.url : `${baseUrl}${img.url}`
      })) || [],
      mapImageUrl: updatedRestaurant.mapImage ?
        (updatedRestaurant.mapImage.startsWith('http') ? updatedRestaurant.mapImage : `${baseUrl}${updatedRestaurant.mapImage}`) : null,
      prepayment: updatedRestaurant.prepayment || { enabled: false, amount: 0, updatedAt: null }
    };

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: restaurantWithUrls
    });

  } catch (error) {
    console.error('Update restaurant profile error:', error);
    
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
      message: 'Error updating profile',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const updateSocialMedia = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;
    const { socialMedia } = req.body;

    const updatedRestaurant = await Restaurant.findByIdAndUpdate(
      restaurantId,
      { $set: { socialMedia } },
      { new: true }
    ).select('socialMedia name');

    if (!updatedRestaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Social media links updated successfully',
      data: updatedRestaurant.socialMedia
    });

  } catch (error) {
    console.error('Update social media error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating social media links'
    });
  }
};

export const updateLocation = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;
    const { coordinates, address } = req.body;

    const updateData = {};
    if (coordinates) {
      updateData.coordinates = {
        lat: parseFloat(coordinates.lat) || 0,
        lng: parseFloat(coordinates.lng) || 0
      };
    }
    if (address) {
      updateData.address = address;
      if (address.city) updateData.city = address.city;
    }

    const updatedRestaurant = await Restaurant.findByIdAndUpdate(
      restaurantId,
      { $set: updateData },
      { new: true }
    ).select('coordinates address city name');

    if (!updatedRestaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Location updated successfully',
      data: {
        coordinates: updatedRestaurant.coordinates,
        address: updatedRestaurant.address,
        city: updatedRestaurant.city
      }
    });

  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating location'
    });
  }
};

export const updatePrepaymentSettings = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;
    const { prepayment } = req.body;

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

    const updatedRestaurant = await Restaurant.findByIdAndUpdate(
      restaurantId,
      { 
        $set: { 
          prepayment: {
            enabled: prepayment.enabled === true,
            amount: parseFloat(prepayment.amount) || 0,
            updatedAt: new Date()
          }
        } 
      },
      { new: true }
    ).select('prepayment name email');

    if (!updatedRestaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Prepayment settings updated successfully',
      data: updatedRestaurant.prepayment
    });

  } catch (error) {
    console.error('Update prepayment settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating prepayment settings',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const changeRestaurantPassword = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password, new password, and confirm password are required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long'
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirm password do not match'
      });
    }

    if (newPassword === currentPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from current password'
      });
    }

    const restaurant = await Restaurant.findById(restaurantId).select('+password +refreshToken');

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, restaurant.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    restaurant.password = hashedPassword;
    restaurant.passwordChangedAt = new Date();
    restaurant.refreshToken = undefined;

    await restaurant.save();

    res.status(200).json({
      success: true,
      message: 'Password changed successfully. Please login again with your new password.'
    });

  } catch (error) {
    console.error('Change restaurant password error:', error);
    res.status(500).json({
      success: false,
      message: 'Error changing password',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const uploadRestaurantImage = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image file'
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant) {
      if (req.file.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    if (restaurant.image && restaurant.image !== '/uploads/restaurants/default-restaurant.jpg') {
      let oldImagePath = null;
      
      if (restaurant.image.startsWith('/uploads')) {
        oldImagePath = path.join(__dirname, '..', restaurant.image);
      } else if (!restaurant.image.startsWith('http')) {
        oldImagePath = path.join(__dirname, '../uploads/restaurants', restaurant.image);
      }
      
      if (oldImagePath && fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
        console.log('Old image deleted:', oldImagePath);
      }
    }

    const imagePath = `/uploads/restaurants/${req.file.filename}`;
    restaurant.image = imagePath;
    
    if (!restaurant.gallery) {
      restaurant.gallery = [];
    }
    
    restaurant.gallery.forEach(img => img.isPrimary = false);
    restaurant.gallery.unshift({
      url: imagePath,
      caption: 'Main Restaurant Image',
      isPrimary: true,
      uploadedAt: new Date(),
      uploadedBy: restaurantId
    });
    
    await restaurant.save();

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const fullImageUrl = `${baseUrl}${imagePath}`;

    res.status(200).json({
      success: true,
      message: 'Restaurant image uploaded successfully',
      data: {
        imageUrl: fullImageUrl,
        imagePath: imagePath
      }
    });

  } catch (error) {
    console.error('Upload restaurant image error:', error);
    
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

export const uploadGalleryImages = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please upload at least one image'
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant) {
      req.files.forEach(file => {
        if (file.path && fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      });
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    if (!restaurant.gallery) {
      restaurant.gallery = [];
    }

    const uploadedImages = [];

    for (const file of req.files) {
      const imagePath = `/uploads/restaurants/${file.filename}`;
      
      const newImage = {
        url: imagePath,
        caption: '',
        isPrimary: restaurant.gallery.length === 0,
        uploadedAt: new Date(),
        uploadedBy: restaurantId
      };
      
      restaurant.gallery.push(newImage);
      uploadedImages.push(imagePath);
      
      if (restaurant.gallery.length === 1) {
        restaurant.image = imagePath;
      }
    }

    await restaurant.save();

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const imageUrls = uploadedImages.map(img => `${baseUrl}${img}`);

    res.status(200).json({
      success: true,
      message: `${uploadedImages.length} images uploaded successfully`,
      data: {
        images: imageUrls,
        total: restaurant.gallery.length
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
      message: 'Error uploading gallery images'
    });
  }
};

export const deleteMainImage = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;

    const restaurant = await Restaurant.findById(restaurantId);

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

    restaurant.updatedBy = restaurantId;
    await restaurant.save();

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const restaurantWithUrls = {
      ...restaurant.toObject(),
      imageUrl: restaurant.image ? 
        (restaurant.image.startsWith('http') ? restaurant.image : `${baseUrl}${restaurant.image}`) : null,
      galleryUrls: restaurant.gallery?.map(img => ({
        ...img,
        url: img.url.startsWith('http') ? img.url : `${baseUrl}${img.url}`
      })) || [],
      mapImageUrl: restaurant.mapImage ?
        (restaurant.mapImage.startsWith('http') ? restaurant.mapImage : `${baseUrl}${restaurant.mapImage}`) : null,
      prepayment: restaurant.prepayment || { enabled: false, amount: 0, updatedAt: null }
    };

    res.status(200).json({
      success: true,
      message: 'Main image deleted successfully',
      data: restaurantWithUrls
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
    const { imageId } = req.params;
    const restaurantId = req.restaurant._id;

    if (!mongoose.Types.ObjectId.isValid(imageId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image ID format'
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);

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

    if (wasPrimary && restaurant.gallery.length > 0) {
      restaurant.gallery[0].isPrimary = true;
      restaurant.image = restaurant.gallery[0].url;
    } else if (wasPrimary && restaurant.gallery.length === 0) {
      restaurant.image = '/uploads/restaurants/default-restaurant.jpg';
    }

    restaurant.updatedBy = restaurantId;
    await restaurant.save();

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const restaurantWithUrls = {
      ...restaurant.toObject(),
      imageUrl: restaurant.image ? 
        (restaurant.image.startsWith('http') ? restaurant.image : `${baseUrl}${restaurant.image}`) : null,
      galleryUrls: restaurant.gallery?.map(img => ({
        ...img,
        url: img.url.startsWith('http') ? img.url : `${baseUrl}${img.url}`
      })) || [],
      mapImageUrl: restaurant.mapImage ?
        (restaurant.mapImage.startsWith('http') ? restaurant.mapImage : `${baseUrl}${restaurant.mapImage}`) : null,
      prepayment: restaurant.prepayment || { enabled: false, amount: 0, updatedAt: null }
    };

    res.status(200).json({
      success: true,
      message: 'Image deleted successfully',
      data: restaurantWithUrls
    });

  } catch (error) {
    console.error('Delete gallery image error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting image'
    });
  }
};

export const setPrimaryImage = async (req, res) => {
  try {
    const { imageId } = req.params;
    const restaurantId = req.restaurant._id;

    if (!mongoose.Types.ObjectId.isValid(imageId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image ID format'
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    let primaryImage = null;
    
    restaurant.gallery.forEach(img => {
      const isPrimary = img._id.toString() === imageId;
      img.isPrimary = isPrimary;
      if (isPrimary) {
        primaryImage = img;
      }
    });

    if (!primaryImage) {
      return res.status(404).json({
        success: false,
        message: 'Image not found'
      });
    }

    restaurant.image = primaryImage.url;
    restaurant.updatedBy = restaurantId;
    await restaurant.save();

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const restaurantWithUrls = {
      ...restaurant.toObject(),
      imageUrl: restaurant.image ? 
        (restaurant.image.startsWith('http') ? restaurant.image : `${baseUrl}${restaurant.image}`) : null,
      galleryUrls: restaurant.gallery?.map(img => ({
        ...img,
        url: img.url.startsWith('http') ? img.url : `${baseUrl}${img.url}`
      })) || [],
      mapImageUrl: restaurant.mapImage ?
        (restaurant.mapImage.startsWith('http') ? restaurant.mapImage : `${baseUrl}${restaurant.mapImage}`) : null,
      prepayment: restaurant.prepayment || { enabled: false, amount: 0, updatedAt: null }
    };

    res.status(200).json({
      success: true,
      message: 'Primary image updated successfully',
      data: restaurantWithUrls
    });

  } catch (error) {
    console.error('Set primary image error:', error);
    res.status(500).json({
      success: false,
      message: 'Error setting primary image'
    });
  }
};