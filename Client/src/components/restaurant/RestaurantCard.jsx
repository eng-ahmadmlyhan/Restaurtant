import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Clock, Star, Utensils, Phone, Mail, Users } from 'lucide-react';
import Button from '../common/Button';
import Badge from '../common/Badge';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const ImageWithFallback = ({ src, alt, className, fallbackSrc, ...props }) => {
  const [imgSrc, setImgSrc] = useState(null);
  const [error, setError] = useState(false);
  
  const defaultImage = 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400&h=300&fit=crop';
  
  React.useEffect(() => {
    if (!src) {
      setImgSrc(defaultImage);
      return;
    }
    
    if (src.startsWith('http') || src.startsWith('data:')) {
      setImgSrc(src);
    } else if (src.startsWith('/uploads')) {
      setImgSrc(`${API_BASE_URL}${src}`);
    } else {
      console.warn('مسار صورة غير معروف:', src);
      setImgSrc(defaultImage);
    }
    
    setError(false);
  }, [src]);

  const handleError = () => {
    if (!error) {
      console.log(`❌ فشل تحميل الصورة: ${imgSrc}`);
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
      {...props}
    />
  );
};

const RestaurantCard = ({ restaurant, onBook, onClick }) => {
  const [imageError, setImageError] = useState(false);
  const navigate = useNavigate();

  const {
    _id,
    name,
    image,
    location,
    city,
    category,
    rating,
    reviews,
    cuisine,
    openingHours,
    owner,
    email,
    phone,
    tables,
    status,
    description
  } = restaurant;

  const handleClick = () => {
    if (onClick) {
      onClick(_id);
    } else {
      navigate(`/restaurant/${_id}`);
    }
  };

  const handleBookClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onBook) {
      onBook(_id);
    } else {
      navigate(`/restaurant/${_id}`);
    }
  };

  const getStatusColor = () => {
    switch(status) {
      case 'active': return 'bg-green-500';
      case 'pending': return 'bg-yellow-500';
      case 'inactive': return 'bg-gray-500';
      case 'closed': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = () => {
    switch(status) {
      case 'active': return 'Open Now';
      case 'pending': return 'Pending';
      case 'inactive': return 'Closed';
      case 'closed': return 'Permanently Closed';
      default: return status || 'Unknown';
    }
  };

  return (
    <div 
      className="group bg-white rounded-xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1"
      onClick={handleClick}
    >
      <div className="relative h-40 sm:h-44 md:h-48 overflow-hidden">
        <ImageWithFallback 
          src={image} 
          alt={name} 
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
        
        <div className="absolute top-2 sm:top-3 left-2 sm:left-3 flex gap-1 sm:gap-2 flex-wrap">
          {category && (
            <Badge color="blue" size="sm">{category}</Badge>
          )}
          {cuisine && cuisine.length > 0 && (
            <Badge color="purple" size="sm">{cuisine[0]}</Badge>
          )}
        </div>

        <div className={`absolute bottom-2 sm:bottom-3 right-2 sm:right-3 text-[10px] sm:text-xs px-2 py-0.5 sm:py-1 rounded-full ${getStatusColor()} text-white`}>
          {getStatusText()}
        </div>

        {rating > 0 && (
          <div className="absolute bottom-2 sm:bottom-3 left-2 sm:left-3 bg-white/90 backdrop-blur-sm rounded-full px-2 py-0.5 sm:px-3 sm:py-1 flex items-center gap-1 shadow-lg">
            <Star size={10} className="text-yellow-500 fill-yellow-500" />
            <span className="text-[10px] sm:text-xs font-medium text-gray-700">{rating.toFixed(1)}</span>
            <span className="text-[8px] sm:text-[10px] text-gray-400">({reviews || 0})</span>
          </div>
        )}
      </div>
      
      <div className="p-3 sm:p-4">
        <div className="mb-1 sm:mb-2">
          <h3 className="font-bold text-gray-900 text-sm sm:text-base md:text-lg line-clamp-1">
            {name}
          </h3>
          {owner && (
            <p className="text-[10px] sm:text-xs text-gray-500 mt-0.5">{owner}</p>
          )}
        </div>
        
        <div className="text-[10px] sm:text-xs text-gray-500 mb-2 sm:mb-3 space-y-1">
          <div className="flex items-center gap-1 flex-wrap">
            <MapPin className="w-2.5 h-2.5 sm:w-3 sm:h-3 flex-shrink-0" /> 
            <span className="truncate">{location || city}</span>
          </div>
          
          <div className="flex items-center gap-1">
            <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3 flex-shrink-0" /> 
            <span className="truncate">{openingHours || 'Hours not specified'}</span>
          </div>

          {cuisine && cuisine.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap mt-1">
              {cuisine.slice(0, 2).map((c, index) => (
                <span key={index} className="px-1.5 py-0.5 bg-gray-100 rounded-full text-[8px] sm:text-[10px] text-gray-600">
                  {c}
                </span>
              ))}
              {cuisine.length > 2 && (
                <span className="text-[8px] sm:text-[10px] text-gray-400">+{cuisine.length - 2}</span>
              )}
            </div>
          )}
        </div>

        {description && (
          <p className="text-[10px] sm:text-xs text-gray-600 mb-3 line-clamp-2">
            {description}
          </p>
        )}

        <Button 
          variant="primary" 
          size="sm" 
          className="w-full mt-1 sm:mt-2 text-xs sm:text-sm"
          onClick={handleBookClick}
          icon={Users}
        >
          Book Now
        </Button>
      </div>
    </div>
  );
};

export default RestaurantCard;