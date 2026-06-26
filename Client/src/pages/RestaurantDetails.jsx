import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  MapPin, Clock, Star, Calendar,
  Users, ChefHat, Award, Trophy, Phone, Mail,
  Globe, Wifi, ParkingCircle, Music, Baby, Sun,
  Coffee, ThumbsUp, ThumbsDown, Check,
  MessageCircle, Maximize2, ChevronLeft, Bookmark,
  Minus, Plus, Utensils, Loader, ShoppingCart,
  Trash2, Eye, X, AlertTriangle, Flag, ThumbsUp as ThumbsUpFilled,
  ThumbsDown as ThumbsDownFilled, Camera, Image as ImageIcon,
  ChevronRight, ChevronLeft as ChevronLeftIcon, X as XIcon,
  CreditCard, User, Phone as PhoneIcon, Clock as ClockIcon,
  Calendar as CalendarIcon, Users as UsersIcon, Map, ChevronDown, ChevronUp,
  Instagram, Facebook, Twitter, Youtube, Linkedin, Share2
} from 'lucide-react';
import axios from 'axios';
import Layout from '../components/layout/Layout';
import Button from '../components/common/Button';
import Toast from '../components/common/Toast';
import Modal from '../components/common/Modal';
import Rating from '../components/common/Rating';
import Badge from '../components/common/Badge';
import BookingModal from '../components/BookingModal';
import { useAuth } from '../hooks/useAuth';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getFullImageUrl = (imagePath) => {
  if (!imagePath) return null;
  
  if (imagePath.startsWith('http')) {
    return imagePath;
  }
  
  let cleanPath = imagePath;
  
  if (imagePath.includes('/uploads/menu/')) {
    cleanPath = imagePath;
  }
  else if (imagePath.startsWith('/uploads')) {
    cleanPath = imagePath;
  }
  else if (!imagePath.startsWith('/')) {
    cleanPath = `/uploads/menu/${imagePath}`;
  }
  else {
    cleanPath = imagePath;
  }
  
  if (cleanPath.includes('/uploads/uploads/')) {
    cleanPath = cleanPath.replace('/uploads/uploads/', '/uploads/');
  }
  
  return `${API_BASE_URL}${cleanPath}`;
};

