import React, { useState, useEffect } from 'react';
import { X, Upload, ImageIcon, Images, Star, Edit2, Trash, MapPin, Mail, Phone, DollarSign, Users, Clock, Tag, Award, TrendingUp, CreditCard } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30000,
});

const ImageWithFallback = ({ src, alt, className }) => {
  const [imgSrc, setImgSrc] = useState(null);
  const [error, setError] = useState(false);
  
  const defaultImage = `${API_BASE_URL}/uploads/restaurants/default-restaurant.jpg`;
  
  useEffect(() => {
    if (!src) {
      setImgSrc(defaultImage);
      return;
    }
    
    if (src.startsWith('http') || src.startsWith('data:')) {
      setImgSrc(src);
    } else if (src.startsWith('/uploads')) {
      setImgSrc(`${API_BASE_URL}${src}`);
    } else {
      setImgSrc(defaultImage);
    }
    
    setError(false);
  }, [src]);

  const handleError = () => {
    if (!error) {
      setImgSrc(defaultImage);
      setError(true);
    }
  };

  if (!imgSrc) {
    return <div className={`bg-gray-200 dark:bg-gray-700 animate-pulse ${className}`}></div>;
  }

  return (
    <img
      src={imgSrc}
      alt={alt || 'Restaurant image'}
      className={className}
      onError={handleError}
      loading="lazy"
    />
  );
};

