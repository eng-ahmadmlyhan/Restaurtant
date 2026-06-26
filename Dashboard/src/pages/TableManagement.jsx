import React, { useState, useEffect } from 'react';
import { 
  Grid, Table as TableIcon, CheckCircle, Users, Clock, 
  Filter, RefreshCw, Search, Plus, X, 
  TrendingUp, Edit2, Copy, Circle, Square, RectangleHorizontal, 
  User, AlertTriangle, HelpCircle, XCircle, LayoutGrid,
  CalendarDays, Phone, Mail, MapPin, User as UserIcon,
  Info, Check, Coffee, LogOut
} from 'lucide-react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const STATIC_SECTIONS = [
  { id: 'main', name: 'Main Hall', color: 'blue', tables: 0, occupancy: 0 },
  { id: 'vip', name: 'VIP Section', color: 'purple', tables: 0, occupancy: 0 },
  { id: 'terrace', name: 'Terrace', color: 'green', tables: 0, occupancy: 0 },
  { id: 'outdoor', name: 'Outdoor', color: 'yellow', tables: 0, occupancy: 0 },
  { id: 'private', name: 'Private Room', color: 'red', tables: 0, occupancy: 0 },
  { id: 'bar', name: 'Bar Area', color: 'orange', tables: 0, occupancy: 0 }
];

