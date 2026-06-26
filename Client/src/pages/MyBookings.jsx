import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Calendar, Clock, Users, MapPin, Star, X,
  RefreshCw, MessageCircle, MoreVertical, ChevronLeft,
  AlertCircle, Check, Utensils, Filter,
  CreditCard, Wallet, Landmark, Receipt,
  Edit, AlertTriangle, Info, Calendar as CalendarIcon,
  Clock as ClockIcon, Users as UsersIcon, Coffee,
  Save, Trash2, Plus, Minus, DollarSign, Eye,
  FileText, Printer, Download, ChevronRight, Copy,
  CheckCircle, Clock as ClockIcon2, Shield, Lock,
  Phone, Mail, MapPin as MapPinIcon, Building2,
  UtensilsCrossed, ShoppingBag, Ticket, Percent,
  TrendingUp, CalendarDays, CreditCard as CardIcon,
  Banknote, QrCode, History, BadgeCheck,
  TableIcon,
  UserIcon
} from 'lucide-react';
import axios from 'axios';
import Layout from '../components/layout/Layout';
import Button from '../components/common/Button';
import Toast from '../components/common/Toast';
import Modal from '../components/common/Modal';
import Badge from '../components/common/Badge';
import { useAuth } from '../hooks/useAuth';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const formatCurrency = (amount) => {
  if (amount === undefined || amount === null) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
};

const formatTime = (timeString) => {
  if (!timeString) return '';
  return timeString;
};

const formatDateTime = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const ImageWithFallback = ({ src, alt, className, fallbackSrc, ...props }) => {
  const [imgSrc, setImgSrc] = useState(null);
  const [error, setError] = useState(false);
  
  const defaultImage = 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=80';
  
  useEffect(() => {
    if (!src) {
      setImgSrc(defaultImage);
      return;
    }
    
    if (src.startsWith('http') || src.startsWith('data:')) {
      setImgSrc(src);
    } else if (src.startsWith('/uploads')) {
      setImgSrc(`${API_BASE_URL}${src}`);
    } else {
      console.warn('Unknown image path:', src);
      setImgSrc(defaultImage);
    }
    
    setError(false);
  }, [src]);

  const handleError = () => {
    if (!error) {
      console.log(`Failed to load image: ${imgSrc}`);
      setImgSrc(defaultImage);
      setError(true);
    }
  };

  if (!imgSrc) {
    return <div className={`bg-gray-200 dark:bg-gray-700 animate-pulse ${className}`}></div>;
  }

  return (
    <img
      src={imgSrc}
      alt={alt || 'Restaurant image'}
      className={className}
      onError={handleError}
      loading="lazy"
      {...props}
    />
  );
};

