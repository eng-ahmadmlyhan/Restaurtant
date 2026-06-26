import React, { useState } from 'react';
import { 
  X, Key, Check, AlertCircle, Lock, RefreshCw, Copy, AlertTriangle, CheckCircle, Eye, EyeOff
} from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30000,
});

const ChangePasswordModal = ({ 
  isOpen, 
  onClose, 
  restaurant, 
  onSuccess,
  getAuthHeaders 
}) => {
  const [loading, setLoading] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showSecurityCode, setShowSecurityCode] = useState(false);
  
  const [passwordForm, setPasswordForm] = useState({
    newPassword: '',
    confirmPassword: '',
    securityCode: ''
  });
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(null);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: null
      }));
    }
    if (success) {
      setSuccess(null);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!passwordForm.newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (passwordForm.newPassword.length < 6) {
      newErrors.newPassword = 'Password must be at least 6 characters';
    }
    
    if (!passwordForm.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm the password';
    } else if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    if (!passwordForm.securityCode) {
      newErrors.securityCode = 'Security code is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChangePassword = async () => {
    if (!validateForm()) return;
    
    setLoading(true);
    try {
      const response = await apiClient.post(
        `/api/admin/restaurants/${restaurant._id}/change-password`,
        {
          newPassword: passwordForm.newPassword,
          confirmPassword: passwordForm.confirmPassword,
          securityCode: passwordForm.securityCode
        },
        { headers: getAuthHeaders() }
      );
      
      if (response.data.success) {
        setSuccess({
          type: 'success',
          message: response.data.message
        });
        setPasswordForm({
          newPassword: '',
          confirmPassword: '',
          securityCode: ''
        });
        if (onSuccess) {
          onSuccess(response.data.message);
        }
        setTimeout(() => {
          onClose();
        }, 1500);
      }
    } catch (error) {
      console.error('Change password error:', error);
      if (error.response?.data?.requiresVerification) {
        setErrors(prev => ({
          ...prev,
          securityCode: error.response.data.message
        }));
      } else {
        setSuccess({
          type: 'error',
          message: error.response?.data?.message || 'Error changing password'
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForms = () => {
    setPasswordForm({
      newPassword: '',
      confirmPassword: '',
      securityCode: ''
    });
    setErrors({});
    setSuccess(null);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setShowSecurityCode(false);
  };

  const handleClose = () => {
    resetForms();
    onClose();
  };

  if (!isOpen || !restaurant) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60" onClick={handleClose} />
      
      <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full relative z-10 shadow-xl">
        <div className="border-b border-gray-200 dark:border-gray-700 p-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Key size={20} className="text-blue-600 dark:text-blue-400" />
            <h3 className="font-bold text-lg text-gray-800 dark:text-white">
              Change Password - {restaurant.name}
            </h3>
          </div>
          <button 
            onClick={handleClose} 
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
          >
            <X size={18} className="text-gray-600 dark:text-gray-400" />
          </button>
        </div>
        
        <div className="p-6">
          {success && (
            <div className={`mb-4 p-3 rounded-lg ${
              success.type === 'success' 
                ? 'bg-green-50 border border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400'
                : 'bg-red-50 border border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400'
            }`}>
              <div className="flex items-center gap-2">
                {success.type === 'success' ? (
                  <Check size={16} className="text-green-600 dark:text-green-400" />
                ) : (
                  <AlertCircle size={16} className="text-red-600 dark:text-red-400" />
                )}
                <p className="text-sm">{success.message}</p>
              </div>
            </div>
          )}

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              New Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                name="newPassword"
                value={passwordForm.newPassword}
                onChange={handleFormChange}
                className={`w-full p-2 pr-10 border rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white ${
                  errors.newPassword ? 'border-red-500' : 'border-gray-200 dark:border-gray-600'
                }`}
                placeholder="Enter new password (min. 6 characters)"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.newPassword && (
              <p className="text-xs text-red-500 mt-1">{errors.newPassword}</p>
            )}
          </div>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Confirm New Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                name="confirmPassword"
                value={passwordForm.confirmPassword}
                onChange={handleFormChange}
                className={`w-full p-2 pr-10 border rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white ${
                  errors.confirmPassword ? 'border-red-500' : 'border-gray-200 dark:border-gray-600'
                }`}
                placeholder="Confirm new password"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="text-xs text-red-500 mt-1">{errors.confirmPassword}</p>
            )}
          </div>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Master Security Code <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showSecurityCode ? 'text' : 'password'}
                name="securityCode"
                value={passwordForm.securityCode}
                onChange={handleFormChange}
                className={`w-full p-2 pr-10 border rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white ${
                  errors.securityCode ? 'border-red-500' : 'border-gray-200 dark:border-gray-600'
                }`}
                placeholder="Enter master security code"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowSecurityCode(!showSecurityCode)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {showSecurityCode ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.securityCode && (
              <p className="text-xs text-red-500 mt-1">{errors.securityCode}</p>
            )}
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              The security code is required for admin actions
            </p>
          </div>

          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 mb-4">
            <div className="flex items-start gap-2">
              <Lock size={14} className="text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
              <div className="text-xs text-blue-700 dark:text-blue-400">
                <p className="font-medium mb-1">Password Requirements:</p>
                <ul className="list-disc list-inside space-y-0.5">
                  <li>Minimum 6 characters</li>
                  <li>Must be different from current password</li>
                  <li>Cannot be a commonly used password</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
        
        <div className="border-t border-gray-200 dark:border-gray-700 p-4 flex justify-end gap-3">
          <button
            onClick={handleClose}
            className="px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleChangePassword}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                Changing...
              </>
            ) : (
              <>
                <Key size={16} />
                Change Password
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChangePasswordModal;