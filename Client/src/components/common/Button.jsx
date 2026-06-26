import React from 'react';

const Button = ({ children, variant = 'primary', className = '', icon: Icon, onClick, disabled, type = 'button', ...props }) => {
  const baseStyle = "px-4 sm:px-6 py-2 sm:py-2.5 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 text-xs sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-600/30",
    secondary: "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 hover:border-blue-300",
    outline: "border border-blue-600 text-blue-600 hover:bg-blue-50",
    ghost: "text-gray-600 hover:bg-gray-100",
    dark: "bg-gray-900 text-white hover:bg-gray-800",
    danger: "bg-red-500 text-white hover:bg-red-600",
    success: "bg-green-500 text-white hover:bg-green-600",
    icon: "p-2 rounded-full border border-gray-200 hover:bg-gray-50"
  };
  
  return (
    <button 
      type={type}
      className={`${baseStyle} ${variants[variant]} ${className}`} 
      onClick={onClick}
      disabled={disabled}
      {...props}
    >
      {Icon && <Icon size={16} className="sm:w-4 sm:h-4" />}
      {children}
    </button>
  );
};

export default Button;