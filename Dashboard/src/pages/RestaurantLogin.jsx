import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  LogIn, Mail, Lock, Eye, EyeOff, AlertCircle, 
  Utensils, RefreshCw, CheckCircle, XCircle,
  ArrowLeft, Search, Store, ChevronDown, MapPin, Star,
  Shield, Key, Unlock
} from 'lucide-react';
import axios from 'axios';

import { safeString, sanitizeRestaurantData } from '../utils/safeRender';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getFullImageUrl = (imagePath) => {
  if (!imagePath) return null;
  
  if (imagePath.startsWith('http')) {
    return imagePath;
  }
  
  if (imagePath.startsWith('/uploads')) {
    return `${BASE_URL}${imagePath}`;
  }
  
  return `${BASE_URL}/uploads/restaurants/${imagePath}`;
};

const RestaurantImage = ({ restaurant, className, size = 'w-12 h-12' }) => {
  const [imgSrc, setImgSrc] = useState(null);
  const [error, setError] = useState(false);
  const restaurantName = safeString(restaurant?.name, 'Restaurant');
  
  const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(restaurantName)}&background=3b82f6&color=fff&bold=true&length=2&size=48`;
  
  useEffect(() => {
    if (!restaurant?.image) {
      setImgSrc(defaultAvatar);
      return;
    }
    
    const fullUrl = getFullImageUrl(restaurant.image);
    if (fullUrl) {
      setImgSrc(fullUrl);
    } else {
      setImgSrc(defaultAvatar);
    }
    setError(false);
  }, [restaurant?.image, restaurantName]);

  const handleError = () => {
    if (!error) {
      setImgSrc(defaultAvatar);
      setError(true);
    }
  };

  if (!imgSrc) {
    return <div className={`${size} rounded-lg bg-gray-200 dark:bg-gray-700 animate-pulse`}></div>;
  }

  return (
    <img
      src={imgSrc}
      alt={restaurantName}
      className={`${size} rounded-lg object-cover ${className}`}
      onError={handleError}
      loading="lazy"
    />
  );
};

const UnlockAccountModal = ({ isOpen, onClose, onUnlock, email, loading }) => {
  const [securityCode, setSecurityCode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!securityCode.trim()) {
      setError('Security code is required');
      return;
    }
    setError('');
    await onUnlock(email, securityCode.trim());
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-md w-full">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 rounded-lg">
              <Unlock size={20} className="text-amber-600" />
            </div>
            <h3 className="font-bold text-gray-800">Unlock Account</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg">
            <XCircle size={18} className="text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <AlertCircle size={16} className="text-amber-600 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-amber-700">
                <p className="font-medium">Account Locked</p>
                <p className="mt-0.5">
                  Your account has been locked due to multiple failed login attempts. 
                  Please enter the master security code provided by the admin to unlock your account.
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Master Security Code <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Shield className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="password"
                value={securityCode}
                onChange={(e) => {
                  setSecurityCode(e.target.value);
                  setError('');
                }}
                placeholder="Enter master security code"
                className={`w-full pl-10 pr-4 py-2.5 border rounded-lg text-sm bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition ${
                  error ? 'border-red-300' : 'border-gray-200'
                }`}
                autoFocus
              />
            </div>
            {error && (
              <p className="mt-1 text-xs text-red-600">{error}</p>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <RefreshCw size={16} className="animate-spin" /> : <Unlock size={16} />}
              {loading ? 'Unlocking...' : 'Unlock Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const RestaurantLogin = ({ onLogin }) => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [filteredRestaurants, setFilteredRestaurants] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockTimeRemaining, setLockTimeRemaining] = useState(0);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  useEffect(() => {
    fetchRestaurants();
  }, []);

  useEffect(() => {
    const attempts = localStorage.getItem('restaurant_login_attempts');
    const lockUntil = localStorage.getItem('restaurant_lock_until');
    
    if (lockUntil && parseInt(lockUntil) > Date.now()) {
      setIsLocked(true);
      const remaining = Math.ceil((parseInt(lockUntil) - Date.now()) / (60 * 1000));
      setLockTimeRemaining(remaining);
    }
    
    if (attempts) {
      setLoginAttempts(parseInt(attempts));
    }
  }, []);

  useEffect(() => {
    let timer;
    if (isLocked && lockTimeRemaining > 0) {
      timer = setInterval(() => {
        setLockTimeRemaining(prev => {
          if (prev <= 1) {
            setIsLocked(false);
            localStorage.removeItem('restaurant_lock_until');
            localStorage.setItem('restaurant_login_attempts', '0');
            setLoginAttempts(0);
            return 0;
          }
          return prev - 1;
        });
      }, 60000);
    }
    return () => clearInterval(timer);
  }, [isLocked, lockTimeRemaining]);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredRestaurants(restaurants);
    } else {
      const filtered = restaurants.filter(restaurant => 
        safeString(restaurant.name).toLowerCase().includes(searchQuery.toLowerCase()) ||
        safeString(restaurant.city).toLowerCase().includes(searchQuery.toLowerCase()) ||
        safeString(restaurant.category).toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredRestaurants(filtered);
    }
  }, [searchQuery, restaurants]);

  const fetchRestaurants = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/restaurants?limit=100`);
      
      if (response.data.success) {
        const activeRestaurants = response.data.data.filter(
          r => r.status === 'active' && r.isActive !== false
        );
        setRestaurants(activeRestaurants);
        setFilteredRestaurants(activeRestaurants);
      }
    } catch (error) {
      console.error('Error fetching restaurants:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectRestaurant = (restaurant) => {
    const safeRestaurant = {
      _id: restaurant._id,
      name: safeString(restaurant.name, 'Unknown Restaurant'),
      email: safeString(restaurant.email, 'No email'),
      city: safeString(restaurant.city, 'Unknown'),
      category: safeString(restaurant.category, 'Restaurant'),
      country: safeString(restaurant.country, ''),
      rating: restaurant.rating || '0',
      image: restaurant.image || null
    };
    
    setSelectedRestaurant(safeRestaurant);
    setEmail(safeRestaurant.email);
    setStep(2);
    setLoginError('');
  };

  const handleBackToSelection = () => {
    setStep(1);
    setSelectedRestaurant(null);
    setPassword('');
    setLoginError('');
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleUnlockAccount = async (email, securityCode) => {
    setUnlocking(true);
    try {
      const response = await axios.post(
        `${API_URL}/restaurants/auth/unlock-account`,
        { email, securityCode }
      );

      if (response.data.success) {
        setIsLocked(false);
        setLockTimeRemaining(0);
        setLoginAttempts(0);
        localStorage.removeItem('restaurant_lock_until');
        localStorage.setItem('restaurant_login_attempts', '0');
        setShowUnlockModal(false);
        setLoginError('');
        
        if (response.data.message) {
          setLoginError('');
        }
        
        alert('Account unlocked successfully! You can now login.');
      }
    } catch (error) {
      console.error('Unlock error:', error);
      alert(error.response?.data?.message || 'Invalid security code. Please try again.');
    } finally {
      setUnlocking(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    
    if (isLocked) {
      setShowUnlockModal(true);
      return;
    }
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/restaurants/auth/login`,
        { 
          email: selectedRestaurant.email.toLowerCase(), 
          password 
        },
        { withCredentials: true }
      );

      if (response.data.success) {
        localStorage.setItem('restaurant_login_attempts', '0');
        setLoginAttempts(0);
        
        const token = response.data.token;
        const restaurantData = response.data.restaurant;
        
        const safeRestaurantData = sanitizeRestaurantData(restaurantData);
        
        localStorage.setItem('restaurant_token', token);
        localStorage.setItem('restaurant_data', JSON.stringify(safeRestaurantData));
        localStorage.setItem('restaurant_auth', 'true');
        localStorage.setItem('restaurant_last_login', new Date().toISOString());
        
        if (onLogin) {
          onLogin(safeRestaurantData, token);
        }
        
        navigate('/dashboard');
      }
    } catch (error) {
      console.error('Login error:', error);
      
      if (error.response?.status === 401) {
        const errorMessage = error.response.data?.message || '';
        
        if (errorMessage.includes('locked')) {
          setIsLocked(true);
          const lockTime = Date.now() + 60 * 60 * 1000;
          localStorage.setItem('restaurant_lock_until', lockTime.toString());
          setLockTimeRemaining(60);
          setLoginError('Account locked due to multiple failed attempts. Use the "Unlock Account" button below.');
          return;
        }
        
        const newAttempts = loginAttempts + 1;
        setLoginAttempts(newAttempts);
        localStorage.setItem('restaurant_login_attempts', newAttempts.toString());
        
        if (newAttempts >= 5) {
          const lockTime = Date.now() + 60 * 60 * 1000;
          localStorage.setItem('restaurant_lock_until', lockTime.toString());
          setIsLocked(true);
          setLockTimeRemaining(60);
          setLoginError('Too many failed attempts. Account locked for 1 hour.');
        } else {
          setLoginError(error.response.data.message || 'Invalid password');
        }
      } else {
        setLoginError('Network error. Please check your connection and try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative bg-gradient-to-br from-blue-50 to-indigo-50">
      
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob bg-blue-400"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000 bg-indigo-400"></div>
      </div>

      <UnlockAccountModal
        isOpen={showUnlockModal}
        onClose={() => setShowUnlockModal(false)}
        onUnlock={handleUnlockAccount}
        email={selectedRestaurant?.email || email}
        loading={unlocking}
      />

      <button
        onClick={() => navigate('/login')}
        className="absolute top-4 left-4 flex items-center gap-2 px-3 py-2 bg-white text-gray-700 rounded-lg hover:bg-gray-100 transition-colors z-10 shadow-sm"
      >
        <ArrowLeft size={16} />
        <span className="text-sm">Admin Login</span>
      </button>

      <div className="relative w-full max-w-md rounded-2xl shadow-2xl overflow-hidden backdrop-blur-xl backdrop-filter bg-white/90">
        <div className="p-8">
          <div className="text-center mb-6">
            <div className="flex justify-center mb-4">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
                <Utensils size={40} className="text-white" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-gray-800">
              Restaurant Portal
            </h2>
            <p className="text-sm mt-1 text-gray-600">
              {step === 1 ? 'Select your restaurant' : `Welcome back, ${selectedRestaurant?.name || ''}`}
            </p>
          </div>

          {step === 1 ? (
            <>
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="text"
                    placeholder="Search restaurants by name, city..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition"
                  />
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <RefreshCw size={24} className="animate-spin text-blue-500" />
                  </div>
                ) : filteredRestaurants.length > 0 ? (
                  filteredRestaurants.map((restaurant) => (
                    <button
                      key={restaurant._id}
                      onClick={() => handleSelectRestaurant(restaurant)}
                      className="w-full p-3 rounded-lg border border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all text-left"
                    >
                      <div className="flex items-center gap-3">
                        <RestaurantImage 
                          restaurant={restaurant} 
                          size="w-12 h-12"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <h3 className="font-medium text-sm truncate text-gray-800">
                              {safeString(restaurant.name, 'Unknown Restaurant')}
                            </h3>
                            <div className="flex items-center gap-1">
                              <Star size={12} className="text-yellow-500 fill-yellow-500" />
                              <span className="text-xs text-gray-500">
                                {restaurant.rating || '0'}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <MapPin size={10} />
                              {safeString(restaurant.city, 'Unknown')}
                            </span>
                            <span>•</span>
                            <span>{safeString(restaurant.category, 'Restaurant')}</span>
                          </div>
                          <p className="text-xs text-gray-400 mt-1 truncate">
                            {safeString(restaurant.email, 'No email')}
                          </p>
                        </div>
                        <ChevronDown size={16} className="text-gray-400 rotate-270" />
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <Store size={32} className="mx-auto mb-2 text-gray-400" />
                    <p className="text-sm text-gray-500">
                      No restaurants found
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      Try adjusting your search
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-xs text-center text-gray-500">
                  {restaurants.length} active restaurants available
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="mb-6 p-3 bg-gray-50 rounded-lg flex items-center gap-3">
                <RestaurantImage 
                  restaurant={selectedRestaurant} 
                  size="w-12 h-12"
                />
                <div className="flex-1">
                  <h3 className="font-medium text-sm text-gray-800">
                    {selectedRestaurant?.name || 'Restaurant'}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {selectedRestaurant?.email || 'No email'}
                  </p>
                </div>
                <button
                  onClick={handleBackToSelection}
                  className="text-xs px-2 py-1 rounded text-gray-600 hover:bg-gray-200"
                >
                  Change
                </button>
              </div>

              {loginError && (
                <div className={`mb-6 p-3 rounded-lg flex items-center gap-2 ${
                  isLocked ? 'bg-orange-50 border border-orange-200' : 'bg-red-50 border border-red-200'
                }`}>
                  {isLocked ? (
                    <XCircle size={16} className="text-orange-600" />
                  ) : (
                    <AlertCircle size={16} className="text-red-600" />
                  )}
                  <p className={`text-xs ${isLocked ? 'text-orange-600' : 'text-red-600'}`}>
                    {loginError}
                  </p>
                </div>
              )}

              {isLocked && (
                <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-lg flex items-center gap-2">
                  <Lock size={16} className="text-orange-600" />
                  <p className="text-xs text-orange-600">
                    Account locked. {lockTimeRemaining > 0 ? `Try again in ${lockTimeRemaining} minutes` : ''}
                  </p>
                </div>
              )}

              {isLocked && (
                <button
                  onClick={() => setShowUnlockModal(true)}
                  className="w-full mb-4 py-2.5 bg-amber-600 text-white rounded-lg text-sm font-medium hover:bg-amber-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Unlock size={16} />
                  Unlock Account with Security Code
                </button>
              )}

              {!isLocked && (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-gray-700">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`w-full pl-10 pr-10 py-2.5 border rounded-lg text-sm bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition ${
                          errors.password ? 'border-red-300' : 'border-gray-200'
                        }`}
                        placeholder="Enter your password"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="mt-1 text-xs text-red-600">{errors.password}</p>
                    )}
                  </div>

                  <div className="flex items-center">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-xs text-gray-600">
                        Remember me
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg text-sm font-medium hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isLoading ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Signing in...</span>
                      </>
                    ) : (
                      <>
                        <LogIn size={16} />
                        <span>Sign In</span>
                      </>
                    )}
                  </button>
                </form>
              )}

              {loginAttempts > 0 && loginAttempts < 5 && !isLocked && (
                <div className="mt-4 text-center">
                  <p className="text-xs text-yellow-600">
                    {5 - loginAttempts} login attempts remaining
                  </p>
                </div>
              )}
            </>
          )}

          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-gray-500">
            <Lock size={12} />
            <span>Secure 256-bit SSL encrypted connection</span>
          </div>

          {step === 2 && (
            <div className="mt-4 text-center">
              <p className="text-xs text-gray-400">
                Step 2 of 2 • Enter your password
              </p>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .rotate-270 {
          transform: rotate(-90deg);
        }
      `}</style>
    </div>
  );
};

export default RestaurantLogin;