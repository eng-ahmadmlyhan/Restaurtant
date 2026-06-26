import React, { useState, useEffect, useRef } from 'react';
import { 
  Clock, Calendar, DollarSign, Users, RefreshCw, Loader2, ChefHat, 
  Coffee, Pizza, Salad, Utensils, TrendingUp, TrendingDown, Plus, XCircle,
  Star, ShoppingCart, Eye, Edit2, Power, AlertTriangle, User, X, Trash2,
  HelpCircle, Check, Map, Upload, Image as ImageIcon, Save, ChevronDown, ChevronUp,
  Sun, Moon, AlertCircle
} from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const formatCurrency = (amount) => {
  if (amount === undefined || amount === null) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

const Toast = ({ message, type = 'success', onClose }) => {
  React.useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const icons = {
    success: <Check size={20} className="text-green-500" />,
    error: <XCircle size={20} className="text-red-500" />,
    warning: <AlertTriangle size={20} className="text-yellow-500" />,
    info: <HelpCircle size={20} className="text-blue-500" />
  };

  const colors = {
    success: 'bg-green-50 border-green-200',
    error: 'bg-red-50 border-red-200',
    warning: 'bg-yellow-50 border-yellow-200',
    info: 'bg-blue-50 border-blue-200'
  };

  return (
    <div className={`fixed bottom-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg animate-in slide-in-from-bottom-5 duration-300 ${colors[type]}`}>
      {icons[type]}
      <p className="text-sm font-medium text-gray-800">{message}</p>
      <button onClick={onClose} className="ml-4">
        <X size={16} className="text-gray-400 hover:text-gray-600" />
      </button>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, trend, trendUp, subLabel, color = 'blue', onClick, loading = false }) => {
  const colorClasses = {
    blue: { bg: 'bg-blue-50', text: 'text-blue-600', icon: 'text-blue-500' },
    green: { bg: 'bg-green-50', text: 'text-green-600', icon: 'text-green-500' },
    orange: { bg: 'bg-orange-50', text: 'text-orange-600', icon: 'text-orange-500' },
    purple: { bg: 'bg-purple-50', text: 'text-purple-600', icon: 'text-purple-500' },
    yellow: { bg: 'bg-yellow-50', text: 'text-yellow-600', icon: 'text-yellow-500' },
    red: { bg: 'bg-red-50', text: 'text-red-600', icon: 'text-red-500' }
  };

  const selectedColor = colorClasses[color] || colorClasses.blue;

  if (loading) {
    return (
      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex justify-between items-start mb-4">
          <div className={`p-3 rounded-xl ${selectedColor.bg}`}>
            <Icon className={`w-5 h-5 ${selectedColor.icon}`} />
          </div>
        </div>
        <div>
          <div className="h-4 bg-gray-200 rounded w-24 mb-2 animate-pulse"></div>
          <div className="h-8 bg-gray-200 rounded w-32 animate-pulse"></div>
        </div>
      </div>
    );
  }

  return (
    <div onClick={onClick} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all cursor-pointer">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${selectedColor.bg}`}>
          <Icon className={`w-5 h-5 ${selectedColor.icon}`} />
        </div>
        {trend && (
          <div className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${trendUp ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
            {trend}
            {trendUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
          </div>
        )}
      </div>
      <div>
        <p className="text-sm text-gray-500 mb-1">{label}</p>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold text-gray-800">{value}</span>
          {subLabel && <span className="text-xs text-gray-400">{subLabel}</span>}
        </div>
      </div>
    </div>
  );
};

const TableItem = ({ id, status, capacity, type, onClick, onEdit, onDelete }) => {
  const getStatusConfig = () => {
    switch(status) {
      case 'Occupied':
        return { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-600', iconBg: 'bg-blue-100', dot: 'bg-blue-500' };
      case 'Booked':
        return { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-600', iconBg: 'bg-yellow-100', dot: 'bg-yellow-500' };
      default:
        return { bg: 'bg-white', border: 'border-gray-200', text: 'text-gray-600', iconBg: 'bg-gray-100', dot: 'bg-gray-300' };
    }
  };

  const config = getStatusConfig();

  const handleEdit = (e) => { e.stopPropagation(); onEdit && onEdit(id); };
  const handleDelete = (e) => { e.stopPropagation(); onDelete && onDelete(id); };

  return (
    <div onClick={onClick} className={`relative p-4 rounded-xl border-2 transition-all hover:shadow-md cursor-pointer group ${config.bg} ${config.border}`}>
      <div className="flex justify-between items-start mb-3">
        <span className="text-xs font-medium text-gray-500 flex items-center gap-1">
          {type === 'VIP' && <Star size={12} className="text-yellow-500" />}
          {type}
        </span>
        <span className="text-xs bg-white px-2 py-1 rounded-full shadow-sm border border-gray-200 flex items-center gap-1">
          <Users size={10} /> {capacity} seats
        </span>
      </div>
      
      <div className="flex flex-col items-center">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-2 ${config.iconBg}`}>
          <Utensils size={24} className={config.text} />
        </div>
        <span className="font-bold text-gray-800 mb-1">{id}</span>
        <div className="flex items-center gap-1">
          <span className={`w-2 h-2 rounded-full ${config.dot}`}></span>
          <span className="text-xs text-gray-500">{status}</span>
        </div>
      </div>

      <div className="absolute inset-0 bg-black/60 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
        <button onClick={handleEdit} className="p-2.5 bg-white rounded-lg hover:bg-green-500 hover:text-white transition-all transform hover:scale-105 shadow-md" title="Edit table">
          <Edit2 size={16} />
        </button>
        <button onClick={handleDelete} className="p-2.5 bg-white rounded-lg hover:bg-red-500 hover:text-white transition-all transform hover:scale-105 shadow-md" title="Delete table">
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
};

const BookingItem = ({ name, time, people, status, tableNumber, onView, onEdit, onCancel }) => (
  <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-xl transition-colors group">
    <div className="flex items-center gap-3">
      <div className="relative">
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full border-2 border-white shadow-lg flex items-center justify-center">
          <User size={16} className="text-white" />
        </div>
        <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-white ${status === 'Confirmed' ? 'bg-green-500' : 'bg-yellow-500'}`} />
      </div>
      <div>
        <h4 className="font-medium text-gray-800 mb-1">{name}</h4>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span className="flex items-center gap-1"><Users size={12} /> {people} guests</span>
          <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
          <span className="flex items-center gap-1"><Clock size={12} /> {time}</span>
          {tableNumber && <span className="flex items-center gap-1">Table {tableNumber}</span>}
        </div>
      </div>
    </div>
    <div className="flex items-center gap-2">
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${status === 'Confirmed' ? 'bg-green-50 text-green-600' : status === 'Cancelled' ? 'bg-red-50 text-red-600' : status === 'Completed' ? 'bg-gray-50 text-gray-600' : 'bg-yellow-50 text-yellow-600'}`}>
        {status}
      </span>
      <div className="opacity-0 group-hover:opacity-100 flex gap-1 transition-all">
        <button onClick={onView} className="p-1 hover:bg-blue-100 rounded-lg transition-colors"><Eye size={14} className="text-blue-600" /></button>
        <button onClick={onEdit} className="p-1 hover:bg-green-100 rounded-lg transition-colors"><Edit2 size={14} className="text-green-600" /></button>
        <button onClick={onCancel} className="p-1 hover:bg-red-100 rounded-lg transition-colors"><X size={14} className="text-red-600" /></button>
      </div>
    </div>
  </div>
);

const MenuItem = ({ id, name, price, category, categoryIcon, orders = 0, rating = 0, isAvailable = true, isPopular = false, isDailySpecial = false, onToggleAvailability, onClick }) => {
  const [showActions, setShowActions] = useState(false);

  const getCategoryColor = (cat) => {
    const colors = { main: 'bg-blue-50 text-blue-600', appetizer: 'bg-green-50 text-green-600', drink: 'bg-orange-50 text-orange-600', dessert: 'bg-purple-50 text-purple-600' };
    return colors[cat] || 'bg-gray-50 text-gray-600';
  };

  const getStatusColor = () => {
    if (!isAvailable) return 'bg-red-100 text-red-600';
    return 'bg-green-100 text-green-600';
  };

  const getStatusText = () => {
    if (!isAvailable) return 'Unavailable';
    return 'Available';
  };

  return (
    <div className="relative group" onMouseEnter={() => setShowActions(true)} onMouseLeave={() => setShowActions(false)}>
      <div onClick={onClick} className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
        <div className={`w-10 h-10 rounded-lg ${getCategoryColor(category)} flex items-center justify-center flex-shrink-0`}>
          {categoryIcon || <ChefHat size={20} />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-medium text-gray-800 truncate">{name}</h4>
            {isPopular && <span className="flex items-center gap-1 text-xs bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full"><TrendingUp size={10} /> Popular</span>}
            {isDailySpecial && <span className="flex items-center gap-1 text-xs bg-purple-50 text-purple-600 px-2 py-0.5 rounded-full"><Star size={10} /> Special</span>}
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs">
            <span className="font-medium text-gray-900">{price}</span>
            <span className="flex items-center gap-1 text-gray-500"><ShoppingCart size={10} /> {orders} today</span>
            {rating > 0 && <span className="flex items-center gap-1 text-yellow-500"><Star size={10} fill="currentColor" /> {rating.toFixed(1)}</span>}
          </div>
        </div>
        <div className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor()}`}>
          {getStatusText()}
        </div>
      </div>

      {showActions && (
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 bg-white shadow-lg rounded-lg border border-gray-200 p-1">
          <button onClick={(e) => { e.stopPropagation(); onClick(); }} className="p-1.5 hover:bg-gray-100 rounded-md transition-colors text-gray-600" title="View details"><Eye size={14} /></button>
          <button onClick={(e) => { e.stopPropagation(); }} className="p-1.5 hover:bg-gray-100 rounded-md transition-colors text-gray-600" title="Edit item"><Edit2 size={14} /></button>
          <button onClick={(e) => { e.stopPropagation(); onToggleAvailability(); }} className={`p-1.5 rounded-md transition-colors ${isAvailable ? 'hover:bg-red-50 text-red-600' : 'hover:bg-green-50 text-green-600'}`} title={isAvailable ? 'Disable item' : 'Enable item'}><Power size={14} /></button>
        </div>
      )}
    </div>
  );
};

const WorkingHoursManager = ({ onClose, onUpdate, restaurantName }) => {
  const [workingHours, setWorkingHours] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedDay, setExpandedDay] = useState(null);
  const [toast, setToast] = useState(null);

  const days = [
    { key: 'monday', name: 'Monday' },
    { key: 'tuesday', name: 'Tuesday' },
    { key: 'wednesday', name: 'Wednesday' },
    { key: 'thursday', name: 'Thursday' },
    { key: 'friday', name: 'Friday' },
    { key: 'saturday', name: 'Saturday' },
    { key: 'sunday', name: 'Sunday' }
  ];

  useEffect(() => {
    fetchWorkingHours();
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchWorkingHours = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/restaurants/working-hours`);
      if (response.data.success) {
        setWorkingHours(response.data.data.workingHours || {});
      } else {
        const defaultHours = {};
        days.forEach(day => {
          defaultHours[day.key] = {
            isOpen: true,
            openTime: '09:00',
            closeTime: '23:00',
            breakStart: null,
            breakEnd: null
          };
        });
        setWorkingHours(defaultHours);
      }
    } catch (error) {
      console.error('Error fetching working hours:', error);
      const defaultHours = {};
      days.forEach(day => {
        defaultHours[day.key] = {
          isOpen: true,
          openTime: '09:00',
          closeTime: '23:00',
          breakStart: null,
          breakEnd: null
        };
      });
      setWorkingHours(defaultHours);
      showToast('Using default working hours', 'info');
    } finally {
      setLoading(false);
    }
  };

  const handleDayUpdate = async (day, updatedHours) => {
    setSaving(true);
    try {
      await axios.patch(`${API_URL}/restaurants/working-hours/${day}`, updatedHours);
      setWorkingHours(prev => ({ ...prev, [day]: updatedHours }));
      showToast(`${day} hours updated successfully`, 'success');
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Error saving day hours:', error);
      showToast(error.response?.data?.message || 'Error saving changes', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await axios.put(`${API_URL}/restaurants/working-hours`, { workingHours });
      showToast('All working hours saved successfully', 'success');
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Error saving all hours:', error);
      showToast(error.response?.data?.message || 'Error saving working hours', 'error');
    } finally {
      setSaving(false);
    }
  };

  const DayCard = ({ day, dayName, hours, onUpdateHandler }) => {
    const [editMode, setEditMode] = useState(false);
    const [formData, setFormData] = useState({
      isOpen: hours?.isOpen !== false,
      openTime: hours?.openTime || '09:00',
      closeTime: hours?.closeTime || '23:00',
      breakStart: hours?.breakStart || '',
      breakEnd: hours?.breakEnd || ''
    });
    const [isSaving, setIsSaving] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);

    useEffect(() => {
      setFormData({
        isOpen: hours?.isOpen !== false,
        openTime: hours?.openTime || '09:00',
        closeTime: hours?.closeTime || '23:00',
        breakStart: hours?.breakStart || '',
        breakEnd: hours?.breakEnd || ''
      });
    }, [hours]);

    const handleChange = (field, value) => {
      setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSave = async () => {
      setIsSaving(true);
      try {
        const payload = {
          isOpen: formData.isOpen,
          openTime: formData.openTime,
          closeTime: formData.closeTime,
          breakStart: formData.breakStart || null,
          breakEnd: formData.breakEnd || null
        };
        await onUpdateHandler(day, payload);
        setEditMode(false);
      } finally {
        setIsSaving(false);
      }
    };

    const formatTime = (time) => {
      if (!time) return '';
      const [hours, minutes] = time.split(':');
      const hour = parseInt(hours);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const hour12 = hour % 12 || 12;
      return `${hour12}:${minutes} ${ampm}`;
    };

    return (
      <div className={`border rounded-xl transition-all ${isExpanded ? 'shadow-md' : 'shadow-sm'} ${formData.isOpen ? 'bg-green-50/30 border-green-200' : 'bg-red-50/30 border-red-200'}`}>
        <div 
          className="flex items-center justify-between p-4 cursor-pointer"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${formData.isOpen ? 'bg-green-100' : 'bg-red-100'}`}>
              {day === 'friday' || day === 'saturday' ? 
                <Sun size={18} className={formData.isOpen ? 'text-green-600' : 'text-red-600'} /> :
                <Moon size={18} className={formData.isOpen ? 'text-green-600' : 'text-red-600'} />
              }
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">{dayName}</h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span className={`text-xs px-2 py-0.5 rounded-full ${formData.isOpen ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {formData.isOpen ? 'Open' : 'Closed'}
                </span>
                {formData.isOpen && (
                  <span className="text-xs text-gray-500">
                    {formatTime(formData.openTime)} - {formatTime(formData.closeTime)}
                    {formData.breakStart && formData.breakEnd && (
                      <span className="ml-1 text-gray-400">
                        (Break: {formatTime(formData.breakStart)} - {formatTime(formData.breakEnd)})
                      </span>
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!editMode && (
              <button
                onClick={(e) => { e.stopPropagation(); setEditMode(true); }}
                className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              >
                <Edit2 size={16} />
              </button>
            )}
            {isExpanded ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
          </div>
        </div>

        {isExpanded && (
          <div className="border-t p-4 space-y-4">
            {editMode ? (
              <>
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isOpen}
                      onChange={(e) => handleChange('isOpen', e.target.checked)}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700">Restaurant is open on {dayName}</span>
                  </label>
                </div>

                {formData.isOpen && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">
                          Opening Time
                        </label>
                        <input
                          type="time"
                          value={formData.openTime}
                          onChange={(e) => handleChange('openTime', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">
                          Closing Time
                        </label>
                        <input
                          type="time"
                          value={formData.closeTime}
                          onChange={(e) => handleChange('closeTime', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="flex items-center gap-2 text-sm font-medium text-gray-600 mb-2">
                        <Coffee size={14} />
                        Break / Rest Period (Optional)
                      </label>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <input
                            type="time"
                            value={formData.breakStart}
                            onChange={(e) => handleChange('breakStart', e.target.value)}
                            placeholder="Break Start"
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
                          />
                        </div>
                        <div>
                          <input
                            type="time"
                            value={formData.breakEnd}
                            onChange={(e) => handleChange('breakEnd', e.target.value)}
                            placeholder="Break End"
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
                          />
                        </div>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">
                        * Leave empty if no break period
                      </p>
                    </div>
                  </>
                )}

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    onClick={() => {
                      setEditMode(false);
                      setFormData({
                        isOpen: hours?.isOpen !== false,
                        openTime: hours?.openTime || '09:00',
                        closeTime: hours?.closeTime || '23:00',
                        breakStart: hours?.breakStart || '',
                        breakEnd: hours?.breakEnd || ''
                      });
                    }}
                    className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                    Save Changes
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2">
                {formData.isOpen ? (
                  <>
                    <div className="flex items-center gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-gray-400" />
                        <span className="text-gray-600">Open:</span>
                        <span className="font-medium text-gray-800">{formatTime(formData.openTime)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-gray-400" />
                        <span className="text-gray-600">Close:</span>
                        <span className="font-medium text-gray-800">{formatTime(formData.closeTime)}</span>
                      </div>
                    </div>
                    {formData.breakStart && formData.breakEnd && (
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <Coffee size={14} />
                        <span>Break: {formatTime(formData.breakStart)} - {formatTime(formData.breakEnd)}</span>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-red-600 flex items-center gap-2">
                    <AlertCircle size={14} />
                    Restaurant is closed on {dayName}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-xl">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Clock size={22} className="text-blue-600" />
            Working Hours
          </h2>
        </div>
        <div className="flex items-center justify-center py-12">
          <Loader2 size={32} className="animate-spin text-blue-600" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl">
      <div className="flex items-center justify-between p-6 border-b">
        <div>
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <Clock size={22} className="text-blue-600" />
            Working Hours
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Set your restaurant's operating hours for each day of the week
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleSaveAll}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Save All
          </button>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="p-6 space-y-3">
        {days.map((day) => (
          <DayCard
            key={day.key}
            day={day.key}
            dayName={day.name}
            hours={workingHours?.[day.key]}
            onUpdateHandler={handleDayUpdate}
          />
        ))}
      </div>

      <div className="p-4 border-t bg-gray-50 rounded-b-2xl">
        <div className="flex items-start gap-3 text-sm">
          <AlertCircle size={16} className="text-blue-500 shrink-0 mt-0.5" />
          <div className="text-gray-600">
            <p className="font-medium text-gray-700 mb-1">Note:</p>
            <ul className="space-y-1 text-xs">
              <li>• Customers can only book during your open hours</li>
              <li>• Break periods will be blocked for bookings</li>
              <li>• Changes are applied immediately</li>
              <li>• Friday and Saturday are typically weekend days in Saudi Arabia</li>
            </ul>
          </div>
        </div>
      </div>

      {toast && (
        <div className={`fixed bottom-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg ${
          toast.type === 'success' ? 'bg-green-50 border-green-200' : toast.type === 'error' ? 'bg-red-50 border-red-200' : 'bg-blue-50 border-blue-200'
        }`}>
          {toast.type === 'success' ? <Check size={20} className="text-green-500" /> : <AlertCircle size={20} className="text-red-500" />}
          <p className="text-sm font-medium text-gray-800">{toast.message}</p>
          <button onClick={() => setToast(null)} className="ml-4">
            <X size={16} className="text-gray-400 hover:text-gray-600" />
          </button>
        </div>
      )}
    </div>
  );
};

const DashboardHome = ({ showToast: externalShowToast }) => {
  const navigate = useNavigate();
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState({ stats: false, tables: false, bookings: false, menu: false, initial: true });
  const [token, setToken] = useState(localStorage.getItem('restaurant_token'));
  const [restaurant, setRestaurant] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const fileInputRef = useRef(null);
  
  const [stats, setStats] = useState({
    avgDwellTime: '',
    activeBookings: 0,
    expectedRevenue: 0,
    currentOccupancy: 0,
    trends: { dwellTime: '', bookings: '', revenue: '', occupancy: '' }
  });
  
  const [tables, setTables] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [menuStats, setMenuStats] = useState({ total: 0, popular: 0, categories: [] });
  const [menuFilter, setMenuFilter] = useState('all');
  const [menuSearch, setMenuSearch] = useState('');
  
  const [restaurantMap, setRestaurantMap] = useState(null);
  const [uploadingMap, setUploadingMap] = useState(false);
  
  const [showWorkingHoursModal, setShowWorkingHoursModal] = useState(false);

  useEffect(() => {
    const checkAuth = () => {
      const storedToken = localStorage.getItem('restaurant_token');
      const storedAuth = localStorage.getItem('restaurant_auth');
      const storedRestaurant = localStorage.getItem('restaurant_data');
      
      if (!storedToken || !storedAuth || storedAuth !== 'true' || !storedRestaurant) {
        showToastMessage('Please login first', 'error');
        setTimeout(() => navigate('/restaurant/login'), 1500);
        return;
      }

      try {
        const parsedRestaurant = JSON.parse(storedRestaurant);
        setRestaurant(parsedRestaurant);
        setToken(storedToken);
        axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
        setAuthChecked(true);
      } catch (error) {
        handleLogout();
      }
    };
    checkAuth();
  }, []);

  useEffect(() => {
    if (authChecked && restaurant && token) {
      fetchDashboardData();
      fetchRestaurantMap();
    }
  }, [authChecked, restaurant, token]);

  const showToastMessage = (message, type = 'success') => {
    setToast({ message, type });
    externalShowToast?.(message, type);
    setTimeout(() => setToast(null), 3000);
  };

  const handleLogout = () => {
    localStorage.removeItem('restaurant_token');
    localStorage.removeItem('restaurant_data');
    localStorage.removeItem('restaurant_auth');
    delete axios.defaults.headers.common['Authorization'];
    setToken(null);
    setRestaurant(null);
    showToastMessage('Logged out successfully', 'success');
    setTimeout(() => navigate('/restaurant/login'), 1500);
  };

  const fetchDashboardData = async () => {
    setLoading(prev => ({ ...prev, initial: true }));
    try {
      await Promise.allSettled([fetchStats(), fetchTables(), fetchBookings(), fetchMenuItems()]);
    } catch (error) {
      console.error('Error in fetchDashboardData:', error);
      showToastMessage('Error loading dashboard data', 'error');
    } finally {
      setLoading(prev => ({ ...prev, initial: false }));
    }
  };

  const fetchStats = async () => {
    setLoading(prev => ({ ...prev, stats: true }));
    try {
      const bookingsRes = await axios.get(`${API_URL}/restaurants/bookings/stats`);
      const tablesRes = await axios.get(`${API_URL}/restaurants/tables`);
      
      const bookingStats = bookingsRes.data.data?.general || {};
      const tableStats = tablesRes.data.stats || {};
      
      const activeBookings = bookingStats.total || 0;
      const expectedRevenue = bookingStats.totalRevenue || 0;
      const totalTables = tableStats.total || 1;
      const occupiedTables = tableStats.occupied || 0;
      const occupancy = totalTables > 0 ? Math.round((occupiedTables / totalTables) * 100) : 0;
      
      setStats({
        avgDwellTime: bookingStats.avgDwellTime || '',
        activeBookings,
        expectedRevenue,
        currentOccupancy: occupancy,
        trends: { 
          dwellTime: bookingStats.dwellTimeTrend || '', 
          bookings: bookingStats.bookingsTrend || '', 
          revenue: bookingStats.revenueTrend || '', 
          occupancy: tableStats.occupancyTrend || '' 
        }
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
      if (error.response?.status === 401) handleAuthError();
    } finally {
      setLoading(prev => ({ ...prev, stats: false }));
    }
  };

  const fetchTables = async () => {
    setLoading(prev => ({ ...prev, tables: true }));
    try {
      const response = await axios.get(`${API_URL}/restaurants/tables`);
      setTables(response.data.data || []);
    } catch (error) {
      console.error('Error fetching tables:', error);
      if (error.response?.status === 401) handleAuthError();
    } finally {
      setLoading(prev => ({ ...prev, tables: false }));
    }
  };

  const fetchBookings = async () => {
    setLoading(prev => ({ ...prev, bookings: true }));
    try {
      const response = await axios.get(`${API_URL}/restaurants/bookings?limit=5`);
      const bookingsData = response.data.data || [];
      const formattedBookings = bookingsData.map(booking => ({
        id: booking._id,
        name: booking.customerInfo?.name || booking.user?.name || 'Guest',
        time: booking.time || '',
        people: booking.guests?.toString() || '',
        status: booking.status === 'pending' ? 'Pending' : 
                booking.status === 'confirmed' ? 'Confirmed' : 
                booking.status === 'cancelled' ? 'Cancelled' : 
                booking.status === 'completed' ? 'Completed' : 'Pending',
        tableNumber: booking.tableNumber,
        specialRequests: booking.specialRequests
      }));
      setBookings(formattedBookings);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      if (error.response?.status === 401) handleAuthError();
    } finally {
      setLoading(prev => ({ ...prev, bookings: false }));
    }
  };

  const fetchMenuItems = async () => {
    setLoading(prev => ({ ...prev, menu: true }));
    try {
      const response = await axios.get(`${API_URL}/restaurants/menu`);
      const items = response.data.data || [];
      setMenuItems(items);
      
      const popular = items.filter(item => item.isPopular).length;
      
      const categoriesMap = {};
      items.forEach(item => {
        if (!categoriesMap[item.category]) categoriesMap[item.category] = 0;
        categoriesMap[item.category]++;
      });
      
      const categories = Object.keys(categoriesMap).map(cat => ({ name: cat, count: categoriesMap[cat] }));
      
      setMenuStats({ total: items.length, popular, categories });
    } catch (error) {
      console.error('Error fetching menu items:', error);
      if (error.response?.status === 401) handleAuthError();
    } finally {
      setLoading(prev => ({ ...prev, menu: false }));
    }
  };

  const fetchRestaurantMap = async () => {
    try {
      const response = await axios.get(`${API_URL}/restaurants/map`);
      if (response.data.success && response.data.data?.mapImage) {
        setRestaurantMap(response.data.data.mapImage);
      }
    } catch (error) {
      console.error('Error fetching restaurant map:', error);
    }
  };

  const handleUploadMap = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToastMessage('Please upload an image file', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToastMessage('Image size should be less than 5MB', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('mapImage', file);

    setUploadingMap(true);
    try {
      const response = await axios.post(`${API_URL}/restaurants/map/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      if (response.data.success) {
        setRestaurantMap(response.data.data.mapImage);
        showToastMessage('Restaurant map uploaded successfully!', 'success');
      }
    } catch (error) {
      console.error('Error uploading map:', error);
      showToastMessage('Error uploading map image', 'error');
    } finally {
      setUploadingMap(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveMap = async () => {
    if (!window.confirm('Are you sure you want to remove the restaurant map?')) return;
    
    try {
      const response = await axios.delete(`${API_URL}/restaurants/map`);
      if (response.data.success) {
        setRestaurantMap(null);
        showToastMessage('Restaurant map removed successfully', 'success');
      }
    } catch (error) {
      console.error('Error removing map:', error);
      showToastMessage('Error removing map image', 'error');
    }
  };

  const handleToggleAvailability = async (itemId, currentStatus) => {
    try {
      await axios.patch(`${API_URL}/restaurants/menu/${itemId}/availability`, { isAvailable: !currentStatus });
      await fetchMenuItems();
      showToastMessage('Item availability updated', 'success');
    } catch (error) {
      console.error('Error updating availability:', error);
      showToastMessage('Error updating item', 'error');
      if (error.response?.status === 401) handleAuthError();
    }
  };

  const handleBookingAction = async (action, bookingId, bookingName) => {
    try {
      if (action === 'Cancel') {
        await axios.put(`${API_URL}/restaurants/bookings/${bookingId}/status`, { status: 'cancelled' });
        showToastMessage(`Booking cancelled for ${bookingName}`, 'success');
        await fetchBookings();
        await fetchStats();
      } else {
        showToastMessage(`${action} booking for ${bookingName}`, 'info');
      }
    } catch (error) {
      console.error('Error updating booking:', error);
      showToastMessage('Error updating booking', 'error');
      if (error.response?.status === 401) handleAuthError();
    }
  };

  const handleEditTable = async (tableId) => {
    showToastMessage(`Edit table ${tableId}`, 'info');
    navigate(`/restaurant/tables/edit/${tableId}`);
  };

  const handleDeleteTable = async (tableId) => {
    if (window.confirm('Are you sure you want to delete this table?')) {
      try {
        await axios.delete(`${API_URL}/restaurants/tables/${tableId}`);
        showToastMessage('Table deleted successfully', 'success');
        await fetchTables();
        await fetchStats();
      } catch (error) {
        console.error('Error deleting table:', error);
        showToastMessage('Error deleting table', 'error');
        if (error.response?.status === 401) handleAuthError();
      }
    }
  };

  const handleRefresh = () => {
    showToastMessage('Refreshing data...', 'info');
    fetchDashboardData();
    fetchRestaurantMap();
  };

  const handleAuthError = () => {
    handleLogout();
  };

  const filteredMenuItems = menuItems.filter(item => {
    if (menuFilter !== 'all' && item.category !== menuFilter) return false;
    if (menuSearch && !item.title?.toLowerCase().includes(menuSearch.toLowerCase())) return false;
    return true;
  });

  const getCategoryIcon = (category) => {
    switch(category) {
      case 'main': return <Utensils size={16} />;
      case 'appetizer': return <Salad size={16} />;
      case 'drink': return <Coffee size={16} />;
      case 'dessert': return <Pizza size={16} />;
      default: return <ChefHat size={16} />;
    }
  };

  if (loading.initial) {
    return (
      <div className="flex-1 p-6 flex items-center justify-center">
        <div className="text-center">
          <Loader2 size={48} className="animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="flex-1 p-6 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Restaurant data not found</p>
          <button onClick={handleLogout} className="px-4 py-2 bg-blue-600 text-white rounded-lg">Go to Login</button>
        </div>
      </div>
    );
  }

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      
      {showWorkingHoursModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <WorkingHoursManager
              onClose={() => setShowWorkingHoursModal(false)}
              onUpdate={() => {
                fetchDashboardData();
                fetchRestaurantMap();
              }}
              restaurantName={restaurant.name}
            />
          </div>
        </div>
      )}

      <div className="flex-1 p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Welcome back, {restaurant.name}</h1>
            <p className="text-sm text-gray-500 mt-1">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => setShowWorkingHoursModal(true)} 
              className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors" 
              title="Working Hours"
            >
              <Clock size={20} />
            </button>
            <button onClick={handleRefresh} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Refresh">
              <RefreshCw size={20} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard icon={Clock} label="Average Dwell Time" value={stats.avgDwellTime || '0 min'} trend={stats.trends.dwellTime} trendUp={true} subLabel="vs yesterday" color="blue" loading={loading.stats} />
          <StatCard icon={Calendar} label="Active Bookings" value={stats.activeBookings.toString()} trend={stats.trends.bookings} trendUp={false} subLabel="vs yesterday" color="purple" loading={loading.stats} />
          <StatCard icon={DollarSign} label="Expected Revenue" value={formatCurrency(stats.expectedRevenue)} subLabel="" trend={stats.trends.revenue} trendUp={true} color="green" loading={loading.stats} />
          <StatCard icon={Users} label="Current Occupancy" value={`${stats.currentOccupancy}%`} trend={stats.trends.occupancy} trendUp={true} subLabel="vs yesterday" color="orange" loading={loading.stats} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
              <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">Table Map</h3>
                  <p className="text-sm text-gray-500">Live status - Main dining area</p>
                </div>
                {loading.tables && <div className="flex items-center gap-2 text-blue-600"><Loader2 size={16} className="animate-spin" /><span className="text-sm">Updating...</span></div>}
                <div className="flex gap-4 text-xs">
                  <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-green-500"></span><span className="text-gray-600">Available</span></div>
                  <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-blue-500"></span><span className="text-gray-600">Occupied</span></div>
                  <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-yellow-500"></span><span className="text-gray-600">Booked</span></div>
                </div>
              </div>

              <div className="mb-6">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-medium text-gray-700 flex items-center gap-2">
                    <Map size={18} className="text-purple-500" />
                    Restaurant Layout (2D Map)
                  </h4>
                  <div className="flex gap-2">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleUploadMap}
                      accept="image/*"
                      className="hidden"
                      id="map-upload"
                    />
                    <label
                      htmlFor="map-upload"
                      className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                        uploadingMap
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-purple-50 text-purple-600 hover:bg-purple-100'
                      }`}
                    >
                      {uploadingMap ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Upload size={16} />
                      )}
                      {restaurantMap ? 'Change Map' : 'Upload Map'}
                    </label>
                    {restaurantMap && (
                      <button
                        onClick={handleRemoveMap}
                        className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                      >
                        <Trash2 size={16} />
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
                  {restaurantMap ? (
                    <div className="relative group">
                      <img
                        src={restaurantMap}
                        alt="Restaurant 2D Layout"
                        className="w-full h-auto max-h-[400px] object-contain bg-white"
                      />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                        <button
                          onClick={() => window.open(restaurantMap, '_blank')}
                          className="px-4 py-2 bg-white rounded-lg text-gray-800 hover:bg-gray-100 transition-colors"
                        >
                          <Eye size={18} className="inline mr-2" />
                          View Full Size
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                      <div className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center mb-4">
                        <Map size={32} className="text-purple-500" />
                      </div>
                      <h4 className="text-lg font-medium text-gray-800 mb-2">No 2D Map Uploaded</h4>
                      <p className="text-sm text-gray-500 mb-4 max-w-md">
                        Upload a 2D layout of your restaurant to help staff visualize table positions and manage seating better.
                      </p>
                      <label
                        htmlFor="map-upload"
                        className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
                      >
                        <Upload size={18} />
                        Upload Restaurant Map
                      </label>
                    </div>
                  )}
                </div>
                
                {restaurantMap && (
                  <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                    <HelpCircle size={12} />
                    Click the image to view full size. Upload a new image to replace the current map.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {tables.slice(0, 8).map((table) => (
                  <TableItem 
                    key={table._id} 
                    id={table.number} 
                    status={table.status === 'available' ? 'Available' : table.status === 'occupied' ? 'Occupied' : table.status === 'reserved' ? 'Booked' : 'Available'} 
                    capacity={table.capacity?.toString() || ''} 
                    type={table.type === 'vip' ? 'VIP' : 'Table'} 
                    onClick={() => navigate(`/restaurant/tables/${table._id}`)}
                    onEdit={() => handleEditTable(table._id)}
                    onDelete={() => handleDeleteTable(table._id)}
                  />
                ))}
                {tables.length === 0 && !loading.tables && (
                  <div className="col-span-full text-center py-8 text-gray-500">No tables configured</div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="p-5 border-b border-gray-100">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-bold text-gray-800">Upcoming Bookings</h3>
                  <button onClick={() => navigate('/restaurant/bookings')} className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1">View All</button>
                </div>
              </div>
              <div className="p-2 max-h-[300px] overflow-y-auto">
                {loading.bookings ? (
                  <div className="flex justify-center py-8"><Loader2 size={24} className="animate-spin text-blue-600" /></div>
                ) : bookings.length > 0 ? (
                  bookings.map((booking) => (
                    <BookingItem 
                      key={booking.id} 
                      name={booking.name} 
                      time={booking.time} 
                      people={booking.people} 
                      status={booking.status} 
                      tableNumber={booking.tableNumber} 
                      onView={() => handleBookingAction('View', booking.id, booking.name)} 
                      onEdit={() => handleBookingAction('Edit', booking.id, booking.name)} 
                      onCancel={() => handleBookingAction('Cancel', booking.id, booking.name)} 
                    />
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-500">No upcoming bookings</div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="p-5 border-b border-gray-100">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800">Menu Items</h3>
                    <p className="text-sm text-gray-500">{menuStats.total} items · {menuStats.popular} popular</p>
                  </div>
                  <button onClick={() => navigate('/restaurant/menu')} className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1">Manage Menu</button>
                </div>
                
                <div className="flex flex-wrap gap-2 mt-3">
                  <div className="flex-1 min-w-[150px]">
                    <input type="text" placeholder="Search menu..." value={menuSearch} onChange={(e) => setMenuSearch(e.target.value)} className="w-full pl-3 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
                  </div>
                  <select value={menuFilter} onChange={(e) => setMenuFilter(e.target.value)} className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20">
                    <option value="all">All Categories</option>
                    {menuStats.categories.map(cat => <option key={cat.name} value={cat.name}>{cat.name} ({cat.count})</option>)}
                  </select>
                </div>
              </div>
              
              <div className="p-2 max-h-[350px] overflow-y-auto">
                {loading.menu ? (
                  <div className="flex justify-center py-8"><Loader2 size={24} className="animate-spin text-blue-600" /></div>
                ) : filteredMenuItems.length > 0 ? (
                  filteredMenuItems.slice(0, 5).map((item) => (
                    <MenuItem 
                      key={item._id} 
                      id={item._id} 
                      name={item.title} 
                      price={formatCurrency(item.price)} 
                      category={item.category} 
                      categoryIcon={getCategoryIcon(item.category)} 
                      orders={item.soldToday || 0} 
                      rating={item.rating || 0} 
                      isAvailable={item.isAvailable} 
                      isPopular={item.isPopular} 
                      isDailySpecial={item.isDailySpecial} 
                      onToggleAvailability={() => handleToggleAvailability(item._id, item.isAvailable)} 
                      onClick={() => {}} 
                    />
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-500">No menu items found</div>
                )}
              </div>
              
              {filteredMenuItems.length > 5 && (
                <div className="p-4 text-center border-t border-gray-100">
                  <button onClick={() => navigate('/restaurant/menu')} className="text-sm text-blue-600 hover:text-blue-700 font-medium">View all {filteredMenuItems.length} items</button>
                </div>
              )}
            </div>

            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-5 text-white shadow-lg">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-bold">Today's Summary</h4>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-sm text-white/80">Total Orders</p><p className="text-2xl font-bold">{menuItems.reduce((sum, item) => sum + (item.soldToday || 0), 0)}</p></div>
                <div><p className="text-sm text-white/80">Popular Items</p><p className="text-2xl font-bold">{menuStats.popular}</p></div>
                <div><p className="text-sm text-white/80">Categories</p><p className="text-2xl font-bold">{menuStats.categories.length}</p></div>
                <div><p className="text-sm text-white/80">Available Items</p><p className="text-2xl font-bold">{menuItems.filter(item => item.isAvailable).length}</p></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default DashboardHome;