import React from 'react';

const RestaurantCardSkeleton = () => {
  return (
    <div className="bg-white rounded-xl overflow-hidden border border-gray-100 shadow-sm animate-pulse">
      <div className="h-40 sm:h-44 md:h-48 bg-gray-200"></div>
      <div className="p-3 sm:p-4">
        <div className="flex justify-between items-start mb-2">
          <div className="h-5 bg-gray-200 rounded w-2/3"></div>
          <div className="h-4 bg-gray-200 rounded w-12"></div>
        </div>
        <div className="space-y-2 mb-3">
          <div className="h-3 bg-gray-200 rounded w-1/2"></div>
          <div className="h-3 bg-gray-200 rounded w-2/3"></div>
        </div>
        <div className="flex justify-between items-center pt-2 border-t border-gray-50">
          <div className="h-3 bg-gray-200 rounded w-16"></div>
          <div className="h-3 bg-gray-200 rounded w-12"></div>
        </div>
        <div className="h-8 bg-gray-200 rounded w-full mt-2"></div>
      </div>
    </div>
  );
};

export default RestaurantCardSkeleton;