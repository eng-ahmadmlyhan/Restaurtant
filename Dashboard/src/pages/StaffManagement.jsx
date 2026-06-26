import React, { useState, useEffect, useCallback } from 'react';
import { 
  Award, UserCheck, Users, AlertCircle, Layers, ChefHat,
  CreditCard, Briefcase, Loader, Search, X,
  Plus, Shield, Star, Clock, Mail, Phone, CalendarDays, Eye, 
  MoreHorizontal, User, CalendarClock, Check, ChevronDown, 
  ChevronUp, Edit, Trash2, Lock, Unlock, Save, MapPin, 
  PiggyBank, Receipt, BadgeCheck, Sunrise, Sunset, Moon,
  UserPlus, Calendar, DollarSign,
  ChevronRight
} from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// ✅ إنشاء apiClient مع interceptor
const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 30000,
});

// ✅ Interceptor لإضافة الـ token تلقائياً
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('restaurant_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ✅ Interceptor للتعامل مع الأخطاء
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('restaurant_token');
      localStorage.removeItem('restaurant_data');
      localStorage.removeItem('restaurant_auth');
      window.location.href = '/restaurant/login';
    }
    return Promise.reject(error);
  }
);

const DEPARTMENTS = [
  { id: 'all', label: 'All Departments', icon: Layers },
  { id: 'kitchen', label: 'Kitchen', icon: ChefHat },
  { id: 'service', label: 'Service', icon: Users },
  { id: 'finance', label: 'Finance', icon: CreditCard },
  { id: 'management', label: 'Management', icon: Briefcase },
  { id: 'bar', label: 'Bar', icon: Users },
  { id: 'cleaning', label: 'Cleaning', icon: Users }
];

const ROLES_LIST = [
  { id: 'chef', label: 'Chef', icon: ChefHat, color: 'orange' },
  { id: 'waiter', label: 'Waiter', icon: Users, color: 'blue' },
  { id: 'cashier', label: 'Cashier', icon: CreditCard, color: 'green' },
  { id: 'manager', label: 'Manager', icon: Award, color: 'purple' },
  { id: 'host', label: 'Host', icon: UserCheck, color: 'pink' },
];

const SHIFTS = [
  { id: 'morning', label: 'Morning (08:00 - 16:00)', icon: Sunrise, value: 'morning', display: '08:00 - 16:00' },
  { id: 'evening', label: 'Evening (16:00 - 00:00)', icon: Sunset, value: 'evening', display: '16:00 - 00:00' },
  { id: 'night', label: 'Night (00:00 - 08:00)', icon: Moon, value: 'night', display: '00:00 - 08:00' },
];

