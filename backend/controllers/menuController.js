import MenuItem from '../models/MenuItem.js';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import ExcelJS from 'exceljs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const getFullImageUrl = (req, imagePath) => {
  if (!imagePath) return null;
  
  if (imagePath.startsWith('http')) {
    return imagePath;
  }
  
  let cleanPath = imagePath;
  if (cleanPath.startsWith('/uploads')) {
    cleanPath = cleanPath;
  } else if (!cleanPath.startsWith('/')) {
    cleanPath = `/uploads/menu/${cleanPath}`;
  }
  
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  return `${baseUrl}${cleanPath}`;
};

const cleanMenuItemData = (item, req) => {
  const itemObj = item.toObject ? item.toObject() : { ...item };
  
  const imageUrl = getFullImageUrl(req, itemObj.image);
  
  return {
    ...itemObj,
    imageUrl: imageUrl,
    image: imageUrl,
    _id: itemObj._id.toString()
  };
};

export const getMenuItems = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;
    const { category, search, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    const filter = { restaurantId, isActive: true };

    if (category && category !== 'all') filter.category = category;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    const menuItems = await MenuItem.find(filter).sort(sort);

    const cleanedItems = menuItems.map(item => cleanMenuItemData(item, req));

    res.status(200).json({ success: true, data: cleanedItems });

  } catch (error) {
    console.error('Get menu items error:', error);
    res.status(500).json({ success: false, message: 'Error fetching menu items' });
  }
};

export const getMenuItemById = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurantId = req.restaurant._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid menu item ID format' });
    }

    const menuItem = await MenuItem.findOne({ _id: id, restaurantId, isActive: true });

    if (!menuItem) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }

    const cleanedItem = cleanMenuItemData(menuItem, req);

    res.status(200).json({ success: true, data: cleanedItem });

  } catch (error) {
    console.error('Get menu item error:', error);
    res.status(500).json({ success: false, message: 'Error fetching menu item' });
  }
};

export const createMenuItem = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;
    
    const menuData = {
      restaurantId,
      title: req.body.title,
      description: req.body.description,
      price: parseFloat(req.body.price),
      category: req.body.category,
      prepTime: req.body.prepTime,
      isDailySpecial: req.body.isDailySpecial === 'true' || req.body.isDailySpecial === true,
      isPopular: req.body.isPopular === 'true' || req.body.isPopular === true,
      isAvailable: req.body.isAvailable === 'true' || req.body.isAvailable === true
    };

    const requiredFields = ['title', 'description', 'price', 'category', 'prepTime'];
    const missingFields = requiredFields.filter(field => !menuData[field]);
    
    if (missingFields.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Missing required fields', 
        missingFields 
      });
    }

    if (req.file) {
      menuData.image = `/uploads/menu/${req.file.filename}`;
      console.log('Image saved at:', menuData.image);
    } else {
      const defaultImages = {
        main: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format',
        appetizer: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format',
        drink: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format',
        dessert: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format'
      };
      menuData.image = defaultImages[req.body.category] || defaultImages.main;
    }

    const menuItem = await MenuItem.create(menuData);

    const cleanedItem = cleanMenuItemData(menuItem, req);

    res.status(201).json({ 
      success: true, 
      message: 'Menu item created successfully', 
      data: cleanedItem 
    });

  } catch (error) {
    console.error('Create menu item error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => ({ 
        field: err.path, 
        message: err.message 
      }));
      return res.status(400).json({ success: false, message: 'Validation error', errors });
    }

    res.status(500).json({ success: false, message: 'Error creating menu item' });
  }
};

export const updateMenuItem = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurantId = req.restaurant._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid menu item ID format' });
    }

    const menuItem = await MenuItem.findOne({ _id: id, restaurantId });
    if (!menuItem) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }

    if (req.body.title) menuItem.title = req.body.title;
    if (req.body.description) menuItem.description = req.body.description;
    if (req.body.price) menuItem.price = parseFloat(req.body.price);
    if (req.body.category) menuItem.category = req.body.category;
    if (req.body.prepTime) menuItem.prepTime = req.body.prepTime;
    if (req.body.isDailySpecial !== undefined) {
      menuItem.isDailySpecial = req.body.isDailySpecial === 'true' || req.body.isDailySpecial === true;
    }
    if (req.body.isPopular !== undefined) {
      menuItem.isPopular = req.body.isPopular === 'true' || req.body.isPopular === true;
    }
    if (req.body.isAvailable !== undefined) {
      menuItem.isAvailable = req.body.isAvailable === 'true' || req.body.isAvailable === true;
    }

    if (req.file) {
      if (menuItem.image && !menuItem.image.startsWith('http')) {
        const oldImagePath = path.join(__dirname, '..', menuItem.image);
        try {
          if (fs.existsSync(oldImagePath)) {
            fs.unlinkSync(oldImagePath);
            console.log('Old image deleted:', oldImagePath);
          }
        } catch (err) {
          console.error('Error deleting old image:', err);
        }
      }
      
      menuItem.image = `/uploads/menu/${req.file.filename}`;
      console.log('New image saved at:', menuItem.image);
    }

    await menuItem.save();

    const cleanedItem = cleanMenuItemData(menuItem, req);

    res.status(200).json({ 
      success: true, 
      message: 'Menu item updated successfully', 
      data: cleanedItem 
    });

  } catch (error) {
    console.error('Update menu item error:', error);
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => ({ 
        field: err.path, 
        message: err.message 
      }));
      return res.status(400).json({ success: false, message: 'Validation error', errors });
    }
    res.status(500).json({ success: false, message: 'Error updating menu item' });
  }
};

