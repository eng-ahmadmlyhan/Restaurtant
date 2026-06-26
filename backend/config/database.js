// backend/config/database.js
import mongoose from 'mongoose';
import Admin from '../models/Admin.js';

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    
    // إنشاء حساب أدمن افتراضي إذا لم يكن موجود
    await createDefaultAdmins();
    
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

const createDefaultAdmins = async () => {
  try {
    const adminCount = await Admin.countDocuments();
    
    if (adminCount === 0) {
      const defaultAdmins = [
        {
          name: 'Ahmed Mohammed',
          email: 'admin@smarttable.com',
          password: 'admin123',
          department: 'management',
          isActive: true
        },
        {
          name: 'Sara Ahmed',
          email: 'manager@smarttable.com',
          password: 'manager123',
          department: 'management',
          isActive: true
        },
        {
          name: 'Khaled Ali',
          email: 'support@smarttable.com',
          password: 'support123',
          department: 'support',
          isActive: true
        }
      ];
      
      for (const admin of defaultAdmins) {
        await Admin.create(admin);
      }
      
      console.log('✅ Default admin accounts created successfully');
    }
  } catch (error) {
    console.error('Error creating default admins:', error);
  }
};

export default connectDB;