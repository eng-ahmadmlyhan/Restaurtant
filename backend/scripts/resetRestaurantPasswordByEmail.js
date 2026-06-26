import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const DEFAULT_PASSWORD = '00000000';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function askQuestion(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function resetRestaurantPasswordByEmail() {
  try {
    console.log('🔄 Restaurant Password Reset - By Email');
    console.log('=======================================');

    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/restaurant_db';
    
    console.log(`📡 Connecting to MongoDB...`);
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const Restaurant = mongoose.model('Restaurant');

    const email = await askQuestion('\n📝 Enter restaurant email: ');
    
    if (!email || email.trim() === '') {
      console.log('❌ Email is required');
      rl.close();
      await mongoose.disconnect();
      return;
    }

    const restaurant = await Restaurant.findOne({ 
      email: email.toLowerCase().trim(),
      deletedAt: null 
    }).select('+password');

    if (!restaurant) {
      console.log(`❌ Restaurant not found with email: ${email}`);
      rl.close();
      await mongoose.disconnect();
      return;
    }

    console.log(`\n📋 Restaurant found:`);
    console.log(`   Name: ${restaurant.name}`);
    console.log(`   Email: ${restaurant.email}`);
    console.log(`   City: ${restaurant.city || 'N/A'}`);
    console.log(`   Status: ${restaurant.status}`);

    const confirm = await askQuestion(`\n⚠️ Reset password to "${DEFAULT_PASSWORD}" for ${restaurant.name}? (yes/no): `);
    
    if (confirm.toLowerCase() !== 'yes') {
      console.log('❌ Operation cancelled');
      rl.close();
      await mongoose.disconnect();
      return;
    }

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(DEFAULT_PASSWORD, salt);

    restaurant.password = hashedPassword;
    restaurant.passwordChangedAt = new Date();
    restaurant.refreshToken = undefined;
    restaurant.loginAttempts = 0;
    restaurant.lockUntil = null;
    
    await restaurant.save();

    console.log(`\n✅ Password reset successful!`);
    console.log(`   Restaurant: ${restaurant.name}`);
    console.log(`   Email: ${restaurant.email}`);
    console.log(`   New Password: ${DEFAULT_PASSWORD}`);
    console.log(`   Please tell the restaurant owner to login with this password and change it immediately.`);

    rl.close();
    await mongoose.disconnect();

  } catch (error) {
    console.error('❌ Error:', error);
    rl.close();
    await mongoose.disconnect();
  }
}

resetRestaurantPasswordByEmail();