const Toast = ({ message, type = 'success', onClose }) => {
  React.useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const icons = {
    success: <Check size={20} className="text-green-500" />,
    error: <X size={20} className="text-red-500" />,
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

const StatCard = ({ icon: Icon, label, value, trend, color = 'blue' }) => {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600'
  };

  const iconColors = {
    blue: 'text-blue-500',
    yellow: 'text-yellow-500',
    green: 'text-green-500',
    purple: 'text-purple-500'
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-lg transition-all">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${colors[color]}`}>
          <Icon size={24} className={iconColors[color]} />
        </div>
        {trend && (
          <span className={`text-xs font-medium px-2 py-1 rounded-full ${
            trend.includes('+') ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
          }`}>
            {trend}
          </span>
        )}
      </div>
      <div>
        <p className="text-sm text-gray-500 mb-1">{label}</p>
        <p className="text-2xl font-bold text-gray-800">{value}</p>
      </div>
    </div>
  );
};

const DepartmentButton = ({ id, label, icon: Icon, count, selected, onClick }) => (
  <button
    onClick={() => onClick(id)}
    className={`
      flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all
      ${selected 
        ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/20' 
        : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
      }
    `}
  >
    <Icon size={16} />
    {label}
    <span className={`
      px-2 py-0.5 rounded-full text-xs
      ${selected ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'}
    `}>
      {count}
    </span>
  </button>
);

const ViewStaffModal = ({ isOpen, onClose, staff }) => {
  if (!isOpen || !staff) return null;

  const getStatusBadge = (status) => {
    switch(status) {
      case 'active': return 'bg-green-100 text-green-700 border-green-200';
      case 'inactive': return 'bg-gray-100 text-gray-700 border-gray-200';
      case 'on_leave': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'terminated': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getStatusText = (status) => {
    switch(status) {
      case 'active': return 'Active';
      case 'inactive': return 'Inactive';
      case 'on_leave': return 'On Leave';
      case 'terminated': return 'Terminated';
      default: return status;
    }
  };

  const getRoleIcon = (role) => {
    const roleLower = role?.toLowerCase() || '';
    if (roleLower.includes('chef')) return ChefHat;
    if (roleLower.includes('waiter') || roleLower.includes('server')) return Users;
    if (roleLower.includes('cashier')) return CreditCard;
    if (roleLower.includes('manager')) return UserCheck;
    return User;
  };

  const RoleIcon = getRoleIcon(staff.role);

  const formatSalary = (amount) => {
    if (!amount) return 'N/A';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-800">Staff Profile</h2>
              <p className="text-sm text-gray-500 mt-1">View staff member details</p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <X size={20} className="text-gray-500" />
            </button>
          </div>

          <div className="flex items-center gap-4 mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl">
            <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-3xl font-bold">
              {staff.name?.split(' ').map(n => n[0]).join('') || '?'}
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-gray-800">{staff.name}</h3>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white">
                  <RoleIcon size={14} className="text-blue-600" />
                  <span className="text-sm font-medium text-gray-700">{staff.role}</span>
                </div>
                <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusBadge(staff.status)}`}>
                  {getStatusText(staff.status)}
                </span>
              </div>
              <div className="flex items-center gap-1 mt-2 text-yellow-500">
                <Star size={16} fill="currentColor" />
                <span className="font-bold text-gray-800">{staff.rating || '4.5'}</span>
                <span className="text-xs text-gray-400">/5.0</span>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <h4 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <User size={18} className="text-blue-600" />
              Personal Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl">
              <div>
                <p className="text-xs text-gray-400">Employee ID</p>
                <p className="text-sm font-medium text-gray-800">{staff.idNumber || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Email</p>
                <p className="text-sm font-medium text-gray-800">{staff.email || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Phone</p>
                <p className="text-sm font-medium text-gray-800">{staff.phone || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Join Date</p>
                <p className="text-sm font-medium text-gray-800">
                  {staff.joinDate ? new Date(staff.joinDate).toLocaleDateString() : 'N/A'}
                </p>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <h4 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <Briefcase size={18} className="text-green-600" />
              Work Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl">
              <div>
                <p className="text-xs text-gray-400">Department</p>
                <p className="text-sm font-medium text-gray-800 capitalize">{staff.department || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Shift</p>
                <p className="text-sm font-medium text-gray-800 capitalize">{staff.shift || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Shift Timing</p>
                <p className="text-sm font-medium text-gray-800">
                  {staff.shiftTiming ? `${staff.shiftTiming.start} - ${staff.shiftTiming.end}` : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Salary</p>
                <p className="text-sm font-medium text-gray-800">
                  {staff.salary?.amount ? formatSalary(staff.salary.amount) : 'N/A'}
                </p>
              </div>
            </div>
          </div>

          {(staff.emergencyContact?.name || staff.address?.street) && (
            <div className="mb-6">
              <h4 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <MapPin size={18} className="text-purple-600" />
                Contact Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl">
                {staff.emergencyContact?.name && (
                  <>
                    <div>
                      <p className="text-xs text-gray-400">Emergency Contact</p>
                      <p className="text-sm font-medium text-gray-800">{staff.emergencyContact.name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Emergency Phone</p>
                      <p className="text-sm font-medium text-gray-800">{staff.emergencyContact.phone || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Relation</p>
                      <p className="text-sm font-medium text-gray-800">{staff.emergencyContact.relation || 'N/A'}</p>
                    </div>
                  </>
                )}
                {staff.address?.street && (
                  <div>
                    <p className="text-xs text-gray-400">Address</p>
                    <p className="text-sm font-medium text-gray-800">{staff.address.street}</p>
                    <p className="text-xs text-gray-500">{staff.address.city}, {staff.address.country}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const StaffCard = ({ staff, onViewDetails, onEdit, onDelete, onStatusChange }) => {
  const [showActions, setShowActions] = useState(false);
  const [showStatusMenu, setShowStatusMenu] = useState(false);

  const getStatusColor = (status) => {
    switch(status) {
      case 'active': return 'bg-green-500';
      case 'inactive': return 'bg-gray-400';
      case 'on_leave': return 'bg-yellow-500';
      case 'terminated': return 'bg-red-500';
      default: return 'bg-gray-300';
    }
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'active': return 'bg-green-100 text-green-700 border-green-200';
      case 'inactive': return 'bg-gray-100 text-gray-700 border-gray-200';
      case 'on_leave': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'terminated': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getStatusText = (status) => {
    switch(status) {
      case 'active': return 'Active';
      case 'inactive': return 'Inactive';
      case 'on_leave': return 'On Leave';
      case 'terminated': return 'Terminated';
      default: return status;
    }
  };

  const getRoleIcon = (role) => {
    const roleLower = role?.toLowerCase() || '';
    if (roleLower.includes('chef')) return ChefHat;
    if (roleLower.includes('waiter') || roleLower.includes('server')) return Users;
    if (roleLower.includes('cashier')) return CreditCard;
    if (roleLower.includes('manager')) return UserCheck;
    return User;
  };

  const RoleIcon = getRoleIcon(staff.role);

  const handleStatusChange = (newStatus) => {
    onStatusChange?.(staff._id || staff.id, newStatus);
    setShowStatusMenu(false);
  };

  const formatSalary = (amount) => {
    if (!amount) return 'N/A';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  return (
    <div className="group bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-lg transition-all overflow-hidden relative">
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-2xl font-bold border-4 border-gray-50">
              {staff.name?.split(' ').map(n => n[0]).join('') || '?'}
            </div>
            <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${getStatusColor(staff.status)}`} />
          </div>
          <div className="flex gap-1 relative">
            <button 
              onClick={() => onViewDetails?.(staff)} 
              className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" 
              title="View Profile"
            >
              <Eye size={16} />
            </button>
            <button onClick={() => setShowActions(!showActions)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
              <MoreHorizontal size={16} />
            </button>
            
            {showActions && (
              <div className="absolute right-0 top-10 w-48 bg-white rounded-xl border border-gray-200 shadow-lg z-10 py-1">
                <button onClick={() => { onEdit?.(staff); setShowActions(false); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Edit Details</button>
                <button onClick={() => { setShowStatusMenu(!showStatusMenu); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center justify-between">
                  Change Status <span className="text-xs text-gray-400">→</span>
                </button>
                {showStatusMenu && (
                  <div className="pl-4">
                    <button onClick={() => handleStatusChange('active')} className="w-full text-left px-4 py-1.5 text-xs text-green-600 hover:bg-green-50">Active</button>
                    <button onClick={() => handleStatusChange('inactive')} className="w-full text-left px-4 py-1.5 text-xs text-gray-600 hover:bg-gray-50">Inactive</button>
                    <button onClick={() => handleStatusChange('on_leave')} className="w-full text-left px-4 py-1.5 text-xs text-yellow-600 hover:bg-yellow-50">On Leave</button>
                    <button onClick={() => handleStatusChange('terminated')} className="w-full text-left px-4 py-1.5 text-xs text-red-600 hover:bg-red-50">Terminated</button>
                  </div>
                )}
                <div className="border-t border-gray-100 my-1"></div>
                <button onClick={() => { onDelete?.(staff); setShowActions(false); }} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50">Delete</button>
              </div>
            )}
          </div>
        </div>

        <div className="mb-4">
          <h3 className="font-bold text-gray-800 text-lg mb-1">{staff.name}</h3>
          <div className="flex items-center gap-2 mb-2">
            <div className="px-2.5 py-1 rounded-lg text-xs font-medium border flex items-center gap-1 bg-gray-50 text-gray-700 border-gray-200">
              <RoleIcon size={12} /> {staff.role}
            </div>
            <span className="text-xs text-gray-400">{staff.idNumber}</span>
          </div>
          <div className="flex items-center gap-1 text-yellow-500">
            <Star size={14} fill="currentColor" />
            <span className="font-bold text-gray-800 text-sm">{staff.rating || '4.5'}</span>
            <span className="text-xs text-gray-400">/5.0</span>
          </div>
        </div>

        <div className="space-y-2 mb-4">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Clock size={14} className="text-gray-400" />
            <span>{staff.shiftTiming ? `${staff.shiftTiming.start} - ${staff.shiftTiming.end}` : staff.shift || 'Not set'}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Mail size={14} className="text-gray-400" />
            <span className="truncate">{staff.email}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Phone size={14} className="text-gray-400" />
            <span className="truncate">{staff.phone}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <CalendarDays size={14} className="text-gray-400" />
            <span>Joined {new Date(staff.joinDate).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <DollarSign size={14} className="text-gray-400" />
            <span>Salary: {formatSalary(staff.salary?.amount)}</span>
          </div>
        </div>

        <div className="flex gap-2 pt-3 border-t border-gray-100">
          <div className={`px-2 py-1 rounded text-xs font-medium ${getStatusBadge(staff.status)}`}>
            {getStatusText(staff.status)}
          </div>
          <button className="flex-1 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg text-xs font-medium hover:bg-blue-100 transition-colors flex items-center justify-center gap-1">
            <CalendarClock size={12} /> Schedule
          </button>
        </div>
      </div>
    </div>
  );
};

const EditStaffModal = ({ isOpen, onClose, onSave, staff, loading }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', role: '', department: '', shift: '',
    shiftTiming: { start: '08:00', end: '16:00' }, idNumber: '', joinDate: '',
    status: '', emergencyContact: { name: '', phone: '', relation: '' },
    address: { street: '', city: 'Riyadh', state: '', zipCode: '', country: 'Saudi Arabia' },
    salary: { amount: 0, currency: 'USD', paymentMethod: 'bank' },
    bankDetails: { bankName: '', accountNumber: '', iban: '' }
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (staff && isOpen) {
      setFormData({
        name: staff.name || '',
        email: staff.email || '',
        phone: staff.phone || '',
        role: staff.role || 'waiter',
        department: staff.department || 'service',
        shift: staff.shift || 'morning',
        shiftTiming: staff.shiftTiming || { start: '08:00', end: '16:00' },
        idNumber: staff.idNumber || '',
        joinDate: staff.joinDate ? new Date(staff.joinDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        status: staff.status || 'active',
        emergencyContact: staff.emergencyContact || { name: '', phone: '', relation: '' },
        address: staff.address || { street: '', city: 'Riyadh', state: '', zipCode: '', country: 'Saudi Arabia' },
        salary: staff.salary || { amount: 0, currency: 'USD', paymentMethod: 'bank' },
        bankDetails: staff.bankDetails || { bankName: '', accountNumber: '', iban: '' }
      });
      setStep(1);
      setErrors({});
    }
  }, [staff, isOpen]);

  if (!isOpen) return null;

  const handleShiftChange = (shiftId) => {
    let start = '08:00', end = '16:00';
    if (shiftId === 'evening') { start = '16:00'; end = '00:00'; }
    else if (shiftId === 'night') { start = '00:00'; end = '08:00'; }
    setFormData({ ...formData, shift: shiftId, shiftTiming: { start, end } });
  };

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setFormData({ ...formData, [parent]: { ...formData[parent], [child]: value } });
    } else {
      setFormData({ ...formData, [field]: value });
    }
  };

  const validateStep1 = () => {
    const newErrors = {};
    if (!formData.name?.trim()) newErrors.name = 'Name is required';
    if (!formData.email?.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email is invalid';
    if (!formData.phone?.trim()) newErrors.phone = 'Phone is required';
    return newErrors;
  };

  const validateStep2 = () => {
    const newErrors = {};
    if (!formData.idNumber?.trim()) newErrors.idNumber = 'Employee ID is required';
    return newErrors;
  };

  const handleNext = () => {
    if (step === 1) {
      const stepErrors = validateStep1();
      if (Object.keys(stepErrors).length === 0) { setStep(2); setErrors({}); }
      else setErrors(stepErrors);
    } else if (step === 2) {
      const stepErrors = validateStep2();
      if (Object.keys(stepErrors).length === 0) { setStep(3); setErrors({}); }
      else setErrors(stepErrors);
    }
  };

  const handleBack = () => { setStep(step - 1); setErrors({}); };

  const handleSubmit = async () => {
    const roleObj = ROLES_LIST.find(r => r.id === formData.role);
    const staffData = {
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      phone: formData.phone.trim(),
      role: roleObj?.label || formData.role || 'Staff',
      department: formData.department,
      shift: formData.shift,
      shiftTiming: formData.shiftTiming,
      idNumber: formData.idNumber.trim(),
      joinDate: formData.joinDate,
      status: formData.status,
      emergencyContact: formData.emergencyContact,
      address: formData.address,
      salary: { ...formData.salary, amount: parseFloat(formData.salary.amount) || 0, currency: 'USD' },
      bankDetails: formData.bankDetails
    };
    await onSave(staff._id || staff.id, staffData);
  };

  const formatSalaryDisplay = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div><h2 className="text-xl font-bold text-gray-800">Edit Staff Member</h2><p className="text-sm text-gray-500 mt-1">Step {step} of 3</p></div>
            <button onClick={onClose} disabled={loading} className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"><X size={20} className="text-gray-500" /></button>
          </div>

          <div className="flex items-center justify-between mb-8">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center flex-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${step >= s ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400'}`}>
                  {step > s ? <Check size={16} /> : s}
                </div>
                {s < 3 && <div className={`flex-1 h-1 mx-2 rounded ${step > s ? 'bg-blue-600' : 'bg-gray-200'}`} />}
              </div>
            ))}
          </div>

          <form onSubmit={(e) => e.preventDefault()}>
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name <span className="text-red-500">*</span></label>
                  <div className="relative"><User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input type="text" value={formData.name} onChange={(e) => handleInputChange('name', e.target.value)} className={`w-full pl-10 pr-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.name ? 'border-red-500' : 'border-gray-200'}`} placeholder="Enter full name" disabled={loading} />
                  </div>
                  {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email <span className="text-red-500">*</span></label>
                    <div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input type="email" value={formData.email} onChange={(e) => handleInputChange('email', e.target.value)} className={`w-full pl-10 pr-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.email ? 'border-red-500' : 'border-gray-200'}`} placeholder="email@example.com" disabled={loading} />
                    </div>
                    {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone <span className="text-red-500">*</span></label>
                    <div className="relative"><Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input type="tel" value={formData.phone} onChange={(e) => handleInputChange('phone', e.target.value)} className={`w-full pl-10 pr-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.phone ? 'border-red-500' : 'border-gray-200'}`} placeholder="+966 50 123 4567" disabled={loading} />
                    </div>
                    {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                    <div className="relative"><Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <select value={formData.role} onChange={(e) => handleInputChange('role', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 appearance-none" disabled={loading}>
                        {ROLES_LIST.map(role => <option key={role.id} value={role.id}>{role.label}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                    <div className="relative"><Layers className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <select value={formData.department} onChange={(e) => handleInputChange('department', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 appearance-none" disabled={loading}>
                        {DEPARTMENTS.filter(d => d.id !== 'all').map(dept => <option key={dept.id} value={dept.id}>{dept.label}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Shift</label>
                  <div className="grid grid-cols-3 gap-3">
                    {SHIFTS.map(shift => (
                      <button key={shift.id} type="button" onClick={() => handleShiftChange(shift.id)} disabled={loading} className={`flex flex-col items-center gap-1 px-3 py-2.5 border rounded-xl text-sm transition-all ${formData.shift === shift.id ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-gray-200 text-gray-600 hover:bg-gray-50'} ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        <shift.icon size={16} /> <span className="text-xs">{shift.label.split(' ')[0]}</span> <span className="text-[10px]">{shift.display}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Employee ID <span className="text-red-500">*</span></label>
                    <div className="relative"><BadgeCheck className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input type="text" value={formData.idNumber} onChange={(e) => handleInputChange('idNumber', e.target.value)} className={`w-full pl-10 pr-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.idNumber ? 'border-red-500' : 'border-gray-200'}`} placeholder="#1034" disabled={loading} />
                    </div>
                    {errors.idNumber && <p className="text-xs text-red-500 mt-1">{errors.idNumber}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Join Date</label>
                    <div className="relative"><CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input type="date" value={formData.joinDate} onChange={(e) => handleInputChange('joinDate', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" disabled={loading} />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <div className="flex gap-4">
                    {['active', 'inactive', 'on_leave'].map(status => (
                      <label key={status} className="flex items-center gap-2">
                        <input type="radio" value={status} checked={formData.status === status} onChange={(e) => handleInputChange('status', e.target.value)} className="w-4 h-4 text-blue-600" disabled={loading} />
                        <span className="text-sm text-gray-600 capitalize">{status.replace('_', ' ')}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Salary Amount (USD)</label>
                  <div className="relative"><DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input type="number" value={formData.salary.amount} onChange={(e) => handleInputChange('salary.amount', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" placeholder="5000" disabled={loading} />
                  </div>
                  {formData.salary.amount > 0 && (
                    <p className="text-xs text-green-600 mt-1">Preview: {formatSalaryDisplay(formData.salary.amount)}</p>
                  )}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact Name</label>
                  <div className="relative"><User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input type="text" value={formData.emergencyContact.name} onChange={(e) => handleInputChange('emergencyContact.name', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" placeholder="Emergency contact name" disabled={loading} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact Phone</label>
                  <div className="relative"><Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input type="text" value={formData.emergencyContact.phone} onChange={(e) => handleInputChange('emergencyContact.phone', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" placeholder="+966 50 123 4567" disabled={loading} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact Relation</label>
                  <div className="relative"><Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input type="text" value={formData.emergencyContact.relation} onChange={(e) => handleInputChange('emergencyContact.relation', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" placeholder="Spouse, Parent, Sibling" disabled={loading} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Street Address</label>
                  <div className="relative"><MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input type="text" value={formData.address.street} onChange={(e) => handleInputChange('address.street', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" placeholder="Street address" disabled={loading} />
                  </div>
                </div>

                <div className="mt-6 p-4 bg-gray-50 rounded-xl border border-gray-200">
                  <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2"><Eye size={16} /> Preview</h4>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold">
                      {formData.name?.split(' ').map(n => n[0]).join('') || '?'}
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">{formData.name || 'Staff Name'}</p>
                      <p className="text-xs text-gray-500">{ROLES_LIST.find(r => r.id === formData.role)?.label || 'Role'} • {formData.idNumber || 'ID'}</p>
                      {formData.salary.amount > 0 && (
                        <p className="text-xs text-green-600 mt-1">Salary: {formatSalaryDisplay(formData.salary.amount)}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between mt-8 pt-4 border-t border-gray-200">
              {step > 1 ? <button type="button" onClick={handleBack} disabled={loading} className="px-6 py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50">Back</button> : <div></div>}
              {step < 3 ? <button type="button" onClick={handleNext} disabled={loading} className="px-6 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50">Next <ChevronRight size={16} /></button>
                : <button type="button" onClick={handleSubmit} disabled={loading} className="px-6 py-2.5 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors flex items-center gap-2 disabled:opacity-50">
                    {loading ? <><Loader size={16} className="animate-spin" /> Saving...</> : <><Check size={16} /> Save Changes</>}
                  </button>}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const AddStaffModal = ({ isOpen, onClose, onAdd }) => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', role: 'waiter', department: 'service', shift: 'morning',
    shiftTiming: { start: '08:00', end: '16:00' }, idNumber: '', joinDate: new Date().toISOString().split('T')[0],
    status: 'active', emergencyContact: { name: '', phone: '', relation: '' },
    address: { street: '', city: 'Riyadh', state: '', zipCode: '', country: 'Saudi Arabia' },
    salary: { amount: 0, currency: 'USD', paymentMethod: 'bank' },
    bankDetails: { bankName: '', accountNumber: '', iban: '' }
  });
  const [errors, setErrors] = useState({});

  if (!isOpen) return null;

  const handleShiftChange = (shiftId) => {
    let start = '08:00', end = '16:00';
    if (shiftId === 'evening') { start = '16:00'; end = '00:00'; }
    else if (shiftId === 'night') { start = '00:00'; end = '08:00'; }
    setFormData({ ...formData, shift: shiftId, shiftTiming: { start, end } });
  };

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setFormData({ ...formData, [parent]: { ...formData[parent], [child]: value } });
    } else {
      setFormData({ ...formData, [field]: value });
    }
  };

  const validateStep1 = () => {
    const newErrors = {};
    if (!formData.name?.trim()) newErrors.name = 'Name is required';
    if (!formData.email?.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email is invalid';
    if (!formData.phone?.trim()) newErrors.phone = 'Phone is required';
    return newErrors;
  };

  const validateStep2 = () => {
    const newErrors = {};
    if (!formData.idNumber?.trim()) newErrors.idNumber = 'Employee ID is required';
    return newErrors;
  };

  const handleNext = () => {
    if (step === 1) {
      const stepErrors = validateStep1();
      if (Object.keys(stepErrors).length === 0) { setStep(2); setErrors({}); }
      else setErrors(stepErrors);
    } else if (step === 2) {
      const stepErrors = validateStep2();
      if (Object.keys(stepErrors).length === 0) { setStep(3); setErrors({}); }
      else setErrors(stepErrors);
    }
  };

  const handleBack = () => { setStep(step - 1); setErrors({}); };

  const formatSalaryDisplay = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const roleObj = ROLES_LIST.find(r => r.id === formData.role);
      const staffData = {
        name: formData.name.trim(), email: formData.email.trim().toLowerCase(), phone: formData.phone.trim(),
        role: roleObj?.label || 'Staff', department: formData.department, shift: formData.shift,
        shiftTiming: formData.shiftTiming, idNumber: formData.idNumber.trim(), joinDate: formData.joinDate,
        status: formData.status, emergencyContact: formData.emergencyContact, address: formData.address,
        salary: { ...formData.salary, amount: parseFloat(formData.salary.amount) || 0, currency: 'USD' },
        bankDetails: formData.bankDetails
      };
      await onAdd(staffData);
      setFormData({ name: '', email: '', phone: '', role: 'waiter', department: 'service', shift: 'morning', shiftTiming: { start: '08:00', end: '16:00' }, idNumber: '', joinDate: new Date().toISOString().split('T')[0], status: 'active', emergencyContact: { name: '', phone: '', relation: '' }, address: { street: '', city: 'Riyadh', state: '', zipCode: '', country: 'Saudi Arabia' }, salary: { amount: 0, currency: 'USD', paymentMethod: 'bank' }, bankDetails: { bankName: '', accountNumber: '', iban: '' } });
      setStep(1);
      onClose();
    } catch (error) {
      console.error('Error in form submission:', error);
      alert(error.response?.data?.message || 'Error adding staff member');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div><h2 className="text-xl font-bold text-gray-800">Add New Staff Member</h2><p className="text-sm text-gray-500 mt-1">Step {step} of 3</p></div>
            <button onClick={onClose} disabled={loading} className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"><X size={20} className="text-gray-500" /></button>
          </div>

          <div className="flex items-center justify-between mb-8">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center flex-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${step >= s ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400'}`}>
                  {step > s ? <Check size={16} /> : s}
                </div>
                {s < 3 && <div className={`flex-1 h-1 mx-2 rounded ${step > s ? 'bg-blue-600' : 'bg-gray-200'}`} />}
              </div>
            ))}
          </div>

          <form onSubmit={(e) => e.preventDefault()}>
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name <span className="text-red-500">*</span></label>
                  <div className="relative"><User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input type="text" value={formData.name} onChange={(e) => handleInputChange('name', e.target.value)} className={`w-full pl-10 pr-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.name ? 'border-red-500' : 'border-gray-200'}`} placeholder="Enter full name" disabled={loading} />
                  </div>
                  {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email <span className="text-red-500">*</span></label>
                    <div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input type="email" value={formData.email} onChange={(e) => handleInputChange('email', e.target.value)} className={`w-full pl-10 pr-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.email ? 'border-red-500' : 'border-gray-200'}`} placeholder="email@example.com" disabled={loading} />
                    </div>
                    {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone <span className="text-red-500">*</span></label>
                    <div className="relative"><Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input type="tel" value={formData.phone} onChange={(e) => handleInputChange('phone', e.target.value)} className={`w-full pl-10 pr-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.phone ? 'border-red-500' : 'border-gray-200'}`} placeholder="+966 50 123 4567" disabled={loading} />
                    </div>
                    {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                    <div className="relative"><Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <select value={formData.role} onChange={(e) => handleInputChange('role', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 appearance-none" disabled={loading}>
                        {ROLES_LIST.map(role => <option key={role.id} value={role.id}>{role.label}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                    <div className="relative"><Layers className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <select value={formData.department} onChange={(e) => handleInputChange('department', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 appearance-none" disabled={loading}>
                        {DEPARTMENTS.filter(d => d.id !== 'all').map(dept => <option key={dept.id} value={dept.id}>{dept.label}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Shift</label>
                  <div className="grid grid-cols-3 gap-3">
                    {SHIFTS.map(shift => (
                      <button key={shift.id} type="button" onClick={() => handleShiftChange(shift.id)} disabled={loading} className={`flex flex-col items-center gap-1 px-3 py-2.5 border rounded-xl text-sm transition-all ${formData.shift === shift.id ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-gray-200 text-gray-600 hover:bg-gray-50'} ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        <shift.icon size={16} /> <span className="text-xs">{shift.label.split(' ')[0]}</span> <span className="text-[10px]">{shift.display}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Employee ID <span className="text-red-500">*</span></label>
                    <div className="relative"><BadgeCheck className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input type="text" value={formData.idNumber} onChange={(e) => handleInputChange('idNumber', e.target.value)} className={`w-full pl-10 pr-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.idNumber ? 'border-red-500' : 'border-gray-200'}`} placeholder="#1034" disabled={loading} />
                    </div>
                    {errors.idNumber && <p className="text-xs text-red-500 mt-1">{errors.idNumber}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Join Date</label>
                    <div className="relative"><CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input type="date" value={formData.joinDate} onChange={(e) => handleInputChange('joinDate', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" disabled={loading} />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <div className="flex gap-4">
                    {['active', 'inactive', 'on_leave'].map(status => (
                      <label key={status} className="flex items-center gap-2">
                        <input type="radio" value={status} checked={formData.status === status} onChange={(e) => handleInputChange('status', e.target.value)} className="w-4 h-4 text-blue-600" disabled={loading} />
                        <span className="text-sm text-gray-600 capitalize">{status.replace('_', ' ')}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Salary Amount (USD)</label>
                  <div className="relative"><DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input type="number" value={formData.salary.amount} onChange={(e) => handleInputChange('salary.amount', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" placeholder="5000" disabled={loading} />
                  </div>
                  {formData.salary.amount > 0 && (
                    <p className="text-xs text-green-600 mt-1">Preview: {formatSalaryDisplay(formData.salary.amount)}</p>
                  )}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact Name</label>
                  <div className="relative"><User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input type="text" value={formData.emergencyContact.name} onChange={(e) => handleInputChange('emergencyContact.name', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" placeholder="Emergency contact name" disabled={loading} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact Phone</label>
                  <div className="relative"><Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input type="text" value={formData.emergencyContact.phone} onChange={(e) => handleInputChange('emergencyContact.phone', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" placeholder="+966 50 123 4567" disabled={loading} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact Relation</label>
                  <div className="relative"><Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input type="text" value={formData.emergencyContact.relation} onChange={(e) => handleInputChange('emergencyContact.relation', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" placeholder="Spouse, Parent, Sibling" disabled={loading} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Street Address</label>
                  <div className="relative"><MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input type="text" value={formData.address.street} onChange={(e) => handleInputChange('address.street', e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" placeholder="Street address" disabled={loading} />
                  </div>
                </div>

                <div className="mt-6 p-4 bg-gray-50 rounded-xl border border-gray-200">
                  <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2"><Eye size={16} /> Preview</h4>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold">
                      {formData.name?.split(' ').map(n => n[0]).join('') || '?'}
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">{formData.name || 'Staff Name'}</p>
                      <p className="text-xs text-gray-500">{ROLES_LIST.find(r => r.id === formData.role)?.label || 'Role'} • {formData.idNumber || 'ID'}</p>
                      {formData.salary.amount > 0 && (
                        <p className="text-xs text-green-600 mt-1">Salary: {formatSalaryDisplay(formData.salary.amount)}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between mt-8 pt-4 border-t border-gray-200">
              {step > 1 ? <button type="button" onClick={handleBack} disabled={loading} className="px-6 py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50">Back</button> : <div></div>}
              {step < 3 ? <button type="button" onClick={handleNext} disabled={loading} className="px-6 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50">Next <ChevronRight size={16} /></button>
                : <button type="button" onClick={handleSubmit} disabled={loading} className="px-6 py-2.5 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors flex items-center gap-2 disabled:opacity-50">
                    {loading ? <><Loader size={16} className="animate-spin" /> Adding...</> : <><Check size={16} /> Add Staff Member</>}
                  </button>}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const PermissionGroup = ({ title, icon: Icon, permissions = [], isOpen, onToggle, onPermissionChange, role, isEditable = true }) => {
  const [expandedModule, setExpandedModule] = useState(null);

  const getLevelIcon = (level) => {
    switch(level) {
      case 'full': return <Check size={12} className="text-green-600" />;
      case 'limited': return <Eye size={12} className="text-yellow-600" />;
      case 'none': return <X size={12} className="text-gray-400" />;
      default: return null;
    }
  };

  const getLevelColor = (level) => {
    switch(level) {
      case 'full': return 'bg-green-50 text-green-600 border-green-200';
      case 'limited': return 'bg-yellow-50 text-yellow-600 border-yellow-200';
      case 'none': return 'bg-gray-50 text-gray-600 border-gray-200';
      default: return 'bg-gray-50 text-gray-600';
    }
  };

  const getActionIcon = (action) => {
    switch(action) {
      case 'view': return <Eye size={12} />;
      case 'create': return <Plus size={12} />;
      case 'edit': return <Edit size={12} />;
      case 'delete': return <Trash2 size={12} />;
      case 'manage': return <Shield size={12} />;
      default: return null;
    }
  };

  const handlePermissionToggle = (moduleIndex, action) => {
    if (!onPermissionChange || !role) return;

    const updatedPermissions = [...permissions];
    const module = updatedPermissions[moduleIndex];
    
    if (!module.actions) module.actions = [];

    if (module.actions.includes(action)) {
      module.actions = module.actions.filter(a => a !== action);
    } else {
      module.actions.push(action);
    }

    if (module.actions.length === 0) module.level = 'none';
    else if (module.actions.includes('manage') || (module.actions.includes('create') && module.actions.includes('edit') && module.actions.includes('delete'))) module.level = 'full';
    else module.level = 'limited';

    onPermissionChange(role._id, updatedPermissions);
  };

  const handleSetAllPermissions = (moduleIndex, level) => {
    if (!onPermissionChange || !role) return;

    const updatedPermissions = [...permissions];
    const module = updatedPermissions[moduleIndex];
    
    switch(level) {
      case 'full':
        module.actions = ['view', 'create', 'edit', 'delete', 'manage'];
        module.level = 'full';
        break;
      case 'limited':
        module.actions = ['view', 'create', 'edit'];
        module.level = 'limited';
        break;
      case 'none':
        module.actions = [];
        module.level = 'none';
        break;
    }

    onPermissionChange(role._id, updatedPermissions);
  };

  return (
    <div className="border border-gray-200 rounded-xl mb-3 overflow-hidden bg-white">
      <button onClick={onToggle} className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white rounded-lg shadow-sm"><Icon size={18} className="text-gray-600" /></div>
          <div className="text-left">
            <span className="font-medium text-gray-800">{title}</span>
            {role && (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-600 rounded-full">Level {role.level || 1}</span>
                <span className="text-xs text-gray-500">{role.staffCount || 0} staff members</span>
                {role.isDefault && <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">Default</span>}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {role && role.department !== 'all' && <span className="text-xs px-2 py-1 bg-gray-200 text-gray-600 rounded-full">{role.department}</span>}
          {isOpen ? <ChevronUp size={18} className="text-gray-500" /> : <ChevronDown size={18} className="text-gray-500" />}
        </div>
      </button>
      
      {isOpen && (
        <div className="p-4 bg-white">
          {role && (
            <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-100">
              <div className="flex items-start gap-3">
                <Shield size={16} className="text-blue-600 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium text-blue-800 mb-1">{role.name} Permissions</h4>
                  <p className="text-xs text-blue-600">{role.description || `Manage permissions for ${role.name} role`}</p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {permissions.map((perm, idx) => (
              <div key={idx} className="border border-gray-100 rounded-lg overflow-hidden">
                <div className={`flex items-center justify-between p-3 cursor-pointer ${expandedModule === idx ? 'bg-gray-50' : 'hover:bg-gray-50'}`} onClick={() => setExpandedModule(expandedModule === idx ? null : idx)}>
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${perm.level === 'full' ? 'bg-green-500' : perm.level === 'limited' ? 'bg-yellow-500' : 'bg-gray-300'}`} />
                    <span className="text-sm font-medium text-gray-700">{perm.name || perm.module}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 ${getLevelColor(perm.level)}`}>
                      {getLevelIcon(perm.level)} {perm.level}
                    </span>
                    {expandedModule === idx ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
                  </div>
                </div>

                {expandedModule === idx && (
                  <div className="p-3 border-t border-gray-100 bg-gray-50/50">
                    {isEditable && (
                      <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-200">
                        <span className="text-xs text-gray-500">Quick set:</span>
                        <button onClick={() => handleSetAllPermissions(idx, 'full')} className="text-xs px-2 py-1 bg-green-100 text-green-600 rounded hover:bg-green-200">Full Access</button>
                        <button onClick={() => handleSetAllPermissions(idx, 'limited')} className="text-xs px-2 py-1 bg-yellow-100 text-yellow-600 rounded hover:bg-yellow-200">Limited</button>
                        <button onClick={() => handleSetAllPermissions(idx, 'none')} className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200">No Access</button>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-2">
                      {['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage'].map(action => {
                        const availableActions = perm.actions || [];
                        const isActive = availableActions.includes(action);
                        return (
                          <button key={action} onClick={() => isEditable && handlePermissionToggle(idx, action)} disabled={!isEditable} className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-xs transition-all ${isActive ? 'bg-blue-100 text-blue-600 border border-blue-200' : 'bg-white text-gray-400 border border-gray-200 hover:bg-gray-50'} ${!isEditable && 'opacity-50 cursor-not-allowed'}`}>
                            {getActionIcon(action)} <span className="capitalize">{action}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {permissions.length === 0 && (
            <div className="text-center py-8">
              <Lock size={24} className="text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No permissions configured</p>
              {isEditable && <button className="mt-2 text-xs text-blue-600 hover:text-blue-700">Add Permissions</button>}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const RoleModal = ({ isOpen, onClose, onSave, role, mode = 'add' }) => {
  const [loading, setLoading] = useState(false);
  const [modules, setModules] = useState([]);
  const [formData, setFormData] = useState({ name: '', description: '', department: 'all', level: 1, permissions: [] });
  const [errors, setErrors] = useState({});
  const [expandedModules, setExpandedModules] = useState([]);

  useEffect(() => {
    fetchModules();
    if (role && mode === 'edit') {
      setFormData({ name: role.name || '', description: role.description || '', department: role.department || 'all', level: role.level || 1, permissions: role.permissions || [] });
    }
  }, [role, mode]);

  const fetchModules = async () => {
    try {
      const response = await apiClient.get('/restaurants/staff/roles/permissions/structure');
      if (response.data.success) setModules(response.data.data);
    } catch (error) { console.error('Error fetching modules:', error); }
  };

  if (!isOpen) return null;

  const handleInputChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
    if (errors[field]) setErrors({ ...errors, [field]: null });
  };

  const handlePermissionChange = (moduleId, action) => {
    const updatedPermissions = [...formData.permissions];
    let moduleIndex = updatedPermissions.findIndex(p => p.module === moduleId);
    
    if (moduleIndex === -1) {
      updatedPermissions.push({ module: moduleId, actions: [action] });
    } else {
      const module = updatedPermissions[moduleIndex];
      if (module.actions.includes(action)) {
        module.actions = module.actions.filter(a => a !== action);
        if (module.actions.length === 0) updatedPermissions.splice(moduleIndex, 1);
      } else {
        module.actions.push(action);
      }
    }
    setFormData({ ...formData, permissions: updatedPermissions });
  };

  const handleSetAllPermissions = (moduleId, level) => {
    const updatedPermissions = [...formData.permissions];
    let moduleIndex = updatedPermissions.findIndex(p => p.module === moduleId);
    const module = modules.find(m => m.id === moduleId);
    if (!module) return;

    switch(level) {
      case 'full':
        if (moduleIndex === -1) updatedPermissions.push({ module: moduleId, actions: [...module.actions] });
        else updatedPermissions[moduleIndex].actions = [...module.actions];
        break;
      case 'limited':
        if (moduleIndex === -1) updatedPermissions.push({ module: moduleId, actions: ['view', 'create', 'edit'] });
        else updatedPermissions[moduleIndex].actions = ['view', 'create', 'edit'];
        break;
      case 'none':
        if (moduleIndex !== -1) updatedPermissions.splice(moduleIndex, 1);
        break;
    }
    setFormData({ ...formData, permissions: updatedPermissions });
  };

  const toggleModule = (moduleId) => {
    setExpandedModules(prev => prev.includes(moduleId) ? prev.filter(id => id !== moduleId) : [...prev, moduleId]);
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Role name is required';
    if (formData.permissions.length === 0) newErrors.permissions = 'At least one permission is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try { await onSave(formData); onClose(); } 
    catch (error) { console.error('Error saving role:', error); } 
    finally { setLoading(false); }
  };

  const getActionIcon = (action) => {
    switch(action) {
      case 'view': return <Eye size={12} />;
      case 'create': return <Plus size={12} />;
      case 'edit': return <Edit size={12} />;
      case 'delete': return <Trash2 size={12} />;
      case 'manage': return <Shield size={12} />;
      default: return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div><h2 className="text-xl font-bold text-gray-800">{mode === 'add' ? 'Create New Role' : 'Edit Role'}</h2><p className="text-sm text-gray-500 mt-1">Configure role permissions and settings</p></div>
            <button onClick={onClose} disabled={loading} className="p-2 hover:bg-gray-100 rounded-lg transition-colors"><X size={20} className="text-gray-500" /></button>
          </div>

          <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role Name <span className="text-red-500">*</span></label>
                <input type="text" value={formData.name} onChange={(e) => handleInputChange('name', e.target.value)} className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.name ? 'border-red-500' : 'border-gray-200'}`} placeholder="e.g., Senior Chef" disabled={loading} />
                {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                <select value={formData.department} onChange={(e) => handleInputChange('department', e.target.value)} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" disabled={loading}>
                  {DEPARTMENTS.map(dept => <option key={dept.id} value={dept.id}>{dept.label}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea value={formData.description} onChange={(e) => handleInputChange('description', e.target.value)} rows="2" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" placeholder="Describe the role's responsibilities..." disabled={loading} />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role Level (1-10)</label>
              <input type="number" min="1" max="10" value={formData.level} onChange={(e) => handleInputChange('level', parseInt(e.target.value))} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20" disabled={loading} />
              <p className="text-xs text-gray-400 mt-1">Higher level indicates more seniority</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Permissions <span className="text-red-500">*</span></label>
              {errors.permissions && <p className="text-xs text-red-500 mb-2">{errors.permissions}</p>}
              <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                {modules.map(module => {
                  const hasPermission = formData.permissions.some(p => p.module === module.id);
                  const modulePermissions = formData.permissions.find(p => p.module === module.id);
                  const isExpanded = expandedModules.includes(module.id);

                  return (
                    <div key={module.id} className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className={`flex items-center justify-between p-3 cursor-pointer ${hasPermission ? 'bg-blue-50' : 'hover:bg-gray-50'}`} onClick={() => toggleModule(module.id)}>
                        <div className="flex items-center gap-3">
                          <div className={`w-2 h-2 rounded-full ${hasPermission ? 'bg-green-500' : 'bg-gray-300'}`} />
                          <span className="text-sm font-medium text-gray-700">{module.name}</span>
                          {modulePermissions && <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-600 rounded-full">{modulePermissions.actions.length} actions</span>}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex gap-1 mr-2">
                            <button type="button" onClick={(e) => { e.stopPropagation(); handleSetAllPermissions(module.id, 'full'); }} className={`text-xs px-2 py-1 rounded ${hasPermission && modulePermissions?.actions.length === module.actions.length ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Full</button>
                            <button type="button" onClick={(e) => { e.stopPropagation(); handleSetAllPermissions(module.id, 'limited'); }} className={`text-xs px-2 py-1 rounded ${hasPermission && modulePermissions?.actions.length === 3 ? 'bg-yellow-100 text-yellow-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Limited</button>
                            <button type="button" onClick={(e) => { e.stopPropagation(); handleSetAllPermissions(module.id, 'none'); }} className={`text-xs px-2 py-1 rounded ${!hasPermission ? 'bg-gray-300 text-gray-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>None</button>
                          </div>
                          {isExpanded ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="p-3 border-t border-gray-100 bg-gray-50">
                          <p className="text-xs text-gray-500 mb-2">{module.description}</p>
                          <div className="grid grid-cols-4 gap-2">
                            {module.actions.map(action => (
                              <button key={action} type="button" onClick={() => handlePermissionChange(module.id, action)} className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-xs transition-all ${modulePermissions?.actions.includes(action) ? 'bg-blue-100 text-blue-600 border border-blue-200' : 'bg-white text-gray-400 border border-gray-200 hover:bg-gray-100'}`}>
                                {getActionIcon(action)} <span className="capitalize">{action}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t border-gray-200">
              <button type="button" onClick={onClose} disabled={loading} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors">Cancel</button>
              <button type="button" onClick={handleSubmit} disabled={loading} className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                {loading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving...</> : <><Save size={16} /> {mode === 'add' ? 'Create Role' : 'Update Role'}</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// ✅ دالة مساعدة لحفظ البيانات في localStorage
const saveToLocalStorage = (key, data) => {
  try {
    localStorage.setItem(`staff_${key}`, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error('Error saving to localStorage:', error);
    return false;
  }
};

// ✅ دالة مساعدة لاسترجاع البيانات من localStorage
const getFromLocalStorage = (key) => {
  try {
    const data = localStorage.getItem(`staff_${key}`);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error reading from localStorage:', error);
    return null;
  }
};

const StaffManagement = ({ showToast: externalShowToast }) => {
  const navigate = useNavigate();
  
  const [staff, setStaff] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openPermission, setOpenPermission] = useState(null);
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [selectedRole, setSelectedRole] = useState(null);
  const [toast, setToast] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTimeout, setSearchTimeout] = useState(null);
  const [stats, setStats] = useState({ total: 0, onDuty: 0, avgRating: 0 });
  const [departmentCounts, setDepartmentCounts] = useState({});
  const [authChecked, setAuthChecked] = useState(false);
  const [restaurantData, setRestaurantData] = useState(null);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [token, setToken] = useState(localStorage.getItem('restaurant_token'));
  const [editLoading, setEditLoading] = useState(false);

  const showToastMessage = (message, type = 'success') => {
    setToast({ message, type });
    externalShowToast?.(message, type);
    setTimeout(() => setToast(null), 3000);
  };

  const checkAuth = async () => {
    try {
      const storedToken = localStorage.getItem('restaurant_token');
      const storedAuth = localStorage.getItem('restaurant_auth');
      
      console.log('🔐 Checking auth - Token:', storedToken ? 'Present' : 'Missing');
      console.log('🔐 Checking auth - Auth flag:', storedAuth);
      
      if (!storedToken || !storedAuth || storedAuth !== 'true') {
        console.log('❌ Auth failed - redirecting to login');
        showToastMessage('Please login first', 'error');
        setTimeout(() => navigate('/restaurant/login'), 1500);
        return;
      }
      
      setAuthChecked(true);
      console.log('✅ Auth checked successfully');
    } catch (error) {
      console.error('Auth check failed:', error);
      handleAuthError();
    }
  };

  const handleAuthError = () => {
    localStorage.removeItem('restaurant_token');
    localStorage.removeItem('restaurant_data');
    localStorage.removeItem('restaurant_auth');
    setToken(null);
    showToastMessage('Session expired. Please login again.', 'error');
    setTimeout(() => navigate('/restaurant/login'), 1500);
  };

  const updateStats = useCallback((staffData) => {
    const total = staffData.length;
    const onDuty = staffData.filter(s => s.status === 'active').length;
    const totalRating = staffData.reduce((acc, s) => acc + (s.rating || 4.0), 0);
    const avgRating = total > 0 ? (totalRating / total).toFixed(1) : 0;
    
    const newStats = { total, onDuty, avgRating };
    setStats(newStats);
    saveToLocalStorage('stats', newStats);
    
    const deptCounts = {};
    staffData.forEach(s => {
      const dept = s.department || 'other';
      deptCounts[dept] = (deptCounts[dept] || 0) + 1;
    });
    setDepartmentCounts(deptCounts);
    saveToLocalStorage('departmentCounts', deptCounts);
    
    return newStats;
  }, []);

  const fetchStaff = useCallback(async () => {
    if (!authChecked || !restaurantData) {
      console.log('⚠️ Skipping fetchStaff - auth not ready');
      return;
    }

    try {
      console.log('📡 Fetching staff...');
      
      const params = {};
      if (selectedDepartment && selectedDepartment !== 'all') {
        params.department = selectedDepartment;
      }
      if (searchQuery && searchQuery.trim() !== '') {
        params.search = searchQuery.trim();
      }
      
      console.log('📡 Request params:', params);
      
      const response = await apiClient.get('/restaurants/staff', { params });
      
      console.log('📥 Staff API response:', response.data);
      
      if (response.data.success) {
        const staffData = response.data.data || [];
        setStaff(staffData);
        saveToLocalStorage('staff', staffData);
        
        updateStats(staffData);
        setDataLoaded(true);
      }
    } catch (error) {
      console.error('❌ Error fetching staff:', error);
      console.error('Error details:', error.response?.data);
      
      if (error.response?.status === 401) {
        handleAuthError();
      } else {
        showToastMessage(error.response?.data?.message || 'Error fetching staff', 'error');
      }
    }
  }, [selectedDepartment, searchQuery, authChecked, restaurantData, updateStats]);

  const fetchRoles = async () => {
    try {
      const response = await apiClient.get('/restaurants/staff/roles');
      if (response.data.success) {
        const rolesData = response.data.data || [];
        setRoles(rolesData);
        saveToLocalStorage('roles', rolesData);
      }
    } catch (error) {
      console.error('Error fetching roles:', error);
      if (error.response?.status === 401) handleAuthError();
    }
  };

  // ✅ تحميل البيانات من localStorage عند بدء التشغيل
  useEffect(() => {
    const cachedStaff = getFromLocalStorage('staff');
    const cachedRoles = getFromLocalStorage('roles');
    const cachedStats = getFromLocalStorage('stats');
    const cachedDepartmentCounts = getFromLocalStorage('departmentCounts');

    if (cachedStaff) {
      setStaff(cachedStaff);
      if (cachedStats) setStats(cachedStats);
      if (cachedDepartmentCounts) setDepartmentCounts(cachedDepartmentCounts);
      if (cachedStaff.length > 0) setDataLoaded(true);
    }
    if (cachedRoles) setRoles(cachedRoles);
  }, []);

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    const storedRestaurant = localStorage.getItem('restaurant_data');
    if (storedRestaurant) {
      try { 
        setRestaurantData(JSON.parse(storedRestaurant)); 
        console.log('📦 Restaurant data loaded');
      } catch (e) { 
        console.error('Error parsing restaurant data:', e);
      }
    }
  }, []);

  useEffect(() => {
    if (authChecked && restaurantData) {
      console.log('🔄 Auth ready, loading staff data...');
      setLoading(true);
      Promise.all([fetchStaff(), fetchRoles()])
        .then(() => {
          console.log('✅ Staff data loaded');
          setLoading(false);
        })
        .catch(error => {
          console.error('Error loading data:', error);
          setLoading(false);
        });
    }
  }, [authChecked, restaurantData, fetchStaff]);

  useEffect(() => {
    if (searchTimeout) clearTimeout(searchTimeout);
    const timeout = setTimeout(() => {
      if (authChecked && restaurantData) {
        fetchStaff();
      }
    }, 500);
    setSearchTimeout(timeout);
    return () => clearTimeout(searchTimeout);
  }, [searchQuery, authChecked, restaurantData, fetchStaff]);

  useEffect(() => {
    if (authChecked && restaurantData) {
      fetchStaff();
    }
  }, [selectedDepartment, authChecked, restaurantData, fetchStaff]);

  const handleAddStaff = async (newStaff) => {
    try {
      if (!restaurantData) { showToastMessage('Restaurant data not found', 'error'); return; }
      const response = await apiClient.post('/restaurants/staff', newStaff);
      if (response.data.success) {
        const updatedStaff = [...staff, response.data.data];
        setStaff(updatedStaff);
        saveToLocalStorage('staff', updatedStaff);
        updateStats(updatedStaff);
        
        setShowAddModal(false);
        showToastMessage(`Staff member ${newStaff.name} added successfully`, 'success');
        fetchRoles();
      }
    } catch (error) {
      console.error('Error adding staff:', error);
      if (error.response?.status === 401) handleAuthError();
      else showToastMessage(error.response?.data?.message || 'Error adding staff', 'error');
    }
  };

  const handleEditStaff = (staffToEdit) => {
    setSelectedStaff(staffToEdit);
    setShowEditModal(true);
  };

  const handleViewStaff = (staffToView) => {
    setSelectedStaff(staffToView);
    setShowViewModal(true);
  };

  const handleSaveEdit = async (staffId, updatedData) => {
    setEditLoading(true);
    try {
      const response = await apiClient.put(`/restaurants/staff/${staffId}`, updatedData);
      if (response.data.success) {
        const updatedStaff = staff.map(s => (s._id === staffId || s.id === staffId) ? response.data.data : s);
        setStaff(updatedStaff);
        saveToLocalStorage('staff', updatedStaff);
        updateStats(updatedStaff);
        
        setShowEditModal(false);
        setSelectedStaff(null);
        showToastMessage(`Staff member ${updatedData.name} updated successfully`, 'success');
        fetchRoles();
      }
    } catch (error) {
      console.error('Error updating staff:', error);
      if (error.response?.status === 401) handleAuthError();
      else showToastMessage(error.response?.data?.message || 'Error updating staff', 'error');
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteStaff = async (staffToDelete) => {
    if (!window.confirm(`Are you sure you want to delete ${staffToDelete.name}?`)) return;
    try {
      const staffId = staffToDelete._id || staffToDelete.id;
      if (!staffId) { showToastMessage('Invalid data', 'error'); return; }
      const response = await apiClient.delete(`/restaurants/staff/${staffId}`);
      if (response.data.success) {
        const updatedStaff = staff.filter(s => (s._id || s.id) !== staffId);
        setStaff(updatedStaff);
        saveToLocalStorage('staff', updatedStaff);
        updateStats(updatedStaff);
        
        showToastMessage(`${staffToDelete.name} removed from staff`, 'success');
        fetchRoles();
      }
    } catch (error) {
      console.error('Error deleting staff:', error);
      if (error.response?.status === 401) handleAuthError();
      else showToastMessage(error.response?.data?.message || 'Error deleting staff', 'error');
    }
  };

  const handleUpdateStatus = async (staffId, status) => {
    try {
      const response = await apiClient.patch(`/restaurants/staff/${staffId}/status`, { status });
      if (response.data.success) {
        const updatedStaff = staff.map(s => 
          (s._id === staffId || s.id === staffId) ? { ...s, status } : s
        );
        setStaff(updatedStaff);
        saveToLocalStorage('staff', updatedStaff);
        updateStats(updatedStaff);
        
        showToastMessage(`Status updated to ${status}`, 'success');
      }
    } catch (error) {
      console.error('Error updating status:', error);
      if (error.response?.status === 401) handleAuthError();
      else showToastMessage(error.response?.data?.message || 'Error updating status', 'error');
    }
  };

  const handleAddRole = async (roleData) => {
    try {
      const response = await apiClient.post('/restaurants/staff/roles', roleData);
      if (response.data.success) {
        const updatedRoles = [...roles, response.data.data];
        setRoles(updatedRoles);
        saveToLocalStorage('roles', updatedRoles);
        showToastMessage('Role created successfully', 'success');
      }
    } catch (error) {
      console.error('Error creating role:', error);
      showToastMessage(error.response?.data?.message || 'Error creating role', 'error');
    }
  };

  const handleUpdateRole = async (roleData) => {
    try {
      const response = await apiClient.put(`/restaurants/staff/roles/${selectedRole._id}`, roleData);
      if (response.data.success) {
        const updatedRoles = roles.map(r => r._id === selectedRole._id ? response.data.data : r);
        setRoles(updatedRoles);
        saveToLocalStorage('roles', updatedRoles);
        showToastMessage('Role updated successfully', 'success');
      }
    } catch (error) {
      console.error('Error updating role:', error);
      showToastMessage(error.response?.data?.message || 'Error updating role', 'error');
    }
  };

  const handlePermissionChange = async (roleId, permissions) => {
    try {
      const response = await apiClient.patch(`/restaurants/staff/roles/${roleId}/permissions`, { permissions });
      if (response.data.success) {
        const updatedRoles = roles.map(r => r._id === roleId ? { ...r, permissions } : r);
        setRoles(updatedRoles);
        saveToLocalStorage('roles', updatedRoles);
        showToastMessage('Permissions updated successfully', 'success');
      }
    } catch (error) {
      console.error('Error updating permissions:', error);
      showToastMessage(error.response?.data?.message || 'Error updating permissions', 'error');
    }
  };

  const getDepartmentCount = (deptId) => {
    if (deptId === 'all') return staff.length;
    return departmentCounts[deptId] || 0;
  };

  const clearSearch = () => setSearchQuery('');

  if (!authChecked) {
    return (
      <div className="flex-1 p-6 flex items-center justify-center">
        <div className="text-center"><Loader size={48} className="animate-spin text-blue-600 mx-auto mb-4" /><p className="text-gray-600">Checking authentication...</p></div>
      </div>
    );
  }

  if (!restaurantData && !loading) {
    return (
      <div className="flex-1 p-6 flex items-center justify-center">
        <div className="text-center"><Loader size={48} className="animate-spin text-blue-600 mx-auto mb-4" /><p className="text-gray-600">Loading restaurant data...</p></div>
      </div>
    );
  }

  if (loading && !dataLoaded) {
    return (
      <div className="flex-1 p-6 flex items-center justify-center">
        <div className="text-center"><Loader size={48} className="animate-spin text-blue-600 mx-auto mb-4" /><p className="text-gray-600">Loading staff data...</p></div>
      </div>
    );
  }

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <AddStaffModal isOpen={showAddModal} onClose={() => setShowAddModal(false)} onAdd={handleAddStaff} />
      <EditStaffModal 
        isOpen={showEditModal} 
        onClose={() => { setShowEditModal(false); setSelectedStaff(null); }} 
        onSave={handleSaveEdit} 
        staff={selectedStaff}
        loading={editLoading}
      />
      <ViewStaffModal 
        isOpen={showViewModal} 
        onClose={() => { setShowViewModal(false); setSelectedStaff(null); }} 
        staff={selectedStaff}
      />
      <RoleModal isOpen={showRoleModal} onClose={() => { setShowRoleModal(false); setSelectedRole(null); }} onSave={selectedRole ? handleUpdateRole : handleAddRole} role={selectedRole} mode={selectedRole ? 'edit' : 'add'} />

      <div className="flex-1 p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Staff Management</h1>
            <p className="text-sm text-gray-500 mt-1">{restaurantData?.name || 'Restaurant'} • {staff.length} staff members</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setSelectedRole(null); setShowRoleModal(true); }} className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2">
              <Shield size={18} /> Add Role
            </button>
            <button onClick={() => setShowAddModal(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2">
              <Plus size={18} /> Add Staff
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <StatCard icon={Award} label="Average Performance" value={`${stats.avgRating || 0} / 5.0`} trend={stats.avgRating > 0 ? `+${stats.avgRating}` : '0'} color="yellow" />
          <StatCard icon={UserCheck} label="On Duty Now" value={`${stats.onDuty || 0} staff`} trend={stats.onDuty > 0 ? `+${stats.onDuty}` : '0'} color="blue" />
          <StatCard icon={Users} label="Total Team" value={`${stats.total || 0} staff`} trend={stats.total > 0 ? `+${stats.total}` : '0'} color="green" />
        </div>

        <div className="flex flex-wrap justify-between items-center gap-4">
          <div className="flex-1 max-w-md relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Search staff by name, role, email, ID..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-10 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none" />
            {searchQuery && <button onClick={clearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X size={16} /></button>}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {DEPARTMENTS.map((dept) => (
            <DepartmentButton key={dept.id} id={dept.id} label={dept.label} icon={dept.icon} count={getDepartmentCount(dept.id)} selected={selectedDepartment === dept.id} onClick={(id) => { setSelectedDepartment(id); showToastMessage(`Filtering by ${dept.label}`, 'info'); }} />
          ))}
        </div>

        {staff.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {staff.map(staffMember => (
              <StaffCard 
                key={staffMember._id || staffMember.id} 
                staff={staffMember} 
                onViewDetails={handleViewStaff} 
                onEdit={handleEditStaff} 
                onDelete={handleDeleteStaff} 
                onStatusChange={handleUpdateStatus} 
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4"><Users size={32} className="text-gray-400" /></div>
            <h3 className="text-lg font-medium text-gray-800 mb-2">No staff found</h3>
            <p className="text-sm text-gray-500">Try adjusting your search or filter</p>
            {searchQuery && (
              <button onClick={clearSearch} className="mt-3 text-blue-600 hover:text-blue-700 text-sm">Clear search</button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <div><h3 className="text-lg font-bold text-gray-800">Role Permissions</h3><p className="text-sm text-gray-500 mt-1">Manage access control for each role</p></div>
              <button onClick={() => { setSelectedRole(null); setShowRoleModal(true); }} className="px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-sm font-medium hover:bg-blue-100 transition-colors flex items-center gap-1"><Plus size={16} /> Add Role</button>
            </div>

            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
              {roles.length > 0 ? (
                roles.map(role => {
                  const permissions = role.permissions?.map(p => ({ name: p.module, level: p.actions?.length > 4 ? 'full' : p.actions?.length > 0 ? 'limited' : 'none', actions: p.actions || [] })) || [];
                  let Icon = Users;
                  if (role.department === 'kitchen') Icon = ChefHat;
                  else if (role.department === 'finance') Icon = CreditCard;
                  else if (role.department === 'management') Icon = Briefcase;
                  return (
                    <PermissionGroup key={role._id} title={role.name} icon={Icon} isOpen={openPermission === role._id} onToggle={() => setOpenPermission(openPermission === role._id ? null : role._id)} permissions={permissions} role={role} onPermissionChange={handlePermissionChange} isEditable={!role.isDefault} />
                  );
                })
              ) : (
                <div className="text-center py-8"><Shield size={32} className="text-gray-300 mx-auto mb-2" /><p className="text-sm text-gray-500">No roles found</p><button onClick={() => setShowRoleModal(true)} className="mt-2 text-xs text-blue-600 hover:text-blue-700">Create your first role</button></div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl p-6 text-white">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm"><AlertCircle size={24} /></div>
                <div>
                  <h4 className="font-bold text-lg mb-1">Performance Alert</h4>
                  <p className="text-sm text-white/90 leading-relaxed">{staff.filter(s => (s.rating || 0) < 4.0).length} staff members have ratings below 4.0. Schedule review sessions to discuss improvements.</p>
                  <button onClick={() => showToastMessage('View performance details', 'info')} className="mt-4 px-4 py-2 bg-white text-yellow-600 rounded-xl text-sm font-medium hover:bg-gray-100 transition-colors">View Details</button>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Shield size={18} className="text-purple-500" /> Roles Summary</h4>
              <div className="space-y-3">
                {roles.slice(0, 5).map(role => (
                  <div key={role._id} className="flex items-center justify-between">
                    <div className="flex items-center gap-2"><div className={`w-2 h-2 rounded-full ${role.level > 7 ? 'bg-purple-500' : role.level > 4 ? 'bg-blue-500' : 'bg-green-500'}`} /><span className="text-sm text-gray-600">{role.name}</span></div>
                    <span className="text-xs px-2 py-1 bg-gray-100 rounded-full">{role.staffCount || 0} staff</span>
                  </div>
                ))}
                {roles.length > 5 && <p className="text-xs text-gray-400 text-center pt-2">+{roles.length - 5} more roles</p>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default StaffManagement;