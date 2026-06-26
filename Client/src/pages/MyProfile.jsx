import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, Mail, Phone, MapPin, Calendar, Settings,
  LogOut, Edit, Camera, Award, Star, Clock, Check,
  AlertCircle, Eye, EyeOff, ChevronRight, Upload,
  Facebook, Twitter, Instagram, Github, Loader, RefreshCw
} from 'lucide-react';
import Layout from '../components/layout/Layout';
import Button from '../components/common/Button';
import Toast from '../components/common/Toast';
import Modal from '../components/common/Modal';
import { useAuth } from '../hooks/useAuth';
import { getUserAvatar, addTimestamp, checkImageExists } from '../utils/imageUtils';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const InfoCard = ({ icon: Icon, label, value, editable, onEdit, loading }) => (
  <div className="flex items-start gap-3 py-3 border-b border-gray-100 last:border-0">
    <div className="w-8 h-8 bg-gray-50 rounded-lg flex items-center justify-center shrink-0">
      <Icon size={16} className="text-gray-500" />
    </div>
    <div className="flex-1">
      <p className="text-xs text-gray-500">{label}</p>
      {loading ? (
        <div className="h-4 bg-gray-200 rounded w-32 animate-pulse mt-1"></div>
      ) : (
        <p className="text-sm font-medium text-gray-900">{value || 'Not set'}</p>
      )}
    </div>
    {editable && !loading && (
      <button 
        onClick={onEdit}
        className="text-blue-600 hover:text-blue-700 text-sm font-medium"
      >
        Edit
      </button>
    )}
  </div>
);

const ActivityItem = ({ activity }) => {
  const getIcon = (type) => {
    switch(type) {
      case 'booking': return Calendar;
      case 'review': return Star;
      default: return Clock;
    }
  };

  const Icon = getIcon(activity.type);

  return (
    <div className="flex gap-3 py-3">
      <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center shrink-0">
        <Icon size={14} className="text-blue-600" />
      </div>
      <div className="flex-1">
        <p className="text-sm text-gray-900">{activity.description}</p>
        <p className="text-xs text-gray-400">{new Date(activity.createdAt).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })}</p>
      </div>
    </div>
  );
};

