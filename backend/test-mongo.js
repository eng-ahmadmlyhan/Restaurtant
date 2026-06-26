// backend/test-mongo.js
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const testMongoConnection = async () => {
  console.log('🔍 بدء اختبار الاتصال بقاعدة البيانات...');
  console.log(`📡 الرابط المستخدم: ${process.env.MONGO_URI}`);
  
  try {
    // محاولة الاتصال
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 15000,
      socketTimeoutMS: 45000,
    });
    
    console.log('✅ ✅ ✅ تم الاتصال بنجاح!');
    console.log(`📊 اسم قاعدة البيانات: ${mongoose.connection.name}`);
    console.log(`🔗 حالة الاتصال: ${mongoose.connection.readyState}`);
    
    // عرض جميع المجموعات
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log(`📚 عدد المجموعات: ${collections.length}`);
    if (collections.length > 0) {
      console.log('📋 المجموعات:', collections.map(c => c.name).join(', '));
    }
    
    await mongoose.disconnect();
    console.log('✅ تم قطع الاتصال بنجاح');
    
  } catch (error) {
    console.error('❌ ❌ ❌ فشل الاتصال!');
    console.error(`📕 الخطأ: ${error.message}`);
    console.log('\n💡 الأسباب المحتملة:');
    console.log('   ❌ كلمة المرور غير صحيحة');
    console.log('   ❌ اسم المستخدم غير صحيح');
    console.log('   ❌ IP غير مسموح به في MongoDB Atlas');
    console.log('   ❌ الرابط غير صحيح');
    console.log('   ❌ مشكلة في الانترنت/النت');
    process.exit(1);
  }
};

testMongoConnection();