import React from 'react';

const Badge = ({ children, color = 'blue' }) => {
  const colors = {
    blue: "bg-blue-100 text-blue-700 border border-blue-200",
    green: "bg-green-100 text-green-700 border border-green-200",
    purple: "bg-purple-100 text-purple-700 border border-purple-200",
    orange: "bg-orange-100 text-orange-700 border border-orange-200",
    red: "bg-red-100 text-red-700 border border-red-200",
    yellow: "bg-yellow-100 text-yellow-700 border border-yellow-200",
  };
  
  return (
    <span className={`text-[10px] sm:text-xs px-2 sm:px-3 py-0.5 sm:py-1 rounded-full font-medium inline-flex items-center gap-1 ${colors[color] || colors.blue}`}>
      {children}
    </span>
  );
};

export default Badge;