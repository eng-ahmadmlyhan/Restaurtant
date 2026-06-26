// backend/scripts/seedSingleRestaurant.js
/**
 * ================================================
 * SEED SINGLE SYRIAN RESTAURANT - CLEAN START
 * ================================================
 * يقوم بحذف ALL البيانات القديمة ثم إنشاء مطعم سوري واحد فقط
 * مع جميع البيانات:
 * - معلومات المطعم الكاملة (بالصور الخمس الفعلية للمطعم)
 * - قائمة طعام غنية بأسعار معقولة (بالدولار)
 * - طاولات مبنية على المخطط 2D الفعلي (27 طاولة)
 * - موظفين وأدوار
 * - حجوزات
 * - تقييمات
 * - حسابات مستخدمين
 * ================================================
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../../.env') });

const DEFAULT_PASSWORD = '00000000';

// ================================================
// UTILITY FUNCTIONS
// ================================================
function askQuestion(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

function getRandomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getRandomNumber(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getRandomRating() {
  return parseFloat((Math.random() * (5 - 3.5) + 3.5).toFixed(1));
}

function getRandomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function getRandomTime() {
  const hours = getRandomNumber(12, 23);
  const minutes = getRandomNumber(0, 59);
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

// ================================================
// الصور الخمس الفعلية للمطعم
// ================================================
const RESTAURANT_IMAGES = {
  mainHall: 'https://z-cdn-media.chatglm.cn/files/c0ebdc5d-a014-41cd-87ed-4ae3e38a4b6a.jpeg?auth_key=1881848868-cb69e36abb07464394a1554714e4efb1-0-e824df4df0b04bc874c4ef45f6cced18',
  privateBooths: 'https://z-cdn-media.chatglm.cn/files/62d4c3e0-6177-42ff-a113-01eebeff3b2a.jpeg?auth_key=1881848868-785390d8e5844f779e2e384123cce735-0-f82861cc01d20bfe9d5120cff7f876c0',
  barArea: 'https://z-cdn-media.chatglm.cn/files/f7869beb-31e1-4b7e-b47d-ab9bace7d987.jpeg?auth_key=1881848868-403c87da8b1b4801bfac9ba52102fefd-0-a3198e5970eef5ed6c9bde0461ff6311',
  outdoorSeating: 'https://z-cdn-media.chatglm.cn/files/912a1d4f-6889-498a-b7bb-c00a14060111.jpeg?auth_key=1881848868-d388d5c0e53249eaa7a950a1b58ec899-0-f8ade8b96f4a3d12e280c538b17d9652',
  foodPlatter: 'https://z-cdn-media.chatglm.cn/files/d52970cf-2d33-42d9-b9b3-5f24fd9cc54b.jpeg?auth_key=1881848868-b37e3822dc374ac3bff950a38bee54a3-0-ebc21248d59d07c07380abf90330fb8a'
};

// ================================================
// ====== معلومات المطعم "بيت الشام" ======
// ================================================
const RESTAURANT_DATA = {
  name: 'بيت الشام',
  location: 'شارع الحمرا، دمشق',
  city: 'دمشق',
  category: 'مأكولات سورية تقليدية وفاخرة',
  status: 'active',
  owner: 'أبو خالد الشامي',
  email: 'beitsham@restaurant.com',
  phone: '+963 11 7654321',
  tables: 27,
  openingHours: '11:00 AM - 01:00 AM',
  description: `يُعد مطعم "بيت الشام" واحداً من أرقى المطاعم في دمشق، حيث يجمع بين الأصالة والحداثة في تجربة طعام لا تُنسى.
يقع المطعم في شارع الحمرا الحيوي، ويتميز بديكوراته الفاخرة التي تعكس عراقة المطبخ الشامي.
تتوزع قاعات المطعم بين قاعة رئيسية فسيحة ذات إضاءة دافئة، وجلسات خاصة بأقواس خشبية مزخرفة تمنح الخصوصية التامة،
ومنطقة بار أنيقة بتصميم عصري، بالإضافة إلى جلسة خارجية تحيط بها الخضرة والنباتات المزهرة.
يقدم المطعم تشكيلة واسعة من أشهى المأكولات الشامية التقليدية والفاخرة، مع لمسات عصرية مبتكرة،
باستخدام أفضل المكونات الطازجة وبإشراف طاقم من أمهر الطهاة السوريين.`,
  features: ['wifi', 'parking', 'reservations', 'outdoor', 'valet', 'private', 'kids', 'bar', 'wheelchair', 'air_conditioned'],
  establishedYear: 2005,
  averageCostForTwo: 25, // تم التخفيض إلى 25 دولار
  deliveryAvailable: true,
  takeawayAvailable: true,
  reservationRequired: true,
  dressCode: 'formal',
  parkingAvailable: true,
  languagesSpoken: ['العربية', 'الإنجليزية', 'الفرنسية', 'التركية'],

  workingHours: {
    monday: { isOpen: true, openTime: '11:00', closeTime: '00:00', breakStart: null, breakEnd: null },
    tuesday: { isOpen: true, openTime: '11:00', closeTime: '00:00', breakStart: null, breakEnd: null },
    wednesday: { isOpen: true, openTime: '11:00', closeTime: '00:00', breakStart: null, breakEnd: null },
    thursday: { isOpen: true, openTime: '11:00', closeTime: '00:00', breakStart: null, breakEnd: null },
    friday: { isOpen: true, openTime: '12:00', closeTime: '01:00', breakStart: null, breakEnd: null },
    saturday: { isOpen: true, openTime: '11:00', closeTime: '00:00', breakStart: null, breakEnd: null },
    sunday: { isOpen: true, openTime: '11:00', closeTime: '23:00', breakStart: null, breakEnd: null }
  },

  coordinates: {
    lat: 33.5138,
    lng: 36.2765
  },

  address: {
    street: 'شارع الحمرا',
    city: 'دمشق',
    country: 'سوريا'
  },

  socialMedia: {
    instagram: 'https://www.instagram.com/beitsham_restaurant',
    facebook: 'https://www.facebook.com/BeitShamRestaurant',
    whatsapp: '+963944765432',
    website: 'https://www.beitsham-restaurant.com'
  },

  prepayment: {
    enabled: true,
    amount: 5, // تم التخفيض إلى 5 دولار
    updatedAt: new Date()
  }
};

// ================================================
// TABLES - مبنية بالكامل على مخطط 2D الفعلي للمطعم
// ================================================
const TABLE_CONFIGS_FROM_FLOOR_PLAN = [
  // ========== المنطقة العلوية - القاعة الرئيسية ==========
  { number: 'T1', capacity: 2, section: 'main_hall', type: 'regular', shape: 'square', label: 'القاعة الرئيسية', position: { x: 80, y: 60 }, size: { width: 50, height: 50 }, features: ['air_conditioned'], notes: 'طاولة فردية بجانب النافذة' },
  { number: 'T2', capacity: 4, section: 'main_hall', type: 'regular', shape: 'rectangle', label: 'القاعة الرئيسية', position: { x: 200, y: 60 }, size: { width: 70, height: 50 }, features: ['air_conditioned'], notes: 'طاولة رباعية وسط القاعة' },
  { number: 'T3', capacity: 4, section: 'main_hall', type: 'regular', shape: 'rectangle', label: 'القاعة الرئيسية', position: { x: 340, y: 60 }, size: { width: 70, height: 50 }, features: ['air_conditioned'], notes: 'طاولة رباعية وسط القاعة' },
  { number: 'T4', capacity: 2, section: 'main_hall', type: 'regular', shape: 'square', label: 'القاعة الرئيسية', position: { x: 470, y: 60 }, size: { width: 50, height: 50 }, features: ['air_conditioned'], notes: 'طاولة فردية أقصى اليمين' },
  { number: 'T5', capacity: 4, section: 'main_hall', type: 'regular', shape: 'rectangle', label: 'القاعة الرئيسية', position: { x: 80, y: 180 }, size: { width: 70, height: 50 }, features: ['air_conditioned'], notes: 'طاولة رباعية الصف الثاني' },
  { number: 'T6', capacity: 2, section: 'main_hall', type: 'regular', shape: 'square', label: 'القاعة الرئيسية', position: { x: 200, y: 180 }, size: { width: 50, height: 50 }, features: ['air_conditioned'], notes: 'طاولة فردية وسط يسار' },
  { number: 'T7', capacity: 2, section: 'main_hall', type: 'regular', shape: 'square', label: 'القاعة الرئيسية', position: { x: 340, y: 180 }, size: { width: 50, height: 50 }, features: ['air_conditioned'], notes: 'طاولة فردية وسط يمين' },
  { number: 'T8', capacity: 4, section: 'main_hall', type: 'regular', shape: 'rectangle', label: 'القاعة الرئيسية', position: { x: 470, y: 180 }, size: { width: 70, height: 50 }, features: ['air_conditioned'], notes: 'طاولة رباعية يمين' },

  // ========== المنطقة السفلية اليسرى - الجلسات الخاصة ==========
  { number: 'T9', capacity: 2, section: 'private_booths', type: 'private', shape: 'square', label: 'جلسة خاصة 1', position: { x: 40, y: 320 }, size: { width: 50, height: 50 }, features: ['quiet', 'booth', 'air_conditioned'], notes: 'قوس خاص يسار' },
  { number: 'T10', capacity: 2, section: 'private_booths', type: 'private', shape: 'square', label: 'جلسة خاصة 2', position: { x: 130, y: 320 }, size: { width: 50, height: 50 }, features: ['quiet', 'booth', 'air_conditioned'], notes: 'قوس خاص وسط يسار' },
  { number: 'T11', capacity: 4, section: 'private_booths', type: 'private', shape: 'rectangle', label: 'جلسة خاصة 3', position: { x: 230, y: 320 }, size: { width: 70, height: 50 }, features: ['quiet', 'booth', 'air_conditioned'], notes: 'قوس خاص كبير وسط' },
  { number: 'T12', capacity: 2, section: 'private_booths', type: 'private', shape: 'square', label: 'جلسة خاصة 4', position: { x: 350, y: 320 }, size: { width: 50, height: 50 }, features: ['quiet', 'booth', 'air_conditioned'], notes: 'قوس خاص يمين' },
  { number: 'T13', capacity: 2, section: 'private_booths', type: 'private', shape: 'square', label: 'جلسة خاصة 5', position: { x: 440, y: 320 }, size: { width: 50, height: 50 }, features: ['quiet', 'booth', 'air_conditioned'], notes: 'قوس خاص أقصى اليمين' },
  { number: 'T14', capacity: 4, section: 'private_booths', type: 'private', shape: 'rectangle', label: 'جلسة خاصة 6', position: { x: 40, y: 430 }, size: { width: 70, height: 50 }, features: ['quiet', 'booth', 'air_conditioned'], notes: 'قوس خاص كبير يسار' },
  { number: 'T15', capacity: 2, section: 'private_booths', type: 'private', shape: 'square', label: 'جلسة خاصة 7', position: { x: 160, y: 430 }, size: { width: 50, height: 50 }, features: ['quiet', 'booth', 'air_conditioned'], notes: 'قوس خاص وسط يسار' },
  { number: 'T16', capacity: 2, section: 'private_booths', type: 'private', shape: 'square', label: 'جلسة خاصة 8', position: { x: 270, y: 430 }, size: { width: 50, height: 50 }, features: ['quiet', 'booth', 'air_conditioned'], notes: 'قوس خاص وسط' },
  { number: 'T17', capacity: 2, section: 'private_booths', type: 'private', shape: 'square', label: 'جلسة خاصة 9', position: { x: 380, y: 430 }, size: { width: 50, height: 50 }, features: ['quiet', 'booth', 'air_conditioned'], notes: 'قوس خاص يمين' },

  // ========== المنطقة السفلية اليمنى - البار ==========
  { number: 'T18', capacity: 2, section: 'bar', type: 'bar', shape: 'square', label: 'منطقة البار', position: { x: 520, y: 320 }, size: { width: 45, height: 45 }, features: ['bar_seating', 'outlet'], notes: 'كرسي بار أول' },
  { number: 'T19', capacity: 2, section: 'bar', type: 'bar', shape: 'square', label: 'منطقة البار', position: { x: 600, y: 320 }, size: { width: 45, height: 45 }, features: ['bar_seating', 'outlet'], notes: 'كرسي بار ثاني' },
  { number: 'T20', capacity: 2, section: 'bar', type: 'bar', shape: 'square', label: 'منطقة البار', position: { x: 680, y: 320 }, size: { width: 45, height: 45 }, features: ['bar_seating', 'outlet'], notes: 'كرسي بار ثالث' },
  { number: 'T21', capacity: 2, section: 'bar', type: 'bar', shape: 'square', label: 'منطقة البار', position: { x: 760, y: 320 }, size: { width: 45, height: 45 }, features: ['bar_seating', 'outlet'], notes: 'كرسي بار رابع' },
  { number: 'T22', capacity: 8, section: 'bar', type: 'family', shape: 'rectangle', label: 'طاولة كبيرة', position: { x: 530, y: 430 }, size: { width: 110, height: 60 }, features: ['large_group', 'bar_area'], notes: 'طاولة 8 أشخاص بجانب البار' },
  { number: 'T23', capacity: 8, section: 'bar', type: 'family', shape: 'rectangle', label: 'طاولة كبيرة', position: { x: 680, y: 430 }, size: { width: 110, height: 60 }, features: ['large_group', 'bar_area'], notes: 'طاولة 8 أشخاص بجانب البار' },
  { number: 'T24', capacity: 2, section: 'bar', type: 'bar', shape: 'square', label: 'منطقة البار', position: { x: 520, y: 540 }, size: { width: 45, height: 45 }, features: ['bar_seating', 'outlet'], notes: 'كرسي بار سفلي أول' },
  { number: 'T25', capacity: 2, section: 'bar', type: 'bar', shape: 'square', label: 'منطقة البار', position: { x: 600, y: 540 }, size: { width: 45, height: 45 }, features: ['bar_seating', 'outlet'], notes: 'كرسي بار سفلي ثاني' },
  { number: 'T26', capacity: 2, section: 'bar', type: 'bar', shape: 'square', label: 'منطقة البار', position: { x: 680, y: 540 }, size: { width: 45, height: 45 }, features: ['bar_seating', 'outlet'], notes: 'كرسي بار سفلي ثالث' },
  { number: 'T27', capacity: 2, section: 'bar', type: 'bar', shape: 'square', label: 'منطقة البار', position: { x: 760, y: 540 }, size: { width: 45, height: 45 }, features: ['bar_seating', 'outlet'], notes: 'كرسي بار سفلي رابع' }
];

// ================================================
// ====== قائمة طعام بأسعار معقولة (بالدولار) ======
// ================================================
const MENU_ITEMS = [
  // ========== المقبلات ($2 - $6) ==========
  {
    title: 'حمص الشام الفاخر',
    description: 'حمص سوري فاخر بالطحينة وزيت الزيتون البكر والليمون مع رشة من البابريكا',
    price: 4,
    category: 'appetizer',
    prepTime: '5 min',
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1574605902282-05afcd2c9e04'
  },
  {
    title: 'متبل بيت الشام',
    description: 'باذنجان مشوي مع رمان وطحينة وجوز وصنوبر محمص',
    price: 3.5,
    category: 'appetizer',
    prepTime: '10 min',
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950'
  },
  {
    title: 'تبولة شامية',
    description: 'تبولة دمشقية طازجة مع برغل ناعم وبقدونس وطماطم ونعناع مع دبس الرمان',
    price: 3,
    category: 'appetizer',
    prepTime: '10 min',
    isPopular: false,
    image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe'
  },
  {
    title: 'فاتوش شامي',
    description: 'سلطة خضار طازجة مع خبز مقلي وصوماق وزيت زيتون',
    price: 2.5,
    category: 'appetizer',
    prepTime: '7 min',
    isPopular: false,
    image: null
  },
  {
    title: 'ورق عنب شامي',
    description: 'ورق عنب محشي بالأرز والبقدونس والطماطم والصنوبر',
    price: 5,
    category: 'appetizer',
    prepTime: '15 min',
    isPopular: false,
    image: 'https://images.unsplash.com/photo-1627662058963-4c3c2e1f8c6b'
  },
  {
    title: 'فلافل بيت الشام',
    description: 'فلافل شامية طازجة مع طحينة وخضار ومخلل لبن',
    price: 2.5,
    category: 'appetizer',
    prepTime: '5 min',
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1593001882391-e38acf1fa592'
  },

  // ========== الأطباق الرئيسية ($8 - $18) ==========
  {
    title: 'الكبة الشامية المشوية',
    description: 'الكبة السورية المشوية على الفحم مع خلطة بهارات شامية خاصة',
    price: 9,
    category: 'main',
    prepTime: '20 min',
    isPopular: true,
    isDailySpecial: true,
    image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641'
  },
  {
    title: 'الكبة باللبن الشامي',
    description: 'كرات الكبة المقلية مع اللبن الزبادي الشامي والثوم والنعناع',
    price: 10,
    category: 'main',
    prepTime: '25 min',
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641'
  },
  {
    title: 'المحاشي الشامية',
    description: 'تشكيلة محاشي شامية: كوسا، باذنجان، فلفل، ورق عنب مع صلصة الطماطم',
    price: 12,
    category: 'main',
    prepTime: '30 min',
    isPopular: false,
    image: 'https://images.unsplash.com/photo-1545247181-516773cae754'
  },
  {
    title: 'شيش طاووق بيت الشام',
    description: 'صدور دجاج متبلة بالثوم والليمون وزيت الزيتون مشوية على الفحم',
    price: 8,
    category: 'main',
    prepTime: '15 min',
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd'
  },
  {
    title: 'لحم مشوي شامي',
    description: 'شرائح لحم خروف طازج مشوية مع بهارات شامية خاصة وخضار مشوية',
    price: 14,
    category: 'main',
    prepTime: '20 min',
    isPopular: true,
    isDailySpecial: true,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947'
  },
  {
    title: 'كفتة شامية مشوية',
    description: 'كفتة لحم مفروم مع بقدونس وبصل وبهارات مشوية على الفحم',
    price: 9,
    category: 'main',
    prepTime: '15 min',
    isPopular: false,
    image: 'https://images.unsplash.com/photo-1562967914-608f82629710'
  },
  {
    title: 'صيادية سمك شامية',
    description: 'سمك طازج مشوي مع أرز بالبهارات الشامية وصوص الطحينة',
    price: 12,
    category: 'main',
    prepTime: '25 min',
    isPopular: false,
    image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2'
  },
  {
    title: 'يبرق شامي',
    description: 'ورق عنب بالفريكة واللحم المفروم والصنوبر مع اللبن',
    price: 10,
    category: 'main',
    prepTime: '30 min',
    isPopular: false,
    image: 'https://images.unsplash.com/photo-1627662058963-4c3c2e1f8c6b'
  },
  {
    title: 'مشاوي شامية مشكلة',
    description: 'تشكيلة مشاوي شامية: كفتة، شيش طاووق، لحم، كباب مع أرز وخضار',
    price: 18,
    category: 'main',
    prepTime: '25 min',
    isPopular: true,
    isDailySpecial: true,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947'
  },

  // ========== الحلويات ($3 - $6) ==========
  {
    title: 'بقلاوة شامية',
    description: 'بقلاوة شامية بالفستق الحلبي والقطر مع ماء الورد',
    price: 5,
    category: 'dessert',
    prepTime: '5 min',
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1509452631282-ae1b3d05c503'
  },
  {
    title: 'كنافة شامية',
    description: 'كنافة نابلسية بالجبنة النابلسية والقطر مع الفستق',
    price: 6,
    category: 'dessert',
    prepTime: '10 min',
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1509452631282-ae1b3d05c503'
  },
  {
    title: 'هريسة شامية',
    description: 'هريسة سورية بالفستق والقطر مع ماء الزهر',
    price: 4,
    category: 'dessert',
    prepTime: '5 min',
    isPopular: false,
    image: null
  },
  {
    title: 'معمول شامي',
    description: 'معمول سوري بالتمر والجوز مع ماء الورد',
    price: 3.5,
    category: 'dessert',
    prepTime: '5 min',
    isPopular: false,
    image: null
  },

  // ========== المشروبات ($1.5 - $5) ==========
  {
    title: 'عصير رمان شامي',
    description: 'عصير رمان طازج مع نعناع وثلج',
    price: 3,
    category: 'drink',
    prepTime: '5 min',
    isPopular: true,
    image: 'https://images.unsplash.com/photo-1613478223719-2ab802602423'
  },
  {
    title: 'قمر الدين الشامي',
    description: 'عصير قمر الدين البارد المنعش مع ماء الورد',
    price: 2.5,
    category: 'drink',
    prepTime: '5 min',
    isPopular: true,
    image: null
  },
  {
    title: 'قهوة عربية شامية',
    description: 'قهوة عربية مع هال وبهارات شامية',
    price: 2,
    category: 'drink',
    prepTime: '5 min',
    isPopular: false,
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd'
  },
  {
    title: 'شاي شامي',
    description: 'شاي أسود مع نعناع طازج وحبق',
    price: 1.5,
    category: 'drink',
    prepTime: '3 min',
    isPopular: false,
    image: null
  },
  {
    title: 'متة شامية',
    description: 'متة سورية مع أعشاب ونعناع',
    price: 2,
    category: 'drink',
    prepTime: '5 min',
    isPopular: false,
    image: null
  },
  {
    title: 'عرق سوس شامي',
    description: 'مشروب عرق سوس البارد المنعش مع ماء الورد',
    price: 2.5,
    category: 'drink',
    prepTime: '3 min',
    isPopular: false,
    image: null
  },
  {
    title: 'كوكتيل بيت الشام',
    description: 'كوكتيل فواكه طازجة مع عصير الرمان والبرتقال والفراولة',
    price: 5,
    category: 'drink',
    prepTime: '7 min',
    isPopular: true,
    image: null
  }
];

// ================================================
// REVIEW COMMENTS
// ================================================
const REVIEW_COMMENTS = [
  'تجربة طعام لا تُنسى في بيت الشام! الأكل فاخر والخدمة ممتازة.',
  'أجواء فاخرة وأنيقة، سأعود بالتأكيد. المكان مناسب للمناسبات الخاصة.',
  'الطعام لذيذ جداً والأسعار مناسبة للجودة العالية.',
  'أفضل مطعم فاخر في دمشق! المشاوي ممتازة والحلويات رائعة.',
  'قيمة ممتازة مقابل المال، وأجواء راقية جداً.',
  'خدمة عملاء ممتازة، طاقم عمل محترف وودود.',
  'الجلسة الخارجية رائعة جداً، أجواء هادئة مع الخضرة.',
  'أنصح بشدة بزيارة بيت الشام، تجربة راقية.',
  'اللحم المشوي كان مطهو بشكل مثالي، والتبولة طازجة.',
  'تشكيلة رائعة في القائمة، تناسب جميع الأذواق.',
  'مطعم فاخر ونظيف، يعكس صورة مشرفة للمطبخ الشامي.',
  'الحلويات رائعة، البقلاوة والكنافة ممتازة!',
  'مكان رائع للعائلات والمناسبات الخاصة.',
  'الخدمة سريعة والطعام لذيذ، يستحق الزيارة.',
  'من أفضل المطاعم في الشرق الأوسط، يستحق 5 نجوم.',
  'ديكور فاخر وأجواء راقية، أنصح به بشدة.',
  'الأسعار معقولة مقارنة بجودة الطعام والديكور.',
  'تجربة طعام شامية أصيلة بلمسة عصرية.',
  'الموظفون ودودون ومحترفون، شكراً لكم.',
  'سأزور مرة أخرى بالتأكيد، أعجبني كل شيء!',
  'الجلسات الخاصة توفر خصوصية ممتازة للمناسبات.',
  'المشاوي المشكلة كانت رائعة، أنصح بها بشدة.',
  'أجواء دمشقية أصيلة مع لمسات عصرية جميلة.',
  'مكان مثالي لعشاء رومانسي أو عائلي.',
  'المرة الأولى التي أزور فيها المطعم ولن تكون الأخيرة.'
];

// ================================================
// STAFF NAMES
// ================================================
const STAFF_DATA = [
  { name: 'أبو خالد الشامي', role: 'مدير المطعم', department: 'management', shift: 'morning', shiftTiming: { start: '09:00', end: '17:00' }, rating: 4.9 },
  { name: 'الشيف سمير الحلبي', role: 'شيف تنفيذي', department: 'kitchen', shift: 'morning', shiftTiming: { start: '08:00', end: '16:00' }, rating: 4.8 },
  { name: 'الشيف ناصر العلي', role: 'شيف مشاوي', department: 'kitchen', shift: 'evening', shiftTiming: { start: '16:00', end: '00:00' }, rating: 4.7 },
  { name: 'أبو أحمد الشامي', role: 'نادل أول', department: 'service', shift: 'evening', shiftTiming: { start: '16:00', end: '00:00' }, rating: 4.6 },
  { name: 'رامي الحسين', role: 'نادل', department: 'service', shift: 'morning', shiftTiming: { start: '09:00', end: '17:00' }, rating: 4.5 },
  { name: 'جورج توما', role: 'نادل', department: 'service', shift: 'evening', shiftTiming: { start: '16:00', end: '00:00' }, rating: 4.4 },
  { name: 'نزار الفاروق', role: 'محاسب', department: 'finance', shift: 'morning', shiftTiming: { start: '10:00', end: '18:00' }, rating: 4.5 },
  { name: 'محمد ديب', role: 'مساعد شيف', department: 'kitchen', shift: 'morning', shiftTiming: { start: '08:00', end: '16:00' }, rating: 4.3 },
  { name: 'يوسف عيسى', role: 'نادل', department: 'service', shift: 'night', shiftTiming: { start: '20:00', end: '02:00' }, rating: 4.2 }
];

// ================================================
// USERS
// ================================================
const USER_DATA = [
  { name: 'أحمد محمد', email: 'ahmed@tablebook.com', phone: '+963911111111' },
  { name: 'سارة علي', email: 'sara@example.com', phone: '+963922222222' },
  { name: 'محمد خالد', email: 'mohammed@example.com', phone: '+963933333333' },
  { name: 'فاطمة حسن', email: 'fatima@example.com', phone: '+963944444444' },
  { name: 'عمر إبراهيم', email: 'omar@example.com', phone: '+963955555555' },
  { name: 'ليلى سامر', email: 'laila@example.com', phone: '+963966666666' },
  { name: 'حسام الدين', email: 'hussam@example.com', phone: '+963977777777' },
  { name: 'نورا عبد الله', email: 'nora@example.com', phone: '+963988888888' },
  { name: 'خالد عيسى', email: 'khaled@example.com', phone: '+963999999999' },
  { name: 'هدى بشار', email: 'houda@example.com', phone: '+963911112222' }
];

// ================================================
// MODELS
// ================================================
let Admin, User, Restaurant, Booking, MenuItem, Review, Role, Staff, Schedule, Table;

// ================================================
// CONNECT TO DATABASE
// ================================================
async function connectDB() {
  try {
    const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/smarttable_admin';
    console.log(`📡 Connecting to MongoDB: ${mongoURI}`);

    await mongoose.connect(mongoURI);
    console.log('✅ MongoDB connected successfully');

    Admin = (await import('../models/Admin.js')).default;
    User = (await import('../models/User.js')).default;
    Restaurant = (await import('../models/Restaurant.js')).default;
    Booking = (await import('../models/Booking.js')).default;
    MenuItem = (await import('../models/MenuItem.js')).default;
    Review = (await import('../models/Review.js')).default;
    Role = (await import('../models/Role.js')).default;
    Staff = (await import('../models/Staff.js')).default;
    Schedule = (await import('../models/Schedule.js')).default;
    Table = (await import('../models/Table.js')).default;

    return true;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    return false;
  }
}

// ================================================
// DELETE ALL DATA FROM ALL COLLECTIONS
// ================================================
async function deleteAllData() {
  console.log('\n🗑️  DELETING ALL DATA FROM DATABASE...');

  const collections = [
    'admins', 'users', 'restaurants', 'bookings', 'menuitems',
    'reviews', 'roles', 'staffs', 'schedules', 'tables'
  ];

  let totalDeleted = 0;

  for (const collectionName of collections) {
    try {
      const collection = mongoose.connection.db.collection(collectionName);
      const result = await collection.deleteMany({});
      const count = result.deletedCount || 0;
      totalDeleted += count;
      console.log(`   ✅ Deleted ${count} documents from ${collectionName}`);
    } catch (err) {
      console.log(`   ⚠️ Could not clear ${collectionName}: ${err.message}`);
    }
  }

  console.log(`✅ Total documents deleted: ${totalDeleted}`);
  return totalDeleted;
}

// ================================================
// CREATE ADMIN
// ================================================
async function createAdmin() {
  console.log('\n👑 Creating admin account...');

  const adminData = {
    name: 'مدير النظام',
    email: 'admin@smarttable.com',
    password: DEFAULT_PASSWORD,
    role: 'super_admin',
    permissions: ['all'],
    isActive: true
  };

  const existing = await Admin.findOne({ email: adminData.email });
  if (existing) {
    existing.password = DEFAULT_PASSWORD;
    await existing.save();
    console.log(`   ✅ Updated admin: ${adminData.email}`);
    return existing;
  }

  const admin = await Admin.create(adminData);
  console.log(`   ✅ Created admin: ${adminData.email} - Password: ${DEFAULT_PASSWORD}`);
  return admin;
}

// ================================================
// CREATE USERS
// ================================================
async function createUsers() {
  console.log('\n👤 Creating user accounts...');

  const createdUsers = [];

  for (const userData of USER_DATA) {
    const existing = await User.findOne({ email: userData.email });
    if (existing) {
      existing.name = userData.name;
      existing.phone = userData.phone;
      existing.password = DEFAULT_PASSWORD;
      await existing.save();
      createdUsers.push(existing);
      console.log(`   ✅ Updated user: ${userData.name} (${userData.email})`);
    } else {
      const user = await User.create({
        ...userData,
        password: DEFAULT_PASSWORD,
        role: 'customer',
        status: 'active',
        isActive: true,
        emailVerified: true
      });
      createdUsers.push(user);
      console.log(`   ✅ Created user: ${userData.name} (${userData.email}) - Password: ${DEFAULT_PASSWORD}`);
    }
  }

  return createdUsers;
}

// ================================================
// CREATE RESTAURANT
// ================================================
async function createRestaurant() {
  console.log('\n🏪 Creating Syrian restaurant: بيت الشام...');

  const restaurantData = {
    name: RESTAURANT_DATA.name,
    location: RESTAURANT_DATA.location,
    city: RESTAURANT_DATA.city,
    category: RESTAURANT_DATA.category,
    status: RESTAURANT_DATA.status,
    owner: RESTAURANT_DATA.owner,
    email: RESTAURANT_DATA.email,
    phone: RESTAURANT_DATA.phone,
    tables: RESTAURANT_DATA.tables,
    openingHours: RESTAURANT_DATA.openingHours,
    description: RESTAURANT_DATA.description,
    features: RESTAURANT_DATA.features,
    establishedYear: RESTAURANT_DATA.establishedYear,
    averageCostForTwo: RESTAURANT_DATA.averageCostForTwo,
    deliveryAvailable: RESTAURANT_DATA.deliveryAvailable,
    takeawayAvailable: RESTAURANT_DATA.takeawayAvailable,
    reservationRequired: RESTAURANT_DATA.reservationRequired,
    dressCode: RESTAURANT_DATA.dressCode,
    parkingAvailable: RESTAURANT_DATA.parkingAvailable,
    languagesSpoken: RESTAURANT_DATA.languagesSpoken,
    workingHours: RESTAURANT_DATA.workingHours,
    coordinates: RESTAURANT_DATA.coordinates,
    address: RESTAURANT_DATA.address,
    socialMedia: RESTAURANT_DATA.socialMedia,
    prepayment: RESTAURANT_DATA.prepayment,
    rating: getRandomRating(),
    reviewsCount: getRandomNumber(80, 200),
    totalRatings: getRandomNumber(80, 200),
    totalBookings: getRandomNumber(300, 800),
    revenue: getRandomNumber(50000, 150000), // تم التخفيض إلى 50,000 - 150,000 دولار
    commission: getRandomNumber(3000, 8000), // تم التخفيض إلى 3,000 - 8,000 دولار
    ratingBreakdown: { '5': 60, '4': 30, '3': 15, '2': 5, '1': 2 },
    isActive: true,
    image: RESTAURANT_IMAGES.mainHall,
    gallery: [
      {
        url: 'https://z-cdn-media.chatglm.cn/files/c0ebdc5d-a014-41cd-87ed-4ae3e38a4b6a.jpeg?auth_key=1881848868-cb69e36abb07464394a1554714e4efb1-0-e824df4df0b04bc874c4ef45f6cced18',
        caption: 'القاعة الرئيسية - كراسي زرقاء مكسوة طويلة مع طاولات خشبية وأدوات مائدة مرتبة ولوحات على الجدران',
        isPrimary: true,
        uploadedAt: new Date()
      },
      {
        url: 'https://z-cdn-media.chatglm.cn/files/62d4c3e0-6177-42ff-a113-01eebeff3b2a.jpeg?auth_key=1881848868-785390d8e5844f779e2e384123cce735-0-f82861cc01d20bfe9d5120cff7f876c0',
        caption: 'الجلسات الخاصة - أقواس خشبية مع كراسي زرقاء داكنة وطاولات خشبية وثريات معلقة ولوحات جدارية',
        isPrimary: false,
        uploadedAt: new Date()
      },
      {
        url: 'https://z-cdn-media.chatglm.cn/files/f7869beb-31e1-4b7e-b47d-ab9bace7d987.jpeg?auth_key=1881848868-403c87da8b1b4801bfac9ba52102fefd-0-a3198e5970eef5ed6c9bde0461ff6311',
        caption: 'منطقة البار - بار رخامي طويل مع كراسي عالية مكسوة ورفوف خشبية للزجاجات وأرضية مزخرفة',
        isPrimary: false,
        uploadedAt: new Date()
      },
      {
        url: 'https://z-cdn-media.chatglm.cn/files/912a1d4f-6889-498a-b7bb-c00a14060111.jpeg?auth_key=1881848868-d388d5c0e53249eaa7a950a1b58ec899-0-f8ade8b96f4a3d12e280c538b17d9652',
        caption: 'الجلسة الخارجية - طاولة دائرية بيضاء مع كراسي ملتوية ملونة وزهور وخضرى على أرضية خشبية وحائط طوب',
        isPrimary: false,
        uploadedAt: new Date()
      },
      {
        url: 'https://z-cdn-media.chatglm.cn/files/d52970cf-2d33-42d9-b9b3-5f24fd9cc54b.jpeg?auth_key=1881848868-b37e3822dc374ac3bff950a38bee54a3-0-ebc21248d59d07c07380abf90330fb8a',
        caption: 'أصناف الطعام - برجر وبطاطس مقلية وأطباق صغيرة ومقليات على أطباق خشبية داكنة',
        isPrimary: false,
        uploadedAt: new Date()
      }
    ]
  };

  const existing = await Restaurant.findOne({ email: restaurantData.email });
  let restaurant;

  if (existing) {
    Object.keys(restaurantData).forEach(key => {
      if (key !== '_id' && key !== 'createdAt' && key !== 'updatedAt') {
        existing[key] = restaurantData[key];
      }
    });
    existing.password = DEFAULT_PASSWORD;
    await existing.save();
    restaurant = existing;
    console.log(`   ✅ Updated restaurant: ${restaurant.name} (${restaurant.city})`);
  } else {
    restaurant = await Restaurant.create({
      ...restaurantData,
      password: DEFAULT_PASSWORD
    });
    console.log(`   ✅ Created restaurant: ${restaurant.name} (${restaurant.city})`);
  }

  console.log(`      📍 Location: ${restaurant.location}`);
  console.log(`      ⭐ Rating: ${restaurant.rating} (${restaurant.reviewsCount} reviews)`);
  console.log(`      🪑 Tables: ${restaurant.tables} (بناءً على المخطط 2D)`);
  console.log(`      🖼️  Gallery: 5 actual restaurant photos`);
  console.log(`      🔑 Password: ${DEFAULT_PASSWORD}`);

  return restaurant;
}

// ================================================
// CREATE TABLES
// ================================================
async function createTables(restaurant) {
  console.log('\n🪑 Creating tables based on 2D floor plan (27 tables)...');

  let created = 0;
  const sectionStats = {};

  for (const config of TABLE_CONFIGS_FROM_FLOOR_PLAN) {
    const tableData = {
      restaurantId: restaurant._id,
      number: config.number,
      capacity: config.capacity,
      section: config.section,
      type: config.type,
      shape: config.shape,
      status: 'available',
      isActive: true,
      label: config.label,
      features: config.features || [],
      notes: config.notes || '',
      position: {
        x: config.position.x,
        y: config.position.y
      },
      size: config.size || { width: 50, height: 50 }
    };

    const existing = await Table.findOne({
      restaurantId: restaurant._id,
      number: config.number
    });

    if (!existing) {
      await Table.create(tableData);
      created++;
    } else {
      await Table.updateOne({ _id: existing._id }, { $set: tableData });
      created++;
    }

    if (!sectionStats[config.section]) {
      sectionStats[config.section] = { count: 0, totalCapacity: 0 };
    }
    sectionStats[config.section].count++;
    sectionStats[config.section].totalCapacity += config.capacity;
  }

  console.log(`   ✅ Created/updated ${created} tables\n`);
  console.log('   📊 Section Breakdown:');
  for (const [section, stats] of Object.entries(sectionStats)) {
    const sectionNames = {
      'main_hall': 'القاعة الرئيسية',
      'private_booths': 'الجلسات الخاصة (الأقواس)',
      'bar': 'منطقة البار (Table Bar)'
    };
    console.log(`      • ${sectionNames[section] || section}: ${stats.count} طاولة (${stats.totalCapacity} مقعد)`);
  }
}

// ================================================
// CREATE MENU ITEMS
// ================================================
async function createMenuItems(restaurant) {
  console.log('\n🍽️ Creating Syrian menu items...');
  let created = 0;

  for (const itemData of MENU_ITEMS) {
    const menuData = {
      ...itemData,
      restaurantId: restaurant._id,
      isAvailable: true,
      isActive: true,
      isPopular: itemData.isPopular || Math.random() > 0.7,
      isDailySpecial: itemData.isDailySpecial || Math.random() > 0.85,
      rating: getRandomNumber(4, 5),
      soldToday: getRandomNumber(0, 30)
    };

    const existing = await MenuItem.findOne({
      restaurantId: restaurant._id,
      title: itemData.title
    });

    if (!existing) {
      await MenuItem.create(menuData);
      created++;
    } else {
      await MenuItem.updateOne({ _id: existing._id }, { $set: menuData });
      created++;
    }
  }

  console.log(`   ✅ Created/updated ${created} menu items`);
}

// ================================================
// CREATE ROLES
// ================================================
async function createRoles(restaurant) {
  console.log('\n🔐 Creating restaurant roles...');

  const roles = [
    { name: 'صاحب المطعم', department: 'management', level: 10, isDefault: true, description: 'صلاحيات كاملة' },
    { name: 'مدير', department: 'management', level: 8, isDefault: true, description: 'إدارة العمليات' },
    { name: 'شيف', department: 'kitchen', level: 5, isDefault: true, description: 'إدارة المطبخ' },
    { name: 'نادل', department: 'service', level: 3, isDefault: true, description: 'خدمة الزبائن' },
    { name: 'محاسب', department: 'finance', level: 4, isDefault: true, description: 'المدفوعات' }
  ];

  let created = 0;

  for (const roleData of roles) {
    const existing = await Role.findOne({
      restaurantId: restaurant._id,
      name: roleData.name
    });

    const permissions = [
      { module: 'dashboard', actions: ['view'] },
      { module: 'orders', actions: ['view', 'create', 'edit'] },
      { module: 'tables', actions: ['view', 'edit'] },
      { module: 'staff', actions: ['view'] }
    ];

    if (!existing) {
      await Role.create({
        ...roleData,
        restaurantId: restaurant._id,
        isActive: true,
        permissions
      });
      created++;
    }
  }

  console.log(`   ✅ Created/updated ${created} roles`);
}

// ================================================
// CREATE STAFF
// ================================================
async function createStaff(restaurant) {
  console.log('\n👨‍🍳 Creating staff members...');
  let created = 0;
  let staffIdCounter = 1;

  const domain = 'restaurant.com';

  for (const staffData of STAFF_DATA) {
    const email = `staff${String(staffIdCounter).padStart(2, '0')}@${domain}`;
    const uniqueIdNumber = `STF${String(staffIdCounter++).padStart(4, '0')}`;

    const existing = await Staff.findOne({
      restaurantId: restaurant._id,
      email: email
    });

    const staff = {
      restaurantId: restaurant._id,
      name: staffData.name,
      email: email,
      phone: `+963${String(950000000 + created).slice(0, 8)}`,
      role: staffData.role,
      department: staffData.department,
      shift: staffData.shift,
      shiftTiming: staffData.shiftTiming,
      idNumber: uniqueIdNumber,
      status: 'active',
      isActive: true,
      rating: staffData.rating,
      joinDate: getRandomDate(new Date(2023, 0, 1), new Date()),
      address: {
        street: 'دمشق',
        city: 'دمشق',
        country: 'سوريا'
      }
    };

    if (!existing) {
      await Staff.create(staff);
      created++;
      console.log(`   ✅ Created staff: ${staffData.name} (${email})`);
    } else {
      await Staff.updateOne({ _id: existing._id }, { $set: staff });
      created++;
      console.log(`   ✅ Updated staff: ${staffData.name} (${email})`);
    }
  }

  console.log(`   ✅ Created/updated ${created} staff members`);
}

// ================================================
// GENERATE REVIEWS
// ================================================
async function generateReviews(restaurant, users) {
  console.log('\n⭐ Generating reviews...');

  const reviews = [];
  const reviewCount = getRandomNumber(15, 25);

  const reviewImages = [
    'https://z-cdn-media.chatglm.cn/files/c0ebdc5d-a014-41cd-87ed-4ae3e38a4b6a.jpeg?auth_key=1881848868-cb69e36abb07464394a1554714e4efb1-0-e824df4df0b04bc874c4ef45f6cced18',
    'https://z-cdn-media.chatglm.cn/files/62d4c3e0-6177-42ff-a113-01eebeff3b2a.jpeg?auth_key=1881848868-785390d8e5844f779e2e384123cce735-0-f82861cc01d20bfe9d5120cff7f876c0',
    'https://z-cdn-media.chatglm.cn/files/f7869beb-31e1-4b7e-b47d-ab9bace7d987.jpeg?auth_key=1881848868-403c87da8b1b4801bfac9ba52102fefd-0-a3198e5970eef5ed6c9bde0461ff6311',
    'https://z-cdn-media.chatglm.cn/files/912a1d4f-6889-498a-b7bb-c00a14060111.jpeg?auth_key=1881848868-d388d5c0e53249eaa7a950a1b58ec899-0-f8ade8b96f4a3d12e280c538b17d9652',
    'https://z-cdn-media.chatglm.cn/files/d52970cf-2d33-42d9-b9b3-5f24fd9cc54b.jpeg?auth_key=1881848868-b37e3822dc374ac3bff950a38bee54a3-0-ebc21248d59d07c07380abf90330fb8a'
  ];

  for (let i = 0; i < Math.min(reviewCount, users.length * 2); i++) {
    const user = users[i % users.length];
    const rating = getRandomNumber(3, 5);
    const comment = REVIEW_COMMENTS[i % REVIEW_COMMENTS.length];

    const existing = await Review.findOne({
      restaurant: restaurant._id,
      user: user._id
    });

    if (!existing) {
      const review = {
        restaurant: restaurant._id,
        user: user._id,
        userName: user.name,
        userAvatar: user.avatar,
        rating: rating,
        comment: comment,
        images: Math.random() > 0.7 ? [getRandomItem(reviewImages)] : [],
        likes: getRandomNumber(0, 30),
        visitDate: getRandomDate(new Date(2024, 0, 1), new Date()),
        createdAt: getRandomDate(new Date(2024, 0, 1), new Date())
      };
      reviews.push(review);
    }
  }

  if (reviews.length > 0) {
    await Review.insertMany(reviews);
  }

  console.log(`   ✅ Created ${reviews.length} reviews (with actual restaurant photos)`);

  const allReviews = await Review.find({ restaurant: restaurant._id });
  if (allReviews.length > 0) {
    const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
    const breakdown = { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 };
    allReviews.forEach(r => {
      const rounded = Math.floor(r.rating);
      if (rounded >= 1 && rounded <= 5) breakdown[rounded]++;
    });

    await Restaurant.findByIdAndUpdate(restaurant._id, {
      rating: parseFloat(avgRating.toFixed(1)),
      reviewsCount: allReviews.length,
      totalRatings: allReviews.length,
      ratingBreakdown: breakdown
    });
  }
}

// ================================================
// GENERATE BOOKINGS
// ================================================
async function generateBookings(restaurant, users) {
  console.log('\n📅 Generating bookings...');

  const bookings = [];
  const statuses = ['confirmed', 'completed', 'cancelled', 'pending'];
  const paymentMethods = ['cash', 'card', 'wallet'];
  const paymentStatuses = ['paid', 'pending', 'paid'];
  const bookingCount = getRandomNumber(30, 50);

  const startDate = new Date(2024, 0, 1);
  const endDate = new Date(2025, 11, 31);

  const bookableSections = ['main_hall', 'private_booths', 'bar'];

  for (let i = 0; i < bookingCount; i++) {
    const user = users[i % users.length];
    const guests = getRandomNumber(1, 8);
    const date = getRandomDate(startDate, endDate);
    const time = getRandomTime();
    const status = getRandomItem(statuses);
    const totalAmount = getRandomNumber(20, 100); // تم التخفيض إلى 20-100 دولار
    const section = getRandomItem(bookableSections);

    const bookingNumber = `BK-${date.getFullYear()}${(date.getMonth() + 1).toString().padStart(2, '0')}${date.getDate().toString().padStart(2, '0')}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    const booking = {
      bookingNumber: bookingNumber,
      user: user._id,
      restaurant: restaurant._id,
      restaurantName: restaurant.name,
      date: date,
      time: time,
      guests: guests,
      tableType: guests >= 6 ? 'family' : 'regular',
      tableSection: section,
      status: status,
      payment: {
        method: getRandomItem(paymentMethods),
        status: getRandomItem(paymentStatuses),
        amount: totalAmount,
        currency: 'USD'
      },
      customerInfo: {
        name: user.name,
        email: user.email,
        phone: user.phone
      },
      totals: {
        subtotal: totalAmount * 0.8,
        tax: totalAmount * 0.15,
        serviceCharge: totalAmount * 0.05,
        total: totalAmount
      },
      source: getRandomItem(['web', 'mobile', 'phone']),
      createdAt: getRandomDate(new Date(2024, 0, 1), new Date())
    };

    bookings.push(booking);
  }

  if (bookings.length > 0) {
    await Booking.insertMany(bookings);
  }

  console.log(`   ✅ Created ${bookings.length} bookings`);
}

// ================================================
// DISPLAY STATISTICS
// ================================================
async function getStatistics(restaurant) {
  const [tableCount, menuCount, reviewCount, bookingCount, staffCount, roleCount] = await Promise.all([
    Table.countDocuments({ restaurantId: restaurant._id }),
    MenuItem.countDocuments({ restaurantId: restaurant._id }),
    Review.countDocuments({ restaurant: restaurant._id }),
    Booking.countDocuments({ restaurant: restaurant._id }),
    Staff.countDocuments({ restaurantId: restaurant._id }),
    Role.countDocuments({ restaurantId: restaurant._id })
  ]);

  const users = await User.find({});

  const tableStats = await Table.aggregate([
    { $match: { restaurantId: restaurant._id } },
    { $group: { _id: '$section', count: { $sum: 1 }, totalCapacity: { $sum: '$capacity' } } }
  ]);

  return {
    restaurant,
    tableCount,
    menuCount,
    reviewCount,
    bookingCount,
    staffCount,
    roleCount,
    userCount: users.length,
    tableStats
  };
}

// ================================================
// MAIN FUNCTION
// ================================================
async function main() {
  console.log('\n');
  console.log('╔══════════════════════════════════════════════════════════════════════════════╗');
  console.log('║              SEED SYRIAN RESTAURANT - 5 ACTUAL PHOTOS                       ║');
  console.log('║                                                                              ║');
  console.log('║  🕌 Restaurant: بيت الشام - Damascus, Syria                                 ║');
  console.log('║  🖼️  Images: 5 actual restaurant photos only                                 ║');
  console.log('║  🪑 Tables: 27 tables based on 2D floor plan                                ║');
  console.log('║  💰 Prices: Reduced to reasonable amounts (USD)                             ║');
  console.log('║  ⚠️  ALL OLD DATA WILL BE DELETED!                                          ║');
  console.log('║  ⚠️  All passwords: 00000000                                                 ║');
  console.log('╚══════════════════════════════════════════════════════════════════════════════╝');
  console.log('\n');
  console.log('   📸 Gallery Images (5 photos):');
  console.log('      1. القاعة الرئيسية - كراسي زرقاء مكسوة + طاولات خشبية + أدوات مائدة');
  console.log('      2. الجلسات الخاصة - أقواس خشبية + كراسي زرقاء + ثريات معلقة');
  console.log('      3. منطقة البار - بار رخامي + كراسي عالية مكسوة + رفوف خشبية');
  console.log('      4. الجلسة الخارجية - طاولة دائرية + كراسي ملتوية ملونة + خضرى + طوب');
  console.log('      5. أصناف الطعام - برجر + بطاطس + أطباق صغيرة + مقليات');
  console.log('\n');
  console.log('   💰 Price Guide (USD):');
  console.log('      • المقبلات: $2 - $6');
  console.log('      • الأطباق الرئيسية: $8 - $18');
  console.log('      • الحلويات: $3 - $6');
  console.log('      • المشروبات: $1.5 - $5');
  console.log('      • متوسط تكلفة لشخصين: $25');
  console.log('      • الدفع المسبق: $5');
  console.log('\n');

  const confirm = await askQuestion('⚠️  This will DELETE ALL DATA and create بيت الشام with 5 photos & 27 tables. Continue? (y/N): ');

  if (confirm.toLowerCase() !== 'y') {
    console.log('\n❌ Operation cancelled.');
    process.exit(0);
  }

  const connected = await connectDB();
  if (!connected) {
    console.log('❌ Failed to connect to database.');
    process.exit(1);
  }

  await deleteAllData();
  await createAdmin();
  const users = await createUsers();
  const restaurant = await createRestaurant();
  await createTables(restaurant);
  await createMenuItems(restaurant);
  await createRoles(restaurant);
  await createStaff(restaurant);
  await generateReviews(restaurant, users);
  await generateBookings(restaurant, users);

  const stats = await getStatistics(restaurant);

  await mongoose.disconnect();

  const sectionNames = {
    'main_hall': 'القاعة الرئيسية',
    'private_booths': 'الجلسات الخاصة',
    'bar': 'منطقة البار'
  };
  let tableBreakdown = '';
  for (const stat of stats.tableStats) {
    tableBreakdown += `\n║     • ${sectionNames[stat._id] || stat._id}: ${stat.count} طاولة (${stat.totalCapacity} مقعد)`;
  }

  console.log('\n');
  console.log('╔══════════════════════════════════════════════════════════════════════════════╗');
  console.log('║                    ✅ RESTAURANT SEEDED SUCCESSFULLY!                        ║');
  console.log('╠══════════════════════════════════════════════════════════════════════════════╣');
  console.log('║                                                                              ║');
  console.log(`║  🕌 Restaurant: ${stats.restaurant.name}                                       ║`);
  console.log(`║  📍 Location: ${stats.restaurant.city} - ${stats.restaurant.location}               ║`);
  console.log(`║  ⭐ Rating: ${stats.restaurant.rating} (${stats.restaurant.reviewsCount} reviews)    ║`);
  console.log('║                                                                              ║');
  console.log(`║  📊 Statistics:                                                               ║`);
  console.log(`║     • ${stats.tableCount} Tables (from 2D floor plan)${tableBreakdown}            ║`);
  console.log(`║     • ${stats.menuCount} Menu Items (USD prices)                              ║`);
  console.log(`║     • ${stats.reviewCount} Reviews                                             ║`);
  console.log(`║     • ${stats.bookingCount} Bookings (USD)                                    ║`);
  console.log(`║     • ${stats.staffCount} Staff Members                                        ║`);
  console.log(`║     • ${stats.roleCount} Roles                                                ║`);
  console.log(`║     • ${stats.userCount} Users                                                ║`);
  console.log('║                                                                              ║');
  console.log(`║  💰 Average cost for two: $${restaurant.averageCostForTwo}                      ║`);
  console.log(`║  💰 Prepayment required: $${restaurant.prepayment.amount}                      ║`);
  console.log('║                                                                              ║');
  console.log('║  🔑 Login Credentials:                                                       ║');
  console.log('║                                                                              ║');
  console.log(`║  🏪 Restaurant Login:                                                         ║`);
  console.log(`║     Email: ${restaurant.email}                                                ║`);
  console.log(`║     Password: ${DEFAULT_PASSWORD}                                             ║`);
  console.log('║                                                                              ║');
  console.log(`║  👑 Admin Login:                                                              ║`);
  console.log(`║     Email: admin@smarttable.com                                              ║`);
  console.log(`║     Password: ${DEFAULT_PASSWORD}                                             ║`);
  console.log('║                                                                              ║');
  console.log(`║  👤 User Login (example):                                                     ║`);
  console.log(`║     Email: ahmed@tablebook.com                                               ║`);
  console.log(`║     Password: ${DEFAULT_PASSWORD}                                             ║`);
  console.log('║                                                                              ║');
  console.log(`║  🔐 ALL PASSWORDS: ${DEFAULT_PASSWORD}                                         ║`);
  console.log('║                                                                              ║');
  console.log('╚══════════════════════════════════════════════════════════════════════════════╝');
  console.log('\n');

  process.exit(0);
}

main().catch((error) => {
  console.error('❌ Script error:', error);
  process.exit(1);
});