const EditRestaurantModal = ({
  isOpen,
  onClose,
  restaurantId,
  onSuccess,
  getAuthHeaders,
  showNotification,
}) => {
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imageCaption, setImageCaption] = useState('');
  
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
    joinedDate: '',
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
      street: '',
      city: '',
      country: 'Saudi Arabia'
    }
  });

  useEffect(() => {
    if (isOpen && restaurantId) {
      fetchRestaurantData();
    }
  }, [isOpen, restaurantId]);

  const fetchRestaurantData = async () => {
    try {
      setFetchingData(true);
      const response = await apiClient.get(
        `/api/admin/restaurants/${restaurantId}`,
        { headers: getAuthHeaders() }
      );
      
      if (response.data.success) {
        const data = response.data.data;
        
        setRestaurantForm({
          id: data._id,
          name: data.name || '',
          location: data.location || '',
          city: data.city || '',
          category: data.category || '',
          status: data.status || 'pending',
          rating: data.rating || 0,
          reviewsCount: data.reviewsCount || 0,
          totalRatings: data.totalRatings || 0,
          ratingBreakdown: data.ratingBreakdown || { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 },
          reviews: data.reviews || [],
          image: data.image || '',
          gallery: data.gallery || [],
          joinedDate: data.joinedDate || new Date().toISOString().split('T')[0],
          owner: data.owner || '',
          email: data.email || '',
          phone: data.phone || '',
          password: '',
          confirmPassword: '',
          totalBookings: data.totalBookings || 0,
          revenue: data.revenue || 0,
          commission: data.commission || 0,
          tables: data.tables || 0,
          openingHours: data.openingHours || '',
          description: data.description || '',
          features: data.features || [],
          address: data.address || {
            street: '',
            city: data.city || '',
            country: 'Saudi Arabia'
          }
        });
        
        if (data.image) {
          let imageUrl = data.image;
          if (imageUrl.startsWith('/uploads')) {
            imageUrl = `${API_BASE_URL}${imageUrl}`;
          }
          setImagePreview(imageUrl);
        } else {
          setImagePreview(null);
        }
      } else {
        showNotification('error', response.data.message || 'Error fetching restaurant data');
        onClose();
      }
    } catch (error) {
      console.error('Error fetching restaurant:', error);
      showNotification('error', error.response?.data?.message || 'Error fetching restaurant data');
      onClose();
    } finally {
      setFetchingData(false);
    }
  };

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

  const uploadMainImage = async () => {
    if (!imageFile) return restaurantForm.image;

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
      return null;
    } catch (error) {
      console.error('Upload error:', error);
      if (error.response?.status === 401) {
        showNotification('error', 'Session expired. Please login again');
      } else {
        showNotification('error', error.response?.data?.message || 'Error uploading image');
      }
      return null;
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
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
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGalleryUpload = (e) => {
    const files = Array.from(e.target.files || []);
    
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
    
    setGalleryFiles(prev => [...prev, ...validFiles]);
    
    const previews = [];
    validFiles.forEach((file, index) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        previews.push({
          id: `temp-${Date.now()}-${index}-${Math.random()}`,
          url: reader.result,
          file: file,
          caption: '',
          isPrimary: galleryImages.length === 0 && restaurantForm.gallery?.length === 0 && index === 0,
          isNew: true
        });
        
        if (previews.length === validFiles.length) {
          setGalleryImages(prev => [...prev, ...previews]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const uploadGalleryImages = async () => {
    if (galleryFiles.length === 0 || !restaurantForm.id) return [];
    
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
    
    const primaryNewIndex = galleryImages.findIndex(img => img.isPrimary);
    if (primaryNewIndex !== -1) {
      formData.append('setPrimary', primaryNewIndex === 0 ? 'first' : 'last');
    }

    try {
      const response = await apiClient.post(
        `/api/admin/restaurants/${restaurantForm.id}/gallery`,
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
        
        if (response.data.data.images && response.data.data.images.length > 0) {
          setRestaurantForm(prev => ({
            ...prev,
            gallery: [...prev.gallery, ...response.data.data.images]
          }));
        }
        
        return response.data.data.images || [];
      }
    } catch (error) {
      console.error('Gallery upload error:', error);
      showNotification('error', error.response?.data?.message || 'Error uploading gallery images');
    }
    
    return [];
  };

  const handleDeleteGalleryImage = async (imageId) => {
    if (!confirm('Are you sure you want to delete this image?')) return;
    
    try {
      setLoading(true);
      const response = await apiClient.delete(
        `/api/admin/restaurants/${restaurantForm.id}/gallery/${imageId}`,
        { headers: getAuthHeaders() }
      );
      
      if (response.data.success) {
        showNotification('success', 'Image deleted successfully');
        setRestaurantForm(prev => ({
          ...prev,
          gallery: prev.gallery.filter(img => img._id !== imageId)
        }));
      }
    } catch (error) {
      console.error('Delete gallery image error:', error);
      showNotification('error', error.response?.data?.message || 'Error deleting image');
    } finally {
      setLoading(false);
    }
  };

  const handleSetPrimaryGalleryImage = async (imageId) => {
    try {
      setLoading(true);
      const response = await apiClient.patch(
        `/api/admin/restaurants/${restaurantForm.id}/gallery/${imageId}/primary`,
        {},
        { headers: getAuthHeaders() }
      );
      
      if (response.data.success) {
        showNotification('success', 'Primary image updated successfully');
        setRestaurantForm(prev => ({
          ...prev,
          gallery: prev.gallery.map(img => ({
            ...img,
            isPrimary: img._id === imageId
          })),
          image: prev.gallery.find(img => img._id === imageId)?.url || prev.image
        }));
        
        const primaryImage = restaurantForm.gallery.find(img => img._id === imageId);
        if (primaryImage) {
          let imageUrl = primaryImage.url;
          if (imageUrl.startsWith('/uploads')) {
            imageUrl = `${API_BASE_URL}${imageUrl}`;
          }
          setImagePreview(imageUrl);
        }
      }
    } catch (error) {
      console.error('Set primary image error:', error);
      showNotification('error', error.response?.data?.message || 'Error setting primary image');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateGalleryCaption = async (imageId, caption) => {
    try {
      setLoading(true);
      const response = await apiClient.patch(
        `/api/admin/restaurants/${restaurantForm.id}/gallery/${imageId}/caption`,
        { caption },
        { headers: getAuthHeaders() }
      );
      
      if (response.data.success) {
        showNotification('success', 'Caption updated successfully');
        setRestaurantForm(prev => ({
          ...prev,
          gallery: prev.gallery.map(img => 
            img._id === imageId ? { ...img, caption } : img
          )
        }));
        setSelectedImage(null);
        setImageCaption('');
      }
    } catch (error) {
      console.error('Update caption error:', error);
      showNotification('error', error.response?.data?.message || 'Error updating caption');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveNewGalleryImage = (imageId) => {
    const imageToRemove = galleryImages.find(img => img.id === imageId);
    setGalleryImages(prev => prev.filter(img => img.id !== imageId));
    
    if (imageToRemove && imageToRemove.file) {
      const fileIndex = galleryFiles.findIndex(f => f === imageToRemove.file);
      if (fileIndex !== -1) {
        setGalleryFiles(prev => prev.filter((_, idx) => idx !== fileIndex));
      }
    }
  };

  const handleSetNewPrimaryImage = (imageId) => {
    setGalleryImages(prev => prev.map(img => ({
      ...img,
      isPrimary: img.id === imageId
    })));
    
    const selectedImage = galleryImages.find(img => img.id === imageId);
    if (selectedImage) {
      setImagePreview(selectedImage.url);
    }
  };

  const handleUpdateNewImageCaption = (imageId, caption) => {
    setGalleryImages(prev => prev.map(img => 
      img.id === imageId ? { ...img, caption } : img
    ));
  };

  const handleUpdateRestaurant = async () => {
    try {
      setLoading(true);
      
      if (!restaurantForm.id) {
        showNotification('error', 'Restaurant ID is missing');
        setLoading(false);
        return;
      }
      
      let imageUrl = restaurantForm.image;
      
      if (imageFile) {
        const uploadedUrl = await uploadMainImage();
        if (uploadedUrl) {
          imageUrl = uploadedUrl;
          console.log('✅ New main image URL:', imageUrl);
        } else {
          showNotification('error', 'Failed to upload main image');
          setLoading(false);
          return;
        }
      }

      const updateData = {
        name: restaurantForm.name?.trim(),
        location: restaurantForm.location?.trim(),
        city: restaurantForm.city?.trim(),
        category: restaurantForm.category?.trim(),
        status: restaurantForm.status,
        owner: restaurantForm.owner?.trim(),
        email: restaurantForm.email?.trim().toLowerCase(),
        phone: restaurantForm.phone?.trim(),
        tables: parseInt(restaurantForm.tables) || 0,
        openingHours: restaurantForm.openingHours?.trim(),
        description: restaurantForm.description?.trim() || '',
        rating: parseFloat(restaurantForm.rating) || 0,
        reviewsCount: parseInt(restaurantForm.reviewsCount) || 0,
        totalRatings: parseInt(restaurantForm.totalRatings) || 0,
        ratingBreakdown: restaurantForm.ratingBreakdown || { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 },
        reviews: Array.isArray(restaurantForm.reviews) ? restaurantForm.reviews : [],
        revenue: parseFloat(restaurantForm.revenue) || 0,
        commission: parseFloat(restaurantForm.commission) || 0,
        totalBookings: parseInt(restaurantForm.totalBookings) || 0,
        features: Array.isArray(restaurantForm.features)
          ? restaurantForm.features
          : (restaurantForm.features ? restaurantForm.features.split(',').map(f => f.trim()).filter(f => f) : []),
        address: restaurantForm.address || {
          street: '',
          city: restaurantForm.city || '',
          country: 'Saudi Arabia'
        },
        image: imageUrl
      };

      Object.keys(updateData).forEach(key => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });

      console.log('📤 Updating restaurant with data:', { ...updateData, password: '(hidden)' });

      const response = await apiClient.put(
        `/api/admin/restaurants/${restaurantForm.id}`,
        updateData,
        { headers: getAuthHeaders() }
      );

      if (response.data.success) {
        if (galleryFiles.length > 0 && restaurantForm.id) {
          await uploadGalleryImages();
        }
        
        showNotification('success', 'Restaurant updated successfully');
        onSuccess();
        onClose();
      } else {
        showNotification('error', response.data.message || 'Error updating restaurant');
      }
    } catch (error) {
      console.error('Update error details:', error.response?.data);
      
      if (error.response?.data?.message) {
        showNotification('error', error.response.data.message);
      } else if (error.response?.data?.errors) {
        const errorMessages = error.response.data.errors.map(e => `${e.field}: ${e.message}`).join(', ');
        showNotification('error', errorMessages);
      } else {
        showNotification('error', 'Error updating restaurant. Please check all fields and try again.');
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
      joinedDate: '',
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
        street: '',
        city: '',
        country: 'Saudi Arabia'
      }
    });
    setImagePreview(null);
    setImageFile(null);
    setGalleryImages([]);
    setGalleryFiles([]);
    setSelectedImage(null);
    setImageCaption('');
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
          <h3 className="font-bold text-lg text-gray-800 dark:text-white">
            Edit Restaurant: {restaurantForm.name || 'Loading...'}
          </h3>
          <button onClick={handleClose} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            <X size={18} className="text-gray-600 dark:text-gray-400" />
          </button>
        </div>
        
        <div className="p-6">
          {fetchingData ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-500 dark:text-gray-400">Loading restaurant data...</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Main Restaurant Image</label>
                <div className="flex items-start gap-4">
                  <div className="w-32 h-32 bg-gray-100 dark:bg-gray-700 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 flex items-center justify-center overflow-hidden">
                    {imagePreview ? (
                      <img 
                        src={imagePreview} 
                        alt="Main Preview" 
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = `${API_BASE_URL}/uploads/restaurants/default-restaurant.jpg`;
                        }}
                      />
                    ) : (
                      <ImageIcon size={32} className="text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1">
                    <input
                      type="file"
                      id="edit-image-upload"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    <label
                      htmlFor="edit-image-upload"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 cursor-pointer transition"
                    >
                      <Upload size={16} />
                      {restaurantForm.image && !imageFile ? 'Change Main Image' : 'Upload Main Image'}
                    </label>
                    {imageFile && (
                      <p className="text-xs text-green-600 dark:text-green-400 mt-2">
                        ✓ New image selected (will be uploaded on save)
                      </p>
                    )}
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                      Supported formats: JPG, PNG, GIF, WEBP. Max size: 5MB
                    </p>
                  </div>
                </div>
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Gallery Images</label>
                <div className="mb-4">
                  <input
                    type="file"
                    id="edit-gallery-upload"
                    accept="image/*"
                    multiple
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />
                  <label
                    htmlFor="edit-gallery-upload"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm cursor-pointer transition"
                  >
                    <Images size={16} />
                    Add More Gallery Images
                  </label>
                </div>

                {restaurantForm.gallery && restaurantForm.gallery.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Existing Images ({restaurantForm.gallery.length})</h4>
                    <div className="grid grid-cols-5 gap-2">
                      {restaurantForm.gallery.map((image) => (
                        <div key={image._id} className="relative group">
                          <ImageWithFallback 
                            src={image.url} 
                            alt={image.caption || 'Gallery'}
                            className="w-full h-24 object-cover rounded-lg border-2 border-gray-200 dark:border-gray-700"
                          />
                          {image.isPrimary && (
                            <div className="absolute top-1 left-1 bg-green-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                              Primary
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition rounded-lg flex items-center justify-center gap-1">
                            {!image.isPrimary && (
                              <button
                                onClick={() => handleSetPrimaryGalleryImage(image._id)}
                                className="p-1 bg-white rounded hover:bg-gray-100"
                                title="Set as primary"
                              >
                                <Star size={14} className="text-yellow-600" />
                              </button>
                            )}
                            <button
                              onClick={() => {
                                const caption = prompt('Enter caption for this image:', image.caption || '');
                                if (caption !== null) {
                                  handleUpdateGalleryCaption(image._id, caption);
                                }
                              }}
                              className="p-1 bg-white rounded hover:bg-gray-100"
                              title="Edit caption"
                            >
                              <Edit2 size={14} className="text-blue-600" />
                            </button>
                            <button
                              onClick={() => handleDeleteGalleryImage(image._id)}
                              className="p-1 bg-white rounded hover:bg-gray-100"
                              title="Delete"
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
                  </div>
                )}

                {galleryImages.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">New Images to Upload ({galleryImages.length})</h4>
                    <div className="grid grid-cols-5 gap-2">
                      {galleryImages.map((image) => (
                        <div key={image.id} className="relative group">
                          <img 
                            src={image.url} 
                            alt={`New gallery`}
                            className="w-full h-24 object-cover rounded-lg border-2 border-gray-200 dark:border-gray-700"
                          />
                          {image.isPrimary && (
                            <div className="absolute top-1 left-1 bg-green-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                              Primary
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition rounded-lg flex items-center justify-center gap-1">
                            <button
                              onClick={() => handleSetNewPrimaryImage(image.id)}
                              className="p-1 bg-white rounded hover:bg-gray-100"
                              title="Set as primary"
                            >
                              <Star size={14} className="text-yellow-600" />
                            </button>
                            <button
                              onClick={() => {
                                const caption = prompt('Enter caption for this image:', image.caption);
                                if (caption !== null) {
                                  handleUpdateNewImageCaption(image.id, caption);
                                }
                              }}
                              className="p-1 bg-white rounded hover:bg-gray-100"
                              title="Add caption"
                            >
                              <Edit2 size={14} className="text-blue-600" />
                            </button>
                            <button
                              onClick={() => handleRemoveNewGalleryImage(image.id)}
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
              
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Location *</label>
                <input
                  type="text"
                  name="location"
                  value={restaurantForm.location}
                  onChange={handleFormChange}
                  className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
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
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Rating (0-5)</label>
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
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Reviews Count</label>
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

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Commission ($)</label>
                <input
                  type="number"
                  name="commission"
                  value={restaurantForm.commission}
                  onChange={handleFormChange}
                  className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                  min="0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Total Bookings</label>
                <input
                  type="number"
                  name="totalBookings"
                  value={restaurantForm.totalBookings}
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
                  placeholder="e.g., parking, wifi, outdoor seating"
                />
              </div>
              
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Opening Hours</label>
                <input
                  type="text"
                  name="openingHours"
                  value={restaurantForm.openingHours}
                  onChange={handleFormChange}
                  className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                  placeholder="e.g., 12:00 PM - 12:00 AM"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                <textarea
                  name="description"
                  value={restaurantForm.description}
                  onChange={handleFormChange}
                  rows="3"
                  className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                  placeholder="Restaurant description..."
                />
              </div>

              <div className="col-span-2">
                <h4 className="font-medium text-sm text-gray-800 dark:text-white mb-3 border-b border-gray-200 dark:border-gray-700 pb-2">Address Details</h4>
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Street</label>
                <input
                  type="text"
                  name="address.street"
                  value={restaurantForm.address.street}
                  onChange={handleFormChange}
                  className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                />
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
          )}
        </div>
        
        <div className="sticky bottom-0 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600 p-4 flex justify-end gap-3">
          <button
            onClick={handleClose}
            className="px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleUpdateRestaurant}
            disabled={loading || fetchingData}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition disabled:opacity-50"
          >
            {loading ? 'Updating...' : 'Update Restaurant'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditRestaurantModal;