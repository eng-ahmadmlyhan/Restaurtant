import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  User, Mail, Phone, MapPin, Globe, Instagram, Facebook, Twitter, 
  Send, Smartphone, Calendar, Clock, DollarSign, Star, Users, 
  Edit2, Save, X, Plus, Trash2, Upload, Image as ImageIcon,
  Camera, Loader, CheckCircle, AlertCircle, Eye, Grid, List,
  Linkedin, Youtube, Github, MessageCircle, Link, Settings,
  Award, TrendingUp, ChefHat, Coffee, Utensils, Wifi, Car,
  Wind, Music, Shield, Heart, Sun, Moon,
  ExternalLink, Copy, Check, ChevronUp, ChevronDown,
  CreditCard, Wallet, Lock, ShieldCheck, Key, LogOut,
  AlertTriangle
} from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const Toast = ({ message, type = 'success', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const icons = {
    success: <CheckCircle size={20} className="text-green-500" />,
    error: <AlertCircle size={20} className="text-red-500" />,
    warning: <AlertCircle size={20} className="text-yellow-500" />,
    info: <AlertCircle size={20} className="text-blue-500" />
  };

  const colors = {
    success: 'bg-green-50 border-green-200',
    error: 'bg-red-50 border-red-200',
    warning: 'bg-yellow-50 border-yellow-200',
    info: 'bg-blue-50 border-blue-200'
  };

  return (
    <div className={`fixed bottom-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg ${colors[type]}`}>
      {icons[type]}
      <p className="text-sm font-medium text-gray-800">{message}</p>
      <button onClick={onClose} className="ml-4">
        <X size={16} className="text-gray-400 hover:text-gray-600" />
      </button>
    </div>
  );
};

const ConfirmDialog = ({ isOpen, onClose, onConfirm, title, message, confirmText = 'Delete', type = 'danger' }) => {
  if (!isOpen) return null;

  const colors = {
    danger: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      text: 'text-red-600',
      button: 'bg-red-600 hover:bg-red-700',
      icon: 'text-red-500'
    },
    warning: {
      bg: 'bg-yellow-50',
      border: 'border-yellow-200',
      text: 'text-yellow-600',
      button: 'bg-yellow-600 hover:bg-yellow-700',
      icon: 'text-yellow-500'
    }
  };

  const style = colors[type] || colors.danger;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-md w-full">
        <div className={`p-6 border-b ${style.border} ${style.bg}`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${style.bg} border ${style.border}`}>
              <AlertTriangle size={24} className={style.icon} />
            </div>
            <h3 className="font-bold text-gray-800">{title}</h3>
          </div>
        </div>
        <div className="p-6">
          <p className="text-gray-600 text-sm">{message}</p>
        </div>
        <div className="p-6 border-t border-gray-100 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 px-4 py-2 text-white rounded-lg transition-colors ${style.button}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

const SocialInput = ({ icon: Icon, label, value, onChange, placeholder }) => (
  <div className="flex-1">
    <label className="block text-xs font-medium text-gray-600 mb-1 flex items-center gap-1">
      <Icon size={12} />
      {label}
    </label>
    <div className="flex items-center gap-2">
      <div className="flex-1 relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">
          {label === 'Instagram' ? '@' : label === 'WhatsApp' ? '+' : ''}
        </span>
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
        />
      </div>
    </div>
  </div>
);

const WorkingHoursEditor = ({ workingHours, onUpdate }) => {
  const [hours, setHours] = useState(workingHours || {});
  const [expandedDay, setExpandedDay] = useState(null);

  const days = [
    { key: 'monday', name: 'Monday' },
    { key: 'tuesday', name: 'Tuesday' },
    { key: 'wednesday', name: 'Wednesday' },
    { key: 'thursday', name: 'Thursday' },
    { key: 'friday', name: 'Friday' },
    { key: 'saturday', name: 'Saturday' },
    { key: 'sunday', name: 'Sunday' }
  ];

  const defaultDayHours = {
    isOpen: true,
    openTime: '09:00',
    closeTime: '23:00',
    breakStart: null,
    breakEnd: null
  };

  const updateDayHours = (day, data) => {
    const newHours = {
      ...hours,
      [day]: { ...(hours[day] || defaultDayHours), ...data }
    };
    setHours(newHours);
    onUpdate(newHours);
  };

  const formatTime = (time) => {
    if (!time) return '';
    const [h, m] = time.split(':');
    const hour = parseInt(h);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${m} ${ampm}`;
  };

  return (
    <div className="space-y-3">
      {days.map((day) => {
        const dayHours = hours[day.key] || defaultDayHours;
        const isExpanded = expandedDay === day.key;

        return (
          <div key={day.key} className={`border rounded-xl transition-all ${dayHours.isOpen ? 'bg-green-50/30 border-green-200' : 'bg-red-50/30 border-red-200'}`}>
            <div 
              className="flex items-center justify-between p-3 cursor-pointer"
              onClick={() => setExpandedDay(isExpanded ? null : day.key)}
            >
              <div className="flex items-center gap-3">
                <div className={`p-1.5 rounded-lg ${dayHours.isOpen ? 'bg-green-100' : 'bg-red-100'}`}>
                  <Clock size={14} className={dayHours.isOpen ? 'text-green-600' : 'text-red-600'} />
                </div>
                <div>
                  <h4 className="font-medium text-sm text-gray-800">{day.name}</h4>
                  {dayHours.isOpen ? (
                    <p className="text-xs text-gray-500">
                      {formatTime(dayHours.openTime)} - {formatTime(dayHours.closeTime)}
                      {dayHours.breakStart && dayHours.breakEnd && (
                        <span className="ml-1 text-gray-400">
                          (Break: {formatTime(dayHours.breakStart)} - {formatTime(dayHours.breakEnd)})
                        </span>
                      )}
                    </p>
                  ) : (
                    <p className="text-xs text-red-500">Closed</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-0.5 rounded-full ${dayHours.isOpen ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {dayHours.isOpen ? 'Open' : 'Closed'}
                </span>
                {isExpanded ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
              </div>
            </div>

            {isExpanded && (
              <div className="border-t p-4 space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dayHours.isOpen}
                    onChange={(e) => updateDayHours(day.key, { isOpen: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <span className="text-sm text-gray-700">Restaurant is open on {day.name}</span>
                </label>

                {dayHours.isOpen && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Opening Time</label>
                        <input
                          type="time"
                          value={dayHours.openTime}
                          onChange={(e) => updateDayHours(day.key, { openTime: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Closing Time</label>
                        <input
                          type="time"
                          value={dayHours.closeTime}
                          onChange={(e) => updateDayHours(day.key, { closeTime: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1 flex items-center gap-1">
                        <Coffee size={12} /> Break Period (Optional)
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="time"
                          value={dayHours.breakStart || ''}
                          onChange={(e) => updateDayHours(day.key, { breakStart: e.target.value || null })}
                          placeholder="Break Start"
                          className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
                        />
                        <input
                          type="time"
                          value={dayHours.breakEnd || ''}
                          onChange={(e) => updateDayHours(day.key, { breakEnd: e.target.value || null })}
                          placeholder="Break End"
                          className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const ImageUploadModal = ({ isOpen, onClose, onUpload, currentImage, title = 'Upload Image' }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (currentImage) {
      setPreview(currentImage);
    }
  }, [currentImage]);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB');
        return;
      }
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        alert('Only JPG, PNG, GIF, WEBP images are allowed');
        return;
      }
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    try {
      await onUpload(selectedFile);
      onClose();
    } catch (error) {
      console.error('Upload error:', error);
    } finally {
      setUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-md w-full">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-bold text-gray-800">{title}</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg">
            <X size={18} className="text-gray-400" />
          </button>
        </div>
        <div className="p-6">
          <div 
            className="relative w-full h-48 bg-gray-100 rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center cursor-pointer overflow-hidden"
            onClick={() => fileInputRef.current?.click()}
          >
            {preview ? (
              <img src={preview} alt="Preview" className="w-full h-full object-cover" />
            ) : (
              <div className="text-center">
                <Camera size={32} className="text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Click to select image</p>
                <p className="text-xs text-gray-400 mt-1">JPG, PNG, GIF up to 5MB</p>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>
        </div>
        <div className="p-6 border-t border-gray-100 flex gap-3">
          <button onClick={onClose} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50">
            Cancel
          </button>
          <button 
            onClick={handleUpload} 
            disabled={!selectedFile || uploading}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {uploading ? <Loader size={16} className="animate-spin" /> : <Upload size={16} />}
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
        </div>
      </div>
    </div>
  );
};

const PrepaymentSettings = ({ enabled, amount, onToggle, onAmountChange, disabled }) => {
  const [localAmount, setLocalAmount] = useState(amount || 0);

  const handleToggle = (e) => {
    onToggle(e.target.checked);
  };

  const handleAmountChange = (e) => {
    const value = parseFloat(e.target.value);
    const newAmount = isNaN(value) ? 0 : value;
    setLocalAmount(newAmount);
    onAmountChange(newAmount);
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };

  return (
    <div className={`border rounded-xl p-4 transition-all ${enabled ? 'bg-green-50 border-green-300' : 'bg-gray-50 border-gray-200'}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${enabled ? 'bg-green-100' : 'bg-gray-200'}`}>
            <CreditCard size={20} className={enabled ? 'text-green-600' : 'text-gray-500'} />
          </div>
          <div>
            <h3 className="font-semibold text-gray-800">Prepayment Required</h3>
            <p className="text-xs text-gray-500">Require customers to pay a deposit when booking</p>
          </div>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={enabled}
            onChange={handleToggle}
            disabled={disabled}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
        </label>
      </div>

      {enabled && (
        <div className="space-y-3">
          <div className="border-t border-green-200 pt-3">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Prepayment Amount <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">$</span>
              <input
                type="number"
                value={localAmount}
                onChange={handleAmountChange}
                disabled={disabled}
                min="0"
                step="0.01"
                className="w-full pl-8 pr-4 py-2 border border-gray-200 rounded-lg focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none disabled:bg-gray-100"
                placeholder="0.00"
              />
            </div>
            {localAmount > 0 && (
              <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                <ShieldCheck size={12} />
                Customers will be required to pay {formatCurrency(localAmount)} when making a reservation
              </p>
            )}
            {localAmount === 0 && enabled && (
              <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                <AlertCircle size={12} />
                Please set an amount greater than 0 to enable prepayment
              </p>
            )}
          </div>

          <div className="bg-green-100/50 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <Lock size={14} className="text-green-600 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-green-700">
                <p className="font-medium mb-1">Secure payment processing</p>
                <p>Payments are processed securely through our payment gateway. Customers can pay online to confirm their reservation.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {!enabled && (
        <div className="text-xs text-gray-500 flex items-center gap-2 mt-2">
          <Wallet size={14} />
          Enable prepayment to require deposits for reservations
        </div>
      )}
    </div>
  );
};

const PasswordChangeModal = ({ isOpen, onClose, onPasswordChange, loading }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};
    if (!currentPassword) newErrors.currentPassword = 'Current password is required';
    if (!newPassword) newErrors.newPassword = 'New password is required';
    if (newPassword.length > 0 && newPassword.length < 6) {
      newErrors.newPassword = 'Password must be at least 6 characters';
    }
    if (!confirmPassword) newErrors.confirmPassword = 'Please confirm your password';
    if (newPassword && confirmPassword && newPassword !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    if (newPassword && currentPassword && newPassword === currentPassword) {
      newErrors.newPassword = 'New password must be different from current password';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    await onPasswordChange({ currentPassword, newPassword, confirmPassword });
  };

  const handleClose = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setErrors({});
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Key size={20} className="text-blue-600" />
            </div>
            <h3 className="font-bold text-gray-800">Change Password</h3>
          </div>
          <button onClick={handleClose} className="p-1 hover:bg-gray-100 rounded-lg">
            <X size={18} className="text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Current Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showCurrentPassword ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={`w-full px-4 py-2 pr-10 border rounded-lg focus:outline-none focus:ring-2 ${
                  errors.currentPassword ? 'border-red-500 focus:ring-red-200' : 'border-gray-200 focus:ring-blue-200 focus:border-blue-500'
                }`}
                placeholder="Enter your current password"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showCurrentPassword ? <Eye size={18} /> : <Eye size={18} className="opacity-50" />}
              </button>
            </div>
            {errors.currentPassword && (
              <p className="text-xs text-red-500 mt-1">{errors.currentPassword}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              New Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={`w-full px-4 py-2 pr-10 border rounded-lg focus:outline-none focus:ring-2 ${
                  errors.newPassword ? 'border-red-500 focus:ring-red-200' : 'border-gray-200 focus:ring-blue-200 focus:border-blue-500'
                }`}
                placeholder="Enter new password (min 6 characters)"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showNewPassword ? <Eye size={18} /> : <Eye size={18} className="opacity-50" />}
              </button>
            </div>
            {errors.newPassword && (
              <p className="text-xs text-red-500 mt-1">{errors.newPassword}</p>
            )}
            <p className="text-xs text-gray-400 mt-1">Must be at least 6 characters long</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Confirm New Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`w-full px-4 py-2 pr-10 border rounded-lg focus:outline-none focus:ring-2 ${
                  errors.confirmPassword ? 'border-red-500 focus:ring-red-200' : 'border-gray-200 focus:ring-blue-200 focus:border-blue-500'
                }`}
                placeholder="Confirm your new password"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showConfirmPassword ? <Eye size={18} /> : <Eye size={18} className="opacity-50" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="text-xs text-red-500 mt-1">{errors.confirmPassword}</p>
            )}
          </div>

          <div className="bg-blue-50 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <ShieldCheck size={14} className="text-blue-600 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-blue-700">
                <p className="font-medium mb-1">Password Security Tips:</p>
                <ul className="list-disc list-inside space-y-0.5">
                  <li>Use at least 6 characters</li>
                  <li>Include uppercase and lowercase letters</li>
                  <li>Add numbers and special characters for extra security</li>
                  <li>Don't use common words or personal information</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <Loader size={16} className="animate-spin" /> : <Save size={16} />}
              {loading ? 'Changing...' : 'Change Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const Profile = ({ showToast: externalShowToast }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const [showImageUpload, setShowImageUpload] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [restaurant, setRestaurant] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    owner: '',
    email: '',
    phone: '',
    location: '',
    city: '',
    category: '',
    cuisine: [],
    description: '',
    tables: 0,
    features: [],
    openingHours: '',
    workingHours: {},
    socialMedia: {
      instagram: '',
      facebook: '',
      twitter: '',
      tiktok: '',
      snapchat: '',
      whatsapp: '',
      website: ''
    },
    prepayment: {
      enabled: false,
      amount: 0
    }
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);

  const showToastMessage = (message, type = 'success') => {
    setToast({ message, type });
    externalShowToast?.(message, type);
    setTimeout(() => setToast(null), 3000);
  };

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('restaurantToken');
      const response = await axios.get(`${API_URL}/restaurants/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        const data = response.data.data;
        setRestaurant(data);
        
        setFormData({
          name: data.name || '',
          owner: data.owner || '',
          email: data.email || '',
          phone: data.phone || '',
          location: data.location || '',
          city: data.city || '',
          category: data.category || '',
          cuisine: data.cuisine || [],
          description: data.description || '',
          tables: data.tables || 0,
          features: data.features || [],
          openingHours: data.openingHours || '',
          workingHours: data.workingHours || {},
          socialMedia: data.socialMedia || {
            instagram: '', facebook: '', twitter: '', tiktok: '', snapchat: '', whatsapp: '', website: ''
          },
          prepayment: data.prepayment || {
            enabled: false,
            amount: 0
          }
        });
        
        setImagePreview(data.imageUrl || null);
        setGalleryImages(data.galleryUrls || []);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      showToastMessage(error.response?.data?.message || 'Error fetching profile', 'error');
      if (error.response?.status === 401) {
        setTimeout(() => navigate('/restaurant/login'), 1500);
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleMainImageUpload = async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const token = localStorage.getItem('restaurantToken');

    try {
      const response = await axios.post(`${API_URL}/restaurants/upload-image`, formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`
        }
      });
      
      if (response.data.success) {
        setImagePreview(response.data.data.imageUrl);
        showToastMessage('Main image updated successfully', 'success');
        fetchProfile();
      }
    } catch (error) {
      console.error('Upload error:', error);
      showToastMessage(error.response?.data?.message || 'Error uploading image', 'error');
    }
  };

  const handleDeleteMainImage = async () => {
    setDeleteTarget({ type: 'main' });
    setShowDeleteConfirm(true);
  };

  const confirmDeleteMainImage = async () => {
    const token = localStorage.getItem('restaurantToken');
    try {
      const response = await axios.delete(`${API_URL}/restaurants/profile/main-image`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setImagePreview(null);
        showToastMessage('Main image deleted successfully', 'success');
        fetchProfile();
      } else {
        showToastMessage(response.data.message || 'Error deleting image', 'error');
      }
    } catch (error) {
      console.error('Delete main image error:', error);
      showToastMessage(error.response?.data?.message || 'Error deleting image', 'error');
    } finally {
      setShowDeleteConfirm(false);
      setDeleteTarget(null);
    }
  };

  const handleGalleryUpload = async (files) => {
    const formData = new FormData();
    files.forEach(file => formData.append('images', file));
    const token = localStorage.getItem('restaurantToken');

    try {
      const response = await axios.post(`${API_URL}/restaurants/gallery/upload`, formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`
        }
      });
      
      if (response.data.success) {
        showToastMessage('Gallery images uploaded successfully', 'success');
        fetchProfile();
      }
    } catch (error) {
      console.error('Upload error:', error);
      showToastMessage(error.response?.data?.message || 'Error uploading gallery images', 'error');
    }
  };

  const handleDeleteGalleryImage = async (imageId) => {
    setDeleteTarget({ type: 'gallery', id: imageId });
    setShowDeleteConfirm(true);
  };

  const confirmDeleteGalleryImage = async () => {
    if (!deleteTarget || deleteTarget.type !== 'gallery') return;
    
    const token = localStorage.getItem('restaurantToken');
    try {
      const response = await axios.delete(`${API_URL}/restaurants/gallery/${deleteTarget.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        showToastMessage('Image deleted successfully', 'success');
        setGalleryImages(prev => prev.filter(img => img._id !== deleteTarget.id));
        fetchProfile();
      } else {
        showToastMessage(response.data.message || 'Error deleting image', 'error');
      }
    } catch (error) {
      console.error('Delete error:', error);
      showToastMessage(error.response?.data?.message || 'Error deleting image', 'error');
    } finally {
      setShowDeleteConfirm(false);
      setDeleteTarget(null);
    }
  };

  const handleSetPrimaryImage = async (imageId) => {
    const token = localStorage.getItem('restaurantToken');
    try {
      const response = await axios.patch(`${API_URL}/restaurants/gallery/${imageId}/primary`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        showToastMessage('Primary image updated successfully', 'success');
        fetchProfile();
      }
    } catch (error) {
      console.error('Set primary error:', error);
      showToastMessage(error.response?.data?.message || 'Error setting primary image', 'error');
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    const token = localStorage.getItem('restaurantToken');
    try {
      const updateData = {
        name: formData.name,
        owner: formData.owner,
        email: formData.email,
        phone: formData.phone,
        location: formData.location,
        city: formData.city,
        category: formData.category,
        cuisine: formData.cuisine,
        description: formData.description,
        tables: formData.tables,
        features: formData.features,
        openingHours: formData.openingHours,
        workingHours: formData.workingHours,
        socialMedia: formData.socialMedia,
        prepayment: formData.prepayment
      };

      const response = await axios.put(`${API_URL}/restaurants/profile`, updateData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        showToastMessage('Profile updated successfully', 'success');
        setEditMode(false);
        await fetchProfile();
      } else {
        showToastMessage(response.data.message || 'Error saving profile', 'error');
      }
    } catch (error) {
      console.error('Save error:', error);
      showToastMessage(error.response?.data?.message || 'Error saving profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSocialMedia = async () => {
    setSaving(true);
    const token = localStorage.getItem('restaurantToken');
    try {
      const response = await axios.put(`${API_URL}/restaurants/profile/social`, {
        socialMedia: formData.socialMedia
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        showToastMessage('Social media links updated successfully', 'success');
        await fetchProfile();
      } else {
        showToastMessage(response.data.message || 'Error saving social media', 'error');
      }
    } catch (error) {
      console.error('Save error:', error);
      showToastMessage(error.response?.data?.message || 'Error saving social media', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePrepayment = async () => {
    setSaving(true);
    const token = localStorage.getItem('restaurantToken');
    try {
      const response = await axios.put(`${API_URL}/restaurants/profile/prepayment`, {
        prepayment: formData.prepayment
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        showToastMessage('Prepayment settings updated successfully', 'success');
        await fetchProfile();
      } else {
        showToastMessage(response.data.message || 'Error saving prepayment settings', 'error');
      }
    } catch (error) {
      console.error('Save error:', error);
      showToastMessage(error.response?.data?.message || 'Error saving prepayment settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (passwordData) => {
    setChangingPassword(true);
    const token = localStorage.getItem('restaurantToken');
    try {
      const response = await axios.post(`${API_URL}/restaurants/profile/change-password`, passwordData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        showToastMessage('Password changed successfully! Please login again.', 'success');
        setShowPasswordModal(false);
        localStorage.removeItem('restaurantToken');
        setTimeout(() => navigate('/restaurant/login'), 2000);
      } else {
        showToastMessage(response.data.message || 'Error changing password', 'error');
      }
    } catch (error) {
      console.error('Password change error:', error);
      showToastMessage(error.response?.data?.message || 'Error changing password', 'error');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleFormChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePrepaymentToggle = (enabled) => {
    setFormData(prev => ({
      ...prev,
      prepayment: { ...prev.prepayment, enabled }
    }));
  };

  const handlePrepaymentAmountChange = (amount) => {
    setFormData(prev => ({
      ...prev,
      prepayment: { ...prev.prepayment, amount }
    }));
  };

  const handleCuisineChange = (e) => {
    const value = e.target.value;
    const cuisines = value.split(',').map(c => c.trim()).filter(c => c);
    setFormData(prev => ({ ...prev, cuisine: cuisines }));
  };

  const handleFeaturesChange = (e) => {
    const value = e.target.value;
    const features = value.split(',').map(f => f.trim()).filter(f => f);
    setFormData(prev => ({ ...prev, features: features }));
  };

  const handleSocialChange = (platform, value) => {
    setFormData(prev => ({
      ...prev,
      socialMedia: { ...prev.socialMedia, [platform]: value }
    }));
  };

  const handleWorkingHoursChange = (hours) => {
    setFormData(prev => ({ ...prev, workingHours: hours }));
  };

  const getDeleteConfirmMessage = () => {
    if (!deleteTarget) return '';
    if (deleteTarget.type === 'main') {
      return 'Are you sure you want to delete the main restaurant image? This action cannot be undone.';
    }
    return 'Are you sure you want to delete this gallery image? This action cannot be undone.';
  };

  if (loading) {
    return (
      <div className="flex-1 p-6 flex items-center justify-center">
        <div className="text-center">
          <Loader size={48} className="animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setDeleteTarget(null);
        }}
        onConfirm={deleteTarget?.type === 'main' ? confirmDeleteMainImage : confirmDeleteGalleryImage}
        title="Delete Image"
        message={getDeleteConfirmMessage()}
        confirmText="Delete"
        type="danger"
      />

      <ImageUploadModal
        isOpen={showImageUpload}
        onClose={() => setShowImageUpload(false)}
        onUpload={handleMainImageUpload}
        currentImage={imagePreview}
        title="Update Main Image"
      />

      <PasswordChangeModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        onPasswordChange={handleChangePassword}
        loading={changingPassword}
      />

      <div className="flex-1 p-6 space-y-6">
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Restaurant Profile</h1>
            <p className="text-sm text-gray-500 mt-1">Manage your restaurant information and settings</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <button
              onClick={() => setShowPasswordModal(true)}
              className="flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Key size={18} />
              Change Password
            </button>
            {!editMode ? (
              <button
                onClick={() => setEditMode(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Edit2 size={18} />
                Edit Profile
              </button>
            ) : (
              <>
                <button
                  onClick={() => {
                    setEditMode(false);
                    fetchProfile();
                  }}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {saving ? <Loader size={18} className="animate-spin" /> : <Save size={18} />}
                  Save Changes
                </button>
              </>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="relative h-32 bg-gradient-to-r from-blue-500 to-purple-600"></div>
          <div className="relative px-6 pb-6">
            <div className="flex flex-col md:flex-row gap-6 -mt-16">
              <div className="relative">
                <div className="w-32 h-32 rounded-2xl border-4 border-white shadow-lg overflow-hidden bg-gray-100">
                  {imagePreview ? (
                    <img src={imagePreview} alt={formData.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Utensils size={40} className="text-gray-400" />
                    </div>
                  )}
                </div>
                <div className="absolute bottom-0 right-0 flex gap-1">
                  <button
                    onClick={() => setShowImageUpload(true)}
                    className="p-1.5 bg-blue-600 rounded-full text-white hover:bg-blue-700 transition-colors"
                    title="Upload new image"
                  >
                    <Camera size={14} />
                  </button>
                  {imagePreview && (
                    <button
                      onClick={handleDeleteMainImage}
                      className="p-1.5 bg-red-600 rounded-full text-white hover:bg-red-700 transition-colors"
                      title="Delete image"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex-1 pt-4">
                <h2 className="text-2xl font-bold text-gray-800">{formData.name || 'Restaurant Name'}</h2>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <span className="text-sm text-gray-500 flex items-center gap-1">
                    <User size={14} /> {formData.owner || 'Owner'}
                  </span>
                  <span className="text-sm text-gray-500 flex items-center gap-1">
                    <Mail size={14} /> {formData.email || 'Email'}
                  </span>
                  <span className="text-sm text-gray-500 flex items-center gap-1">
                    <Phone size={14} /> {formData.phone || 'Phone'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="px-2 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs">{formData.category || 'Category'}</span>
                  <span className="px-2 py-1 bg-green-50 text-green-600 rounded-lg text-xs">{formData.city || 'City'}</span>
                  <span className="px-2 py-1 bg-purple-50 text-purple-600 rounded-lg text-xs">{formData.tables || 0} Tables</span>
                  {formData.prepayment?.enabled && formData.prepayment?.amount > 0 && (
                    <span className="px-2 py-1 bg-amber-50 text-amber-600 rounded-lg text-xs flex items-center gap-1">
                      <CreditCard size={10} />
                      Prepayment: ${formData.prepayment.amount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-b border-gray-200">
          <div className="flex flex-wrap gap-1">
            {[
              { id: 'basic', label: 'Basic Info', icon: User },
              { id: 'location', label: 'Location', icon: MapPin },
              { id: 'hours', label: 'Working Hours', icon: Clock },
              { id: 'social', label: 'Social Media', icon: Globe },
              { id: 'gallery', label: 'Gallery', icon: ImageIcon },
              { id: 'payments', label: 'Payments', icon: CreditCard }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                <tab.icon size={16} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          {activeTab === 'basic' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Restaurant Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleFormChange('name', e.target.value)}
                    disabled={!editMode}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none disabled:bg-gray-50 disabled:text-gray-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Owner Name</label>
                  <input
                    type="text"
                    value={formData.owner}
                    onChange={(e) => handleFormChange('owner', e.target.value)}
                    disabled={!editMode}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none disabled:bg-gray-50 disabled:text-gray-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleFormChange('email', e.target.value)}
                    disabled={!editMode}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none disabled:bg-gray-50 disabled:text-gray-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => handleFormChange('phone', e.target.value)}
                    disabled={!editMode}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none disabled:bg-gray-50 disabled:text-gray-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => handleFormChange('category', e.target.value)}
                    disabled={!editMode}
                    placeholder="e.g., Italian, Seafood, Fast Food"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none disabled:bg-gray-50 disabled:text-gray-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Number of Tables</label>
                  <input
                    type="number"
                    value={formData.tables}
                    onChange={(e) => handleFormChange('tables', parseInt(e.target.value) || 0)}
                    disabled={!editMode}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none disabled:bg-gray-50 disabled:text-gray-500"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cuisine Types (comma separated)</label>
                  <input
                    type="text"
                    value={formData.cuisine.join(', ')}
                    onChange={handleCuisineChange}
                    disabled={!editMode}
                    placeholder="e.g., Italian, Pizza, Pasta, Seafood"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none disabled:bg-gray-50 disabled:text-gray-500"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Features (comma separated)</label>
                  <input
                    type="text"
                    value={formData.features.join(', ')}
                    onChange={handleFeaturesChange}
                    disabled={!editMode}
                    placeholder="e.g., parking, wifi, outdoor seating, delivery"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none disabled:bg-gray-50 disabled:text-gray-500"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => handleFormChange('description', e.target.value)}
                    disabled={!editMode}
                    rows="4"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none disabled:bg-gray-50 disabled:text-gray-500"
                    placeholder="Describe your restaurant..."
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'location' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Address / Location</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => handleFormChange('location', e.target.value)}
                    disabled={!editMode}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none disabled:bg-gray-50 disabled:text-gray-500"
                    placeholder="Street address"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => handleFormChange('city', e.target.value)}
                    disabled={!editMode}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none disabled:bg-gray-50 disabled:text-gray-500"
                  />
                </div>
              </div>

              {!editMode && formData.location && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 flex items-center gap-2">
                    <MapPin size={16} className="text-blue-500" />
                    <span>Location: {formData.location}, {formData.city}</span>
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'hours' && (
            <div className="space-y-6">
              <WorkingHoursEditor
                workingHours={formData.workingHours}
                onUpdate={handleWorkingHoursChange}
              />
              {!editMode && (
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-700 flex items-center gap-2">
                    <Clock size={16} />
                    Click Edit Profile to modify working hours
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'social' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <SocialInput
                  icon={Instagram}
                  label="Instagram"
                  value={formData.socialMedia.instagram}
                  onChange={(val) => handleSocialChange('instagram', val)}
                  placeholder="@username"
                />
                <SocialInput
                  icon={Facebook}
                  label="Facebook"
                  value={formData.socialMedia.facebook}
                  onChange={(val) => handleSocialChange('facebook', val)}
                  placeholder="facebook.com/username"
                />
                <SocialInput
                  icon={Twitter}
                  label="Twitter / X"
                  value={formData.socialMedia.twitter}
                  onChange={(val) => handleSocialChange('twitter', val)}
                  placeholder="@username"
                />
                <SocialInput
                  icon={Send}
                  label="TikTok"
                  value={formData.socialMedia.tiktok}
                  onChange={(val) => handleSocialChange('tiktok', val)}
                  placeholder="@username"
                />
                <SocialInput
                  icon={MessageCircle}
                  label="Snapchat"
                  value={formData.socialMedia.snapchat}
                  onChange={(val) => handleSocialChange('snapchat', val)}
                  placeholder="@username"
                />
                <SocialInput
                  icon={Smartphone}
                  label="WhatsApp"
                  value={formData.socialMedia.whatsapp}
                  onChange={(val) => handleSocialChange('whatsapp', val)}
                  placeholder="+966 50 123 4567"
                />
                <div className="col-span-2">
                  <SocialInput
                    icon={Globe}
                    label="Website"
                    value={formData.socialMedia.website}
                    onChange={(val) => handleSocialChange('website', val)}
                    placeholder="https://www.yourwebsite.com"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-4">
                <button
                  onClick={handleSaveSocialMedia}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? <Loader size={16} className="animate-spin" /> : <Save size={16} />}
                  Save Social Media Links
                </button>
              </div>
            </div>
          )}

          {activeTab === 'gallery' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="font-medium text-gray-800">Restaurant Gallery</h3>
                <input
                  type="file"
                  id="gallery-upload"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    if (e.target.files.length) {
                      handleGalleryUpload(Array.from(e.target.files));
                    }
                  }}
                  className="hidden"
                />
                <label
                  htmlFor="gallery-upload"
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 cursor-pointer transition-colors"
                >
                  <Plus size={16} />
                  Add Images
                </label>
              </div>
              {galleryImages.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {galleryImages.map((image, index) => (
                    <div key={image._id || index} className="relative group border rounded-xl overflow-hidden bg-gray-50">
                      <img
                        src={image.url}
                        alt={image.caption || `Gallery ${index + 1}`}
                        className="w-full h-48 object-cover"
                      />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                        {!image.isPrimary && (
                          <button
                            onClick={() => handleSetPrimaryImage(image._id)}
                            className="p-2.5 bg-white/20 backdrop-blur-sm rounded-full hover:bg-white/30 transition-colors"
                            title="Set as primary"
                          >
                            <Star size={18} className="text-yellow-400" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteGalleryImage(image._id)}
                          className="p-2.5 bg-white/20 backdrop-blur-sm rounded-full hover:bg-red-500/30 transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={18} className="text-red-400" />
                        </button>
                      </div>
                      {image.isPrimary && (
                        <span className="absolute top-2 left-2 text-xs bg-green-500 text-white px-2 py-1 rounded-full flex items-center gap-1">
                          <Star size={10} /> Primary
                        </span>
                      )}
                      {image.caption && (
                        <p className="absolute bottom-2 left-2 right-2 text-xs text-white bg-black/50 px-2 py-1 rounded truncate">
                          {image.caption}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-gray-50 rounded-xl">
                  <ImageIcon size={48} className="text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No gallery images yet</p>
                  <label
                    htmlFor="gallery-upload"
                    className="inline-flex items-center gap-2 mt-3 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 cursor-pointer"
                  >
                    <Upload size={16} />
                    Upload First Image
                  </label>
                </div>
              )}
            </div>
          )}

          {activeTab === 'payments' && (
            <div className="space-y-6">
              <PrepaymentSettings
                enabled={formData.prepayment?.enabled || false}
                amount={formData.prepayment?.amount || 0}
                onToggle={handlePrepaymentToggle}
                onAmountChange={handlePrepaymentAmountChange}
                disabled={false}
              />
              
              <div className="flex justify-end pt-4 border-t border-gray-100">
                <button
                  onClick={handleSavePrepayment}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  {saving ? <Loader size={16} className="animate-spin" /> : <Save size={16} />}
                  Save Payment Settings
                </button>
              </div>

              <div className="bg-blue-50 rounded-xl p-4">
                <h4 className="font-medium text-blue-800 mb-2 flex items-center gap-2">
                  <ShieldCheck size={16} />
                  About Prepayments
                </h4>
                <div className="text-sm text-blue-700 space-y-2">
                  <p>• When enabled, customers must pay the specified amount to confirm their reservation.</p>
                  <p>• The prepayment amount will be deducted from the total bill or can be set as a non-refundable deposit.</p>
                  <p>• Payments are processed securely through our integrated payment gateway.</p>
                  <p>• You can modify or disable this setting at any time.</p>
                  <p>• Existing reservations will not be affected when changing these settings.</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Profile;