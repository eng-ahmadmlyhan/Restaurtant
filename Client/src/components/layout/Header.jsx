import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Search, Bell, Menu, X, User, Utensils, LogOut,
  Calendar, Heart, Settings, Home
} from 'lucide-react';
import Button from '../common/Button';
import { useAuth } from '../../hooks/useAuth';

const getAvatarUrl = (user) => {
  if (!user) return null;
  
  if (user.avatar) {
    if (user.avatar.includes('ui-avatars.com')) {
      return user.avatar;
    }
    
    if (user.avatar.startsWith('/uploads')) {
      return `http://localhost:5000${user.avatar}`;
    }
    
    return user.avatar;
  }
  
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'User')}&background=3b82f6&color=fff&bold=true`;
};

const handleImageError = (e, userName) => {
  e.target.onerror = null;
  e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(userName || 'User')}&background=3b82f6&color=fff&bold=true`;
};

const MobileMenu = ({ isOpen, onClose, onNavigate, isAuthenticated, user, onLogout }) => {
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="fixed top-0 right-0 bottom-0 w-64 bg-white p-6 shadow-xl animate-slide-left">
        <button onClick={onClose} className="absolute top-4 left-4 text-gray-500 hover:text-gray-700">
          <X size={24} />
        </button>
        
        {isAuthenticated && (
          <div className="mt-8 mb-4 pb-4 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="relative">
                <img 
                  src={getAvatarUrl(user)}
                  alt={user?.name || 'Profile'}
                  className="w-10 h-10 rounded-full object-cover border-2 border-blue-100"
                  onError={(e) => handleImageError(e, user?.name)}
                />
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 truncate">{user?.name || 'User'}</p>
                <p className="text-xs text-gray-500 truncate">{user?.email || ''}</p>
              </div>
            </div>
          </div>
        )}
        
        <div className="mt-4 flex flex-col gap-1">
          <Link 
            to="/"
            className="flex items-center gap-3 text-gray-700 hover:text-blue-600 py-3 px-3 rounded-lg hover:bg-gray-50 transition-colors"
            onClick={onClose}
          >
            <Home size={18} className="text-gray-400" /> 
            <span className="text-sm font-medium">Home</span>
          </Link>
          
          <Link 
            to="/restaurants"
            className="flex items-center gap-3 text-gray-700 hover:text-blue-600 py-3 px-3 rounded-lg hover:bg-gray-50 transition-colors"
            onClick={onClose}
          >
            <Search size={18} className="text-gray-400" /> 
            <span className="text-sm font-medium">Explore Restaurants</span>
          </Link>
          
          {isAuthenticated ? (
            <>
              <Link 
                to="/bookings"
                className="flex items-center gap-3 text-gray-700 hover:text-blue-600 py-3 px-3 rounded-lg hover:bg-gray-50 transition-colors"
                onClick={onClose}
              >
                <Calendar size={18} className="text-gray-400" /> 
                <span className="text-sm font-medium">My Bookings</span>
              </Link>
              
              
              <Link 
                to="/profile"
                className="flex items-center gap-3 text-gray-700 hover:text-blue-600 py-3 px-3 rounded-lg hover:bg-gray-50 transition-colors"
                onClick={onClose}
              >
                <Settings size={18} className="text-gray-400" /> 
                <span className="text-sm font-medium">Profile Settings</span>
              </Link>
              
              <div className="border-t border-gray-100 my-2"></div>
              
              <button 
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="flex items-center gap-3 text-red-600 hover:text-red-700 py-3 px-3 rounded-lg hover:bg-red-50 w-full text-left transition-colors"
              >
                <LogOut size={18} /> 
                <span className="text-sm font-medium">Sign Out</span>
              </button>
            </>
          ) : (
            <div className="mt-4 space-y-2">
              <Link 
                to="/login"
                className="flex items-center gap-3 text-blue-600 py-3 px-3 rounded-lg bg-blue-50 hover:bg-blue-100 transition-colors"
                onClick={onClose}
              >
                <User size={18} /> 
                <span className="text-sm font-medium">Sign In</span>
              </Link>
              
              <Link 
                to="/register"
                className="flex items-center gap-3 text-gray-700 hover:text-blue-600 py-3 px-3 rounded-lg hover:bg-gray-50 transition-colors"
                onClick={onClose}
              >
                <User size={18} className="text-gray-400" /> 
                <span className="text-sm font-medium">Create Account</span>
              </Link>
            </div>
          )}
        </div>
        
        <div className="absolute bottom-6 left-6 right-6">
          <div className="text-xs text-gray-400 text-center">
            <p>© 2026 TableBook</p>
            <p className="mt-1">All rights reserved</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const Header = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
      <div className="container mx-auto px-4 h-16 sm:h-20 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
            <Utensils size={16} className="sm:w-5 sm:h-5" />
          </div>
          <span className="text-blue-600 font-bold text-lg sm:text-xl md:text-2xl">TableBook</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-6">
          <Link 
            to="/" 
            className={`text-sm font-medium transition-colors ${
              isActive('/') ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'
            }`}
          >
            Home
          </Link>
          <Link 
            to="/restaurants" 
            className={`text-sm font-medium transition-colors ${
              isActive('/restaurants') ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'
            }`}
          >
            Explore
          </Link>
          {isAuthenticated && (
            <Link 
              to="/bookings" 
              className={`text-sm font-medium transition-colors ${
                isActive('/bookings') ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'
              }`}
            >
              My Bookings
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          {!isAuthenticated ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link to="/login">
                <Button variant="ghost" size="sm" className="text-sm">Sign In</Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm" className="text-sm">Register</Button>
              </Link>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-3">
              <Link to="/profile" className="flex items-center gap-2 hover:opacity-80 transition-opacity group">
                <div className="relative">
                  <img 
                    src={getAvatarUrl(user)}
                    alt={user?.name}
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover border-2 border-blue-100 group-hover:border-blue-300 transition-colors"
                    onError={(e) => handleImageError(e, user?.name)}
                  />
                  <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white"></div>
                </div>
                <span className="text-sm font-medium text-gray-700 hidden lg:block">{user?.name?.split(' ')[0]}</span>
              </Link>
            </div>
          )}

          <button 
            className="lg:hidden text-gray-600 p-1.5 sm:p-2 hover:bg-gray-100 rounded-lg transition-colors"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
        </div>
      </div>

      <MobileMenu 
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={handleLogout}
      />
    </header>
  );
};

export default Header;