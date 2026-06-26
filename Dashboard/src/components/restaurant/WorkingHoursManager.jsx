import React, { useState, useEffect } from 'react';
import { 
  Clock, Calendar, Edit2, Save, X, Plus, Minus, 
  AlertCircle, CheckCircle, Loader2, ChevronDown, ChevronUp,
  Sun, Moon, Coffee, Utensils
} from 'lucide-react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const Toast = ({ message, type = 'success', onClose }) => {
  React.useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const colors = {
    success: 'bg-green-50 border-green-200 text-green-800',
    error: 'bg-red-50 border-red-200 text-red-800',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800'
  };

  return (
    <div className={`fixed bottom-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg animate-in slide-in-from-bottom-5 duration-300 ${colors[type]}`}>
      {type === 'success' && <CheckCircle size={20} />}
      {type === 'error' && <AlertCircle size={20} />}
      {type === 'warning' && <AlertCircle size={20} />}
      {type === 'info' && <AlertCircle size={20} />}
      <p className="text-sm font-medium">{message}</p>
      <button onClick={onClose} className="ml-4">
        <X size={16} className="opacity-60 hover:opacity-100" />
      </button>
    </div>
  );
};

const DayCard = ({ day, dayName, hours, onUpdate, isExpanded, onToggleExpand }) => {
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    isOpen: hours?.isOpen !== false,
    openTime: hours?.openTime || '09:00',
    closeTime: hours?.closeTime || '23:00',
    breakStart: hours?.breakStart || '',
    breakEnd: hours?.breakEnd || ''
  });
  const [saving, setSaving] = useState(false);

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
    setSaving(true);
    try {
      const payload = {
        isOpen: formData.isOpen,
        openTime: formData.openTime,
        closeTime: formData.closeTime,
        breakStart: formData.breakStart || null,
        breakEnd: formData.breakEnd || null
      };
      
      await axios.patch(`${API_URL}/restaurants/working-hours/${day}`, payload);
      
      onUpdate(day, payload);
      setEditMode(false);
    } catch (error) {
      console.error('Error saving day hours:', error);
    } finally {
      setSaving(false);
    }
  };

  const getStatusColor = () => {
    if (!formData.isOpen) return 'bg-red-50 border-red-200';
    return 'bg-green-50 border-green-200';
  };

  const getStatusText = () => {
    if (!formData.isOpen) return 'Closed';
    return 'Open';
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
    <div className={`border rounded-xl transition-all ${isExpanded ? 'shadow-md' : 'shadow-sm'} ${getStatusColor()}`}>
      <div 
        className="flex items-center justify-between p-4 cursor-pointer"
        onClick={onToggleExpand}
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
                {getStatusText()}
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
                  disabled={saving}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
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

const WorkingHoursManager = ({ onClose, onUpdate }) => {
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

  const fetchWorkingHours = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/restaurants/working-hours`);
      if (response.data.success) {
        setWorkingHours(response.data.data.workingHours);
      }
    } catch (error) {
      console.error('Error fetching working hours:', error);
      showToast('Error loading working hours', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleDayUpdate = (day, updatedHours) => {
    setWorkingHours(prev => ({
      ...prev,
      [day]: updatedHours
    }));
    showToast(`${day} hours updated successfully`, 'success');
    if (onUpdate) onUpdate();
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await axios.put(`${API_URL}/restaurants/working-hours`, { workingHours });
      showToast('All working hours saved successfully', 'success');
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Error saving all hours:', error);
      showToast('Error saving working hours', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 size={32} className="animate-spin text-blue-600" />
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
            onUpdate={handleDayUpdate}
            isExpanded={expandedDay === day.key}
            onToggleExpand={() => setExpandedDay(expandedDay === day.key ? null : day.key)}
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
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default WorkingHoursManager;