const WorkingHoursDisplay = ({ restaurantId }) => {
  const [workingHours, setWorkingHours] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (restaurantId) {
      fetchWorkingHours();
    }
  }, [restaurantId]);

  const fetchWorkingHours = async () => {
    try {
      setLoading(true);
      setError(false);
      const response = await axios.get(`${API_URL}/restaurants/${restaurantId}/working-hours`);
      if (response.data.success) {
        setWorkingHours(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching working hours:', error);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (time) => {
    if (!time) return '';
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  const getDayStatus = (dayData) => {
    if (!dayData || !dayData.isOpen) return { status: 'Closed', color: 'text-red-600', bg: 'bg-red-50', dot: 'bg-red-500' };
    return { status: 'Open', color: 'text-green-600', bg: 'bg-green-50', dot: 'bg-green-500' };
  };

  const dayNames = [
    { key: 'monday', name: 'Monday' },
    { key: 'tuesday', name: 'Tuesday' },
    { key: 'wednesday', name: 'Wednesday' },
    { key: 'thursday', name: 'Thursday' },
    { key: 'friday', name: 'Friday' },
    { key: 'saturday', name: 'Saturday' },
    { key: 'sunday', name: 'Sunday' }
  ];

  if (loading) {
    return (
      <div className="bg-gray-50 rounded-xl border border-gray-200 p-4 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Clock size={18} className="text-blue-500" />
          <h3 className="font-bold text-gray-800">Working Hours</h3>
        </div>
        <div className="space-y-2">
          <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
          <div className="h-10 bg-gray-200 rounded animate-pulse"></div>
        </div>
      </div>
    );
  }

  if (error || !workingHours) {
    return null;
  }

  const today = new Date();
  const todayName = dayNames[today.getDay() === 0 ? 6 : today.getDay() - 1].key;
  const todayHours = workingHours.workingHours?.[todayName];
  const todayStatus = getDayStatus(todayHours);

  return (
    <div className="bg-gray-50 rounded-xl border border-gray-200 p-4 mb-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Clock size={18} className="text-blue-500" />
          <h3 className="font-bold text-gray-800">Working Hours</h3>
        </div>
        <button 
          onClick={() => setExpanded(!expanded)}
          className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
        >
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          {expanded ? 'Show Less' : 'View All Days'}
        </button>
      </div>

      <div className={`flex items-center justify-between p-3 rounded-lg mb-3 ${todayStatus.bg}`}>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${todayStatus.dot}`}></div>
          <span className="text-sm font-medium text-gray-700">
            Today ({new Date().toLocaleDateString('en-US', { weekday: 'long' })})
          </span>
        </div>
        <div className="flex items-center gap-2">
          {todayHours?.isOpen ? (
            <>
              <span className="text-sm font-medium text-green-600">
                {formatTime(todayHours.openTime)} - {formatTime(todayHours.closeTime)}
              </span>
              {workingHours.isOpenNow !== undefined && (
                <span className={`text-xs px-2 py-0.5 rounded-full ${workingHours.isOpenNow ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {workingHours.isOpenNow ? 'Open Now' : 'Closed Now'}
                </span>
              )}
            </>
          ) : (
            <span className="text-sm font-medium text-red-600">Closed</span>
          )}
        </div>
      </div>

      {todayHours?.isOpen && todayHours.breakStart && todayHours.breakEnd && (
        <div className="flex items-center gap-2 p-2 bg-yellow-50 rounded-lg mb-3 text-xs text-yellow-700">
          <Coffee size={14} />
          <span>Break: {formatTime(todayHours.breakStart)} - {formatTime(todayHours.breakEnd)}</span>
        </div>
      )}

      {expanded && (
        <div className="space-y-2 mt-3 pt-3 border-t border-gray-200">
          {dayNames.map((day) => {
            const dayData = workingHours.workingHours?.[day.key];
            const status = getDayStatus(dayData);
            const isToday = day.key === todayName;
            
            return (
              <div key={day.key} className={`flex items-center justify-between p-2 rounded-lg ${isToday ? 'bg-blue-50' : 'hover:bg-gray-100'} transition-colors`}>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${status.dot}`}></div>
                  <span className={`text-sm ${isToday ? 'font-semibold text-blue-700' : 'text-gray-600'}`}>
                    {day.name}
                    {isToday && <span className="ml-1 text-xs text-blue-500">(Today)</span>}
                  </span>
                </div>
                <div className="text-right">
                  {dayData?.isOpen ? (
                    <div className="flex flex-col items-end">
                      <span className="text-sm text-gray-700">
                        {formatTime(dayData.openTime)} - {formatTime(dayData.closeTime)}
                      </span>
                      {dayData.breakStart && dayData.breakEnd && (
                        <span className="text-xs text-gray-400">
                          Break: {formatTime(dayData.breakStart)} - {formatTime(dayData.breakEnd)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-sm text-red-500">Closed</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-3 pt-3 border-t border-gray-200">
        <p className="text-xs text-gray-400 flex items-center gap-1">
          <AlertTriangle size={12} />
          * Booking times are available only during open hours, excluding break periods
        </p>
      </div>
    </div>
  );
};

const MenuItemImage = ({ src, alt, className, onClick }) => {
  const [imgSrc, setImgSrc] = useState(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError(false);
    
    if (!src) {
      setError(true);
      setLoading(false);
      return;
    }
    
    try {
      const fullUrl = getFullImageUrl(src);
      setImgSrc(fullUrl);
    } catch (error) {
      console.error('Error processing image source:', error);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [src]);

  const handleError = () => {
    setError(true);
    setLoading(false);
  };

  const handleLoad = () => {
    setLoading(false);
  };

  if (loading) {
    return (
      <div className={`bg-gray-200 dark:bg-gray-700 animate-pulse flex items-center justify-center ${className}`}>
        <Loader size={20} className="text-gray-400 animate-spin" />
      </div>
    );
  }

  if (error || !imgSrc) {
    return (
      <div className={`bg-gray-100 dark:bg-gray-800 flex items-center justify-center ${className}`}>
        <Utensils size={24} className="text-gray-400" />
      </div>
    );
  }

  return (
    <img
      src={imgSrc}
      alt={alt || 'Menu item'}
      className={className}
      onError={handleError}
      onLoad={handleLoad}
      onClick={onClick}
      loading="lazy"
    />
  );
};

const GalleryImage = ({ src, alt, className, onClick, ...props }) => {
  const [imgSrc, setImgSrc] = useState(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError(false);
    
    if (!src) {
      setError(true);
      setLoading(false);
      return;
    }
    
    try {
      const fullUrl = getFullImageUrl(src);
      setImgSrc(fullUrl);
    } catch (error) {
      console.error('Error processing image source:', error);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [src]);

  const handleError = () => {
    setError(true);
    setLoading(false);
  };

  const handleLoad = () => {
    setLoading(false);
  };

  if (loading) {
    return <div className={`bg-gray-200 dark:bg-gray-700 animate-pulse ${className}`}></div>;
  }

  if (error || !imgSrc) {
    return null;
  }

  return (
    <img
      src={imgSrc}
      alt={alt || 'Restaurant image'}
      className={className}
      onError={handleError}
      onLoad={handleLoad}
      onClick={onClick}
      loading="lazy"
      {...props}
    />
  );
};

const Restaurant2DMap = ({ restaurantId, restaurantName }) => {
  const [mapImage, setMapImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [showFullMap, setShowFullMap] = useState(false);

  useEffect(() => {
    if (restaurantId) {
      fetchMapImage();
    }
  }, [restaurantId]);

  const fetchMapImage = async () => {
    try {
      setLoading(true);
      setError(false);
      
      const response = await axios.get(`${API_URL}/restaurants/${restaurantId}/map`);
      
      if (response.data.success && response.data.data?.mapImage) {
        setMapImage(response.data.data.mapImage);
      } else {
        setMapImage(null);
      }
    } catch (err) {
      console.error('Error fetching restaurant map:', err);
      setError(true);
      setMapImage(null);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-50 rounded-xl border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-gray-800 flex items-center gap-2">
            <Map size={18} className="text-purple-500" />
            2D Restaurant Map
          </h3>
        </div>
        <div className="h-32 bg-gray-200 rounded-lg animate-pulse flex items-center justify-center">
          <Loader size={24} className="animate-spin text-purple-500" />
        </div>
      </div>
    );
  }

  if (error || !mapImage) {
    return null;
  }

  return (
    <>
      <div className="bg-gray-50 rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-gray-800 flex items-center gap-2">
            <Map size={18} className="text-purple-500" />
            2D Restaurant Map
          </h3>
          <button
            onClick={() => setShowFullMap(true)}
            className="text-xs text-purple-600 hover:text-purple-700 font-medium flex items-center gap-1"
          >
            <Maximize2 size={12} />
            View Full
          </button>
        </div>
        
        <div 
          className="relative cursor-pointer group rounded-lg overflow-hidden"
          onClick={() => setShowFullMap(true)}
        >
          <GalleryImage
            src={mapImage}
            alt={`${restaurantName || 'Restaurant'} 2D Map`}
            className="w-full h-32 object-contain bg-white rounded-lg group-hover:opacity-90 transition-opacity"
          />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Eye size={24} className="text-white" />
          </div>
        </div>
        
        <p className="text-xs text-gray-400 mt-2 text-center">
          Click to view full map
        </p>
      </div>

      <Modal
        isOpen={showFullMap}
        onClose={() => setShowFullMap(false)}
        title={`${restaurantName || 'Restaurant'} - 2D Layout Map`}
        size="lg"
      >
        <div className="flex justify-center">
          <GalleryImage
            src={mapImage}
            alt={`${restaurantName || 'Restaurant'} 2D Map`}
            className="max-w-full max-h-[70vh] object-contain rounded-lg"
          />
        </div>
        <div className="mt-4 text-center">
          <p className="text-sm text-gray-500">
            This is the 2D layout of {restaurantName || 'the restaurant'}. Use this map to locate tables and navigate the restaurant.
          </p>
        </div>
      </Modal>
    </>
  );
};

const MenuItem = ({ item }) => {
  const [showFullImage, setShowFullImage] = useState(false);
  
  if (!item) return null;

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl hover:bg-gray-50 transition-all border border-gray-100 hover:border-blue-200 group">
        {item.image && (
          <div className="relative w-full sm:w-24 md:w-32 h-32 sm:h-24 md:h-32 overflow-hidden rounded-lg shrink-0 cursor-pointer group/image">
            <MenuItemImage 
              src={item.image} 
              alt={item.name || item.title || 'Menu item'} 
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
              onClick={() => setShowFullImage(true)}
            />
            <button 
              onClick={() => setShowFullImage(true)}
              className="absolute inset-0 bg-black/50 opacity-0 group-hover/image:opacity-100 transition-opacity flex items-center justify-center"
            >
              <Eye size={20} className="text-white" />
            </button>
            {item.popular && (
              <Badge color="orange" className="absolute top-1 left-1">Popular</Badge>
            )}
          </div>
        )}
        
        <div className="flex-1">
          <div className="flex justify-between items-start mb-1">
            <h4 className="font-bold text-sm sm:text-base text-gray-900">{item.name || item.title || 'Menu Item'}</h4>
            <span className="font-bold text-blue-600 text-sm sm:text-base">${item.price || 0}</span>
          </div>
          
          <p className="text-xs sm:text-sm text-gray-500 mb-2 line-clamp-2">{item.description || 'No description available'}</p>
          
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Badge color="gray">{item.category || 'General'}</Badge>
            {item.spicy && <Badge color="red">🌶️ Spicy</Badge>}
            {item.vegetarian && <Badge color="green">🌱 Vegetarian</Badge>}
          </div>

          {item.calories && (
            <p className="text-[10px] text-gray-400 mb-2">{item.calories} cal</p>
          )}
          
          {item.prepTime && (
            <p className="text-[10px] text-gray-400 flex items-center gap-1">
              <Clock size={10} /> Prep time: {item.prepTime}
            </p>
          )}
        </div>
      </div>

      <Modal
        isOpen={showFullImage}
        onClose={() => setShowFullImage(false)}
        title={item.name || item.title || 'Menu Item'}
        size="lg"
      >
        <div className="flex justify-center">
          <MenuItemImage 
            src={item.image} 
            alt={item.name || item.title || 'Menu item'} 
            className="max-w-full max-h-[70vh] object-contain rounded-lg"
          />
        </div>
        <div className="mt-4 text-center">
          <p className="text-lg font-bold text-blue-600">${item.price}</p>
          <p className="text-sm text-gray-600 mt-1">{item.description}</p>
        </div>
      </Modal>
    </>
  );
};

const PhotoGallery = ({ photos = [], onImageClick }) => {
  const [mainImage, setMainImage] = useState(null);
  const [validPhotos, setValidPhotos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const filtered = photos.filter(photo => photo && typeof photo === 'string' && photo.trim() !== '');
    setValidPhotos(filtered);
    
    if (filtered.length > 0) {
      setMainImage(filtered[0]);
    } else {
      setMainImage(null);
    }
    
    setLoading(false);
  }, [photos]);

  if (loading) {
    return <div className="w-full h-48 sm:h-64 md:h-80 lg:h-96 bg-gray-100 animate-pulse rounded-lg"></div>;
  }

  if (validPhotos.length === 0) {
    return null;
  }

  return (
    <div className="mb-6 sm:mb-8">
      <div className="grid grid-cols-2 md:grid-cols-4 grid-rows-2 gap-1 sm:gap-2 h-48 sm:h-64 md:h-80 lg:h-96 rounded-lg sm:rounded-xl md:rounded-2xl overflow-hidden">
        {mainImage && (
          <div className="col-span-2 row-span-2 relative group">
            <GalleryImage 
              src={mainImage} 
              alt="Main restaurant view" 
              className="w-full h-full object-cover cursor-pointer"
              onClick={() => onImageClick(0)}
            />
            <button 
              className="absolute top-2 right-2 bg-black/50 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={() => onImageClick(0)}
            >
              <Maximize2 size={14} />
            </button>
          </div>
        )}

        {validPhotos.length > 1 && validPhotos.slice(1, 4).map((photo, index) => (
          <div 
            key={index} 
            className={`relative group ${index >= 2 ? 'hidden sm:block' : ''}`}
          >
            <GalleryImage 
              src={photo} 
              alt={`Gallery view ${index + 2}`} 
              className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => {
                setMainImage(photo);
                onImageClick(index + 1);
              }}
            />
          </div>
        ))}

        {validPhotos.length > 4 && (
          <button 
            onClick={() => onImageClick(0)}
            className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-3 py-1.5 rounded-lg hover:bg-black/90 transition-colors z-10"
          >
            +{validPhotos.length - 4} more
          </button>
        )}
      </div>

      {validPhotos.length > 1 && (
        <div className="flex gap-2 mt-2 overflow-x-auto pb-2 scrollbar-hide">
          {validPhotos.map((photo, index) => (
            <button
              key={index}
              onClick={() => setMainImage(photo)}
              className={`shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                mainImage === photo ? 'border-blue-600 ring-2 ring-blue-200' : 'border-transparent hover:border-gray-300'
              }`}
            >
              <GalleryImage 
                src={photo} 
                alt={`Thumbnail ${index + 1}`} 
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const FullscreenGallery = ({ isOpen, onClose, photos, initialIndex = 0 }) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [validPhotos, setValidPhotos] = useState([]);

  useEffect(() => {
    const filtered = photos.filter(photo => photo && typeof photo === 'string' && photo.trim() !== '');
    setValidPhotos(filtered);
  }, [photos]);

  useEffect(() => {
    setCurrentIndex(initialIndex);
  }, [initialIndex]);

  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : validPhotos.length - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < validPhotos.length - 1 ? prev + 1 : 0));
  };

  if (!isOpen || validPhotos.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center">
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
      >
        <XIcon size={24} />
      </button>

      <div className="absolute top-4 left-4 z-10 px-3 py-1.5 bg-white/10 rounded-lg text-white text-sm">
        {currentIndex + 1} / {validPhotos.length}
      </div>

      {validPhotos.length > 1 && (
        <>
          <button
            onClick={handlePrevious}
            className="absolute left-4 z-10 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
          >
            <ChevronLeftIcon size={24} />
          </button>
          <button
            onClick={handleNext}
            className="absolute right-4 z-10 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
          >
            <ChevronRight size={24} />
          </button>
        </>
      )}

      <div className="w-full h-full flex items-center justify-center p-4">
        <GalleryImage
          src={validPhotos[currentIndex]}
          alt={`Gallery image ${currentIndex + 1}`}
          className="max-w-full max-h-full object-contain"
        />
      </div>

      {validPhotos.length > 1 && (
        <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2 overflow-x-auto px-4 py-2">
          {validPhotos.map((photo, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                index === currentIndex ? 'border-blue-500 ring-2 ring-blue-300' : 'border-transparent hover:border-white/50'
              }`}
            >
              <GalleryImage
                src={photo}
                alt={`Thumbnail ${index + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const ReviewCard = ({ review, onLike, onDislike, onReport, user }) => {
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [likeCount, setLikeCount] = useState(review?.likes || 0);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [showFullImage, setShowFullImage] = useState(null);

  useEffect(() => {
    if (user && review?.likedBy) {
      setLiked(review.likedBy.includes(user._id || user.id));
    }
    if (user && review?.dislikedBy) {
      setDisliked(review.dislikedBy.includes(user._id || user.id));
    }
  }, [user, review]);

  const handleLike = () => {
    if (!user) {
      onReport('login_required');
      return;
    }
    
    const newLikedState = !liked;
    setLiked(newLikedState);
    
    if (newLikedState) {
      setDisliked(false);
      setLikeCount(prev => prev + 1);
    } else {
      setLikeCount(prev => prev - 1);
    }
    
    onLike(review._id, newLikedState);
  };

  const handleDislike = () => {
    if (!user) {
      onReport('login_required');
      return;
    }
    
    const newDislikedState = !disliked;
    setDisliked(newDislikedState);
    
    if (newDislikedState) {
      setLiked(false);
      setLikeCount(prev => prev - 1);
    }
    
    onDislike(review._id, newDislikedState);
  };

  const handleReport = () => {
    if (!user) {
      onReport('login_required');
      return;
    }
    setShowReportModal(true);
  };

  const submitReport = async () => {
    if (!reportReason.trim()) {
      onReport('Please enter a reason for reporting');
      return;
    }

    setSubmittingReport(true);
    try {
      await onReport(review._id, reportReason);
      setShowReportModal(false);
      setReportReason('');
    } catch (error) {
      console.error('Error submitting report:', error);
    } finally {
      setSubmittingReport(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Recently';
    
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffTime = Math.abs(now - date);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 0) {
        return 'Today';
      } else if (diffDays === 1) {
        return 'Yesterday';
      } else if (diffDays < 7) {
        return `${diffDays} days ago`;
      } else if (diffDays < 30) {
        const weeks = Math.floor(diffDays / 7);
        return `${weeks} ${weeks === 1 ? 'week' : 'weeks'} ago`;
      } else if (diffDays < 365) {
        const months = Math.floor(diffDays / 30);
        return `${months} ${months === 1 ? 'month' : 'months'} ago`;
      } else {
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
      }
    } catch (error) {
      return 'Recently';
    }
  };

  if (!review) return null;

  return (
    <>
      <div className="border-b border-gray-100 py-4 last:border-0">
        <div className="flex items-start gap-3">
          {review.userAvatar && (
            <GalleryImage 
              src={review.userAvatar} 
              alt={review.userName || 'User'}
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover"
            />
          )}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <h4 className="font-medium text-sm sm:text-base text-gray-900">{review.userName || 'Anonymous'}</h4>
              <span className="text-[10px] sm:text-xs text-gray-400">{formatDate(review.createdAt || review.date)}</span>
            </div>
            
            <div className="flex items-center gap-2 mb-2">
              <Rating value={review.rating || 0} />
              {review.verified && (
                <Badge color="green" className="flex items-center gap-1">
                  <Check size={8} /> Verified Visit
                </Badge>
              )}
            </div>

            <p className="text-xs sm:text-sm text-gray-600 mb-3 leading-relaxed">{review.comment || 'No comment'}</p>

            {review.images && review.images.length > 0 && (
              <div className="flex gap-2 mb-3 flex-wrap">
                {review.images.map((img, index) => (
                  <div key={index} className="relative group">
                    <GalleryImage 
                      src={img}
                      alt={`Review ${index + 1}`}
                      className="w-16 h-16 rounded-lg object-cover cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => setShowFullImage(img)}
                    />
                    <button 
                      onClick={() => setShowFullImage(img)}
                      className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center"
                    >
                      <Eye size={16} className="text-white" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {review.reply && (
              <div className="mt-3 pl-4 border-l-2 border-blue-200 bg-blue-50/50 p-3 rounded-lg">
                <p className="text-xs font-medium text-blue-800 mb-1">Restaurant Reply:</p>
                <p className="text-sm text-gray-700">{review.reply.text}</p>
                <p className="text-xs text-gray-400 mt-1">
                  {formatDate(review.reply.date)}
                </p>
              </div>
            )}

            <div className="flex items-center gap-4 mt-3">
              <button 
                onClick={handleLike}
                className={`flex items-center gap-1 text-xs transition-colors ${
                  liked ? 'text-blue-600' : 'text-gray-400 hover:text-blue-600'
                }`}
              >
                {liked ? <ThumbsUpFilled size={12} /> : <ThumbsUp size={12} />}
                <span>{likeCount}</span>
              </button>
              <button 
                onClick={handleDislike}
                className={`flex items-center gap-1 text-xs transition-colors ${
                  disliked ? 'text-red-600' : 'text-gray-400 hover:text-red-600'
                }`}
              >
                {disliked ? <ThumbsDownFilled size={12} /> : <ThumbsDown size={12} />}
              </button>
              <button 
                onClick={handleReport}
                className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600"
              >
                <Flag size={12} />
                Report
              </button>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        title="Report Review"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Please tell us why you're reporting this review:
          </p>
          <textarea
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            rows="3"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none text-sm"
            placeholder="Enter reason..."
          />
          <div className="flex justify-end gap-3">
            <Button variant="outline" size="sm" onClick={() => setShowReportModal(false)}>
              Cancel
            </Button>
            <Button 
              variant="primary" 
              size="sm" 
              onClick={submitReport}
              disabled={submittingReport || !reportReason.trim()}
            >
              {submittingReport ? 'Submitting...' : 'Submit Report'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={!!showFullImage}
        onClose={() => setShowFullImage(null)}
        title="Review Image"
        size="lg"
      >
        <div className="flex justify-center">
          <GalleryImage 
            src={showFullImage} 
            alt="Full size" 
            className="max-w-full max-h-[70vh] object-contain rounded-lg"
          />
        </div>
      </Modal>
    </>
  );
};

const SocialMediaSection = ({ socialMedia }) => {
  if (!socialMedia) return null;

  const socialLinks = [
    { key: 'instagram', icon: Instagram, label: 'Instagram', color: 'text-pink-600', bgColor: 'bg-pink-50', hoverBg: 'hover:bg-pink-100' },
    { key: 'facebook', icon: Facebook, label: 'Facebook', color: 'text-blue-600', bgColor: 'bg-blue-50', hoverBg: 'hover:bg-blue-100' },
    { key: 'twitter', icon: Twitter, label: 'Twitter', color: 'text-sky-500', bgColor: 'bg-sky-50', hoverBg: 'hover:bg-sky-100' },
    { key: 'tiktok', icon: Music, label: 'TikTok', color: 'text-gray-900', bgColor: 'bg-gray-100', hoverBg: 'hover:bg-gray-200' },
    { key: 'snapchat', icon: Camera, label: 'Snapchat', color: 'text-yellow-600', bgColor: 'bg-yellow-50', hoverBg: 'hover:bg-yellow-100' },
    { key: 'whatsapp', icon: MessageCircle, label: 'WhatsApp', color: 'text-green-600', bgColor: 'bg-green-50', hoverBg: 'hover:bg-green-100' },
    { key: 'website', icon: Globe, label: 'Website', color: 'text-blue-600', bgColor: 'bg-blue-50', hoverBg: 'hover:bg-blue-100' },
    { key: 'youtube', icon: Youtube, label: 'YouTube', color: 'text-red-600', bgColor: 'bg-red-50', hoverBg: 'hover:bg-red-100' },
    { key: 'linkedin', icon: Linkedin, label: 'LinkedIn', color: 'text-blue-700', bgColor: 'bg-blue-50', hoverBg: 'hover:bg-blue-100' },
    { key: 'tripadvisor', icon: Award, label: 'TripAdvisor', color: 'text-green-600', bgColor: 'bg-green-50', hoverBg: 'hover:bg-green-100' }
  ];

  const availableLinks = socialLinks.filter(link => {
    const value = socialMedia[link.key];
    return value && typeof value === 'string' && value.trim() !== '';
  });

  if (availableLinks.length === 0) {
    return null;
  }

  const handleSocialClick = (url, label) => {
    if (!url) return;
    let finalUrl = url;
    if (!finalUrl.startsWith('http://') && !finalUrl.startsWith('https://')) {
      finalUrl = 'https://' + finalUrl;
    }
    window.open(finalUrl, '_blank', 'noopener,noreferrer');
  };

  const formatUrl = (url) => {
    if (!url) return '';
    let displayUrl = url.replace(/^https?:\/\//, '');
    displayUrl = displayUrl.replace(/^www\./, '');
    if (displayUrl.length > 45) {
      return displayUrl.substring(0, 42) + '...';
    }
    return displayUrl;
  };

  return (
    <div className="bg-gray-50 rounded-xl p-4 sm:p-6">
      <div className="flex items-center gap-2 mb-4">
        <Share2 size={18} className="text-blue-600" />
        <h3 className="font-bold text-base text-gray-900">Social Media</h3>
      </div>
      
      <div className="space-y-3">
        {availableLinks.map((link) => {
          const Icon = link.icon;
          const url = socialMedia[link.key];
          const displayUrl = formatUrl(url);
          
          return (
            <div
              key={link.key}
              className={`flex items-center justify-between p-3 rounded-xl border border-gray-200 bg-white transition-all duration-200 ${link.hoverBg} cursor-pointer group`}
              onClick={() => handleSocialClick(url, link.label)}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className={`p-2 rounded-lg ${link.bgColor} ${link.color} group-hover:scale-110 transition-transform`}>
                  <Icon size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 text-sm">
                    {link.label}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {displayUrl}
                  </p>
                </div>
              </div>
              <button 
                className="ml-2 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSocialClick(url, link.label);
                }}
              >
                Visit
              </button>
            </div>
          );
        })}
      </div>

      {availableLinks.length > 0 && (
        <p className="text-xs text-gray-400 mt-4 text-center border-t border-gray-200 pt-3">
          Click on any card to visit our social media page
        </p>
      )}
    </div>
  );
};

const BookingSidebar = ({ restaurant, onBook }) => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleBook = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    onBook();
  };

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-200 p-4 sm:p-5 md:p-6 shadow-sm sticky top-24">
      <div className="text-center mb-4 sm:mb-5 md:mb-6">
        <p className="text-xs sm:text-sm text-gray-500 mb-1">Price per person (approx.)</p>
        <p className="text-base sm:text-lg md:text-xl font-bold text-gray-900">{restaurant?.priceRange || '$$'}</p>
      </div>

      <div className="text-center mb-4 sm:mb-5 md:mb-6">
        <h3 className="font-bold text-sm sm:text-base text-gray-900 mb-1">Book Your Table Now</h3>
        <p className="text-xs sm:text-sm text-gray-500">Click the button below to book</p>
      </div>

      <div className="space-y-3 mb-4 sm:mb-5 md:mb-6">
        <div className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 rounded-lg border border-gray-200">
          <span className="text-xs sm:text-sm text-gray-600">Current Demand</span>
          <span className="text-xs sm:text-sm font-bold text-orange-600">High Demand</span>
        </div>
        
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          <div className="text-center p-2 sm:p-3 bg-gray-50 rounded-lg border border-gray-200">
            <p className="text-[10px] sm:text-xs text-gray-500 mb-0.5 sm:mb-1">Popularity</p>
            <p className="font-bold text-xs sm:text-sm text-gray-900">Excellent</p>
          </div>
          <div className="text-center p-2 sm:p-3 bg-gray-50 rounded-lg border border-gray-200">
            <p className="text-[10px] sm:text-xs text-gray-500 mb-0.5 sm:mb-1">Rating</p>
            <p className="font-bold text-xs sm:text-sm text-gray-900">{restaurant?.rating?.toFixed(1) || '4.5'} / 5</p>
          </div>
        </div>
      </div>

      <Button 
        onClick={handleBook}
        className="w-full py-2 sm:py-2.5 md:py-3 text-sm sm:text-base mb-3 sm:mb-4"
      >
        Start Booking
      </Button>
      
      <p className="text-[10px] sm:text-xs text-gray-400 text-center mb-4 sm:mb-5 md:mb-6">
        * No payment required now, pay at the restaurant
      </p>

      <div className="border-t border-gray-100 pt-3 sm:pt-4 space-y-2 sm:space-y-3">
        <div className="flex items-center justify-between text-xs sm:text-sm">
          <span className="text-gray-600">Best Bistro Restaurant 2023</span>
          <Trophy size={14} className="sm:w-4 sm:h-4 md:w-[18px] text-yellow-500 md:h-[18px]" />
        </div>
        <div className="flex items-center justify-between text-xs sm:text-sm">
          <span className="text-gray-600">Award-winning Chef</span>
          <Award size={14} className="sm:w-4 sm:h-4 md:w-[18px] text-blue-500 md:h-[18px]" />
        </div>
      </div>
    </div>
  );
};

const MenuSection = ({ items, categories, selectedCategory, onCategoryChange }) => {
  const safeItems = Array.isArray(items) ? items : [];
  const safeCategories = Array.isArray(categories) ? categories : [];

  const filteredItems = selectedCategory === 'all' 
    ? safeItems 
    : safeItems.filter(item => {
        const itemCategory = (item.category || '').toLowerCase();
        const selectedCat = (selectedCategory || '').toLowerCase();
        return itemCategory === selectedCat;
      });

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-4 mb-4">
        <button
          onClick={() => onCategoryChange('all')}
          className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
            selectedCategory === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          All Items
        </button>
        {safeCategories.map(category => (
          <button
            key={category}
            onClick={() => onCategoryChange(category)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              selectedCategory === category
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="space-y-2 sm:space-y-3 md:space-y-4">
        {filteredItems.map((item) => (
          <MenuItem 
            key={item._id || item.id || Math.random()} 
            item={item}
          />
        ))}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-8">
          <p className="text-gray-500">No items found in this category</p>
        </div>
      )}
    </div>
  );
};

const ReviewsSection = ({ 
  reviews, 
  averageRating, 
  totalReviews, 
  ratingDistribution,
  onAddReview, 
  onLike, 
  onDislike, 
  onReport,
  user,
  loading,
  restaurantName,
  userHasReviewed,
  onEditReview
}) => {
  const [sortBy, setSortBy] = useState('recent');
  const [filterRating, setFilterRating] = useState(0);
  const [filteredReviews, setFilteredReviews] = useState([]);

  const safeReviews = Array.isArray(reviews) ? reviews : [];
  const safeRatingDistribution = ratingDistribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  const safeTotalReviews = totalReviews || safeReviews.length;

  useEffect(() => {
    let filtered = [...safeReviews];
    
    if (filterRating > 0) {
      filtered = filtered.filter(r => r.rating >= filterRating);
    }
    
    filtered.sort((a, b) => {
      if (sortBy === 'recent') {
        const dateA = new Date(a.createdAt || a.date || 0);
        const dateB = new Date(b.createdAt || b.date || 0);
        return dateB - dateA;
      }
      if (sortBy === 'highest') {
        return (b.rating || 0) - (a.rating || 0);
      }
      if (sortBy === 'lowest') {
        return (a.rating || 0) - (b.rating || 0);
      }
      if (sortBy === 'helpful') {
        return (b.likes || 0) - (a.likes || 0);
      }
      return 0;
    });
    
    setFilteredReviews(filtered);
  }, [safeReviews, sortBy, filterRating]);

  if (loading) {
    return (
      <div className="text-center py-12">
        <Loader size={32} className="animate-spin text-blue-600 mx-auto mb-4" />
        <p className="text-gray-500">Loading reviews...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="bg-gray-50 rounded-xl p-4 sm:p-6 mb-6">
        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8">
          <div className="text-center">
            <div className="text-3xl sm:text-4xl font-bold text-gray-900">{(averageRating || 0).toFixed(1)}</div>
            <Rating value={averageRating || 0} className="my-2" />
            <div className="text-xs sm:text-sm text-gray-500">{safeTotalReviews} reviews</div>
          </div>

          <div className="flex-1 space-y-2 w-full">
            {[5, 4, 3, 2, 1].map((rating) => {
              const count = safeRatingDistribution[rating] || 0;
              const percentage = safeTotalReviews > 0 ? (count / safeTotalReviews) * 100 : 0;
              return (
                <div key={rating} className="flex items-center gap-2">
                  <span className="text-xs w-8">{rating} stars</span>
                  <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-yellow-400 rounded-full"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 w-8">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-blue-500 outline-none bg-white"
          >
            <option value="recent">Most Recent</option>
            <option value="helpful">Most Helpful</option>
            <option value="highest">Highest Rated</option>
            <option value="lowest">Lowest Rated</option>
          </select>

          <select
            value={filterRating}
            onChange={(e) => setFilterRating(Number(e.target.value))}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-blue-500 outline-none bg-white"
          >
            <option value="0">All Ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4+ Stars</option>
            <option value="3">3+ Stars</option>
          </select>
        </div>

        <Button 
          variant="primary" 
          size="sm" 
          onClick={userHasReviewed ? onEditReview : onAddReview}
        >
          {userHasReviewed ? 'Edit Your Review' : 'Write a Review'}
        </Button>
      </div>

      <div className="space-y-2">
        {filteredReviews.length > 0 ? (
          filteredReviews.map((review) => (
            <ReviewCard
              key={review._id || review.id || Math.random()}
              review={review}
              onLike={onLike}
              onDislike={onDislike}
              onReport={onReport}
              user={user}
            />
          ))
        ) : (
          <div className="text-center py-12 bg-gray-50 rounded-lg">
            <MessageCircle size={48} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 mb-2">No reviews match your filters</p>
          </div>
        )}
      </div>

      {safeReviews.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <MessageCircle size={64} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Reviews Yet</h3>
          <p className="text-gray-500 mb-6 max-w-md mx-auto">
            Be the first to share your experience at {restaurantName || 'this restaurant'}!
          </p>
          <Button variant="primary" onClick={onAddReview}>
            Write a Review
          </Button>
        </div>
      )}
    </div>
  );
};

const LocationSection = ({ restaurant }) => {
  if (!restaurant) return null;

  const featuresList = [
    { icon: Wifi, label: 'Free WiFi', available: restaurant.features?.includes('wifi') || false },
    { icon: ParkingCircle, label: 'Parking', available: restaurant.features?.includes('parking') || false },
    { icon: Music, label: 'Live Music', available: restaurant.features?.includes('music') || false },
    { icon: Baby, label: 'Kids Friendly', available: restaurant.features?.includes('kids') || false },
    { icon: Sun, label: 'Outdoor Seating', available: restaurant.features?.includes('outdoor') || false },
    { icon: Coffee, label: 'Coffee Bar', available: restaurant.features?.includes('coffee') || false }
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gray-50 rounded-xl p-4 sm:p-6">
        <h3 className="font-bold text-base mb-4">Contact Information</h3>
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-sm">
            <Phone size={16} className="text-blue-600" />
            <span>{restaurant.phone || '+966 55 123 4567'}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Mail size={16} className="text-blue-600" />
            <span>{restaurant.email || 'info@restaurant.com'}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Globe size={16} className="text-blue-600" />
            <a href="#" className="text-blue-600 hover:underline">www.restaurant.com</a>
          </div>
        </div>
      </div>

      <SocialMediaSection socialMedia={restaurant.socialMedia} />

      <div className="bg-gray-50 rounded-xl p-4 sm:p-6">
        <h3 className="font-bold text-base mb-4">Location</h3>
        <div className="flex items-start gap-3">
          <MapPin size={16} className="text-blue-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm">{restaurant.location || restaurant.address?.street || 'Location not specified'}</p>
          </div>
        </div>
      </div>

      <div className="bg-gray-50 rounded-xl p-4 sm:p-6">
        <h3 className="font-bold text-base mb-4">Features & Amenities</h3>
        <div className="grid grid-cols-2 gap-4">
          {featuresList.map((feature, index) => (
            <div key={index} className="flex items-center gap-2">
              <feature.icon size={16} className={feature.available ? 'text-green-600' : 'text-gray-400'} />
              <span className={`text-sm ${feature.available ? 'text-gray-700' : 'text-gray-400 line-through'}`}>
                {feature.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const AddReviewModal = ({ isOpen, onClose, onSubmit, submitting, hasExistingReview, existingReviewData }) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [hoverRating, setHoverRating] = useState(0);
  const [localToast, setLocalToast] = useState(null);

  useEffect(() => {
    if (isOpen && hasExistingReview && existingReviewData) {
      setRating(existingReviewData.rating || 5);
      setComment(existingReviewData.comment || '');
    } else if (isOpen && !hasExistingReview) {
      setRating(5);
      setComment('');
    }
  }, [isOpen, hasExistingReview, existingReviewData]);

  const showLocalToast = (message, type = 'error') => {
    setLocalToast({ message, type });
    setTimeout(() => setLocalToast(null), 3000);
  };

  const handleSubmit = async () => {
    if (!comment.trim()) {
      showLocalToast('Please enter your review');
      return;
    }

    if (comment.trim().length < 5) {
      showLocalToast('Review must be at least 5 characters');
      return;
    }

    if (comment.trim().length > 500) {
      showLocalToast('Review cannot exceed 500 characters');
      return;
    }

    await onSubmit({ 
      rating, 
      comment: comment.trim(), 
      images: [],
      isUpdate: hasExistingReview
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={hasExistingReview ? "Edit Your Review" : "Write a Review"} size="md">
      <div className="space-y-4">
        {hasExistingReview && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle size={20} className="text-yellow-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-yellow-800 mb-1">You already reviewed this restaurant</h4>
                <p className="text-sm text-yellow-700">
                  Submitting this form will update your existing review.
                </p>
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Your Rating <span className="text-red-500">*</span>
          </label>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                className="p-1 focus:outline-none transition-transform hover:scale-110"
              >
                <Star
                  size={28}
                  className={`${
                    star <= (hoverRating || rating)
                      ? 'text-yellow-400 fill-yellow-400'
                      : 'text-gray-300'
                  } transition-colors`}
                />
              </button>
            ))}
            <span className="ml-2 text-sm text-gray-500">
              {rating === 1 && 'Poor'}
              {rating === 2 && 'Fair'}
              {rating === 3 && 'Good'}
              {rating === 4 && 'Very Good'}
              {rating === 5 && 'Excellent'}
            </span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Your Review <span className="text-red-500">*</span>
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows="4"
            className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none resize-none"
            placeholder="Share your experience..."
            maxLength={500}
          />
          <p className="text-xs text-gray-400 mt-1 text-right">
            {comment.length}/500 characters
          </p>
        </div>

        <div className="bg-blue-50 p-3 rounded-lg">
          <p className="text-xs text-blue-800">
            <span className="font-medium">Review Guidelines:</span> Please keep your review respectful and relevant.
          </p>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            disabled={submitting || !comment.trim() || comment.trim().length < 5}
          >
            {submitting ? (
              <>
                <Loader size={16} className="animate-spin mr-2" />
                {hasExistingReview ? 'Updating...' : 'Submitting...'}
              </>
            ) : (
              hasExistingReview ? 'Update Review' : 'Submit Review'
            )}
          </Button>
        </div>
      </div>

      {localToast && (
        <div className="fixed bottom-4 right-4 z-50">
          <Toast
            message={localToast.message}
            type={localToast.type}
            onClose={() => setLocalToast(null)}
          />
        </div>
      )}
    </Modal>
  );
};

function RestaurantDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, token } = useAuth();
  
  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('menu');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [toast, setToast] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [categories, setCategories] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [ratingDistribution, setRatingDistribution] = useState({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
  const [showFullscreenGallery, setShowFullscreenGallery] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const [userHasReviewed, setUserHasReviewed] = useState(false);
  const [existingUserReview, setExistingUserReview] = useState(null);
  const [checkingUserReview, setCheckingUserReview] = useState(false);

  const getAuthConfig = () => {
    if (token) {
      return {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      };
    }
    return {};
  };

  useEffect(() => {
    fetchRestaurantDetails();
  }, [id]);

  useEffect(() => {
    if (restaurant) {
      fetchMenuItems();
      fetchCategories();
      fetchReviews();
      setupPhotos();
      
      if (isAuthenticated && user) {
        checkUserReview();
      }
    }
  }, [restaurant]);

  useEffect(() => {
    calculateRatingDistribution();
  }, [reviews]);

  const checkUserReview = async () => {
    if (!isAuthenticated || !user || !restaurant) return;
    
    try {
      setCheckingUserReview(true);
      const response = await axios.get(
        `${API_URL}/reviews/user/restaurant/${restaurant._id || restaurant.id}`,
        getAuthConfig()
      );
      
      if (response.data.success) {
        setUserHasReviewed(response.data.exists);
        setExistingUserReview(response.data.review);
      }
    } catch (error) {
      console.error('Error checking user review:', error);
    } finally {
      setCheckingUserReview(false);
    }
  };

  const fetchRestaurantDetails = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/restaurants/${id}`);
      
      if (response.data.success) {
        setRestaurant(response.data.data);
      } else {
        showToast('Restaurant not found', 'error');
      }
    } catch (error) {
      console.error('Error fetching restaurant:', error);
      if (error.response?.status === 404) {
        showToast('Restaurant not found', 'error');
      } else {
        showToast('Error fetching restaurant details', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchMenuItems = async () => {
    try {
      const restaurantId = restaurant?._id || id;
      const response = await axios.get(`${API_URL}/public/restaurants/${restaurantId}/menu`);
      
      if (response.data.success) {
        setMenuItems(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching menu:', error);
      setMenuItems([]);
    }
  };

  const fetchCategories = async () => {
    try {
      const restaurantId = restaurant?._id || id;
      const response = await axios.get(`${API_URL}/public/restaurants/${restaurantId}/categories`);
      
      if (response.data.success) {
        setCategories(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      setCategories([]);
    }
  };

  const fetchReviews = async () => {
    try {
      setReviewsLoading(true);
      const response = await axios.get(`${API_URL}/reviews/restaurant/${id}`);
      
      if (response.data.success) {
        setReviews(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
      setReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  };

  const calculateRatingDistribution = () => {
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    
    (reviews || []).forEach(review => {
      if (review.rating >= 1 && review.rating <= 5) {
        distribution[Math.floor(review.rating)]++;
      }
    });
    
    setRatingDistribution(distribution);
  };

  const setupPhotos = () => {
    const restaurantPhotos = [];
    
    if (restaurant?.image) {
      restaurantPhotos.push(restaurant.image);
    }
    
    if (restaurant?.gallery && Array.isArray(restaurant.gallery) && restaurant.gallery.length > 0) {
      restaurant.gallery.forEach(img => {
        if (img && img.url) {
          restaurantPhotos.push(img.url);
        }
      });
    }
    
    setPhotos(restaurantPhotos);
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  const handleBookTable = () => {
    setShowBookingModal(true);
  };

  const handleBookingComplete = (booking) => {
    showToast(`Booking confirmed! Your booking number is ${booking.bookingNumber}`, 'success');
    setTimeout(() => navigate('/bookings'), 2000);
  };

  const handleLike = async (reviewId, liked) => {
    if (!isAuthenticated) {
      showToast('Please login to like reviews', 'warning');
      return;
    }

    try {
      await axios.post(`${API_URL}/reviews/${reviewId}/like`, 
        { liked }, 
        getAuthConfig()
      );
      
      setReviews((reviews || []).map(review => {
        if (review._id === reviewId) {
          const newLikes = liked ? (review.likes || 0) + 1 : (review.likes || 0) - 1;
          const likedBy = liked 
            ? [...(review.likedBy || []), user._id]
            : (review.likedBy || []).filter(id => id !== user._id);
          
          return { 
            ...review, 
            likes: newLikes,
            likedBy
          };
        }
        return review;
      }));
      
    } catch (error) {
      console.error('Error liking review:', error);
      showToast('Error updating like', 'error');
    }
  };

  const handleDislike = async (reviewId, disliked) => {
    if (!isAuthenticated) {
      showToast('Please login to dislike reviews', 'warning');
      return;
    }

    try {
      await axios.post(`${API_URL}/reviews/${reviewId}/dislike`, 
        { disliked }, 
        getAuthConfig()
      );
      
      setReviews((reviews || []).map(review => {
        if (review._id === reviewId) {
          const newDislikes = disliked ? (review.dislikes || 0) + 1 : (review.dislikes || 0) - 1;
          const dislikedBy = disliked 
            ? [...(review.dislikedBy || []), user._id]
            : (review.dislikedBy || []).filter(id => id !== user._id);
          
          return { 
            ...review, 
            dislikes: newDislikes,
            dislikedBy
          };
        }
        return review;
      }));
      
    } catch (error) {
      console.error('Error disliking review:', error);
      showToast('Error updating dislike', 'error');
    }
  };

  const handleReport = async (reviewId, reason) => {
    if (!isAuthenticated) {
      showToast('Please login to report reviews', 'warning');
      return;
    }

    try {
      await axios.post(`${API_URL}/reviews/${reviewId}/report`, 
        { reason }, 
        getAuthConfig()
      );
      showToast('Review reported. Thank you for your feedback.', 'success');
    } catch (error) {
      console.error('Error reporting review:', error);
      showToast('Error reporting review', 'error');
      throw error;
    }
  };

  const handleAddReview = () => {
    if (!isAuthenticated) {
      showToast('Please login to write a review', 'warning');
      setTimeout(() => navigate('/login'), 1500);
      return;
    }
    setShowReviewModal(true);
  };

  const handleEditReview = () => {
    if (!isAuthenticated) {
      showToast('Please login to edit your review', 'warning');
      setTimeout(() => navigate('/login'), 1500);
      return;
    }
    setShowReviewModal(true);
  };

  const handleSubmitReview = async (reviewData) => {
    setSubmittingReview(true);

    try {
      let response;
      
      if (reviewData.isUpdate && existingUserReview) {
        response = await axios.put(
          `${API_URL}/reviews/${existingUserReview._id}`,
          {
            rating: reviewData.rating,
            comment: reviewData.comment
          },
          getAuthConfig()
        );
      } else {
        response = await axios.post(`${API_URL}/reviews`, {
          restaurantId: restaurant._id || restaurant.id,
          rating: reviewData.rating,
          comment: reviewData.comment
        }, getAuthConfig());
      }

      const isSuccess = response.data?.success === true || 
                       response.status === 201 || 
                       response.status === 200;

      if (isSuccess) {
        setShowReviewModal(false);
        showToast(
          reviewData.isUpdate 
            ? 'Your review has been updated successfully!' 
            : 'Review submitted successfully!',
          'success'
        );
        
        setUserHasReviewed(true);
        
        setTimeout(() => {
          fetchReviews();
          if (isAuthenticated) {
            checkUserReview();
          }
        }, 500);
      }
      
    } catch (error) {
      console.error('Error submitting review:', error);
      
      if (error.response?.data?.exists) {
        setUserHasReviewed(true);
        setExistingUserReview({ 
          _id: error.response.data.reviewId,
          rating: reviewData.rating,
          comment: reviewData.comment
        });
        
        try {
          const updateResponse = await axios.put(
            `${API_URL}/reviews/${error.response.data.reviewId}`,
            {
              rating: reviewData.rating,
              comment: reviewData.comment
            },
            getAuthConfig()
          );
          
          if (updateResponse.data.success) {
            setShowReviewModal(false);
            showToast('Your review has been updated successfully!', 'success');
            setTimeout(() => fetchReviews(), 500);
          }
        } catch (updateError) {
          console.error('Error updating review:', updateError);
          showToast('Error updating review', 'error');
        }
      } else {
        showToast(error.response?.data?.message || 'Error submitting review', 'error');
      }
      
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleImageClick = (index) => {
    setSelectedPhotoIndex(index);
    setShowFullscreenGallery(true);
  };

  const getAverageRating = () => {
    if (!reviews || reviews.length === 0) return restaurant?.rating || 0;
    const sum = reviews.reduce((acc, r) => acc + (r.rating || 0), 0);
    return sum / reviews.length;
  };

  if (loading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <Loader size={48} className="animate-spin text-blue-600 mx-auto mb-4" />
              <p className="text-gray-600">Loading restaurant details...</p>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!restaurant) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-16 text-center">
          <Utensils size={64} className="mx-auto text-gray-300 mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Restaurant Not Found</h1>
          <p className="text-gray-500 mb-6">The restaurant you're looking for doesn't exist or has been removed.</p>
          <Button variant="primary" onClick={() => navigate('/restaurants')}>
            Browse Restaurants
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-4 sm:py-5 md:py-6 lg:py-8">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-blue-600 mb-4 text-sm transition-colors"
        >
          <ChevronLeft size={16} />
          Back to restaurants
        </button>

        {photos.length > 0 && (
          <PhotoGallery 
            photos={photos} 
            onImageClick={handleImageClick} 
          />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 sm:gap-7 md:gap-8">
          <div className="lg:col-span-3">
            <div className="mb-6 sm:mb-7 md:mb-8">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                <Badge color="blue">
                  {restaurant.cuisine?.slice(0, 2).join(', ')} 
                  {restaurant.cuisine?.length > 2 && ` +${restaurant.cuisine.length - 2}`}
                </Badge>
                <div className="flex items-center gap-1">
                  <Rating value={getAverageRating()} count={reviews.length} />
                </div>
                {restaurant.status && (
                  <Badge color={restaurant.status === 'active' ? 'green' : 'red'}>
                    {restaurant.status === 'active' ? 'Open Now' : 'Closed'}
                  </Badge>
                )}
              </div>

              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">
                {restaurant.name}
              </h1>

              <div className="flex flex-wrap items-center gap-3 sm:gap-6 text-xs sm:text-sm text-gray-600 mb-4 sm:mb-5 md:mb-6">
                <div className="flex items-center gap-1 sm:gap-2">
                  <Clock size={14} className="sm:w-4 sm:h-4 text-blue-500" />
                  <span>{restaurant.openingHours || '12:00 PM - 11:00 PM'}</span>
                </div>
                <div className="flex items-center gap-1 sm:gap-2">
                  <MapPin size={14} className="sm:w-4 sm:h-4 text-blue-500" />
                  <span>{restaurant.city || restaurant.location || 'Location not specified'}</span>
                </div>
              </div>

              <WorkingHoursDisplay restaurantId={restaurant._id || restaurant.id} />

              <Restaurant2DMap 
                restaurantId={restaurant._id || restaurant.id} 
                restaurantName={restaurant.name}
              />

              <div className="border-b border-gray-200 mb-6 sm:mb-7 md:mb-8 mt-6 overflow-x-auto">
                <div className="flex gap-4 sm:gap-6 md:gap-8 min-w-max">
                  {['menu', 'reviews', 'location'].map((tab) => (
                    <button 
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`pb-3 sm:pb-4 text-xs sm:text-sm font-medium border-b-2 transition-colors capitalize ${
                        activeTab === tab 
                          ? 'border-blue-500 text-blue-600' 
                          : 'border-transparent text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      {tab}
                      {tab === 'reviews' && reviews.length > 0 && (
                        <span className="ml-1 text-xs text-gray-400">({reviews.length})</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {activeTab === 'menu' && (
                <div>
                  <div className="flex justify-between items-center mb-4 sm:mb-5 md:mb-6">
                    <h2 className="text-base sm:text-lg md:text-xl font-bold text-gray-900">Menu</h2>
                    {menuItems.length > 0 && (
                      <p className="text-sm text-gray-500">{menuItems.length} items</p>
                    )}
                  </div>
                  <MenuSection 
                    items={menuItems}
                    categories={categories}
                    selectedCategory={selectedCategory}
                    onCategoryChange={setSelectedCategory}
                  />
                </div>
              )}

              {activeTab === 'reviews' && (
                <ReviewsSection
                  reviews={reviews}
                  averageRating={getAverageRating()}
                  totalReviews={reviews.length}
                  ratingDistribution={ratingDistribution}
                  onAddReview={handleAddReview}
                  onEditReview={handleEditReview}
                  onLike={handleLike}
                  onDislike={handleDislike}
                  onReport={handleReport}
                  user={user}
                  loading={reviewsLoading}
                  restaurantName={restaurant.name}
                  userHasReviewed={userHasReviewed}
                />
              )}

              {activeTab === 'location' && (
                <LocationSection restaurant={restaurant} />
              )}
            </div>
          </div>

          <div className="lg:col-span-1">
            <BookingSidebar 
              restaurant={restaurant}
              onBook={handleBookTable}
            />
          </div>
        </div>
      </div>

      {showBookingModal && (
        <BookingModal
          isOpen={showBookingModal}
          onClose={() => setShowBookingModal(false)}
          restaurant={restaurant}
          onBookingComplete={handleBookingComplete}
        />
      )}

      <AddReviewModal
        isOpen={showReviewModal}
        onClose={() => {
          setShowReviewModal(false);
        }}
        onSubmit={handleSubmitReview}
        submitting={submittingReview}
        hasExistingReview={userHasReviewed}
        existingReviewData={existingUserReview}
      />

      {photos.length > 0 && (
        <FullscreenGallery
          isOpen={showFullscreenGallery}
          onClose={() => setShowFullscreenGallery(false)}
          photos={photos}
          initialIndex={selectedPhotoIndex}
        />
      )}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </Layout>
  );
}

export default RestaurantDetails;