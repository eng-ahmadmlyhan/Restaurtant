import Restaurant from '../models/Restaurant.js';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const getRestaurantMap = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;

    const restaurant = await Restaurant.findById(restaurantId).select('mapImage name');

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    let fullImageUrl = null;
    if (restaurant.mapImage) {
      if (restaurant.mapImage.startsWith('/uploads')) {
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        fullImageUrl = `${baseUrl}${restaurant.mapImage}`;
      } else if (restaurant.mapImage.startsWith('http')) {
        fullImageUrl = restaurant.mapImage;
      } else {
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        fullImageUrl = `${baseUrl}/uploads/restaurant-maps/${restaurant.mapImage}`;
      }
    }

    res.status(200).json({
      success: true,
      data: {
        mapImage: fullImageUrl,
        restaurantName: restaurant.name
      }
    });

  } catch (error) {
    console.error('Get restaurant map error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching restaurant map'
    });
  }
};

export const uploadRestaurantMap = async (req, res) => {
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

    if (restaurant.mapImage) {
      let oldImagePath = null;
      
      if (restaurant.mapImage.startsWith('/uploads')) {
        oldImagePath = path.join(__dirname, '..', restaurant.mapImage);
      } else if (!restaurant.mapImage.startsWith('http')) {
        oldImagePath = path.join(__dirname, '../uploads/restaurant-maps', restaurant.mapImage);
      }
      
      if (oldImagePath && fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
        console.log('Old map image deleted:', oldImagePath);
      }
    }

    const imagePath = `/uploads/restaurant-maps/${req.file.filename}`;
    restaurant.mapImage = imagePath;
    await restaurant.save();

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const fullImageUrl = `${baseUrl}${imagePath}`;

    res.status(200).json({
      success: true,
      message: 'Restaurant map uploaded successfully',
      data: {
        mapImage: fullImageUrl,
        imagePath: imagePath
      }
    });

  } catch (error) {
    console.error('Upload restaurant map error:', error);
    
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    res.status(500).json({
      success: false,
      message: 'Error uploading map image',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const deleteRestaurantMap = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;

    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    if (restaurant.mapImage) {
      let imagePath = null;
      
      if (restaurant.mapImage.startsWith('/uploads')) {
        imagePath = path.join(__dirname, '..', restaurant.mapImage);
      } else if (!restaurant.mapImage.startsWith('http')) {
        imagePath = path.join(__dirname, '../uploads/restaurant-maps', restaurant.mapImage);
      }
      
      if (imagePath && fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
        console.log('Map image deleted:', imagePath);
      }
      
      restaurant.mapImage = null;
      await restaurant.save();
    }

    res.status(200).json({
      success: true,
      message: 'Restaurant map removed successfully'
    });

  } catch (error) {
    console.error('Delete restaurant map error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting map image'
    });
  }
};