const EditProfileModal = ({ isOpen, onClose, user, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: ''
    }
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        address: {
          street: user.address?.street || '',
          city: user.address?.city || '',
          state: user.address?.state || '',
          zipCode: user.address?.zipCode || '',
          country: user.address?.country || 'USA'
        }
      });
    }
  }, [user]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (formData.phone && !/^[\d\s\+\-\(\)]{10,}$/.test(formData.phone)) {
      newErrors.phone = 'Please enter a valid phone number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    if (name.startsWith('address.')) {
      const addressField = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        address: {
          ...prev.address,
          [addressField]: value
        }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }

    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);
    try {
      await onSave(formData);
      onClose();
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Profile" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Full Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-200 outline-none ${
              errors.name ? 'border-red-500' : 'border-gray-200 focus:border-blue-500'
            }`}
            disabled={loading}
          />
          {errors.name && (
            <p className="mt-1 text-xs text-red-500">{errors.name}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email Address <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-200 outline-none ${
              errors.email ? 'border-red-500' : 'border-gray-200 focus:border-blue-500'
            }`}
            disabled={loading}
          />
          {errors.email && (
            <p className="mt-1 text-xs text-red-500">{errors.email}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Phone Number
          </label>
          <input
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-200 outline-none ${
              errors.phone ? 'border-red-500' : 'border-gray-200 focus:border-blue-500'
            }`}
            placeholder="+1 234 567 8900"
            disabled={loading}
          />
          {errors.phone && (
            <p className="mt-1 text-xs text-red-500">{errors.phone}</p>
          )}
        </div>

        <div className="pt-2">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Address</h4>
          
          <div className="mb-3">
            <input
              type="text"
              name="address.street"
              value={formData.address.street}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
              placeholder="Street address"
              disabled={loading}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 mb-3">
            <input
              type="text"
              name="address.city"
              value={formData.address.city}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
              placeholder="City"
              disabled={loading}
            />
            <input
              type="text"
              name="address.state"
              value={formData.address.state}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
              placeholder="State"
              disabled={loading}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              name="address.zipCode"
              value={formData.address.zipCode}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
              placeholder="ZIP code"
              disabled={loading}
            />
            <input
              type="text"
              name="address.country"
              value={formData.address.country}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
              placeholder="Country"
              disabled={loading}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button 
            type="button" 
            variant="outline" 
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button 
            type="submit" 
            variant="primary"
            disabled={loading}
          >
            {loading ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

const ChangePasswordModal = ({ isOpen, onClose, onChangePassword }) => {
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.currentPassword) {
      newErrors.currentPassword = 'Current password is required';
    }

    if (!formData.newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (formData.newPassword.length < 6) {
      newErrors.newPassword = 'Password must be at least 6 characters';
    } else if (!/(?=.*[0-9])/.test(formData.newPassword)) {
      newErrors.newPassword = 'Password must contain at least one number';
    } else if (!/(?=.*[!@#$%^&*])/.test(formData.newPassword)) {
      newErrors.newPassword = 'Password must contain at least one special character';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const toggleShowPassword = (field) => {
    setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);
    try {
      await onChangePassword(formData);
      onClose();
      setFormData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    } catch (error) {
      setErrors({ submit: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Change Password" size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Current Password
          </label>
          <div className="relative">
            <input
              type={showPasswords.current ? 'text' : 'password'}
              name="currentPassword"
              value={formData.currentPassword}
              onChange={handleChange}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-200 outline-none pr-10 ${
                errors.currentPassword ? 'border-red-500' : 'border-gray-200 focus:border-blue-500'
              }`}
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => toggleShowPassword('current')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showPasswords.current ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.currentPassword && (
            <p className="mt-1 text-xs text-red-500">{errors.currentPassword}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            New Password
          </label>
          <div className="relative">
            <input
              type={showPasswords.new ? 'text' : 'password'}
              name="newPassword"
              value={formData.newPassword}
              onChange={handleChange}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-200 outline-none pr-10 ${
                errors.newPassword ? 'border-red-500' : 'border-gray-200 focus:border-blue-500'
              }`}
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => toggleShowPassword('new')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showPasswords.new ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.newPassword && (
            <p className="mt-1 text-xs text-red-500">{errors.newPassword}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Confirm New Password
          </label>
          <div className="relative">
            <input
              type={showPasswords.confirm ? 'text' : 'password'}
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-200 outline-none pr-10 ${
                errors.confirmPassword ? 'border-red-500' : 'border-gray-200 focus:border-blue-500'
              }`}
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => toggleShowPassword('confirm')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showPasswords.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-red-500">{errors.confirmPassword}</p>
          )}
        </div>

        <div className="bg-blue-50 p-3 rounded-lg">
          <p className="text-xs font-medium text-blue-800 mb-1">Password Requirements:</p>
          <ul className="text-xs text-blue-600 space-y-1">
            <li className="flex items-center gap-1">
              <Check size={10} />
              At least 6 characters
            </li>
            <li className="flex items-center gap-1">
              <Check size={10} />
              Include at least one number
            </li>
            <li className="flex items-center gap-1">
              <Check size={10} />
              Include at least one special character
            </li>
          </ul>
        </div>

        {errors.submit && (
          <div className="bg-red-50 p-3 rounded-lg">
            <p className="text-xs text-red-600">{errors.submit}</p>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4">
          <Button 
            type="button" 
            variant="outline" 
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button 
            type="submit" 
            variant="primary"
            disabled={loading}
          >
            {loading ? 'Updating...' : 'Update Password'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

const AvatarUploadModal = ({ isOpen, onClose, user, onUpload }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB');
      return;
    }

    setError('');
    setSelectedFile(file);
    setUploadProgress(0);

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    if (!selectedFile) {
      setError('Please select an image');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      await onUpload(selectedFile);
      onClose();
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Change Profile Photo" size="sm">
      <div className="space-y-4">
        <div className="flex justify-center">
          <div className="relative">
            <img 
              src={preview || getUserAvatar(user)}
              alt="Preview"
              className="w-32 h-32 rounded-full object-cover border-4 border-gray-100"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = `https://ui-avatars.com/api/?name=${user?.name || 'User'}&background=3b82f6&color=fff&size=128`;
              }}
            />
          </div>
        </div>

        <div className="flex justify-center">
          <label className="cursor-pointer">
            <input
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
              disabled={loading}
            />
            <div className="bg-blue-50 text-blue-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors">
              Choose Image
            </div>
          </label>
        </div>

        {uploadProgress > 0 && uploadProgress < 100 && (
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            ></div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 p-3 rounded-lg">
            <p className="text-xs text-red-600 text-center">{error}</p>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4">
          <Button 
            type="button" 
            variant="outline" 
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button 
            type="button" 
            variant="primary"
            onClick={handleSubmit}
            disabled={!selectedFile || loading}
          >
            {loading ? 'Uploading...' : 'Upload Photo'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

function MyProfile() {
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [toast, setToast] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState({
    profile: true,
    activities: true
  });
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [avatarLoading, setAvatarLoading] = useState(false);
  
  const { user, isAuthenticated, logout, updateProfile, changePassword, uploadAvatar, fetchUserActivities, refreshAvatar } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      const url = getUserAvatar(user);
      setAvatarUrl(addTimestamp(url));
      setLoading(prev => ({ ...prev, profile: false }));
    }
  }, [user]);

  useEffect(() => {
    const loadData = async () => {
      if (!isAuthenticated) return;

      setLoading(prev => ({ ...prev, activities: true }));
      
      try {
        const userActivities = await fetchUserActivities();
        setActivities(userActivities);
      } catch (error) {
        console.error('Failed to load activities:', error);
        showToast('Failed to load activities', 'error');
      } finally {
        setLoading(prev => ({ ...prev, activities: false }));
      }
    };

    loadData();
  }, [isAuthenticated, fetchUserActivities]);

  if (!isAuthenticated) {
    navigate('/login');
    return null;
  }

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
      showToast('Logged out successfully');
    } catch (error) {
      showToast('Failed to logout', 'error');
    }
  };

  const handleUpdateProfile = async (updatedData) => {
    try {
      await updateProfile(updatedData);
      showToast('Profile updated successfully');
    } catch (error) {
      showToast(error.message, 'error');
      throw error;
    }
  };

  const handleChangePassword = async (passwordData) => {
    try {
      await changePassword(passwordData);
      showToast('Password changed successfully');
    } catch (error) {
      showToast(error.message, 'error');
      throw error;
    }
  };

  const handleUploadAvatar = async (file) => {
    setAvatarLoading(true);
    try {
      const updatedUser = await uploadAvatar(file);
      
      const newAvatarUrl = getUserAvatar(updatedUser);
      setAvatarUrl(addTimestamp(newAvatarUrl));
      
      showToast('Profile photo updated successfully');
      
      setTimeout(async () => {
        try {
          const refreshed = await refreshAvatar();
          if (refreshed) {
            setAvatarUrl(addTimestamp(getUserAvatar({ avatar: refreshed })));
          }
        } catch (e) {
          console.warn('Failed to refresh avatar:', e);
        }
      }, 1000);
      
    } catch (error) {
      showToast(error.message, 'error');
      throw error;
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleAvatarError = (e) => {
    console.log('Avatar failed to load, using fallback');
    e.target.onerror = null;
    e.target.src = `https://ui-avatars.com/api/?name=${user?.name || 'User'}&background=3b82f6&color=fff&size=128`;
  };

  const getFullAddress = () => {
    if (!user?.address) return null;
    
    const parts = [];
    if (user.address.street) parts.push(user.address.street);
    if (user.address.city) parts.push(user.address.city);
    if (user.address.state) parts.push(user.address.state);
    if (user.address.zipCode) parts.push(user.address.zipCode);
    if (user.address.country) parts.push(user.address.country);
    
    return parts.length > 0 ? parts.join(', ') : null;
  };

  const getMemberSince = () => {
    if (!user?.createdAt) return 'Unknown';
    return new Date(user.createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long'
    });
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-6 sm:py-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">My Profile</h1>
          <p className="text-sm sm:text-base text-gray-500">
            Manage your account settings and preferences
          </p>
        </div>

        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl p-4 sm:p-6 mb-6 text-white">
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
            <div className="relative group">
              {avatarLoading ? (
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border-4 border-white/30 bg-white/20 flex items-center justify-center">
                  <Loader className="w-8 h-8 text-white animate-spin" />
                </div>
              ) : (
                <img 
                  src={avatarUrl || getUserAvatar(user)}
                  alt={user?.name}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border-4 border-white/30 object-cover"
                  onError={handleAvatarError}
                />
              )}
              <button 
                onClick={() => setShowAvatarModal(true)}
                className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                disabled={avatarLoading}
              >
                <Camera size={20} className="text-white" />
              </button>
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h2 className="text-xl sm:text-2xl font-bold mb-1">
                {loading.profile ? (
                  <div className="h-7 bg-white/20 rounded w-48 animate-pulse"></div>
                ) : (
                  user?.name
                )}
              </h2>
              <p className="text-sm text-blue-100 mb-2">
                {loading.profile ? (
                  <div className="h-4 bg-white/20 rounded w-32 animate-pulse"></div>
                ) : (
                  user?.email
                )}
              </p>
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <div className="bg-white/20 px-3 py-1 rounded-full text-xs">
                  Member since {getMemberSince()}
                </div>
                <button 
                  onClick={() => setShowEditModal(true)}
                  className="bg-white/20 p-1.5 rounded-full hover:bg-white/30 transition-colors"
                  disabled={avatarLoading}
                >
                  <Edit size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-4 sm:p-6">
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Profile Information</h3>
            <div className="space-y-4">
              <InfoCard 
                icon={User} 
                label="Full Name" 
                value={user?.name}
                editable
                loading={loading.profile}
                onEdit={() => setShowEditModal(true)}
              />
              <InfoCard 
                icon={Mail} 
                label="Email Address" 
                value={user?.email}
                editable
                loading={loading.profile}
                onEdit={() => setShowEditModal(true)}
              />
              <InfoCard 
                icon={Phone} 
                label="Phone Number" 
                value={user?.phone}
                editable
                loading={loading.profile}
                onEdit={() => setShowEditModal(true)}
              />
              <InfoCard 
                icon={MapPin} 
                label="Location" 
                value={getFullAddress()}
                editable
                loading={loading.profile}
                onEdit={() => setShowEditModal(true)}
              />
              <InfoCard 
                icon={Calendar} 
                label="Member Since" 
                value={getMemberSince()}
                loading={loading.profile}
              />
            </div>
          </div>

          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
            <div>
              {loading.activities ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="flex gap-3 py-3 animate-pulse">
                      <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : activities.length > 0 ? (
                <div className="divide-y divide-gray-100">
                  {activities.map((activity) => (
                    <ActivityItem key={activity._id} activity={activity} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Clock size={48} className="mx-auto text-gray-300 mb-3" />
                  <p className="text-gray-500">No recent activity</p>
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Security</h3>
            <div>
              <Button 
                variant="secondary" 
                onClick={() => setShowPasswordModal(true)}
              >
                Change Password
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Button 
            variant="ghost" 
            icon={LogOut}
            onClick={handleLogout}
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            Logout
          </Button>
        </div>
      </div>

      <EditProfileModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        user={user}
        onSave={handleUpdateProfile}
      />

      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        onChangePassword={handleChangePassword}
      />

      <AvatarUploadModal
        isOpen={showAvatarModal}
        onClose={() => setShowAvatarModal(false)}
        user={user}
        onUpload={handleUploadAvatar}
      />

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

export default MyProfile;