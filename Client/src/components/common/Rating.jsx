import React from 'react';
import { Star } from 'lucide-react';

const Rating = ({ value = 0, count = 0, showCount = true, size = 'sm' }) => {
  const sizeClasses = {
    xs: 'w-3 h-3',
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  const starSize = sizeClasses[size] || sizeClasses.sm;
  const textSize = size === 'xs' ? 'text-xs' : size === 'sm' ? 'text-sm' : 'text-base';

  return (
    <div className="flex items-center gap-1">
      <span className={`font-bold text-gray-900 ${textSize}`}>
        {typeof value === 'number' ? value.toFixed(1) : value}
      </span>
      <Star className={`${starSize} fill-yellow-400 text-yellow-400`} />
      {showCount && count > 0 && (
        <span className="text-gray-400 text-xs ml-1">({count.toLocaleString()})</span>
      )}
    </div>
  );
};

export default Rating;