const BookingDetailsModal = ({ isOpen, onClose, booking }) => {
  const [copied, setCopied] = useState(false);

  if (!booking) return null;

  const handleCopyBookingNumber = () => {
    navigator.clipboard.writeText(booking.bookingNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getStatusBadge = (status) => {
    const statuses = {
      confirmed: { color: 'green', icon: CheckCircle, text: 'Confirmed' },
      pending: { color: 'yellow', icon: ClockIcon2, text: 'Pending' },
      cancelled: { color: 'red', icon: X, text: 'Cancelled' },
      completed: { color: 'gray', icon: CheckCircle, text: 'Completed' },
      'no-show': { color: 'orange', icon: AlertCircle, text: 'No Show' },
      prepaid: { color: 'blue', icon: Shield, text: 'Prepaid' }
    };
    const s = statuses[status] || statuses.pending;
    const Icon = s.icon;
    return (
      <Badge color={s.color} className="flex items-center gap-1">
        <Icon size={12} />
        {s.text}
      </Badge>
    );
  };

  const getPaymentStatusBadge = (status) => {
    const statuses = {
      paid: { color: 'green', icon: CheckCircle, text: 'Paid' },
      prepaid: { color: 'blue', icon: Shield, text: 'Prepaid' },
      pending: { color: 'yellow', icon: ClockIcon2, text: 'Pending' },
      pending_verification: { color: 'orange', icon: AlertCircle, text: 'Awaiting Verification' },
      failed: { color: 'red', icon: X, text: 'Failed' },
      refunded: { color: 'purple', icon: RefreshCw, text: 'Refunded' }
    };
    const s = statuses[status] || statuses.pending;
    const Icon = s.icon;
    return (
      <Badge color={s.color} className="flex items-center gap-1">
        <Icon size={12} />
        {s.text}
      </Badge>
    );
  };

  const getPaymentIcon = (method) => {
    switch(method) {
      case 'cash': return Wallet;
      case 'card': return CreditCard;
      case 'manual': return Landmark;
      case 'bank_transfer': return Building2;
      default: return CreditCard;
    }
  };

  const PaymentIcon = getPaymentIcon(booking.paymentMethod);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Booking Details" size="lg">
      <div className="space-y-5 max-h-[80vh] overflow-y-auto px-1">
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-bold text-xl text-gray-900">{booking.title}</h3>
                {getStatusBadge(booking.status)}
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <span>Booking #{booking.bookingNumber}</span>
                <button
                  onClick={handleCopyBookingNumber}
                  className="p-1 hover:bg-blue-100 rounded transition-colors"
                  title="Copy booking number"
                >
                  {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} className="text-gray-400" />}
                </button>
              </div>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                icon={Printer}
                onClick={() => window.print()}
                className="text-xs"
              >
                Print
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                icon={Download}
                className="text-xs"
              >
                Save PDF
              </Button>
            </div>
          </div>
        </div>

        <div className="border rounded-xl overflow-hidden">
          <div className="bg-gray-50 px-4 py-3 border-b">
            <h4 className="font-semibold text-gray-800 flex items-center gap-2">
              <CalendarDays size={16} className="text-blue-500" />
              Reservation Details
            </h4>
          </div>
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Calendar size={16} className="text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Date</p>
                <p className="font-medium text-gray-800">{booking.date}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Clock size={16} className="text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Time</p>
                <p className="font-medium text-gray-800">{booking.time}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users size={16} className="text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Guests</p>
                <p className="font-medium text-gray-800">{booking.people} {booking.people === 1 ? 'Guest' : 'Guests'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <TableIcon size={16} className="text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Table</p>
                <p className="font-medium text-gray-800 capitalize">
                  {booking.tableNumber ? `Table ${booking.tableNumber}` : (booking.tableType || 'Regular')}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="border rounded-xl overflow-hidden">
          <div className="bg-gray-50 px-4 py-3 border-b">
            <h4 className="font-semibold text-gray-800 flex items-center gap-2">
              <DollarSign size={16} className="text-green-500" />
              Payment Information
            </h4>
          </div>
          <div className="p-4 space-y-3">
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-gray-600">Payment Method</span>
              <span className="font-medium capitalize flex items-center gap-2">
                <PaymentIcon size={14} className="text-gray-500" />
                {booking.paymentMethod}
              </span>
            </div>
            <div className="flex justify-between items-center py-2 border-b">
              <span className="text-gray-600">Payment Status</span>
              {getPaymentStatusBadge(booking.paymentStatus)}
            </div>
            
            {booking.foodTotal > 0 && (
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-gray-600">Food Subtotal</span>
                <span className="font-medium">{formatCurrency(booking.foodTotal)}</span>
              </div>
            )}
            
            {booking.taxAmount > 0 && (
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-gray-600">Tax (15%)</span>
                <span className="font-medium">{formatCurrency(booking.taxAmount)}</span>
              </div>
            )}
            
            {booking.serviceCharge > 0 && (
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-gray-600">Service Charge (5%)</span>
                <span className="font-medium">{formatCurrency(booking.serviceCharge)}</span>
              </div>
            )}
            
            {booking.depositAmount > 0 && (
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-gray-600">Deposit / Prepayment</span>
                <span className="font-medium text-blue-600">{formatCurrency(booking.depositAmount)}</span>
              </div>
            )}
            
            {booking.totalAmount > 0 && (
              <div className="flex justify-between items-center py-3 bg-gray-50 -mx-4 px-4 rounded-lg">
                <span className="font-bold text-gray-800">Total Amount</span>
                <span className="font-bold text-green-600 text-lg">{formatCurrency(booking.totalAmount)}</span>
              </div>
            )}
            
            {booking.remainingBalance > 0 && (
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-600">Remaining to Pay</span>
                <span className="font-medium text-orange-600">{formatCurrency(booking.remainingBalance)}</span>
              </div>
            )}
          </div>
        </div>

        {booking.paymentMethod === 'manual' && booking.manualPayment && (
          <div className="border rounded-xl overflow-hidden">
            <div className="bg-gray-50 px-4 py-3 border-b">
              <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                <Landmark size={16} className="text-purple-500" />
                Bank Transfer Details
              </h4>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">Bank Name</span>
                <span className="font-medium">{booking.manualPayment.bankName || '-'}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">Account Number</span>
                <span className="font-medium">****{booking.manualPayment.accountNumber}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">Transfer Date</span>
                <span className="font-medium">{booking.manualPayment.transferDate || '-'}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">Receipt Number</span>
                <span className="font-medium">{booking.manualPayment.receiptNumber || '-'}</span>
              </div>
              {booking.manualPayment.notes && (
                <div className="py-2">
                  <span className="text-gray-600">Notes</span>
                  <p className="text-sm text-gray-500 mt-1">{booking.manualPayment.notes}</p>
                </div>
              )}
              {booking.manualPayment.verifiedAt && (
                <div className="flex justify-between py-2">
                  <span className="text-gray-600">Verified At</span>
                  <span className="font-medium text-green-600">{formatDateTime(booking.manualPayment.verifiedAt)}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {booking.preOrders && booking.preOrders.length > 0 && (
          <div className="border rounded-xl overflow-hidden">
            <div className="bg-gray-50 px-4 py-3 border-b">
              <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                <UtensilsCrossed size={16} className="text-orange-500" />
                Pre-Order Items
              </h4>
            </div>
            <div className="p-4 space-y-3">
              {booking.preOrders.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center py-2 border-b last:border-0">
                  <div>
                    <p className="font-medium text-gray-800">{item.name}</p>
                    <p className="text-xs text-gray-500">Quantity: {item.quantity}</p>
                  </div>
                  <span className="font-medium">{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
              <div className="flex justify-between pt-2 border-t">
                <span className="font-semibold">Pre-order Total</span>
                <span className="font-bold text-blue-600">{formatCurrency(booking.preOrderTotal || 0)}</span>
              </div>
            </div>
          </div>
        )}

        {booking.specialRequests && (
          <div className="border rounded-xl overflow-hidden">
            <div className="bg-gray-50 px-4 py-3 border-b">
              <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                <MessageCircle size={16} className="text-yellow-500" />
                Special Requests
              </h4>
            </div>
            <div className="p-4">
              <p className="text-gray-600 text-sm">{booking.specialRequests}</p>
            </div>
          </div>
        )}

        {booking.customerInfo && (
          <div className="border rounded-xl overflow-hidden">
            <div className="bg-gray-50 px-4 py-3 border-b">
              <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                <UserIcon size={16} className="text-gray-500" />
                Customer Information
              </h4>
            </div>
            <div className="p-4 space-y-3">
              {booking.customerInfo.name && (
                <div className="flex items-center gap-3">
                  <UserIcon size={14} className="text-gray-400" />
                  <span className="text-gray-700">{booking.customerInfo.name}</span>
                </div>
              )}
              {booking.customerInfo.email && (
                <div className="flex items-center gap-3">
                  <Mail size={14} className="text-gray-400" />
                  <span className="text-gray-700">{booking.customerInfo.email}</span>
                </div>
              )}
              {booking.customerInfo.phone && (
                <div className="flex items-center gap-3">
                  <Phone size={14} className="text-gray-400" />
                  <span className="text-gray-700">{booking.customerInfo.phone}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {booking.statusHistory && booking.statusHistory.length > 0 && (
          <div className="border rounded-xl overflow-hidden">
            <div className="bg-gray-50 px-4 py-3 border-b">
              <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                <History size={16} className="text-gray-500" />
                Status History
              </h4>
            </div>
            <div className="p-4 space-y-3 max-h-48 overflow-y-auto">
              {booking.statusHistory.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center text-sm border-b last:border-0 py-2">
                  <span className="capitalize text-gray-600">{item.status}</span>
                  <span className="text-gray-400 text-xs">{formatDateTime(item.changedAt)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};

const EditBookingModal = ({ isOpen, onClose, booking, onSave }) => {
  const [formData, setFormData] = useState({
    date: '',
    time: '',
    guests: 2,
    specialRequests: '',
    occasion: 'none'
  });
  const [loading, setLoading] = useState(false);
  const [availableTables, setAvailableTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (booking) {
      setFormData({
        date: booking.originalDate ? new Date(booking.originalDate).toISOString().split('T')[0] : '',
        time: booking.originalTime || '',
        guests: booking.originalGuests || 2,
        specialRequests: booking.specialRequests || '',
        occasion: booking.occasion || 'none'
      });
    }
  }, [booking]);

  useEffect(() => {
    if (formData.date && formData.time && formData.guests) {
      checkAvailability();
    }
  }, [formData.date, formData.time, formData.guests]);

  const checkAvailability = async () => {
    if (!booking?.restaurantId) return;

    setCheckingAvailability(true);
    try {
      const response = await axios.get(
        `${API_URL}/bookings/available-tables/${booking.restaurantId}`,
        {
          params: {
            date: formData.date,
            time: formData.time,
            guests: formData.guests
          }
        }
      );
      
      if (response.data.success) {
        setAvailableTables(response.data.data.tableTypes || []);
      }
    } catch (error) {
      console.error('Error checking availability:', error);
    } finally {
      setCheckingAvailability(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async () => {
    if (!formData.date || !formData.time || !formData.guests) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      await onSave(booking.id, formData);
      onClose();
    } catch (error) {
      setError(error.message || 'Error updating booking');
    } finally {
      setLoading(false);
    }
  };

  const timeSlots = [
    '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM',
    '7:00 PM', '7:30 PM', '8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM'
  ];

  const occasions = [
    { value: 'none', label: 'No special occasion' },
    { value: 'birthday', label: 'Birthday' },
    { value: 'anniversary', label: 'Anniversary' },
    { value: 'business', label: 'Business Meeting' },
    { value: 'date', label: 'Date Night' },
    { value: 'other', label: 'Other' }
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Booking" size="md">
      <div className="space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-sm text-red-600 flex items-center gap-2">
              <AlertCircle size={16} />
              {error}
            </p>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Date <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <CalendarIcon size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="date"
              name="date"
              value={formData.date}
              onChange={handleInputChange}
              min={new Date().toISOString().split('T')[0]}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Time <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <ClockIcon size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <select
              name="time"
              value={formData.time}
              onChange={handleInputChange}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
            >
              <option value="">Select time</option>
              {timeSlots.map(time => (
                <option key={time} value={time}>{time}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Number of Guests <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <UsersIcon size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="number"
              name="guests"
              value={formData.guests}
              onChange={handleInputChange}
              min="1"
              max="20"
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
            />
          </div>
        </div>

        {checkingAvailability && (
          <div className="text-center py-2">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-xs text-gray-500 mt-1">Checking availability...</p>
          </div>
        )}

        {!checkingAvailability && availableTables.length === 0 && formData.date && formData.time && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-sm text-yellow-700 flex items-center gap-2">
              <AlertTriangle size={16} />
              No tables available for selected time
            </p>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Occasion
          </label>
          <select
            name="occasion"
            value={formData.occasion}
            onChange={handleInputChange}
            className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
          >
            {occasions.map(occasion => (
              <option key={occasion.value} value={occasion.value}>
                {occasion.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Special Requests
          </label>
          <textarea
            name="specialRequests"
            value={formData.specialRequests}
            onChange={handleInputChange}
            rows="3"
            className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
            placeholder="Any allergies, dietary restrictions, or special requests?"
          />
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            variant="primary" 
            onClick={handleSubmit}
            loading={loading}
            disabled={loading || !formData.date || !formData.time || !formData.guests}
          >
            Save Changes
          </Button>
        </div>
      </div>
    </Modal>
  );
};

const CancelConfirmationModal = ({ isOpen, onClose, onConfirm, booking }) => {
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm(reason);
      onClose();
    } catch (error) {
      console.error('Error cancelling booking:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Cancel Booking" size="sm">
      <div className="space-y-4">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <p className="text-sm text-yellow-800 flex items-start gap-2">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <span>
              Are you sure you want to cancel this booking? This action cannot be undone.
            </span>
          </p>
        </div>

        {booking && (
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-sm font-medium text-gray-700 mb-1">{booking.title}</p>
            <p className="text-xs text-gray-500">
              {booking.date} at {booking.time} • {booking.people} guests
            </p>
            {booking.depositAmount > 0 && (
              <p className="text-xs text-red-600 mt-2">
                Deposit paid: {formatCurrency(booking.depositAmount)} - May be subject to cancellation fee
              </p>
            )}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Reason for cancellation (Optional)
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows="3"
            className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
            placeholder="Please tell us why you're cancelling..."
          />
        </div>

        <div className="bg-blue-50 rounded-lg p-3">
          <p className="text-xs text-blue-800 flex items-start gap-2">
            <Info size={12} className="shrink-0 mt-0.5" />
            <span>
              Cancellations made less than 2 hours before the reservation time may be subject to a cancellation fee.
            </span>
          </p>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="outline" onClick={onClose}>
            Keep Booking
          </Button>
          <Button 
            variant="danger" 
            onClick={handleConfirm}
            loading={loading}
          >
            Yes, Cancel Booking
          </Button>
        </div>
      </div>
    </Modal>
  );
};

const BookingCard = ({ 
  id,
  bookingNumber,
  title, 
  date, 
  time, 
  people, 
  image, 
  type = 'upcoming',
  status,
  rating,
  reviewStatus,
  paymentMethod,
  paymentStatus,
  tableType,
  depositAmount,
  totalAmount,
  onCancel,
  onEdit,
  onBookAgain,
  onViewDetails,
  onWriteReview,
  onViewPayment,
  onViewFullDetails
}) => {
  const [showActions, setShowActions] = useState(false);

  const getStatusColor = (status) => {
    switch(status) {
      case 'confirmed': return 'bg-green-500';
      case 'pending': return 'bg-yellow-500';
      case 'cancelled': return 'bg-red-500';
      case 'completed': return 'bg-gray-500';
      case 'no-show': return 'bg-orange-500';
      default: return 'bg-blue-500';
    }
  };

  const getStatusText = (status) => {
    switch(status) {
      case 'confirmed': return 'Confirmed';
      case 'pending': return 'Pending';
      case 'cancelled': return 'Cancelled';
      case 'completed': return 'Completed';
      case 'no-show': return 'No Show';
      default: return status;
    }
  };

  const getPaymentStatusColor = (status) => {
    switch(status) {
      case 'paid': return 'text-green-600 bg-green-50';
      case 'prepaid': return 'text-blue-600 bg-blue-50';
      case 'pending': return 'text-yellow-600 bg-yellow-50';
      case 'pending_verification': return 'text-orange-600 bg-orange-50';
      case 'failed': return 'text-red-600 bg-red-50';
      case 'refunded': return 'text-purple-600 bg-purple-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getPaymentIcon = (method) => {
    switch(method) {
      case 'cash': return Wallet;
      case 'card': return CreditCard;
      case 'manual': return Landmark;
      default: return CreditCard;
    }
  };

  const PaymentIcon = getPaymentIcon(paymentMethod);

  const canEdit = () => {
    if (type !== 'upcoming' || status === 'cancelled') return false;
    
    try {
      const bookingDate = new Date(date);
      const bookingTime = time;
      const [hours, minutes] = bookingTime.match(/(\d+):(\d+)/).slice(1);
      const isPM = bookingTime.includes('PM');
      
      let hour = parseInt(hours);
      if (isPM && hour !== 12) hour += 12;
      if (!isPM && hour === 12) hour = 0;
      
      bookingDate.setHours(hour, parseInt(minutes), 0, 0);
      
      const now = new Date();
      const hoursDiff = (bookingDate - now) / (1000 * 60 * 60);
      
      return hoursDiff > 2;
    } catch (error) {
      return true;
    }
  };

  return (
    <div 
      className="bg-white rounded-xl border border-gray-100 p-3 sm:p-4 flex flex-col md:flex-row items-center gap-4 sm:gap-6 hover:shadow-md transition-all relative group"
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className="w-full md:w-36 lg:w-48 h-24 sm:h-28 md:h-32 rounded-lg overflow-hidden shrink-0 relative">
        <ImageWithFallback 
          src={image} 
          alt={title} 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {status && (
          <span className={`absolute top-2 left-2 text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md text-white ${getStatusColor(status)}`}>
            {getStatusText(status)}
          </span>
        )}
      </div>

      <div className="flex-1 text-center md:text-left w-full">
        <div className="flex items-center justify-center md:justify-between mb-1">
          <h3 className="font-bold text-gray-900 text-base sm:text-lg">{title}</h3>
          <span className="text-xs text-gray-400 hidden md:block">#{bookingNumber}</span>
        </div>
        
        <div className="flex flex-wrap justify-center md:justify-start gap-3 sm:gap-4 text-xs sm:text-sm text-gray-500 mb-2">
          <div className="flex items-center gap-1">
            <Calendar size={12} className="sm:w-3 sm:h-3 md:w-[14px] md:h-[14px] text-blue-500" />
            <span>{date}</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock size={12} className="sm:w-3 sm:h-3 md:w-[14px] md:h-[14px] text-blue-500" />
            <span>{time}</span>
          </div>
          <div className="flex items-center gap-1">
            <Users size={12} className="sm:w-3 sm:h-3 md:w-[14px] md:h-[14px] text-blue-500" />
            <span>{people} {people === 1 ? 'Guest' : 'Guests'}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-2">
          <Badge color="gray" className="flex items-center gap-1">
            <PaymentIcon size={10} />
            <span className="capitalize">{paymentMethod}</span>
          </Badge>
          <span className={`text-xs px-2 py-0.5 rounded-full ${getPaymentStatusColor(paymentStatus)}`}>
            {paymentStatus === 'pending_verification' ? 'Awaiting Verification' : paymentStatus}
          </span>
          {tableType && tableType !== 'regular' && (
            <Badge color="purple" className="capitalize">{tableType}</Badge>
          )}
        </div>

        {(depositAmount > 0 || totalAmount > 0) && (
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2 text-xs">
            {depositAmount > 0 && (
              <span className="text-gray-600">
                Deposit: <span className="font-semibold text-blue-600">{formatCurrency(depositAmount)}</span>
              </span>
            )}
            {totalAmount > 0 && depositAmount !== totalAmount && (
              <span className="text-gray-600">
                Total: <span className="font-semibold text-green-600">{formatCurrency(totalAmount)}</span>
              </span>
            )}
          </div>
        )}

        {type === 'past' && rating ? (
          <div className="flex items-center justify-center md:justify-start gap-2">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={12}
                  className={star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                />
              ))}
            </div>
            {reviewStatus === 'pending' && (
              <button 
                onClick={() => onWriteReview(id)}
                className="text-blue-600 text-xs hover:underline"
              >
                Write a Review
              </button>
            )}
          </div>
        ) : type === 'past' && !rating && (
          <button 
            onClick={() => onWriteReview(id)}
            className="text-blue-600 text-xs hover:underline"
          >
            Write a Review
          </button>
        )}
      </div>

      <div className="flex flex-row md:flex-col gap-2 w-full md:w-auto justify-center md:justify-start">
        {type === 'upcoming' ? (
          <>
            <Button 
              variant="secondary" 
              icon={Eye} 
              onClick={() => onViewFullDetails(id)}
              className="flex-1 md:flex-none text-xs sm:text-sm"
            >
              Details
            </Button>
            {canEdit() && (
              <Button 
                variant="secondary" 
                icon={Edit} 
                onClick={() => onEdit(id)}
                className="flex-1 md:flex-none text-xs sm:text-sm"
              >
                Edit
              </Button>
            )}
            <Button 
              variant="danger" 
              icon={X} 
              onClick={() => onCancel(id)}
              className="flex-1 md:flex-none text-xs sm:text-sm"
            >
              Cancel
            </Button>
          </>
        ) : (
          <>
            <Button 
              variant="secondary" 
              icon={Eye} 
              onClick={() => onViewFullDetails(id)}
              className="flex-1 md:flex-none text-xs sm:text-sm"
            >
              Details
            </Button>
            <Button 
              variant="secondary" 
              icon={RefreshCw} 
              onClick={() => onBookAgain(id)}
              className="flex-1 md:flex-none text-xs sm:text-sm"
            >
              Book Again
            </Button>
            <Button 
              variant="ghost" 
              icon={Receipt} 
              onClick={() => onViewPayment(id)}
              className="flex-1 md:flex-none text-xs sm:text-sm"
            >
              Receipt
            </Button>
          </>
        )}
      </div>

      {showActions && (
        <div className="absolute top-2 right-2 flex gap-1">
          <button 
            onClick={() => onViewFullDetails(id)}
            className="p-1 bg-white rounded-full shadow-md hover:bg-gray-50"
            title="View Details"
          >
            <Eye size={14} className="text-blue-500" />
          </button>
          <button 
            onClick={() => onViewDetails(id)}
            className="p-1 bg-white rounded-full shadow-md hover:bg-gray-50"
            title="View Restaurant"
          >
            <MoreVertical size={14} />
          </button>
        </div>
      )}
    </div>
  );
};

const FilterTabs = ({ activeFilter, onFilterChange }) => {
  const filters = [
    { id: 'all', label: 'All Bookings' },
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'past', label: 'Past' },
    { id: 'cancelled', label: 'Cancelled' }
  ];

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
      {filters.map((filter) => (
        <button
          key={filter.id}
          onClick={() => onFilterChange(filter.id)}
          className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
            activeFilter === filter.id
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
};

const EmptyState = ({ type }) => {
  const messages = {
    all: {
      title: 'No bookings yet',
      description: 'Start exploring restaurants and book your first table!',
      action: 'Explore Restaurants'
    },
    upcoming: {
      title: 'No upcoming bookings',
      description: 'Ready for a new dining experience? Book a table now!',
      action: 'Find a Restaurant'
    },
    past: {
      title: 'No past bookings',
      description: 'Your booking history will appear here',
      action: 'Book a Table'
    },
    cancelled: {
      title: 'No cancelled bookings',
      description: 'You haven\'t cancelled any bookings',
      action: 'Browse Restaurants'
    }
  };

  const message = messages[type] || messages.all;

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
      <Calendar size={48} className="mx-auto text-gray-300 mb-4" />
      <h3 className="text-lg font-bold text-gray-900 mb-2">{message.title}</h3>
      <p className="text-sm text-gray-500 mb-4">{message.description}</p>
      <Link to="/restaurants">
        <Button variant="primary">{message.action}</Button>
      </Link>
    </div>
  );
};

const ReceiptModal = ({ isOpen, onClose, booking }) => {
  if (!booking) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Booking Receipt #${booking.bookingNumber}`} size="md">
      <div className="space-y-4">
        <div className="text-center border-b pb-4">
          <h3 className="font-bold text-xl">{booking.title}</h3>
          <p className="text-sm text-gray-500">{booking.date} at {booking.time}</p>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between">
            <span className="text-gray-600">Booking Number:</span>
            <span className="font-medium">{booking.bookingNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Guests:</span>
            <span className="font-medium">{booking.people}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Table Type:</span>
            <span className="font-medium capitalize">{booking.tableType || 'Regular'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Payment Method:</span>
            <span className="font-medium capitalize">{booking.paymentMethod}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Payment Status:</span>
            <Badge color={booking.paymentStatus === 'paid' ? 'green' : 'yellow'}>
              {booking.paymentStatus}
            </Badge>
          </div>
          {booking.depositAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-600">Deposit Amount:</span>
              <span className="font-medium text-blue-600">{formatCurrency(booking.depositAmount)}</span>
            </div>
          )}
          {booking.totalAmount > 0 && (
            <div className="flex justify-between border-t pt-2 mt-2">
              <span className="text-gray-800 font-semibold">Total Amount:</span>
              <span className="font-bold text-green-600">{formatCurrency(booking.totalAmount)}</span>
            </div>
          )}
        </div>

        {booking.paymentMethod === 'manual' && booking.manualPayment && (
          <div className="bg-gray-50 p-3 rounded-lg space-y-2">
            <h4 className="font-medium text-sm">Transfer Details</h4>
            <div className="text-xs space-y-1">
              <p>Bank: {booking.manualPayment.bankName}</p>
              <p>Account: ****{booking.manualPayment.accountNumber}</p>
              <p>Date: {booking.manualPayment.transferDate}</p>
              <p>Receipt: {booking.manualPayment.receiptNumber}</p>
            </div>
          </div>
        )}

        <div className="border-t pt-4 flex justify-end gap-3">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer size={14} className="mr-2" />
            Print
          </Button>
          <Button variant="primary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};

const ReviewModal = ({ isOpen, onClose, restaurantName, onSubmit }) => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState('');
  const [images, setImages] = useState([]);

  const handleSubmit = () => {
    onSubmit({ rating, review, images });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Review ${restaurantName}`} size="md">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Your Rating *
          </label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(star)}
                className="p-1 focus:outline-none"
              >
                <Star
                  size={24}
                  className={`transition-colors ${
                    star <= (hoverRating || rating)
                      ? 'fill-yellow-400 text-yellow-400'
                      : 'text-gray-300'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Your Review *
          </label>
          <textarea
            value={review}
            onChange={(e) => setReview(e.target.value)}
            rows="4"
            className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
            placeholder="Share your experience..."
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Add Photos (Optional)
          </label>
          <div className="border-2 border-dashed border-gray-200 rounded-lg p-4 text-center">
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              id="review-images"
            />
            <label
              htmlFor="review-images"
              className="cursor-pointer text-blue-600 hover:text-blue-700 text-sm"
            >
              Click to upload images
            </label>
            <p className="text-xs text-gray-400 mt-1">PNG, JPG up to 10MB</p>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            variant="primary" 
            onClick={handleSubmit}
            disabled={!rating || !review}
          >
            Submit Review
          </Button>
        </div>
      </div>
    </Modal>
  );
};

function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [stats, setStats] = useState({});
  
  const { isAuthenticated, token } = useAuth();
  const navigate = useNavigate();

  const getAuthConfig = () => {
    if (token) {
      return {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      };
    }
    return {};
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchBookings();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (activeFilter === 'all') {
      setFilteredBookings(bookings);
    } else {
      setFilteredBookings(bookings.filter(b => b.type === activeFilter));
    }
  }, [activeFilter, bookings]);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const config = getAuthConfig();
      const response = await axios.get(`${API_URL}/bookings/my-bookings`, {
        params: {
          status: activeFilter === 'all' ? undefined : activeFilter
        },
        ...config
      });
      
      if (response.data.success) {
        const formattedBookings = response.data.data.map(booking => ({
          id: booking._id,
          bookingNumber: booking.bookingNumber,
          restaurantId: booking.restaurant?._id || booking.restaurant,
          title: booking.restaurantName,
          date: formatDate(booking.date),
          originalDate: booking.date,
          time: booking.time,
          originalTime: booking.time,
          people: booking.guests,
          originalGuests: booking.guests,
          image: booking.restaurant?.image || 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=80',
          type: getBookingType(booking),
          status: booking.status,
          rating: booking.review?.rating,
          reviewStatus: booking.review?.submittedAt ? 'completed' : 'pending',
          paymentMethod: booking.payment?.method || 'cash',
          paymentStatus: booking.payment?.status || 'pending',
          tableType: booking.tableType,
          tableNumber: booking.tableNumber,
          depositAmount: booking.payment?.amount || booking.prepaymentInfo?.amount || 0,
          totalAmount: booking.grandTotal || booking.totals?.total || 0,
          foodTotal: booking.foodTotal || 0,
          taxAmount: booking.totals?.tax || 0,
          serviceCharge: booking.totals?.serviceCharge || 0,
          remainingBalance: booking.remainingBalance || booking.payment?.remainingDue || 0,
          manualPayment: booking.payment?.manualPayment,
          specialRequests: booking.specialRequests,
          occasion: booking.occasion,
          customerInfo: booking.customerInfo,
          preOrders: booking.preOrders,
          preOrderTotal: booking.preOrders?.reduce((sum, item) => sum + (item.price * item.quantity), 0) || 0,
          statusHistory: booking.statusHistory,
          createdAt: booking.createdAt,
          updatedAt: booking.updatedAt
        }));
        
        setBookings(formattedBookings);
        setStats(response.data.stats || {});
      }
    } catch (error) {
      console.error('Error fetching bookings:', error);
      setToast({ message: 'Error loading bookings', type: 'error' });
      
      const mockBookings = getMockBookings();
      setBookings(mockBookings);
    } finally {
      setLoading(false);
    }
  };

  const getBookingType = (booking) => {
    const today = new Date();
    const bookingDate = new Date(booking.date);
    
    if (booking.status === 'cancelled') return 'cancelled';
    if (booking.status === 'completed') return 'past';
    if (bookingDate < today) return 'past';
    return 'upcoming';
  };

  const getMockBookings = () => {
    return [
      {
        id: '1',
        bookingNumber: 'BK-240315-1234',
        restaurantId: 'rest1',
        title: 'La Braccola',
        date: 'March 15, 2024',
        originalDate: '2024-03-15',
        time: '7:30 PM',
        originalTime: '7:30 PM',
        people: 4,
        originalGuests: 4,
        image: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=80',
        type: 'upcoming',
        status: 'confirmed',
        paymentMethod: 'card',
        paymentStatus: 'paid',
        tableType: 'vip',
        tableNumber: '5',
        depositAmount: 25.00,
        totalAmount: 125.00,
        foodTotal: 95.00,
        taxAmount: 14.25,
        serviceCharge: 4.75,
        remainingBalance: 0,
        specialRequests: 'Window seat please',
        occasion: 'anniversary',
        customerInfo: {
          name: 'John Doe',
          email: 'john@example.com',
          phone: '+1234567890'
        },
        preOrders: [
          { name: 'Margherita Pizza', quantity: 1, price: 25.00 },
          { name: 'Caesar Salad', quantity: 1, price: 15.00 }
        ],
        preOrderTotal: 40.00,
        statusHistory: [
          { status: 'pending', changedAt: '2024-03-10T10:00:00Z' },
          { status: 'confirmed', changedAt: '2024-03-10T10:30:00Z' }
        ]
      },
      {
        id: '2',
        bookingNumber: 'BK-240310-5678',
        restaurantId: 'rest2',
        title: 'Oishi Sats',
        date: 'March 10, 2024',
        originalDate: '2024-03-10',
        time: '8:00 PM',
        originalTime: '8:00 PM',
        people: 2,
        originalGuests: 2,
        image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=80',
        type: 'upcoming',
        status: 'pending',
        paymentMethod: 'cash',
        paymentStatus: 'pending',
        tableType: 'regular',
        tableNumber: '3',
        depositAmount: 0,
        totalAmount: 0,
        foodTotal: 0,
        specialRequests: '',
        occasion: 'none',
        customerInfo: {
          name: 'John Doe',
          email: 'john@example.com',
          phone: '+1234567890'
        }
      },
      {
        id: '3',
        bookingNumber: 'BK-240228-9012',
        restaurantId: 'rest3',
        title: 'Arabian Nights',
        date: 'February 28, 2024',
        originalDate: '2024-02-28',
        time: '9:00 PM',
        originalTime: '9:00 PM',
        people: 6,
        originalGuests: 6,
        image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        type: 'past',
        status: 'completed',
        rating: 5,
        reviewStatus: 'completed',
        paymentMethod: 'manual',
        paymentStatus: 'paid',
        tableType: 'private',
        tableNumber: 'VIP-1',
        depositAmount: 50.00,
        totalAmount: 350.00,
        foodTotal: 280.00,
        taxAmount: 42.00,
        serviceCharge: 14.00,
        remainingBalance: 0,
        specialRequests: 'Halal food only',
        occasion: 'birthday',
        customerInfo: {
          name: 'John Doe',
          email: 'john@example.com',
          phone: '+1234567890'
        },
        preOrders: [
          { name: 'Mixed Grill', quantity: 2, price: 45.00 },
          { name: 'Hummus', quantity: 1, price: 10.00 },
          { name: 'Baklava', quantity: 6, price: 8.00 }
        ],
        preOrderTotal: 148.00,
        manualPayment: {
          bankName: 'Al Rajhi Bank',
          accountNumber: '1234',
          transferDate: '2024-02-28',
          receiptNumber: 'TRX-123456',
          verifiedAt: '2024-02-28T10:00:00Z'
        },
        statusHistory: [
          { status: 'pending', changedAt: '2024-02-25T10:00:00Z' },
          { status: 'confirmed', changedAt: '2024-02-25T10:30:00Z' },
          { status: 'completed', changedAt: '2024-02-28T21:30:00Z' }
        ]
      }
    ];
  };

  const handleCancel = (id) => {
    const booking = bookings.find(b => b.id === id);
    setSelectedBooking(booking);
    setShowCancelModal(true);
  };

  const handleConfirmCancel = async (reason) => {
    try {
      const config = getAuthConfig();
      await axios.put(`${API_URL}/bookings/${selectedBooking.id}/cancel`, 
        { reason },
        config
      );
      
      setBookings(prev => prev.map(b => 
        b.id === selectedBooking.id 
          ? { ...b, type: 'cancelled', status: 'cancelled' } 
          : b
      ));
      setToast({ message: 'Booking cancelled successfully', type: 'success' });
      setShowCancelModal(false);
      setSelectedBooking(null);
    } catch (error) {
      console.error('Error cancelling booking:', error);
      setToast({ message: error.response?.data?.message || 'Error cancelling booking', type: 'error' });
    }
  };

  const handleEdit = (id) => {
    const booking = bookings.find(b => b.id === id);
    setSelectedBooking(booking);
    setShowEditModal(true);
  };

  const handleSaveEdit = async (id, updatedData) => {
    try {
      const config = getAuthConfig();
      const response = await axios.put(
        `${API_URL}/bookings/${id}`,
        updatedData,
        config
      );
      
      if (response.data.success) {
        setBookings(prev => prev.map(b => 
          b.id === id 
            ? { 
                ...b, 
                date: formatDate(updatedData.date),
                originalDate: updatedData.date,
                time: updatedData.time,
                originalTime: updatedData.time,
                people: updatedData.guests,
                originalGuests: updatedData.guests,
                specialRequests: updatedData.specialRequests,
                occasion: updatedData.occasion,
                status: 'pending'
              } 
            : b
        ));
        setToast({ message: 'Booking updated successfully', type: 'success' });
        setShowEditModal(false);
        setSelectedBooking(null);
      }
    } catch (error) {
      console.error('Error updating booking:', error);
      setToast({ 
        message: error.response?.data?.message || 'Error updating booking', 
        type: 'error' 
      });
      throw error;
    }
  };

  const handleBookAgain = (id) => {
    const booking = bookings.find(b => b.id === id);
    if (booking && booking.restaurantId) {
      navigate(`/restaurant/${booking.restaurantId}`);
    } else {
      setToast({ message: 'Cannot book again: Restaurant information missing', type: 'error' });
    }
  };

  const handleViewDetails = (id) => {
    const booking = bookings.find(b => b.id === id);
    if (booking && booking.restaurantId) {
      navigate(`/restaurant/${booking.restaurantId}`);
    }
  };

  const handleViewFullDetails = (id) => {
    const booking = bookings.find(b => b.id === id);
    setSelectedBooking(booking);
    setShowDetailsModal(true);
  };

  const handleViewPayment = (id) => {
    const booking = bookings.find(b => b.id === id);
    setSelectedBooking(booking);
    setShowReceiptModal(true);
  };

  const handleWriteReview = (id) => {
    const booking = bookings.find(b => b.id === id);
    setSelectedBooking(booking);
    setShowReviewModal(true);
  };

  const handleSubmitReview = async (reviewData) => {
    try {
      const config = getAuthConfig();
      await axios.post(`${API_URL}/bookings/${selectedBooking.id}/review`, {
        rating: reviewData.rating,
        comment: reviewData.review
      }, config);
      
      setBookings(prev => prev.map(b => 
        b.id === selectedBooking?.id ? { ...b, reviewStatus: 'completed', rating: reviewData.rating } : b
      ));
      setToast({ message: 'Review submitted successfully! Thank you for your feedback.', type: 'success' });
      setShowReviewModal(false);
      setSelectedBooking(null);
    } catch (error) {
      console.error('Error submitting review:', error);
      setToast({ message: error.response?.data?.message || 'Error submitting review', type: 'error' });
    }
  };

  const statsData = {
    total: bookings.length,
    upcoming: bookings.filter(b => b.type === 'upcoming').length,
    completed: bookings.filter(b => b.type === 'past').length,
    cancelled: bookings.filter(b => b.type === 'cancelled').length
  };

  if (!isAuthenticated) {
    navigate('/login');
    return null;
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-6 sm:py-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">My Bookings</h1>
          <p className="text-sm sm:text-base text-gray-500">
            Manage your restaurant reservations and view your dining history
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div className="bg-white rounded-lg border border-gray-100 p-3 sm:p-4 text-center shadow-sm">
            <p className="text-2xl sm:text-3xl font-bold text-blue-600">{statsData.total}</p>
            <p className="text-xs sm:text-sm text-gray-500">Total</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-100 p-3 sm:p-4 text-center shadow-sm">
            <p className="text-2xl sm:text-3xl font-bold text-green-600">{statsData.upcoming}</p>
            <p className="text-xs sm:text-sm text-gray-500">Upcoming</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-100 p-3 sm:p-4 text-center shadow-sm">
            <p className="text-2xl sm:text-3xl font-bold text-purple-600">{statsData.completed}</p>
            <p className="text-xs sm:text-sm text-gray-500">Completed</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-100 p-3 sm:p-4 text-center shadow-sm">
            <p className="text-2xl sm:text-3xl font-bold text-gray-600">{statsData.cancelled}</p>
            <p className="text-xs sm:text-sm text-gray-500">Cancelled</p>
          </div>
        </div>

        <div className="mb-4">
          <FilterTabs activeFilter={activeFilter} onFilterChange={setActiveFilter} />
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-xl border border-gray-100 p-4 animate-pulse">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="w-full md:w-36 h-24 bg-gray-200 rounded-lg"></div>
                  <div className="flex-1 space-y-3">
                    <div className="h-5 bg-gray-200 rounded w-1/3"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredBookings.length > 0 ? (
          <div className="space-y-3 sm:space-y-4">
            {filteredBookings.map((booking) => (
              <BookingCard 
                key={booking.id}
                {...booking}
                onCancel={handleCancel}
                onEdit={handleEdit}
                onBookAgain={handleBookAgain}
                onViewDetails={handleViewDetails}
                onViewFullDetails={handleViewFullDetails}
                onWriteReview={handleWriteReview}
                onViewPayment={handleViewPayment}
              />
            ))}
          </div>
        ) : (
          <EmptyState type={activeFilter} />
        )}
      </div>

      {selectedBooking && (
        <BookingDetailsModal
          isOpen={showDetailsModal}
          onClose={() => {
            setShowDetailsModal(false);
            setSelectedBooking(null);
          }}
          booking={selectedBooking}
        />
      )}

      {selectedBooking && (
        <EditBookingModal
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setSelectedBooking(null);
          }}
          booking={selectedBooking}
          onSave={handleSaveEdit}
        />
      )}

      {selectedBooking && (
        <CancelConfirmationModal
          isOpen={showCancelModal}
          onClose={() => {
            setShowCancelModal(false);
            setSelectedBooking(null);
          }}
          onConfirm={handleConfirmCancel}
          booking={selectedBooking}
        />
      )}

      {selectedBooking && (
        <ReviewModal
          isOpen={showReviewModal}
          onClose={() => {
            setShowReviewModal(false);
            setSelectedBooking(null);
          }}
          restaurantName={selectedBooking.title}
          onSubmit={handleSubmitReview}
        />
      )}

      {selectedBooking && (
        <ReceiptModal
          isOpen={showReceiptModal}
          onClose={() => {
            setShowReceiptModal(false);
            setSelectedBooking(null);
          }}
          booking={selectedBooking}
        />
      )}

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

export default MyBookings;