import React, { useState } from 'react';
import { X, Upload, ImageIcon, Images, Star, Edit2, Trash } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30000,
});

const AddRestaurantModal = ({
  isOpen,
  onClose,
  onSuccess,
  getAuthHeaders,
  showNotification,
}) => {
  const [loading, setLoading] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);
  const [galleryFiles, setGalleryFiles] = useState([]);
  
  const [restaurantForm, setRestaurantForm] = useState({
    id: null,
    name: '',
    location: '',
    city: '',
    category: '',
    status: 'pending',
    rating: 0,
    reviewsCount: 0,
    totalRatings: 0,
    ratingBreakdown: { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 },
    reviews: [],
    image: '',
    gallery: [],
    joinedDate: new Date().toISOString().split('T')[0],
    owner: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    totalBookings: 0,
    revenue: 0,
    commission: 0,
    tables: 0,
    openingHours: '',
    description: '',
    features: [],
    address: {
      country: 'Saudi Arabia'
    }
  });

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    
    if (name.startsWith('address.')) {
      const addressField = name.split('.')[1];
      setRestaurantForm(prev => ({
        ...prev,
        address: {
          ...prev.address,
          [addressField]: value
        }
      }));
    } else {
      setRestaurantForm(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleRatingChange = (e) => {
    const value = parseFloat(e.target.value);
    if (value >= 0 && value <= 5) {
      setRestaurantForm(prev => ({
        ...prev,
        rating: value
      }));
    }
  };

  const handleReviewsCountChange = (e) => {
    const value = parseInt(e.target.value) || 0;
    setRestaurantForm(prev => ({
      ...prev,
      reviewsCount: value
    }));
  };

  const handleFeaturesChange = (e) => {
    const features = e.target.value.split(',').map(f => f.trim());
    setRestaurantForm(prev => ({
      ...prev,
      features: features
    }));
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      console.log('📸 Main image selected:', file.name, file.size, file.type);
      
      if (file.size > 5 * 1024 * 1024) {
        showNotification('error', 'File size must be less than 5MB');
        return;
      }

      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        showNotification('error', 'Only JPG, PNG, GIF and WEBP images are allowed');
        return;
      }

      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
        console.log('✅ Main image preview created');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGalleryUpload = (e) => {
    const files = Array.from(e.target.files || []);
    console.log('📸 Gallery files selected:', files.length);
    
    if (files.length > 10) {
      showNotification('error', 'Maximum 10 images allowed');
      return;
    }
    
    const validFiles = [];
    const invalidFiles = [];
    
    files.forEach(file => {
      if (file.size > 5 * 1024 * 1024) {
        invalidFiles.push(file.name);
      } else {
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (allowedTypes.includes(file.type)) {
          validFiles.push(file);
        } else {
          invalidFiles.push(file.name);
        }
      }
    });
    
    if (invalidFiles.length > 0) {
      showNotification('error', `Invalid files: ${invalidFiles.join(', ')}. Only JPG, PNG, GIF, WEBP under 5MB allowed`);
      return;
    }
    
    // تحديث galleryFiles بإضافة الملفات الجديدة
    setGalleryFiles(prev => [...prev, ...validFiles]);
    
    // إنشاء معاينات للصور
    const previews = [];
    let loadedCount = 0;
    
    validFiles.forEach((file, index) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const newImage = {
          id: `temp-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`,
          url: reader.result,
          file: file,
          caption: '',
          isPrimary: galleryImages.length === 0 && index === 0,
          isNew: true
        };
        previews.push(newImage);
        loadedCount++;
        
        if (loadedCount === validFiles.length) {
          setGalleryImages(prev => [...prev, ...previews]);
          console.log(`✅ ${previews.length} gallery previews created`);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveGalleryImage = (imageId) => {
    setGalleryImages(prev => prev.filter(img => img.id !== imageId));
    setGalleryFiles(prev => prev.filter((_, index) => {
      const image = galleryImages[index];
      return image && image.id !== imageId;
    }));
  };

  const handleUpdateImageCaption = (imageId, caption) => {
    setGalleryImages(prev => prev.map(img => 
      img.id === imageId ? { ...img, caption } : img
    ));
  };

  const handleSetPrimaryImage = (imageId) => {
    setGalleryImages(prev => prev.map(img => ({
      ...img,
      isPrimary: img.id === imageId
    })));
  };

  const uploadImage = async () => {
    if (!imageFile) return null;

    const formData = new FormData();
    formData.append('image', imageFile);

    try {
      console.log('📤 Uploading main image...');
      const response = await apiClient.post(
        '/api/admin/restaurants/upload-image',
        formData,
        {
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      
      if (response.data.success && response.data.data?.imageUrl) {
        console.log('✅ Main image uploaded:', response.data.data.imageUrl);
        return response.data.data.imageUrl;
      }
      console.warn('⚠️ Upload response:', response.data);
      return null;
    } catch (error) {
      console.error('❌ Upload error:', error);
      if (error.response?.status === 401) {
        showNotification('error', 'Session expired. Please login again');
      } else {
        showNotification('error', error.response?.data?.message || 'Error uploading image');
      }
      return null;
    }
  };

  const uploadGalleryImages = async (restaurantId) => {
    if (!galleryFiles.length) {
      console.log('ℹ️ No gallery files to upload');
      return [];
    }
    
    console.log(`📤 Uploading ${galleryFiles.length} gallery images...`);
    
    const formData = new FormData();
    galleryFiles.forEach(file => {
      formData.append('images', file);
    });
    
    galleryImages.forEach((img, index) => {
      if (img.caption) {
        formData.append(`captions[${index}]`, img.caption);
      }
    });
    
    const primaryIndex = galleryImages.findIndex(img => img.isPrimary);
    if (primaryIndex !== -1) {
      formData.append('setPrimary', primaryIndex === 0 ? 'first' : 'last');
    } else {
      formData.append('setPrimary', 'first');
    }

    try {
      const response = await apiClient.post(
        `/api/admin/restaurants/${restaurantId}/gallery`,
        formData,
        {
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      
      if (response.data.success) {
        console.log(`✅ ${response.data.data.uploadedCount} images uploaded successfully`);
        showNotification('success', `${response.data.data.uploadedCount} images uploaded successfully`);
        return response.data.data.images || [];
      }
      return [];
    } catch (error) {
      console.error('❌ Gallery upload error:', error);
      showNotification('error', error.response?.data?.message || 'Error uploading gallery images');
      return [];
    }
  };

  const handleAddRestaurant = async () => {
    try {
      setLoading(true);
      
      const requiredFields = ['name', 'location', 'city', 'category', 'owner', 'email', 'phone', 'tables', 'openingHours', 'password', 'confirmPassword'];
      const missingFields = requiredFields.filter(field => !restaurantForm[field]);
      
      if (missingFields.length > 0) {
        showNotification('error', `Missing required fields: ${missingFields.join(', ')}`);
        setLoading(false);
        return;
      }

      const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
      if (!emailRegex.test(restaurantForm.email)) {
        showNotification('error', 'Please enter a valid email address');
        setLoading(false);
        return;
      }

      if (restaurantForm.password.length < 6) {
        showNotification('error', 'Password must be at least 6 characters');
        setLoading(false);
        return;
      }

      if (restaurantForm.password !== restaurantForm.confirmPassword) {
        showNotification('error', 'Passwords do not match');
        setLoading(false);
        return;
      }

      if (parseInt(restaurantForm.tables) < 1) {
        showNotification('error', 'Number of tables must be at least 1');
        setLoading(false);
        return;
      }

      const restaurantData = {
        name: restaurantForm.name.trim(),
        location: restaurantForm.location.trim(),
        city: restaurantForm.city.trim(),
        category: restaurantForm.category.trim(),
        status: restaurantForm.status || 'pending',
        owner: restaurantForm.owner.trim(),
        email: restaurantForm.email.trim().toLowerCase(),
        password: restaurantForm.password,
        phone: restaurantForm.phone.trim(),
        tables: parseInt(restaurantForm.tables) || 0,
        openingHours: restaurantForm.openingHours.trim(),
        description: restaurantForm.description?.trim() || '',
        
        rating: parseFloat(restaurantForm.rating) || 0,
        reviewsCount: 0,
        totalRatings: 0,
        ratingBreakdown: { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 },
        reviews: [],
        
        revenue: parseFloat(restaurantForm.revenue) || 0,
        commission: parseFloat(restaurantForm.commission) || 0,
        totalBookings: parseInt(restaurantForm.totalBookings) || 0,
        
        features: Array.isArray(restaurantForm.features)
          ? restaurantForm.features
          : (restaurantForm.features ? restaurantForm.features.split(',').map(f => f.trim()).filter(f => f) : []),
        
        address: restaurantForm.address || {
          country: 'Saudi Arabia'
        }
      };
      
      // رفع الصورة الرئيسية
      let imageUrl = null;
      if (imageFile) {
        imageUrl = await uploadImage();
        if (imageUrl) {
          restaurantData.image = imageUrl;
          console.log('✅ Main image URL added to data:', imageUrl);
        } else {
          console.warn('⚠️ No image URL returned, continuing without main image');
        }
      } else {
        console.log('ℹ️ No main image to upload');
      }

      console.log('📤 Creating restaurant with data:', { ...restaurantData, password: '***' });

      const response = await apiClient.post(
        '/api/admin/restaurants',
        restaurantData,
        { headers: getAuthHeaders() }
      );

      if (response.data.success) {
        const newRestaurant = response.data.data;
        console.log('✅ Restaurant created:', newRestaurant._id);
        
        // رفع صور المعرض بعد إنشاء المطعم
        if (galleryFiles.length > 0) {
          console.log('📤 Uploading gallery images...');
          const galleryResult = await uploadGalleryImages(newRestaurant._id);
          console.log(`✅ Gallery upload result: ${galleryResult.length} images`);
        } else {
          console.log('ℹ️ No gallery images to upload');
        }
        
        showNotification('success', 'Restaurant added successfully');
        resetForm();
        onSuccess();
        onClose();
      } else {
        console.error('❌ Restaurant creation failed:', response.data);
        showNotification('error', response.data.message || 'Error creating restaurant');
      }
    } catch (error) {
      console.error('❌ Add error:', error);
      
      if (error.response?.data?.errors) {
        const errorMessages = error.response.data.errors.map(e => `${e.field}: ${e.message}`).join(', ');
        showNotification('error', errorMessages);
      } else if (error.response?.data?.message) {
        showNotification('error', error.response.data.message);
      } else if (error.response?.data?.missingFields) {
        showNotification('error', `Missing fields: ${error.response.data.missingFields.join(', ')}`);
      } else {
        showNotification('error', 'Error adding restaurant. Please check all fields and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setRestaurantForm({
      id: null,
      name: '',
      location: '',
      city: '',
      category: '',
      status: 'pending',
      rating: 0,
      reviewsCount: 0,
      totalRatings: 0,
      ratingBreakdown: { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 },
      reviews: [],
      image: '',
      gallery: [],
      joinedDate: new Date().toISOString().split('T')[0],
      owner: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      totalBookings: 0,
      revenue: 0,
      commission: 0,
      tables: 0,
      openingHours: '',
      description: '',
      features: [],
      address: {
        country: 'Saudi Arabia'
      }
    });
    setImagePreview(null);
    setImageFile(null);
    setGalleryImages([]);
    setGalleryFiles([]);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60" onClick={handleClose} />
      <div className="bg-white dark:bg-gray-800 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-auto relative z-10">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex justify-between items-center">
          <h3 className="font-bold text-lg text-gray-800 dark:text-white">Add New Restaurant</h3>
          <button onClick={handleClose} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            <X size={18} className="text-gray-600 dark:text-gray-400" />
          </button>
        </div>
        
        <div className="p-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Main Restaurant Image</label>
              <div className="flex items-start gap-4">
                <div className="w-32 h-32 bg-gray-100 dark:bg-gray-700 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 flex items-center justify-center overflow-hidden">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon size={32} className="text-gray-400" />
                  )}
                </div>
                <div className="flex-1">
                  <input
                    type="file"
                    id="image-upload"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <label
                    htmlFor="image-upload"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 cursor-pointer transition"
                  >
                    <Upload size={16} />
                    Upload Main Image
                  </label>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    Supported formats: JPG, PNG, GIF, WEBP. Max size: 5MB
                  </p>
                  {imageFile && (
                    <p className="text-xs text-green-600 mt-2">
                      ✓ {imageFile.name} selected ({Math.round(imageFile.size / 1024)} KB)
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Gallery Images (Optional - Max 10)</label>
              <div className="mb-4">
                <input
                  type="file"
                  id="gallery-upload"
                  accept="image/*"
                  multiple
                  onChange={handleGalleryUpload}
                  className="hidden"
                />
                <label
                  htmlFor="gallery-upload"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm cursor-pointer transition"
                >
                  <Images size={16} />
                  Upload Gallery Images ({galleryFiles.length} selected)
                </label>
                {galleryFiles.length > 0 && (
                  <p className="text-xs text-green-600 mt-2">
                    ✓ {galleryFiles.length} images ready to upload
                  </p>
                )}
              </div>

              {galleryImages.length > 0 && (
                <div className="grid grid-cols-5 gap-2 mt-4">
                  {galleryImages.map((image, index) => (
                    <div key={image.id} className="relative group">
                      <img 
                        src={image.url} 
                        alt={`Gallery ${index + 1}`}
                        className="w-full h-24 object-cover rounded-lg border-2 border-gray-200 dark:border-gray-700"
                      />
                      {image.isPrimary && (
                        <div className="absolute top-1 left-1 bg-green-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                          Primary
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition rounded-lg flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleSetPrimaryImage(image.id)}
                          className="p-1 bg-white rounded hover:bg-gray-100"
                          title="Set as primary"
                        >
                          <Star size={14} className="text-yellow-600" />
                        </button>
                        <button
                          onClick={() => {
                            const caption = prompt('Enter caption for this image:', image.caption);
                            if (caption !== null) {
                              handleUpdateImageCaption(image.id, caption);
                            }
                          }}
                          className="p-1 bg-white rounded hover:bg-gray-100"
                          title="Add caption"
                        >
                          <Edit2 size={14} className="text-blue-600" />
                        </button>
                        <button
                          onClick={() => handleRemoveGalleryImage(image.id)}
                          className="p-1 bg-white rounded hover:bg-gray-100"
                          title="Remove"
                        >
                          <Trash size={14} className="text-red-600" />
                        </button>
                      </div>
                      {image.caption && (
                        <p className="mt-1 text-xs text-gray-600 dark:text-gray-400 truncate">{image.caption}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Restaurant Name *</label>
              <input
                type="text"
                name="name"
                value={restaurantForm.name}
                onChange={handleFormChange}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                required
              />
            </div>
            
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Owner Name *</label>
              <input
                type="text"
                name="owner"
                value={restaurantForm.owner}
                onChange={handleFormChange}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Password *</label>
              <input
                type="password"
                name="password"
                value={restaurantForm.password}
                onChange={handleFormChange}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                required
                placeholder="Enter password (min. 6 characters)"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Confirm Password *</label>
              <input
                type="password"
                name="confirmPassword"
                value={restaurantForm.confirmPassword}
                onChange={handleFormChange}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                required
                placeholder="Confirm password"
              />
            </div>
            
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Location *</label>
              <input
                type="text"
                name="location"
                value={restaurantForm.location}
                onChange={handleFormChange}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                placeholder="e.g., Riyadh, Olaya District"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">City *</label>
              <input
                type="text"
                name="city"
                value={restaurantForm.city}
                onChange={handleFormChange}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category *</label>
              <input
                type="text"
                name="category"
                value={restaurantForm.category}
                onChange={handleFormChange}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                placeholder="Enter category"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Initial Rating (0-5)</label>
              <input
                type="number"
                name="rating"
                value={restaurantForm.rating}
                onChange={handleRatingChange}
                min="0"
                max="5"
                step="0.1"
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Initial Reviews Count</label>
              <input
                type="number"
                name="reviewsCount"
                value={restaurantForm.reviewsCount}
                onChange={handleReviewsCountChange}
                min="0"
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email *</label>
              <input
                type="email"
                name="email"
                value={restaurantForm.email}
                onChange={handleFormChange}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone *</label>
              <input
                type="text"
                name="phone"
                value={restaurantForm.phone}
                onChange={handleFormChange}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                placeholder="+966 50 123 4567"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
              <select
                name="status"
                value={restaurantForm.status}
                onChange={handleFormChange}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              >
                <option value="pending">Pending</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Number of Tables</label>
              <input
                type="number"
                name="tables"
                value={restaurantForm.tables}
                onChange={handleFormChange}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                min="0"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Revenue ($)</label>
              <input
                type="number"
                name="revenue"
                value={restaurantForm.revenue}
                onChange={handleFormChange}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                min="0"
              />
            </div>
            
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Features (comma separated)</label>
              <input
                type="text"
                name="features"
                value={restaurantForm.features.join(', ')}
                onChange={handleFeaturesChange}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                placeholder="e.g., parking, wifi, outdoor"
              />
            </div>
            
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Opening Hours *</label>
              <input
                type="text"
                name="openingHours"
                value={restaurantForm.openingHours}
                onChange={handleFormChange}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                placeholder="e.g., 12:00 PM - 12:00 AM"
                required
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
              <textarea
                name="description"
                value={restaurantForm.description}
                onChange={handleFormChange}
                rows={3}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                placeholder="Restaurant description..."
              />
            </div>

            <div className="col-span-2">
              <h4 className="font-medium text-sm text-gray-800 dark:text-white mb-3 border-b border-gray-200 dark:border-gray-700 pb-2">Address Details</h4>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Country</label>
              <input
                type="text"
                name="address.country"
                value={restaurantForm.address.country}
                onChange={handleFormChange}
                className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
            </div>
          </div>
        </div>
        
        <div className="sticky bottom-0 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600 p-4 flex justify-end gap-3">
          <button
            onClick={handleClose}
            className="px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleAddRestaurant}
            disabled={loading}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm transition disabled:opacity-50"
          >
            {loading ? 'Adding...' : 'Add Restaurant'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddRestaurantModal;