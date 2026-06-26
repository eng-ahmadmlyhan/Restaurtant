import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const DEFAULT_PASSWORD = '00000000';

async function resetRestaurantPasswords() {
  try {
    console.log('🔄 Starting restaurant password reset...');
    console.log(`📝 New password will be: ${DEFAULT_PASSWORD}`);

    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/smarttable_admin';
    
    console.log(`📡 Connecting to MongoDB: ${MONGODB_URI}`);
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Import Restaurant model dynamically
    const Restaurant = (await import('../models/Restaurant.js')).default;

    const restaurants = await Restaurant.find({ deletedAt: null }).select('+password');
    
    console.log(`📊 Found ${restaurants.length} active restaurants`);

    if (restaurants.length === 0) {
      console.log('⚠️ No active restaurants found');
      return;
    }

    console.log('\n📋 Restaurants to update:');
    restaurants.forEach((rest, index) => {
      console.log(`   ${index + 1}. ${rest.name} (${rest.email})`);
    });

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(DEFAULT_PASSWORD, salt);

    let updatedCount = 0;
    let errorCount = 0;

    for (const restaurant of restaurants) {
      try {
        restaurant.password = hashedPassword;
        restaurant.passwordChangedAt = new Date();
        restaurant.refreshToken = undefined;
        restaurant.loginAttempts = 0;
        restaurant.lockUntil = null;
        
        await restaurant.save();
        updatedCount++;
        console.log(`   ✅ Updated: ${restaurant.name} (${restaurant.email})`);
      } catch (err) {
        errorCount++;
        console.error(`   ❌ Failed to update: ${restaurant.name} - ${err.message}`);
      }
    }

    console.log('\n📊 Summary:');
    console.log(`   ✅ Successfully updated: ${updatedCount} restaurants`);
    console.log(`   ❌ Failed: ${errorCount} restaurants`);
    console.log(`   🔐 New password: ${DEFAULT_PASSWORD}`);
    console.log('✅ Password reset completed successfully');

  } catch (error) {
    console.error('❌ Error resetting passwords:', error);
  } finally {
    await mongoose.disconnect();
    console.log('📡 Disconnected from MongoDB');
    process.exit(0);
  }
}

resetRestaurantPasswords();