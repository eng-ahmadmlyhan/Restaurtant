import express from 'express';
import MenuItem from '../models/MenuItem.js';

const router = express.Router();

router.get('/restaurants/:restaurantId/menu', async (req, res) => {
  try {
    const { restaurantId } = req.params;
    const { category } = req.query;

    const filter = { 
      restaurantId, 
      isActive: true,
      isAvailable: true 
    };

    if (category && category !== 'all' && category !== 'undefined') {
      filter.category = category;
    }

    const menuItems = await MenuItem.find(filter)
      .select('title description price category image spicy vegetarian popular calories prepTime')
      .sort({ category: 1, title: 1 })
      .lean();

    const formattedItems = menuItems.map(item => ({
      id: item._id,
      name: item.title,
      description: item.description,
      price: item.price,
      category: item.category,
      image: item.image,
      spicy: item.spicy || false,
      vegetarian: item.vegetarian || false,
      popular: item.popular || false,
      calories: item.calories,
      prepTime: item.prepTime
    }));

    res.status(200).json({
      success: true,
      data: formattedItems
    });

  } catch (error) {
    console.error('Get public menu error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching menu items'
    });
  }
});

router.get('/restaurants/:restaurantId/categories', async (req, res) => {
  try {
    const { restaurantId } = req.params;

    const categories = await MenuItem.distinct('category', { 
      restaurantId, 
      isActive: true,
      isAvailable: true 
    });

    res.status(200).json({
      success: true,
      data: categories.filter(c => c && c.trim())
    });

  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching categories'
    });
  }
});

export default router;