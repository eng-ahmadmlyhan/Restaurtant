// frontend/src/utils/imageUtils.js

const API_URL = 'http://localhost:5000';

/**
 * الحصول على URL كامل للصورة
 * @param {string} imagePath - مسار الصورة النسبي أو المطلق
 * @returns {string} - URL كامل للصورة
 */
export const getImageUrl = (imagePath) => {
  if (!imagePath) return null;
  
  // إذا كان المسار يبدأ بـ http، فهو رابط كامل
  if (imagePath.startsWith('http')) {
    return imagePath;
  }
  
  // إذا كان المسار يبدأ بـ /uploads
  if (imagePath.startsWith('/uploads')) {
    return `${API_URL}${imagePath}`;
  }
  
  return imagePath;
};

/**
 * الحصول على الصورة الرمزية للمستخدم
 * @param {Object} user - كائن المستخدم
 * @returns {string} - URL الصورة الرمزية
 */
export const getUserAvatar = (user) => {
  if (!user) return null;
  
  if (user.avatar) {
    // إذا كانت الصورة من ui-avatars.com (افتراضية)
    if (user.avatar.includes('ui-avatars.com')) {
      return user.avatar;
    }
    
    // إذا كانت الصورة مرفوعة
    return getImageUrl(user.avatar);
  }
  
  // صورة افتراضية
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'User')}&background=3b82f6&color=fff&bold=true&size=128`;
};

/**
 * إضافة timestamp لتجنب الكاش
 * @param {string} url - URL الصورة
 * @returns {string} - URL مع timestamp
 */
export const addTimestamp = (url) => {
  if (!url) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}t=${Date.now()}`;
};

/**
 * التحقق من وجود الصورة
 * @param {string} url - URL الصورة
 * @returns {Promise<boolean>} - هل الصورة موجودة
 */
export const checkImageExists = (url) => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
};