export const deleteMenuItem = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurantId = req.restaurant._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid menu item ID format' });
    }

    const menuItem = await MenuItem.findOne({ _id: id, restaurantId });
    if (!menuItem) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }

    if (menuItem.image && !menuItem.image.startsWith('http')) {
      const imagePath = path.join(__dirname, '..', menuItem.image);
      try {
        if (fs.existsSync(imagePath)) {
          fs.unlinkSync(imagePath);
          console.log('Image deleted:', imagePath);
        }
      } catch (err) {
        console.error('Error deleting image:', err);
      }
    }

    menuItem.isActive = false;
    await menuItem.save();

    res.status(200).json({ success: true, message: 'Menu item deleted successfully' });

  } catch (error) {
    console.error('Delete menu item error:', error);
    res.status(500).json({ success: false, message: 'Error deleting menu item' });
  }
};

export const toggleItemAvailability = async (req, res) => {
  try {
    const { id } = req.params;
    const { isAvailable } = req.body;
    const restaurantId = req.restaurant._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid menu item ID format' });
    }

    const menuItem = await MenuItem.findOneAndUpdate(
      { _id: id, restaurantId },
      { isAvailable },
      { new: true }
    );

    if (!menuItem) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }

    const cleanedItem = cleanMenuItemData(menuItem, req);

    res.status(200).json({ 
      success: true, 
      message: `Item is now ${isAvailable ? 'available' : 'unavailable'}`, 
      data: cleanedItem 
    });

  } catch (error) {
    console.error('Toggle availability error:', error);
    res.status(500).json({ success: false, message: 'Error updating availability' });
  }
};

export const duplicateMenuItem = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurantId = req.restaurant._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid menu item ID format' });
    }

    const originalItem = await MenuItem.findOne({ _id: id, restaurantId });
    if (!originalItem) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }

    const duplicateData = originalItem.toObject();
    delete duplicateData._id;
    delete duplicateData.createdAt;
    delete duplicateData.updatedAt;
    
    duplicateData.title = `${duplicateData.title} (Copy)`;
    duplicateData.rating = 0;

    const duplicate = await MenuItem.create(duplicateData);

    const cleanedItem = cleanMenuItemData(duplicate, req);

    res.status(201).json({ 
      success: true, 
      message: 'Menu item duplicated successfully', 
      data: cleanedItem 
    });

  } catch (error) {
    console.error('Duplicate menu item error:', error);
    res.status(500).json({ success: false, message: 'Error duplicating menu item' });
  }
};

export const uploadMenuItemImage = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurantId = req.restaurant._id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid menu item ID format' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image' });
    }

    const menuItem = await MenuItem.findOne({ _id: id, restaurantId });
    if (!menuItem) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }

    if (menuItem.image && !menuItem.image.startsWith('http')) {
      const oldImagePath = path.join(__dirname, '..', menuItem.image);
      try {
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      } catch (err) {
        console.error('Error deleting old image:', err);
      }
    }

    menuItem.image = `/uploads/menu/${req.file.filename}`;
    await menuItem.save();

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const imageUrl = `${baseUrl}${menuItem.image}`;

    res.status(200).json({ 
      success: true, 
      message: 'Image uploaded successfully', 
      data: { imageUrl } 
    });

  } catch (error) {
    console.error('Upload image error:', error);
    res.status(500).json({ success: false, message: 'Error uploading image' });
  }
};

export const exportMenu = async (req, res) => {
  try {
    const restaurantId = req.restaurant._id;

    const menuItems = await MenuItem.find({ restaurantId, isActive: true }).lean();

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Menu');

    worksheet.columns = [
      { header: 'Title', key: 'title', width: 30 },
      { header: 'Description', key: 'description', width: 50 },
      { header: 'Price', key: 'price', width: 15 },
      { header: 'Category', key: 'category', width: 15 },
      { header: 'Preparation Time', key: 'prepTime', width: 20 },
      { header: 'Sold Today', key: 'soldToday', width: 15 },
      { header: 'Rating', key: 'rating', width: 10 },
      { header: 'Daily Special', key: 'isDailySpecial', width: 15 },
      { header: 'Popular', key: 'isPopular', width: 10 },
      { header: 'Available', key: 'isAvailable', width: 10 }
    ];

    menuItems.forEach(item => {
      worksheet.addRow({
        title: item.title,
        description: item.description,
        price: item.price,
        category: item.category,
        prepTime: item.prepTime,
        soldToday: item.soldToday,
        rating: item.rating,
        isDailySpecial: item.isDailySpecial ? 'Yes' : 'No',
        isPopular: item.isPopular ? 'Yes' : 'No',
        isAvailable: item.isAvailable ? 'Yes' : 'No'
      });
    });

    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = { 
      type: 'pattern', 
      pattern: 'solid', 
      fgColor: { argb: 'FFE0E0E0' } 
    };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=menu.xlsx');

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error('Export menu error:', error);
    res.status(500).json({ success: false, message: 'Error exporting menu' });
  }
};