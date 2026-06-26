export const safeString = (value, defaultValue = '') => {
  if (value === null || value === undefined) {
    return defaultValue;
  }
  
  if (typeof value === 'string') {
    return value;
  }
  
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  
  if (typeof value === 'object') {
    if (value.name && typeof value.name === 'string') {
      return value.name;
    }
    if (value.title && typeof value.title === 'string') {
      return value.title;
    }
    if (value.email && typeof value.email === 'string') {
      return value.email;
    }
    if (value.country && typeof value.country === 'string') {
      return value.country;
    }
    if (value.city && typeof value.city === 'string') {
      return value.city;
    }
    if (value.toString && value.toString !== Object.prototype.toString) {
      const str = value.toString();
      if (str !== '[object Object]') {
        return str;
      }
    }
    if (Object.keys(value).length === 0) {
      return defaultValue;
    }
    console.warn('Object being converted to string:', value);
    return JSON.stringify(value);
  }
  
  return defaultValue;
};

export const sanitizeObject = (obj, fieldsToCheck = []) => {
  if (!obj || typeof obj !== 'object') {
    return obj;
  }
  
  const sanitized = { ...obj };
  
  if (fieldsToCheck.length > 0) {
    fieldsToCheck.forEach(field => {
      if (field in sanitized) {
        sanitized[field] = safeString(sanitized[field], '');
      }
    });
  } else {
    for (const key in sanitized) {
      if (Object.prototype.hasOwnProperty.call(sanitized, key)) {
        sanitized[key] = safeString(sanitized[key], '');
      }
    }
  }
  
  return sanitized;
};

export const sanitizeRestaurantData = (restaurantData) => {
  if (!restaurantData) return null;
  
  const fieldsToSanitize = [
    'name', 'email', 'phone', 'address', 'city', 
    'country', 'cuisine', 'description', 'website'
  ];
  
  return sanitizeObject(restaurantData, fieldsToSanitize);
};

export const sanitizeBookingData = (bookingData) => {
  if (!bookingData) return null;
  
  const sanitized = { ...bookingData };
  
  if (sanitized.customerInfo) {
    sanitized.customerInfo = sanitizeObject(sanitized.customerInfo, [
      'name', 'email', 'phone', 'notes'
    ]);
  }
  
  if (sanitized.user) {
    sanitized.user = sanitizeObject(sanitized.user, [
      'name', 'email', 'phone'
    ]);
  }
  
  return sanitized;
};