const Toast = ({ message, type = 'success', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const icons = {
    success: <CheckCircle size={20} className="text-green-500" />,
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
    <div className={`fixed bottom-4 right-4 left-4 sm:left-auto z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg animate-in fade-in slide-in-from-bottom-5 duration-300 ${colors[type]}`}>
      {icons[type]}
      <p className="text-sm font-medium text-gray-800 flex-1">{message}</p>
      <button onClick={onClose} className="ml-2 sm:ml-4 flex-shrink-0">
        <X size={16} className="text-gray-400 hover:text-gray-600" />
      </button>
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color }) => (
  <div className="bg-white p-3 xs:p-4 rounded-xl border border-gray-200 hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-xs xs:text-sm text-gray-500 mb-0.5 xs:mb-1">{title}</p>
        <p className="text-xl xs:text-2xl font-bold text-gray-800">{value}</p>
      </div>
      <div className={`p-2 xs:p-3 ${color} rounded-xl`}>
        <Icon size={16} className="xs:w-5 xs:h-5 text-white" />
      </div>
    </div>
  </div>
);

const ActivityItem = ({ activity }) => {
  const Icon = activity.userIcon || User;
  
  const getActionColor = (action) => {
    if (action.includes('added')) return 'text-green-600';
    if (action.includes('updated') || action.includes('edited')) return 'text-blue-600';
    if (action.includes('deleted') || action.includes('removed')) return 'text-red-600';
    if (action.includes('occupied')) return 'text-red-600';
    if (action.includes('available')) return 'text-green-600';
    if (action.includes('booked') || action.includes('reserved')) return 'text-yellow-600';
    if (action.includes('cleaning')) return 'text-gray-600';
    return 'text-gray-600';
  };
  
  return (
    <div className="flex items-start gap-2 xs:gap-3 py-2 hover:bg-gray-50 rounded-lg px-2 transition-colors">
      <div className="w-1.5 h-1.5 xs:w-2 xs:h-2 mt-2 rounded-full bg-blue-500 flex-shrink-0"></div>
      <div className="flex-1 min-w-0">
        <p className={`text-xs xs:text-sm font-medium ${getActionColor(activity.action)}`}>
          {activity.action}
        </p>
        <div className="flex flex-wrap items-center gap-1 xs:gap-2 text-xs text-gray-500 mt-1">
          <span className="flex items-center gap-0.5 xs:gap-1">
            <Clock size={10} />
            {activity.time}
          </span>
          <span>•</span>
          <span className="flex items-center gap-0.5 xs:gap-1">
            <Icon size={10} />
            <span className="truncate max-w-[100px] xs:max-w-none">{activity.user}</span>
          </span>
          {activity.tableNumber && (
            <>
              <span>•</span>
              <span className="flex items-center gap-0.5 xs:gap-1">
                <TableIcon size={10} />
                Table {activity.tableNumber}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const EditTableModal = ({ isOpen, onClose, onUpdate, table, sections }) => {
  const [formData, setFormData] = useState({
    number: '',
    capacity: 4,
    section: 'main',
    shape: 'square',
    status: 'available',
    features: [],
    minimumSpend: 0,
    position: { x: 10, y: 20 }
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (table) {
      setFormData({
        number: table.number || '',
        capacity: table.capacity || 4,
        section: table.section || 'main',
        shape: table.shape || 'square',
        status: table.status || 'available',
        features: table.features || [],
        minimumSpend: table.minimumSpend || 0,
        position: table.position || { x: 10, y: 20 }
      });
    }
  }, [table]);

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.number.trim()) {
      newErrors.number = 'Table number is required';
    }
    
    if (!formData.capacity || formData.capacity < 1) {
      newErrors.capacity = 'Capacity must be at least 1';
    }
    
    if (!formData.section) {
      newErrors.section = 'Section is required';
    }
    
    if (!formData.shape) {
      newErrors.shape = 'Shape is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    const tableData = {
      number: formData.number.trim(),
      capacity: parseInt(formData.capacity),
      section: formData.section,
      shape: formData.shape,
      status: formData.status,
      features: formData.features || [],
      minimumSpend: parseFloat(formData.minimumSpend) || 0,
      position: {
        x: formData.position?.x || 10,
        y: formData.position?.y || 20
      }
    };

    onUpdate(table._id || table.id, tableData);
  };

  if (!isOpen || !table) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 xs:p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200">
        <div className="sticky top-0 bg-white border-b border-gray-100 p-4 xs:p-6 flex items-center justify-between">
          <h2 className="text-lg xs:text-xl font-bold text-gray-800">Edit Table {table.number}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 xs:p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Table Number <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.number}
              onChange={(e) => setFormData({ ...formData, number: e.target.value })}
              placeholder="e.g., 101, A1, Table 5"
              className={`w-full px-4 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                errors.number ? 'border-red-500' : 'border-gray-200'
              }`}
            />
            {errors.number && <p className="mt-1 text-xs text-red-500">{errors.number}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center gap-1">
                <Users size={16} />
                Capacity <span className="text-red-500">*</span>
              </div>
            </label>
            <select
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {[1,2,3,4,5,6,8,10,12].map(num => (
                <option key={num} value={num}>{num} Person{num !== 1 ? 's' : ''}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center gap-1">
                <LayoutGrid size={16} />
                Section <span className="text-red-500">*</span>
              </div>
            </label>
            <select
              value={formData.section}
              onChange={(e) => setFormData({ ...formData, section: e.target.value })}
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {sections.map(section => (
                <option key={section.id} value={section.id}>{section.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Status
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="available">Available</option>
              <option value="occupied">Occupied</option>
              <option value="booked">Booked</option>
              <option value="reserved">Reserved</option>
              <option value="cleaning">Cleaning</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Shape <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'square', icon: Square, label: 'Square' },
                { value: 'round', icon: Circle, label: 'Round' },
                { value: 'rectangle', icon: RectangleHorizontal, label: 'Rectangle' }
              ].map(shape => (
                <button
                  key={shape.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, shape: shape.value })}
                  className={`
                    flex flex-col items-center gap-2 p-2 xs:p-3 rounded-xl border transition-all
                    ${formData.shape === shape.value 
                      ? 'border-blue-500 bg-blue-50 text-blue-600' 
                      : 'border-gray-200 hover:border-gray-300 text-gray-600'
                    }
                  `}
                >
                  <shape.icon size={18} className="xs:w-5 xs:h-5" />
                  <span className="text-[10px] xs:text-xs">{shape.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Minimum Spend (Optional)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.minimumSpend}
                onChange={(e) => setFormData({ ...formData, minimumSpend: parseFloat(e.target.value) || 0 })}
                placeholder="0.00"
                className="w-full pl-8 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors">
              Cancel
            </button>
            <button type="submit" className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors">
              Update Table
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const getStatusConfig = (table) => {
  const effectiveStatus = table.displayStatus || table.status;
  const isCurrentlyBooked = table.isCurrentlyBooked || false;
  
  if (table.status === 'available' && isCurrentlyBooked) {
    return {
      label: 'Reserved',
      icon: Circle,
      text: 'text-purple-600',
      bg: 'bg-purple-50',
      border: 'border-purple-200',
      light: 'bg-purple-100',
      badge: 'bg-purple-100 text-purple-700 border-purple-200',
      isReservedByBooking: true
    };
  }
  
  const configs = {
    available: {
      label: 'Available',
      icon: Circle,
      text: 'text-green-600',
      bg: 'bg-green-50',
      border: 'border-green-200',
      light: 'bg-green-100',
      badge: 'bg-green-100 text-green-700 border-green-200',
      isReservedByBooking: false
    },
    occupied: {
      label: 'Occupied',
      icon: Circle,
      text: 'text-red-600',
      bg: 'bg-red-50',
      border: 'border-red-200',
      light: 'bg-red-100',
      badge: 'bg-red-100 text-red-700 border-red-200',
      isReservedByBooking: false
    },
    reserved: {
      label: 'Reserved',
      icon: Circle,
      text: 'text-purple-600',
      bg: 'bg-purple-50',
      border: 'border-purple-200',
      light: 'bg-purple-100',
      badge: 'bg-purple-100 text-purple-700 border-purple-200',
      isReservedByBooking: false
    },
    booked: {
      label: 'Booked',
      icon: Circle,
      text: 'text-yellow-600',
      bg: 'bg-yellow-50',
      border: 'border-yellow-200',
      light: 'bg-yellow-100',
      badge: 'bg-yellow-100 text-yellow-700 border-yellow-200',
      isReservedByBooking: false
    },
    cleaning: {
      label: 'Cleaning',
      icon: Circle,
      text: 'text-gray-600',
      bg: 'bg-gray-50',
      border: 'border-gray-200',
      light: 'bg-gray-100',
      badge: 'bg-gray-100 text-gray-700 border-gray-200',
      isReservedByBooking: false
    }
  };
  
  return configs[effectiveStatus] || configs.available;
};

const getShapeIcon = (shape) => {
  const icons = {
    round: Circle,
    square: Square,
    rectangle: RectangleHorizontal,
    oval: Circle
  };
  return icons[shape] || Square;
};

const formatBookingTime = (timeString) => {
  if (!timeString) return null;
  const [hours, minutes] = timeString.split(':');
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
};

const TableCard = ({ table, isSelected, onClick, viewMode = 'grid' }) => {
  const config = getStatusConfig(table);
  const ShapeIcon = getShapeIcon(table.shape);
  const tableNumber = table.number;
  const hasCurrentBooking = table.isCurrentlyBooked && table.currentBookings?.length > 0;
  const nextBooking = hasCurrentBooking && table.currentBookings?.length > 0 ? formatBookingTime(table.currentBookings[0]) : null;
  const hasMultipleBookings = table.currentBookings?.length > 1;

  if (viewMode === 'list') {
    return (
      <div
        onClick={() => onClick(table)}
        className={`
          flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all
          ${config.bg} ${config.border}
          ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : 'hover:shadow-md'}
        `}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className={`w-10 h-10 rounded-lg ${config.light} flex items-center justify-center flex-shrink-0`}>
            <TableIcon size={20} className={config.text} />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-gray-800 text-sm sm:text-base">Table {tableNumber}</div>
            <div className="text-xs text-gray-500">{table.capacity} persons</div>
            {hasCurrentBooking && nextBooking && (
              <div className="flex items-center gap-1 text-xs text-purple-600 mt-0.5">
                <CalendarDays size={10} />
                <span className="truncate">Booking: {nextBooking}</span>
              </div>
            )}
          </div>
        </div>
        <div className={`px-2 py-1 rounded-full text-xs font-bold ${config.badge} flex-shrink-0 ml-2`}>
          {config.label}
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => onClick(table)}
      className={`
        relative group flex flex-col items-center justify-center p-2 xs:p-3 sm:p-4 rounded-xl xs:rounded-2xl border-2 cursor-pointer transition-all duration-300
        w-full aspect-square max-w-[120px] xs:max-w-[140px] sm:max-w-[160px] mx-auto
        ${config.border} ${config.bg}
        ${isSelected ? 'ring-2 xs:ring-4 ring-blue-500 ring-offset-2 scale-105' : 'hover:scale-105 hover:shadow-lg'}
      `}
    >
      <div className={`
        absolute -top-2 -right-2 w-5 h-5 xs:w-6 xs:h-6 rounded-full bg-white border-2 shadow-sm flex items-center justify-center
        ${config.border}
      `}>
        <ShapeIcon size={10} className="xs:w-3 xs:h-3" />
      </div>

      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white px-1.5 xs:px-2 py-0.5 xs:py-1 rounded-full text-[10px] xs:text-xs font-bold border shadow-sm whitespace-nowrap">
        #{tableNumber}
      </div>

      <div className="flex items-center gap-1 mb-1 xs:mb-2">
        <TableIcon size={12} className="xs:w-3.5 xs:h-3.5" />
        <span className={`font-bold text-base xs:text-lg ${config.text}`}>{table.capacity}</span>
      </div>

      <div className={`
        px-1.5 xs:px-2 py-0.5 xs:py-1 rounded-full text-[8px] xs:text-[10px] font-bold flex items-center gap-0.5 xs:gap-1
        ${config.badge}
      `}>
        <config.icon size={8} className="xs:w-2.5 xs:h-2.5" />
        <span>{config.label}</span>
      </div>

      {hasCurrentBooking && nextBooking && (
        <div className="mt-1 xs:mt-1.5 flex flex-col items-center">
          <div className="text-[7px] xs:text-[8px] text-purple-500 font-medium flex items-center gap-0.5">
            <CalendarDays size={7} className="xs:w-2 xs:h-2" />
            <span className="hidden xs:inline">{nextBooking}</span>
            <span className="xs:hidden">{nextBooking.substring(0, 5)}</span>
          </div>
          {hasMultipleBookings && (
            <div className="text-[5px] xs:text-[6px] text-purple-400 mt-0.5">
              +{table.currentBookings.length - 1}
            </div>
          )}
        </div>
      )}

      <div className="absolute inset-0 bg-black/60 rounded-xl xs:rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity hidden sm:flex items-center justify-center gap-2">
        <button className="p-1.5 bg-white rounded-full hover:bg-blue-500 hover:text-white transition-colors">
          <Edit2 size={14} />
        </button>
        <button className="p-1.5 bg-white rounded-full hover:bg-blue-500 hover:text-white transition-colors">
          <Copy size={14} />
        </button>
      </div>
    </div>
  );
};

const TableDetailsPanel = ({ 
  table, onClose, onEdit, onDelete, onStatusChange, sections,
  onConfirmBooking, onCompleteBooking, onRefresh 
}) => {
  const [activeTab, setActiveTab] = useState('upcoming');
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [tableDetails, setTableDetails] = useState(null);
  const [confirmingBooking, setConfirmingBooking] = useState(false);
  const [completingBooking, setCompletingBooking] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState(null);

  const fetchTableDetails = async () => {
    if (!table?._id && !table?.id) return;
    
    setLoadingDetails(true);
    try {
      const tableId = table._id || table.id;
      const response = await axios.get(`${API_URL}/restaurants/tables/${tableId}`);
      if (response.data.success) {
        setTableDetails(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching table details:', error);
    } finally {
      setLoadingDetails(false);
    }
  };

  useEffect(() => {
    if (table) {
      fetchTableDetails();
    }
  }, [table]);

  const handleConfirmBooking = async (bookingId) => {
    if (!window.confirm('Confirm this booking? The table will be marked as OCCUPIED.')) {
      return;
    }
    
    setConfirmingBooking(true);
    setSelectedBookingId(bookingId);
    try {
      const response = await axios.put(`${API_URL}/restaurants/bookings/${bookingId}/confirm`);
      if (response.data.success) {
        showToastMessage(`Booking confirmed! Table is now OCCUPIED.`, 'success');
        if (onConfirmBooking) onConfirmBooking();
        if (onRefresh) onRefresh();
        await fetchTableDetails();
      } else {
        showToastMessage(response.data.message || 'Error confirming booking', 'error');
      }
    } catch (error) {
      console.error('Error confirming booking:', error);
      showToastMessage(error.response?.data?.message || 'Error confirming booking', 'error');
    } finally {
      setConfirmingBooking(false);
      setSelectedBookingId(null);
    }
  };

  const handleCompleteBooking = async (bookingId) => {
    if (!window.confirm('Complete this booking? The table will be marked as AVAILABLE.')) {
      return;
    }
    
    setCompletingBooking(true);
    setSelectedBookingId(bookingId);
    try {
      const response = await axios.put(`${API_URL}/restaurants/bookings/${bookingId}/complete`);
      if (response.data.success) {
        showToastMessage(`Booking completed! Table is now AVAILABLE.`, 'success');
        if (onCompleteBooking) onCompleteBooking();
        if (onRefresh) onRefresh();
        await fetchTableDetails();
      } else {
        showToastMessage(response.data.message || 'Error completing booking', 'error');
      }
    } catch (error) {
      console.error('Error completing booking:', error);
      showToastMessage(error.response?.data?.message || 'Error completing booking', 'error');
    } finally {
      setCompletingBooking(false);
      setSelectedBookingId(null);
    }
  };

  const showToastMessage = (message, type) => {
    const event = new CustomEvent('showToast', { detail: { message, type } });
    window.dispatchEvent(event);
  };

  if (!table) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-4 xs:p-6">
        <div className="w-16 h-16 xs:w-20 xs:h-20 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
          <TableIcon size={28} className="xs:w-8 xs:h-8 text-gray-400" />
        </div>
        <p className="text-gray-500 font-medium text-sm xs:text-base">No table selected</p>
        <p className="text-xs xs:text-sm text-gray-400 mt-1">Click on any table to view details</p>
      </div>
    );
  }

  const config = getStatusConfig(table);
  const tableNumber = table.number;
  
  const details = tableDetails || table;
  const displayAllBookings = details.allBookings || [];
  const displayUpcoming = details.upcomingBookings || [];
  const displayPast = details.pastBookings || [];
  
  const totalBookingsCount = displayAllBookings.length;
  const upcomingCount = displayUpcoming.length;
  const pastCount = displayPast.length;

  const pendingBooking = displayUpcoming.find(b => b.status === 'pending' || b.status === 'prepaid');
  const confirmedBooking = displayUpcoming.find(b => b.status === 'confirmed');

  const statusOptions = [
    { value: 'available', label: 'Available', color: 'green' },
    { value: 'occupied', label: 'Occupied', color: 'red' },
    { value: 'booked', label: 'Booked', color: 'yellow' },
    { value: 'reserved', label: 'Reserved', color: 'purple' },
    { value: 'cleaning', label: 'Cleaning', color: 'gray' }
  ];

  const getColorClass = (color) => {
    const colors = {
      green: 'bg-green-500 text-white',
      red: 'bg-red-500 text-white',
      yellow: 'bg-yellow-500 text-white',
      purple: 'bg-purple-500 text-white',
      gray: 'bg-gray-500 text-white'
    };
    return colors[color] || 'bg-gray-500 text-white';
  };

  const getSectionName = (sectionId) => {
    const section = sections.find(s => s.id === sectionId);
    return section ? section.name : sectionId;
  };

  const getStatusBadge = (status) => {
    const badges = {
      confirmed: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      prepaid: 'bg-blue-100 text-blue-800',
      completed: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  if (loadingDetails) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-4 xs:p-6">
        <div className="w-8 h-8 xs:w-10 xs:h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-xs xs:text-sm text-gray-500">Loading table details...</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between mb-3 xs:mb-4">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 xs:w-2 xs:h-2 rounded-full bg-blue-500"></div>
          <h3 className="font-bold text-gray-800 text-sm xs:text-base">Table Details</h3>
        </div>
        <button onClick={onClose} className="p-1.5 xs:p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <X size={16} className="xs:w-4.5 xs:h-4.5 text-gray-400" />
        </button>
      </div>

      <div className={`p-3 xs:p-4 rounded-xl ${config.bg} border ${config.border} mb-3 xs:mb-4`}>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <p className="text-xs text-gray-500 mb-0.5 xs:mb-1">Table Number</p>
            <p className="text-xl xs:text-2xl font-bold text-gray-800">{tableNumber}</p>
          </div>
          <div className={`px-2 xs:px-3 py-1 xs:py-1.5 rounded-full text-xs xs:text-sm font-bold ${config.badge}`}>
            {config.label}
          </div>
        </div>
        <div className="mt-2 pt-2 border-t border-gray-200 text-xs text-gray-500">
          Total Bookings: {totalBookingsCount}
        </div>
      </div>

      <div className="mb-3 xs:mb-4 flex flex-col xs:flex-row gap-2">
        {pendingBooking && (
          <button
            onClick={() => handleConfirmBooking(pendingBooking.id)}
            disabled={confirmingBooking}
            className="flex-1 px-2 xs:px-3 py-1.5 xs:py-2 bg-green-600 text-white rounded-xl text-xs xs:text-sm font-medium hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-1 xs:gap-2"
          >
            {confirmingBooking && selectedBookingId === pendingBooking.id ? (
              <div className="w-3 h-3 xs:w-4 xs:h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <Check size={14} className="xs:w-4 xs:h-4" />
            )}
            <span className="hidden xs:inline">Confirm & Seat</span>
            <span className="xs:hidden">Confirm</span>
          </button>
        )}
        {confirmedBooking && table.status === 'occupied' && (
          <button
            onClick={() => handleCompleteBooking(confirmedBooking.id)}
            disabled={completingBooking}
            className="flex-1 px-2 xs:px-3 py-1.5 xs:py-2 bg-blue-600 text-white rounded-xl text-xs xs:text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-1 xs:gap-2"
          >
            {completingBooking && selectedBookingId === confirmedBooking.id ? (
              <div className="w-3 h-3 xs:w-4 xs:h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <LogOut size={14} className="xs:w-4 xs:h-4" />
            )}
            <span className="hidden xs:inline">Complete & Free</span>
            <span className="xs:hidden">Complete</span>
          </button>
        )}
      </div>

      <div className="mb-3 xs:mb-4">
        <div className="flex items-center gap-2 mb-2 xs:mb-3">
          <CalendarDays size={14} className="xs:w-4 xs:h-4 text-purple-600" />
          <h4 className="font-semibold text-gray-800 text-xs xs:text-sm">Booking History</h4>
          <span className="text-[10px] xs:text-xs bg-purple-100 text-purple-700 px-1.5 xs:px-2 py-0.5 rounded-full">
            {totalBookingsCount} total
          </span>
        </div>
        
        <div className="flex gap-2 mb-2 xs:mb-3 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('upcoming')}
            className={`px-3 xs:px-4 py-1.5 xs:py-2 text-xs xs:text-sm font-medium transition-all ${
              activeTab === 'upcoming'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Upcoming ({upcomingCount})
          </button>
          <button
            onClick={() => setActiveTab('past')}
            className={`px-3 xs:px-4 py-1.5 xs:py-2 text-xs xs:text-sm font-medium transition-all ${
              activeTab === 'past'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Past ({pastCount})
          </button>
        </div>

        <div className="space-y-2 xs:space-y-3 max-h-64 xs:max-h-80 overflow-y-auto pr-1">
          {(activeTab === 'upcoming' ? displayUpcoming : displayPast).length > 0 ? (
            (activeTab === 'upcoming' ? displayUpcoming : displayPast).map((booking, idx) => (
              <div key={booking.id || idx} className="bg-white rounded-xl p-2 xs:p-3 border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex flex-wrap items-center justify-between gap-1 xs:gap-2 mb-2">
                  <div className="flex items-center gap-1 xs:gap-2">
                    <CalendarDays size={12} className="xs:w-3.5 xs:h-3.5 text-purple-500" />
                    <span className="font-semibold text-gray-800 text-xs xs:text-sm">{booking.date}</span>
                  </div>
                  <div className="flex items-center gap-1 xs:gap-2">
                    <Clock size={12} className="xs:w-3.5 xs:h-3.5 text-purple-500" />
                    <span className="font-medium text-purple-700 text-xs xs:text-sm">{booking.time}</span>
                  </div>
                </div>
                
                <div className="space-y-1 xs:space-y-1.5 text-xs xs:text-sm mt-2 pt-2 border-t border-gray-100">
                  <div className="flex items-center gap-1 xs:gap-2 text-gray-600">
                    <UserIcon size={11} className="xs:w-3 xs:h-3 text-gray-400" />
                    <span className="text-gray-700 truncate">
                      <span className="font-medium">Customer:</span> {booking.customerName}
                    </span>
                  </div>
                  {booking.customerPhone && booking.customerPhone !== 'N/A' && (
                    <div className="flex items-center gap-1 xs:gap-2 text-gray-600">
                      <Phone size={11} className="xs:w-3 xs:h-3 text-gray-400" />
                      <span className="text-gray-700 text-xs xs:text-sm">
                        <span className="font-medium">Phone:</span> {booking.customerPhone}
                      </span>
                    </div>
                  )}
                  {booking.customerEmail && booking.customerEmail !== 'N/A' && (
                    <div className="flex items-center gap-1 xs:gap-2 text-gray-600">
                      <Mail size={11} className="xs:w-3 xs:h-3 text-gray-400" />
                      <span className="text-gray-700 text-xs truncate">
                        <span className="font-medium">Email:</span> {booking.customerEmail}
                      </span>
                    </div>
                  )}
                </div>
                
                <div className="mt-2 pt-2 border-t border-gray-100 flex justify-between items-center">
                  <span className="text-[10px] xs:text-xs text-gray-500">Status</span>
                  <span className={`text-[10px] xs:text-xs px-1.5 xs:px-2 py-0.5 rounded-full ${getStatusBadge(booking.status)}`}>
                    {booking.status || 'Confirmed'}
                  </span>
                </div>

                {activeTab === 'upcoming' && booking.status === 'pending' && (
                  <div className="mt-2 pt-2 border-t border-gray-100">
                    <button
                      onClick={() => handleConfirmBooking(booking.id)}
                      disabled={confirmingBooking}
                      className="w-full py-1 xs:py-1.5 bg-green-500 text-white rounded-lg text-[10px] xs:text-xs font-medium hover:bg-green-600 transition-colors flex items-center justify-center gap-1"
                    >
                      <Check size={11} className="xs:w-3 xs:h-3" />
                      Confirm
                    </button>
                  </div>
                )}

                {activeTab === 'upcoming' && booking.status === 'confirmed' && table.status === 'occupied' && (
                  <div className="mt-2 pt-2 border-t border-gray-100">
                    <button
                      onClick={() => handleCompleteBooking(booking.id)}
                      disabled={completingBooking}
                      className="w-full py-1 xs:py-1.5 bg-blue-500 text-white rounded-lg text-[10px] xs:text-xs font-medium hover:bg-blue-600 transition-colors flex items-center justify-center gap-1"
                    >
                      <LogOut size={11} className="xs:w-3 xs:h-3" />
                      Complete
                    </button>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="bg-gray-50 rounded-xl p-4 xs:p-6 text-center border border-gray-200">
              <CalendarDays size={28} className="xs:w-8 xs:h-8 mx-auto text-gray-300 mb-2" />
              <p className="text-xs xs:text-sm text-gray-500">
                {activeTab === 'upcoming' ? 'No upcoming bookings' : 'No past bookings'}
              </p>
              <p className="text-[10px] xs:text-xs text-gray-400 mt-1">
                {activeTab === 'upcoming' 
                  ? 'This table is available for future reservations' 
                  : 'No previous reservations for this table'}
              </p>
            </div>
          )}
        </div>
        
        {config.isReservedByBooking && table.currentBookings?.length > 0 && (
          <p className="text-[10px] xs:text-xs text-purple-500 mt-2 flex items-center gap-1">
            <Info size={11} className="xs:w-3 xs:h-3" />
            Reserved via online booking system
          </p>
        )}
      </div>

      <div className="space-y-2 xs:space-y-3 mb-4 xs:mb-6">
        <div className="flex justify-between py-2 border-b border-gray-100">
          <span className="text-xs xs:text-sm text-gray-500">Capacity</span>
          <span className="font-medium text-gray-800 text-xs xs:text-sm">{table.capacity} persons</span>
        </div>
        <div className="flex justify-between py-2 border-b border-gray-100">
          <span className="text-xs xs:text-sm text-gray-500">Section</span>
          <span className="font-medium text-gray-800 text-xs xs:text-sm">{getSectionName(table.section)}</span>
        </div>
        <div className="flex justify-between py-2 border-b border-gray-100">
          <span className="text-xs xs:text-sm text-gray-500">Shape</span>
          <span className="font-medium text-gray-800 text-xs xs:text-sm capitalize">{table.shape}</span>
        </div>
        {table.minimumSpend > 0 && (
          <div className="flex justify-between py-2 border-b border-gray-100">
            <span className="text-xs xs:text-sm text-gray-500">Minimum Spend</span>
            <span className="font-medium text-gray-800 text-xs xs:text-sm">${table.minimumSpend}</span>
          </div>
        )}
      </div>

      <div className="mb-3 xs:mb-4">
        <label className="text-xs xs:text-sm font-medium text-gray-700 mb-2 block">Update Status (Manual)</label>
        <div className="flex flex-wrap gap-1.5 xs:gap-2">
          {statusOptions.map(option => (
            <button
              key={option.value}
              onClick={() => onStatusChange(table, option.value)}
              className={`px-2 xs:px-3 py-1 xs:py-1.5 rounded-lg text-[10px] xs:text-xs font-medium transition-all ${
                table.status === option.value
                  ? getColorClass(option.color)
                  : `bg-${option.color}-50 text-${option.color}-600 hover:bg-${option.color}-100`
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p className="text-[10px] xs:text-xs text-gray-400 mt-1.5 xs:mt-2">
          * Manual status overrides booking status
        </p>
      </div>

      <div className="flex gap-2 mt-auto pt-3 xs:pt-4 border-t border-gray-100">
        <button
          onClick={() => onEdit(table)}
          className="flex-1 px-2 xs:px-3 py-1.5 xs:py-2 bg-blue-600 text-white rounded-xl text-xs xs:text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          <Edit2 size={14} className="xs:w-4 xs:h-4 inline mr-1 xs:mr-2" />
          Edit
        </button>
        <button
          onClick={() => onDelete(table)}
          className="px-2 xs:px-3 py-1.5 xs:py-2 bg-red-50 text-red-600 rounded-xl text-xs xs:text-sm font-medium hover:bg-red-100 transition-colors"
        >
          <X size={14} className="xs:w-4 xs:h-4" />
        </button>
      </div>
    </div>
  );
};

const AddTableModal = ({ isOpen, onClose, onAdd, sections }) => {
  const [formData, setFormData] = useState({
    number: '',
    capacity: 4,
    section: 'main',
    shape: 'square',
    status: 'available',
    features: [],
    minimumSpend: 0,
    position: { x: 10, y: 20 }
  });

  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.number.trim()) {
      newErrors.number = 'Table number is required';
    }
    
    if (!formData.capacity || formData.capacity < 1) {
      newErrors.capacity = 'Capacity must be at least 1';
    }
    
    if (!formData.section) {
      newErrors.section = 'Section is required';
    }
    
    if (!formData.shape) {
      newErrors.shape = 'Shape is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    const tableData = {
      number: formData.number.trim(),
      capacity: parseInt(formData.capacity),
      section: formData.section,
      shape: formData.shape,
      status: formData.status || 'available',
      features: formData.features || [],
      minimumSpend: parseFloat(formData.minimumSpend) || 0,
      position: {
        x: formData.position?.x || 10,
        y: formData.position?.y || 20
      }
    };

    onAdd(tableData);
    
    setFormData({
      number: '',
      capacity: 4,
      section: 'main',
      shape: 'square',
      status: 'available',
      features: [],
      minimumSpend: 0,
      position: { x: 10, y: 20 }
    });
    setErrors({});
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 xs:p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200">
        <div className="sticky top-0 bg-white border-b border-gray-100 p-4 xs:p-6 flex items-center justify-between">
          <h2 className="text-lg xs:text-xl font-bold text-gray-800">Add New Table</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 xs:p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Table Number <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.number}
              onChange={(e) => setFormData({ ...formData, number: e.target.value })}
              placeholder="e.g., 101, A1, Table 5"
              className={`w-full px-4 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                errors.number ? 'border-red-500' : 'border-gray-200'
              }`}
            />
            {errors.number && <p className="mt-1 text-xs text-red-500">{errors.number}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center gap-1">
                <Users size={16} />
                Capacity <span className="text-red-500">*</span>
              </div>
            </label>
            <select
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {[1,2,3,4,5,6,8,10,12].map(num => (
                <option key={num} value={num}>{num} Person{num !== 1 ? 's' : ''}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center gap-1">
                <LayoutGrid size={16} />
                Section <span className="text-red-500">*</span>
              </div>
            </label>
            <select
              value={formData.section}
              onChange={(e) => setFormData({ ...formData, section: e.target.value })}
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {sections.map(section => (
                <option key={section.id} value={section.id}>{section.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Shape <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'square', icon: Square, label: 'Square' },
                { value: 'round', icon: Circle, label: 'Round' },
                { value: 'rectangle', icon: RectangleHorizontal, label: 'Rectangle' }
              ].map(shape => (
                <button
                  key={shape.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, shape: shape.value })}
                  className={`
                    flex flex-col items-center gap-2 p-2 xs:p-3 rounded-xl border transition-all
                    ${formData.shape === shape.value 
                      ? 'border-blue-500 bg-blue-50 text-blue-600' 
                      : 'border-gray-200 hover:border-gray-300 text-gray-600'
                    }
                  `}
                >
                  <shape.icon size={18} className="xs:w-5 xs:h-5" />
                  <span className="text-[10px] xs:text-xs">{shape.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Minimum Spend (Optional)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.minimumSpend}
                onChange={(e) => setFormData({ ...formData, minimumSpend: parseFloat(e.target.value) || 0 })}
                placeholder="0.00"
                className="w-full pl-8 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors">
              Cancel
            </button>
            <button type="submit" className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors">
              Add Table
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const TablesManagement = ({ showToast: externalShowToast }) => {
  const [tables, setTables] = useState([]);
  const [sections, setSections] = useState([...STATIC_SECTIONS]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [selectedSection, setSelectedSection] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileDetails, setShowMobileDetails] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    available: 0,
    occupied: 0,
    reserved: 0,
    cleaning: 0
  });
  const [recentActivities, setRecentActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    const handleToast = (event) => {
      showToastMessage(event.detail.message, event.detail.type);
    };
    window.addEventListener('showToast', handleToast);
    return () => window.removeEventListener('showToast', handleToast);
  }, []);

  const getMockActivities = () => {
    return [
      { id: 1, action: 'Table 102 is occupied', time: '2 min ago', user: 'John Waiter', userIcon: User, tableNumber: 102 },
      { id: 2, action: 'New booking for Table 107', time: '15 min ago', user: 'Sarah Hostess', userIcon: User, tableNumber: 107 },
      { id: 3, action: 'Table 105 is now available', time: '25 min ago', user: 'Mike Busboy', userIcon: User, tableNumber: 105 },
      { id: 4, action: 'VIP section reservation added', time: '1 hour ago', user: 'Admin', userIcon: User, tableNumber: null },
      { id: 5, action: 'Table 101 updated to cleaning', time: '2 hours ago', user: 'John Waiter', userIcon: User, tableNumber: 101 },
      { id: 6, action: 'Table 103 booked for 6 guests', time: '3 hours ago', user: 'Sarah Hostess', userIcon: User, tableNumber: 103 },
      { id: 7, action: 'Table 108 status changed to available', time: '4 hours ago', user: 'Mike Busboy', userIcon: User, tableNumber: 108 },
    ];
  };

  const fetchRecentActivities = async () => {
    try {
      setActivitiesLoading(true);
      
      let activities = [];
      
      try {
        const tablesResponse = await axios.get(`${API_URL}/restaurants/tables?limit=20`);
        if (tablesResponse.data.success && tablesResponse.data.data && tablesResponse.data.data.length > 0) {
          const sortedTables = [...tablesResponse.data.data].sort((a, b) => 
            new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)
          ).slice(0, 10);
          
          activities = sortedTables.map(table => ({
            id: table._id,
            action: getTableStatusAction(table),
            time: formatActivityTime(table.updatedAt || table.createdAt),
            user: 'System',
            userIcon: User,
            tableNumber: table.number,
            status: table.status
          }));
        }
      } catch (err) {
        console.log('Could not fetch table activities:', err.message);
      }
      
      if (activities.length === 0) {
        activities = getMockActivities();
      }
      
      setRecentActivities(activities);
      
    } catch (error) {
      console.error('Error fetching activities:', error);
      setRecentActivities(getMockActivities());
    } finally {
      setActivitiesLoading(false);
    }
  };
  
  const getTableStatusAction = (table) => {
    const statusActions = {
      available: `Table ${table.number} is now available`,
      occupied: `Table ${table.number} is occupied`,
      booked: `Table ${table.number} is booked`,
      reserved: `Table ${table.number} is reserved`,
      cleaning: `Table ${table.number} is being cleaned`
    };
    return statusActions[table.status] || `Table ${table.number} status updated to ${table.status}`;
  };
  
  const formatActivityTime = (dateString) => {
    if (!dateString) return 'Just now';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString();
  };

  const updateSectionsStats = (allTablesData) => {
    const updatedSections = STATIC_SECTIONS.map(section => {
      const sectionTables = allTablesData.filter(t => t.section === section.id);
      const currentlyReserved = sectionTables.filter(t => t.isCurrentlyBooked).length;
      const currentlyOccupied = sectionTables.filter(t => t.status === 'occupied').length;
      const totalInSection = sectionTables.length;
      const occupiedCount = currentlyOccupied + currentlyReserved;
      
      return {
        ...section,
        tables: totalInSection,
        occupancy: totalInSection > 0 ? Math.round((occupiedCount / totalInSection) * 100) : 0
      };
    });
    setSections(updatedSections);
  };

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (isMobile && selectedTable) {
      setShowMobileDetails(true);
    }
  }, [selectedTable, isMobile]);

  useEffect(() => {
    fetchTables();
  }, [selectedSection, filterStatus, searchQuery]);

  useEffect(() => {
    fetchRecentActivities();
  }, []);

  const showToastMessage = (message, type = 'success') => {
    setToast({ message, type });
    externalShowToast?.(message, type);
    setTimeout(() => setToast(null), 3000);
  };

  const fetchTables = async () => {
    try {
      setLoading(true);
      
      const params = new URLSearchParams();
      if (selectedSection !== 'all') params.append('section', selectedSection);
      if (filterStatus !== 'all') params.append('status', filterStatus);
      if (searchQuery) params.append('search', searchQuery);
      
      const response = await axios.get(`${API_URL}/restaurants/tables?${params.toString()}`);
      
      if (response.data.success) {
        const tablesData = response.data.data;
        setTables(tablesData);
        
        setStats(response.data.stats || {
          total: tablesData.length,
          available: tablesData.filter(t => t.status === 'available' && !t.isCurrentlyBooked).length,
          occupied: tablesData.filter(t => t.status === 'occupied').length,
          reserved: tablesData.filter(t => t.isCurrentlyBooked || t.status === 'reserved' || t.status === 'booked').length,
          cleaning: tablesData.filter(t => t.status === 'cleaning').length
        });
        
        setCurrentTime(response.data.currentTime || '');
        
        const allTablesResponse = await axios.get(`${API_URL}/restaurants/tables`);
        if (allTablesResponse.data.success) {
          updateSectionsStats(allTablesResponse.data.data);
        }
      }
    } catch (error) {
      console.error('Error fetching tables:', error);
      showToastMessage(error.response?.data?.message || 'Error fetching tables', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTable = async (newTable) => {
    try {
      setLoading(true);
      
      if (!newTable.number || !newTable.capacity || !newTable.section || !newTable.shape) {
        showToastMessage('Please fill in all required fields', 'error');
        return;
      }

      const dataToSend = {
        ...newTable,
        capacity: parseInt(newTable.capacity),
        minimumSpend: parseFloat(newTable.minimumSpend) || 0,
        position: newTable.position || { x: 10, y: 20 }
      };

      const response = await axios.post(`${API_URL}/restaurants/tables`, dataToSend);
      
      if (response.data.success) {
        showToastMessage(`Table ${newTable.number} added successfully`, 'success');
        await fetchTables();
        await fetchRecentActivities();
        setShowAddModal(false);
      }
    } catch (error) {
      console.error('Error adding table:', error);
      
      if (error.response) {
        const serverError = error.response.data;
        
        if (serverError.errors) {
          const errorMessages = serverError.errors.map(e => e.message).join(', ');
          showToastMessage(errorMessages, 'error');
        } else if (serverError.message) {
          showToastMessage(serverError.message, 'error');
        } else {
          showToastMessage('Error adding table. Please check the data and try again.', 'error');
        }
      } else if (error.request) {
        showToastMessage('No response from server. Please check your connection.', 'error');
      } else {
        showToastMessage('Error: ' + error.message, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateTable = async (tableId, updatedData) => {
    try {
      setLoading(true);
      
      const response = await axios.put(`${API_URL}/restaurants/tables/${tableId}`, updatedData);
      
      if (response.data.success) {
        showToastMessage(`Table ${updatedData.number} updated successfully`, 'success');
        await fetchTables();
        await fetchRecentActivities();
        setShowEditModal(false);
        setSelectedTable(null);
      }
    } catch (error) {
      console.error('Error updating table:', error);
      
      if (error.response) {
        const serverError = error.response.data;
        
        if (serverError.errors) {
          const errorMessages = serverError.errors.map(e => e.message).join(', ');
          showToastMessage(errorMessages, 'error');
        } else if (serverError.message) {
          showToastMessage(serverError.message, 'error');
        } else {
          showToastMessage('Error updating table. Please check the data and try again.', 'error');
        }
      } else if (error.request) {
        showToastMessage('No response from server. Please check your connection.', 'error');
      } else {
        showToastMessage('Error: ' + error.message, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTable = async (table) => {
    if (!window.confirm(`Are you sure you want to delete Table ${table.number}?`)) {
      return;
    }
    
    try {
      const response = await axios.delete(`${API_URL}/restaurants/tables/${table._id || table.id}`);
      
      if (response.data.success) {
        setSelectedTable(null);
        showToastMessage(`Table ${table.number} deleted successfully`, 'success');
        await fetchTables();
        await fetchRecentActivities();
      }
    } catch (error) {
      console.error('Error deleting table:', error);
      showToastMessage(error.response?.data?.message || 'Error deleting table', 'error');
    }
  };

  const handleEditTable = (table) => {
    setSelectedTable(table);
    setShowEditModal(true);
  };

  const handleUpdateStatus = async (table, newStatus) => {
    try {
      const response = await axios.patch(`${API_URL}/restaurants/tables/${table._id || table.id}/status`, {
        status: newStatus
      });
      
      if (response.data.success) {
        showToastMessage(`Table ${table.number} status updated to ${newStatus}`, 'success');
        await fetchTables();
        await fetchRecentActivities();
      }
    } catch (error) {
      console.error('Error updating status:', error);
      showToastMessage(error.response?.data?.message || 'Error updating status', 'error');
    }
  };

  const handleRefresh = () => {
    showToastMessage('Refreshing data...', 'info');
    fetchTables();
    fetchRecentActivities();
  };

  const filteredTables = tables.filter(table => {
    const matchesSearch = table.number.toString().includes(searchQuery) || 
                         table.section.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSection = selectedSection === 'all' || table.section === selectedSection;
    const matchesStatus = filterStatus === 'all' || table.status === filterStatus;
    return matchesSearch && matchesSection && matchesStatus;
  });

  const tablesBySection = {};
  STATIC_SECTIONS.forEach(section => {
    tablesBySection[section.id] = [];
  });
  
  filteredTables.forEach(table => {
    if (!tablesBySection[table.section]) {
      tablesBySection[table.section] = [];
    }
    tablesBySection[table.section].push(table);
  });

  if (loading) {
    return (
      <div className="flex-1 p-4 xs:p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-10 h-10 xs:w-12 xs:h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3 xs:mb-4"></div>
          <p className="text-sm xs:text-base text-gray-600">Loading tables...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <AddTableModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAdd={handleAddTable}
        sections={sections}
      />

      <EditTableModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedTable(null);
        }}
        onUpdate={handleUpdateTable}
        table={selectedTable}
        sections={sections}
      />

      <div className="flex-1 p-2 xs:p-3 sm:p-4 md:p-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 xs:gap-3 sm:gap-4 mb-4 xs:mb-5 sm:mb-6">
          <StatCard title="Total Tables" value={stats.total} icon={Grid} color="bg-blue-500" />
          <StatCard title="Available" value={stats.available} icon={CheckCircle} color="bg-green-500" />
          <StatCard title="Occupied" value={stats.occupied} icon={Users} color="bg-red-500" />
          <StatCard title="Reserved" value={stats.reserved} icon={Clock} color="bg-purple-500" />
          <StatCard title="Cleaning" value={stats.cleaning || 0} icon={RefreshCw} color="bg-gray-500" />
        </div>

        {currentTime && (
          <div className="mb-3 xs:mb-4 text-right text-xs xs:text-sm text-gray-500">
            Current Time: {currentTime}
          </div>
        )}

        <div className="mb-4 xs:mb-5 sm:mb-6 overflow-x-auto pb-2 -mx-2 xs:-mx-3 px-2 xs:px-3">
          <div className="flex sm:grid sm:grid-cols-3 lg:grid-cols-7 gap-2 xs:gap-3 min-w-max sm:min-w-0">
            <button
              onClick={() => setSelectedSection('all')}
              className={`
                px-3 xs:px-4 py-1.5 xs:py-2 rounded-xl text-xs xs:text-sm font-medium whitespace-nowrap transition-colors flex items-center gap-1 xs:gap-2
                ${selectedSection === 'all' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                }
              `}
            >
              <Grid size={14} className="xs:w-4 xs:h-4" />
              <span className="hidden xs:inline">All</span>
              <span className="xs:hidden">All</span>
            </button>
            {sections.map(section => (
              <button
                key={section.id}
                onClick={() => setSelectedSection(section.id)}
                className={`
                  px-2 xs:px-4 py-1.5 xs:py-2 rounded-xl text-xs xs:text-sm font-medium whitespace-nowrap transition-colors flex items-center gap-1 xs:gap-2
                  ${selectedSection === section.id 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                  }
                `}
              >
                <span className={`text-${section.color}-500 text-xs xs:text-base`}>●</span>
                <span className="hidden xs:inline">{section.name}</span>
                <span className="xs:hidden">{section.name.substring(0, 4)}</span>
                <span className="text-[10px] xs:text-xs ml-0.5 xs:ml-1 opacity-75">({section.tables})</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4 xs:mb-5 sm:mb-6 flex flex-wrap items-center gap-2 xs:gap-3">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-1 xs:gap-2 px-2 xs:px-3 py-1.5 xs:py-2 bg-white border border-gray-200 rounded-xl text-xs xs:text-sm hover:bg-gray-50 transition-colors"
          >
            <Filter size={14} className="xs:w-4 xs:h-4 text-gray-500" />
            <span className="hidden sm:inline">Filters</span>
          </button>
          
          <div className="flex bg-gray-100 p-1 rounded-lg">
            <button 
              onClick={() => setViewMode('grid')}
              className={`px-2 xs:px-3 py-1 xs:py-1.5 rounded-lg text-[11px] xs:text-xs transition-all flex items-center gap-1 ${
                viewMode === 'grid' ? 'bg-white shadow-sm' : ''
              }`}
            >
              <Grid size={12} className="xs:w-3.5 xs:h-3.5" />
              <span className="hidden xs:inline">Grid</span>
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={`px-2 xs:px-3 py-1 xs:py-1.5 rounded-lg text-[11px] xs:text-xs transition-all flex items-center gap-1 ${
                viewMode === 'list' ? 'bg-white shadow-sm' : ''
              }`}
            >
              <TableIcon size={12} className="xs:w-3.5 xs:h-3.5" />
              <span className="hidden xs:inline">List</span>
            </button>
          </div>

          {showFilters && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-2 xs:px-3 py-1.5 xs:py-2 bg-white border border-gray-200 rounded-xl text-xs xs:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="all">All Status</option>
                <option value="available">Available</option>
                <option value="occupied">Occupied</option>
                <option value="booked">Booked</option>
                <option value="reserved">Reserved</option>
                <option value="cleaning">Cleaning</option>
              </select>
            </div>
          )}

          <div className="flex-1 min-w-[120px] xs:min-w-[150px] max-w-xs">
            <div className="relative">
              <Search size={14} className="xs:w-4 xs:h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search tables..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 xs:pl-9 pr-3 xs:pr-4 py-1.5 xs:py-2 bg-white border border-gray-200 rounded-xl text-xs xs:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1 xs:gap-2 px-3 xs:px-4 py-1.5 xs:py-2 bg-blue-600 text-white rounded-xl text-xs xs:text-sm hover:bg-blue-700 transition-colors shadow-sm hover:shadow"
          >
            <Plus size={14} className="xs:w-4 xs:h-4" />
            <span className="hidden xs:inline">Add Table</span>
            <span className="xs:hidden">Add</span>
          </button>

          <button 
            onClick={handleRefresh}
            className="p-1.5 xs:p-2 hover:bg-gray-100 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw size={16} className="xs:w-4.5 xs:h-4.5 text-gray-500" />
          </button>
        </div>

        <div className="flex flex-col xl:flex-row gap-4 xs:gap-5 sm:gap-6">
          <div className={`flex-1 bg-white rounded-xl sm:rounded-2xl border border-gray-200 shadow-sm overflow-hidden transition-all ${
            isMobile && showMobileDetails ? 'hidden' : 'block'
          }`}>
            <div className="p-3 xs:p-4 border-b border-gray-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-gray-800 text-sm xs:text-base">Floor Plan</h3>
                  <span className="text-[10px] xs:text-xs bg-gray-100 text-gray-600 px-1.5 xs:px-2 py-0.5 xs:py-1 rounded-full">
                    {filteredTables.length} tables
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3 xs:p-4 sm:p-5 md:p-6 bg-gradient-to-br from-gray-50 to-gray-100">
              {filteredTables.length > 0 ? (
                <div className="space-y-5 xs:space-y-6 sm:space-y-8">
                  {STATIC_SECTIONS.map(section => {
                    const sectionTables = tablesBySection[section.id] || [];
                    if (sectionTables.length === 0 && selectedSection !== section.id && selectedSection !== 'all') return null;
                    if (sectionTables.length === 0 && selectedSection === 'all') return null;
                    
                    return (
                      <div key={section.id}>
                        <div className="flex items-center gap-2 mb-3 xs:mb-4">
                          <div className={`w-1 h-4 xs:h-5 sm:h-6 bg-${section.color}-500 rounded-full`}></div>
                          <span className={`text-${section.color}-500 text-xs xs:text-sm`}>●</span>
                          <h4 className="font-bold text-gray-800 text-sm xs:text-base">{section.name}</h4>
                          <span className={`text-[10px] xs:text-xs bg-${section.color}-100 text-${section.color}-600 px-1.5 xs:px-2 py-0.5 xs:py-1 rounded-full`}>
                            {sectionTables.length} tables
                          </span>
                          {section.occupancy > 0 && (
                            <span className="text-[10px] xs:text-xs text-gray-500">
                              {section.occupancy}% occupied
                            </span>
                          )}
                        </div>
                        <div className={`
                          grid gap-2 xs:gap-3 sm:gap-4
                          ${viewMode === 'grid' 
                            ? 'grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7' 
                            : 'grid-cols-1'
                          }
                        `}>
                          {sectionTables.map(table => (
                            <TableCard
                              key={table._id || table.id}
                              table={table}
                              isSelected={(selectedTable?._id === table._id || selectedTable?.id === table.id)}
                              onClick={(table) => {
                                setSelectedTable(table);
                                if (isMobile) {
                                  setShowMobileDetails(true);
                                }
                              }}
                              viewMode={viewMode}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 xs:py-12">
                  <div className="w-12 h-12 xs:w-16 xs:h-16 mx-auto bg-gray-100 rounded-2xl flex items-center justify-center mb-3 xs:mb-4">
                    <TableIcon size={20} className="xs:w-6 xs:h-6 text-gray-400" />
                  </div>
                  <p className="text-gray-600 font-medium text-sm xs:text-base">No tables found</p>
                  <p className="text-xs xs:text-sm text-gray-400 mt-1 xs:mt-2">Try adjusting your filters or add a new table</p>
                  <button
                    onClick={() => setShowAddModal(true)}
                    className="mt-3 xs:mt-4 px-3 xs:px-4 py-1.5 xs:py-2 bg-blue-600 text-white rounded-xl text-xs xs:text-sm hover:bg-blue-700 transition-colors inline-flex items-center gap-2"
                  >
                    <Plus size={14} className="xs:w-4 xs:h-4" />
                    Add First Table
                  </button>
                </div>
              )}
            </div>
          </div>

          {!isMobile && (
            <div className="w-full xl:w-96 bg-white rounded-2xl border border-gray-200 shadow-sm p-4 xs:p-5 sm:p-6">
              <TableDetailsPanel 
                table={selectedTable} 
                onClose={() => setSelectedTable(null)}
                onEdit={handleEditTable}
                onDelete={handleDeleteTable}
                onStatusChange={handleUpdateStatus}
                sections={sections}
                onRefresh={handleRefresh}
              />
            </div>
          )}

          {isMobile && showMobileDetails && selectedTable && (
            <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-end sm:hidden">
              <div className="bg-white w-full rounded-t-2xl p-4 animate-in slide-in-from-bottom duration-300 max-h-[85vh] overflow-y-auto">
                <div className="flex justify-center mb-3">
                  <div className="w-10 h-1 bg-gray-300 rounded-full"></div>
                </div>
                <TableDetailsPanel 
                  table={selectedTable} 
                  onClose={() => {
                    setSelectedTable(null);
                    setShowMobileDetails(false);
                  }}
                  onEdit={handleEditTable}
                  onDelete={handleDeleteTable}
                  onStatusChange={handleUpdateStatus}
                  sections={sections}
                  onRefresh={handleRefresh}
                />
              </div>
            </div>
          )}
        </div>

        <div className="hidden md:block mt-5 xs:mt-6 bg-white rounded-xl border border-gray-200 p-3 xs:p-4">
          <div className="flex items-center justify-between mb-3 xs:mb-4">
            <h3 className="font-bold text-gray-800 flex items-center gap-2 text-sm xs:text-base">
              <Clock size={16} className="xs:w-4.5 xs:h-4.5 text-blue-500" />
              Recent Activity
            </h3>
            {activitiesLoading && (
              <div className="w-3 h-3 xs:w-4 xs:h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            )}
            <button 
              onClick={fetchRecentActivities}
              className="text-[10px] xs:text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <RefreshCw size={11} className="xs:w-3 xs:h-3" />
              Refresh
            </button>
          </div>
          
          {activitiesLoading && recentActivities.length === 0 ? (
            <div className="text-center py-6 xs:py-8">
              <div className="w-6 h-6 xs:w-8 xs:h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-xs xs:text-sm text-gray-500">Loading activities...</p>
            </div>
          ) : recentActivities.length > 0 ? (
            <div className="space-y-1 max-h-64 xs:max-h-80 overflow-y-auto">
              {recentActivities.map(activity => (
                <ActivityItem key={activity.id} activity={activity} />
              ))}
            </div>
          ) : (
            <div className="text-center py-6 xs:py-8">
              <div className="w-10 h-10 xs:w-12 xs:h-12 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-2 xs:mb-3">
                <Clock size={16} className="xs:w-5 xs:h-5 text-gray-400" />
              </div>
              <p className="text-xs xs:text-sm text-gray-500">No recent activities</p>
              <p className="text-[10px] xs:text-xs text-gray-400 mt-1">Activities will appear here when you add, edit, or update tables</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default TablesManagement;