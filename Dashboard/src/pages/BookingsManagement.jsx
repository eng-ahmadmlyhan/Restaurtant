import React, { useState, useEffect, useCallback } from 'react';
import { 
  Calendar, Clock, Users, Search, Filter, ChevronLeft, ChevronRight,
  CheckCircle, XCircle, Clock3, AlertCircle, Eye, Edit2, MessageCircle,
  Phone, Mail, MapPin, User, MoreVertical, RefreshCw,
  Plus, X, Check, AlertTriangle, Info, Star, DollarSign,
  Printer, Copy, Trash2, Loader, Grid, List,
  TrendingUp, Award, Calendar as CalendarIcon, Receipt,
  CreditCard, Wallet, Landmark, Building2, Percent,
  TrendingDown, Shield, Lock, FileText, History, Coffee,
  Download, Filter as FilterIcon, Settings, Zap, Smartphone
} from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const BookingsManagement = ({ showToast: externalShowToast, restaurant }) => {
  const navigate = useNavigate();
  
  const [bookings, setBookings] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    confirmed: 0,
    pending: 0,
    cancelled: 0,
    completed: 0,
    'no-show': 0,
    totalRevenue: 0,
    totalPrepaidAmount: 0,
    averageBookingValue: 0
  });

  const [activeTab, setActiveTab] = useState('all');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('card');
  const [searchTimeout, setSearchTimeout] = useState(null);
  const [error, setError] = useState(null);
  const [debugInfo, setDebugInfo] = useState(null);
  const [sortField, setSortField] = useState('date');
  const [sortDirection, setSortDirection] = useState('desc');

  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [statusReason, setStatusReason] = useState('');
  
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(12);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    pages: 1
  });

  const [toast, setToast] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [token, setToken] = useState(localStorage.getItem('restaurant_token'));
  const [restaurantData, setRestaurantData] = useState(null);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [fetchAttempts, setFetchAttempts] = useState(0);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount || 0);
  };

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      console.log('🔐 Axios configured with token:', token.substring(0, 20) + '...');
    } else {
      console.log('⚠️ No token found in localStorage');
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  useEffect(() => {
    if (restaurant) {
      console.log('✅ Using restaurant from props:', restaurant.name);
      setRestaurantData(restaurant);
      return;
    }
    
    const storedRestaurant = localStorage.getItem('restaurant_data');
    const storedToken = localStorage.getItem('restaurant_token');
    const storedAuth = localStorage.getItem('restaurant_auth');
    
    if (storedRestaurant && storedToken && storedAuth === 'true') {
      try {
        const parsed = JSON.parse(storedRestaurant);
        console.log('✅ Restaurant from localStorage:', parsed.name);
        setRestaurantData(parsed);
        setToken(storedToken);
      } catch (e) {
        console.error('❌ Error parsing restaurant data:', e);
      }
    } else {
      console.log('⚠️ No restaurant data in localStorage');
    }
  }, [restaurant]);

  useEffect(() => {
    const storedToken = localStorage.getItem('restaurant_token');
    const storedAuth = localStorage.getItem('restaurant_auth');
    
    if (!storedToken || !storedAuth || storedAuth !== 'true') {
      console.log('❌ Not authenticated, redirecting to login');
      showToastMessage('Please login first', 'error');
      setTimeout(() => {
        navigate('/restaurant/login');
      }, 1500);
      return;
    }

    console.log('✅ Authentication verified');
    setAuthChecked(true);
  }, []);

  const handleAuthError = () => {
    console.log('🔒 Auth error - clearing data and redirecting');
    localStorage.removeItem('restaurant_token');
    localStorage.removeItem('restaurant_data');
    localStorage.removeItem('restaurant_auth');
    setToken(null);
    showToastMessage('Session expired. Please login again.', 'error');
    setTimeout(() => {
      navigate('/restaurant/login');
    }, 1500);
  };

  const showToastMessage = (message, type = 'success') => {
    setToast({ message, type });
    externalShowToast?.(message, type);
    setTimeout(() => setToast(null), 3000);
  };

  const testServerConnection = async () => {
    try {
      const response = await axios.get('http://localhost:5000/health');
      console.log('Health check response:', response.data);
      showToastMessage(`Server connected: ${response.data.status}`, 'success');
      setDebugInfo(response.data);
    } catch (error) {
      console.error('Health check failed:', error);
      showToastMessage('Cannot connect to server', 'error');
    }
  };

  const fetchBookings = useCallback(async () => {
    if (!restaurantData) {
      console.log('⚠️ Cannot fetch bookings: No restaurant data');
      return;
    }

    if (!token) {
      console.log('⚠️ Cannot fetch bookings: No token');
      handleAuthError();
      return;
    }

    setError(null);
    setLoading(true);
    console.log('\n📡 ===== FETCHING BOOKINGS =====');
    console.log('🔑 Restaurant ID:', restaurantData._id || restaurantData.id);
    
    try {
      const params = new URLSearchParams({
        page: currentPage,
        limit: itemsPerPage,
        sortBy: sortField,
        sortOrder: sortDirection
      });

      if (activeTab && activeTab !== 'all') {
        params.append('status', activeTab);
        console.log(`🔍 Filtering by status: ${activeTab}`);
      }

      if (searchQuery && searchQuery.trim() !== '') {
        params.append('search', searchQuery);
      }

      const url = `${API_URL}/restaurants/bookings?${params}`;
      console.log(`🔗 Fetching from: ${url}`);
      console.log('🔑 Using token:', token ? 'Yes' : 'No');

      const response = await axios.get(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('📥 API Response:', {
        status: response.status,
        success: response.data.success,
        dataCount: response.data.data?.length || 0,
        total: response.data.pagination?.total || 0
      });
      
      if (response.data.success) {
        const fetchedBookings = response.data.data || [];
        console.log(`✅ Fetched ${fetchedBookings.length} bookings`);
        
        setBookings(fetchedBookings);
        
        if (response.data.stats) {
          console.log('📊 Stats from API:', response.data.stats);
          setStats(response.data.stats);
        }

        if (response.data.pagination) {
          setPagination(response.data.pagination);
        }

        setDataLoaded(true);
        setError(null);
        
        setDebugInfo({
          bookingsCount: fetchedBookings.length,
          stats: response.data.stats
        });

        setFetchAttempts(0);
      } else {
        setError('Failed to load bookings');
        showToastMessage('Failed to load bookings', 'error');
      }
    } catch (error) {
      console.error('❌ Error fetching bookings:', error);
      
      if (error.response) {
        console.error('Response data:', error.response.data);
        console.error('Response status:', error.response.status);
        
        if (error.response.status === 401) {
          handleAuthError();
        } else if (error.response.status === 404) {
          setError('Bookings API endpoint not found');
          showToastMessage('Bookings API not available', 'error');
        } else {
          setError(error.response.data?.message || 'Error loading bookings');
          showToastMessage(error.response.data?.message || 'Error loading bookings', 'error');
        }
      } else if (error.request) {
        console.error('No response received:', error.request);
        setError('No response from server');
        showToastMessage('Cannot connect to server', 'error');
      } else {
        console.error('Request error:', error.message);
        setError(error.message);
        showToastMessage(error.message, 'error');
      }
      
      setFetchAttempts(prev => prev + 1);
    } finally {
      setLoading(false);
      console.log('📡 ===== END FETCH BOOKINGS =====\n');
    }
  }, [currentPage, activeTab, searchQuery, restaurantData, token, itemsPerPage, sortField, sortDirection]);

  const fetchTables = async () => {
    if (!token) {
      console.log('⚠️ Cannot fetch tables: No token');
      return;
    }

    console.log('📡 Fetching tables...');
    try {
      const response = await axios.get(`${API_URL}/restaurants/tables`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.data.success) {
        const fetchedTables = response.data.data || [];
        console.log(`✅ Fetched ${fetchedTables.length} tables`);
        setTables(fetchedTables);
      }
    } catch (error) {
      console.error('❌ Error fetching tables:', error);
      if (error.response?.status === 401) {
        handleAuthError();
      }
    }
  };

  useEffect(() => {
    if (authChecked && restaurantData && token) {
      console.log('🔄 Fetching all data...');
      setLoading(true);
      
      Promise.all([
        fetchBookings(),
        fetchTables()
      ]).catch(error => {
        console.error('Error fetching data:', error);
      }).finally(() => {
        setLoading(false);
      });
    }
  }, [authChecked, restaurantData, token, currentPage, activeTab, fetchBookings]);

  useEffect(() => {
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    const timeout = setTimeout(() => {
      if (authChecked && restaurantData && token) {
        fetchBookings();
      }
    }, 500);
    
    setSearchTimeout(timeout);
    
    return () => clearTimeout(timeout);
  }, [searchQuery, fetchBookings, authChecked, restaurantData, token]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
    setCurrentPage(1);
  };

  const handleUpdateStatus = async () => {
    if (!selectedBooking || !newStatus) return;

    try {
      const response = await axios.put(
        `${API_URL}/restaurants/bookings/${selectedBooking._id}/status`,
        {
          status: newStatus,
          reason: statusReason,
          notifyCustomer: true
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        showToastMessage(`Booking ${newStatus} successfully`, 'success');
        setShowStatusModal(false);
        setSelectedBooking(null);
        setNewStatus('');
        setStatusReason('');
        fetchBookings();
        fetchTables();
      }
    } catch (error) {
      console.error('Error updating status:', error);
      showToastMessage(error.response?.data?.message || 'Error updating status', 'error');
    }
  };

  const handleAddNote = async () => {
    if (!selectedBooking || !noteText.trim()) return;

    try {
      const response = await axios.post(
        `${API_URL}/restaurants/bookings/${selectedBooking._id}/notes`,
        { note: noteText },
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        showToastMessage('Note added successfully', 'success');
        setShowNoteModal(false);
        setSelectedBooking(null);
        setNoteText('');
        fetchBookings();
      }
    } catch (error) {
      console.error('Error adding note:', error);
      showToastMessage('Error adding note', 'error');
    }
  };

  const handleUpdatePayment = async () => {
    if (!selectedBooking) return;

    try {
      const response = await axios.put(
        `${API_URL}/restaurants/bookings/${selectedBooking._id}/payment`,
        {
          status: selectedBooking.payment?.status === 'paid' ? 'pending' : 'paid',
          method: selectedBooking.payment?.method || 'cash'
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        showToastMessage('Payment status updated', 'success');
        setShowPaymentModal(false);
        setSelectedBooking(null);
        fetchBookings();
      }
    } catch (error) {
      console.error('Error updating payment:', error);
      showToastMessage('Error updating payment', 'error');
    }
  };

  const handleRefresh = () => {
    console.log('🔄 Manual refresh triggered');
    fetchBookings();
    fetchTables();
    showToastMessage('Data refreshed', 'success');
  };

  const getStatusBadge = (status) => {
    const statuses = {
      confirmed: { label: 'Confirmed', bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', icon: CheckCircle },
      pending: { label: 'Pending', bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200', icon: Clock3 },
      cancelled: { label: 'Cancelled', bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', icon: XCircle },
      completed: { label: 'Completed', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', icon: CheckCircle },
      'no-show': { label: 'No Show', bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200', icon: AlertCircle }
    };
    const { label, bg, text, border, icon: Icon } = statuses[status] || statuses.pending;
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${bg} ${text} ${border}`}>
        <Icon size={12} />
        {label}
      </span>
    );
  };

  const getPaymentBadge = (payment) => {
    if (!payment || !payment.status) return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-50 text-gray-600 border border-gray-200">
        <AlertCircle size={12} />
        N/A
      </span>
    );
    
    const statuses = {
      paid: { label: 'Paid', bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', icon: CheckCircle },
      prepaid: { label: 'Prepaid', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', icon: Shield },
      pending: { label: 'Pending', bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200', icon: Clock3 },
      pending_verification: { label: 'Awaiting Verification', bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', icon: AlertCircle },
      failed: { label: 'Failed', bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', icon: XCircle },
      refunded: { label: 'Refunded', bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', icon: RefreshCw }
    };
    
    const { label, bg, text, border, icon: Icon } = statuses[payment.status] || statuses.pending;
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${bg} ${text} ${border}`}>
        <Icon size={12} />
        {label}
      </span>
    );
  };

  const getPaymentMethodIcon = (method) => {
    switch(method) {
      case 'cash': return Wallet;
      case 'card': return CreditCard;
      case 'paypal': return Zap;
      case 'manual': return Landmark;
      case 'bank_transfer': return Building2;
      default: return CreditCard;
    }
  };

  const getPaymentMethodLabel = (method) => {
    switch(method) {
      case 'cash': return 'Cash';
      case 'card': return 'Credit/Debit Card';
      case 'paypal': return 'PayPal';
      case 'manual': return 'Bank Transfer';
      case 'bank_transfer': return 'Bank Transfer';
      default: return method || 'Unknown';
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    return timeString;
  };

  const getStatusBorderColor = (status) => {
    switch(status) {
      case 'confirmed': return 'border-l-green-500';
      case 'pending': return 'border-l-yellow-500';
      case 'cancelled': return 'border-l-red-500';
      case 'completed': return 'border-l-blue-500';
      case 'no-show': return 'border-l-gray-500';
      default: return 'border-l-gray-300';
    }
  };

  if (!authChecked || loading) {
    return (
      <div className="flex-1 p-4 md:p-6 flex items-center justify-center">
        <div className="text-center">
          <Loader size={48} className="animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading bookings...</p>
          <button
            onClick={testServerConnection}
            className="mt-4 px-4 py-2 bg-gray-600 text-white rounded-lg text-sm"
          >
            Test Connection
          </button>
          {fetchAttempts > 2 && (
            <button
              onClick={() => {
                setFetchAttempts(0);
                fetchBookings();
              }}
              className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm ml-2"
            >
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!restaurantData) {
    return (
      <div className="flex-1 p-4 md:p-6 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle size={48} className="text-red-500 mx-auto mb-4" />
          <p className="text-gray-600">Restaurant data not found</p>
          <button
            onClick={() => navigate('/restaurant/login')}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 p-4 md:p-6 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle size={48} className="text-red-500 mx-auto mb-4" />
          <p className="text-gray-600 mb-2">Error loading bookings</p>
          <p className="text-sm text-gray-500 mb-4">{error}</p>
          <div className="flex gap-3 justify-center flex-wrap">
            <button
              onClick={() => {
                setError(null);
                fetchBookings();
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg"
            >
              Try Again
            </button>
            <button
              onClick={testServerConnection}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg"
            >
              Test Connection
            </button>
            <button
              onClick={() => {
                console.log('Debug info:', { 
                  restaurantData, 
                  token: token ? 'Present' : 'Missing', 
                  authChecked,
                  stats
                });
                alert(`Debug:\nRestaurant: ${restaurantData?.name}\nToken: ${token ? 'Yes' : 'No'}\nAuth: ${authChecked}\nStats: ${JSON.stringify(stats)}`);
              }}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg"
            >
              Debug
            </button>
          </div>
          {debugInfo && (
            <div className="mt-4 p-4 bg-gray-100 rounded-lg text-left max-w-full overflow-auto">
              <p className="font-bold">Debug Info:</p>
              <pre className="text-xs mt-2 overflow-auto max-h-40">{JSON.stringify(debugInfo, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {toast && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg animate-slideIn max-w-xs md:max-w-md ${
          toast.type === 'success' ? 'bg-green-50 border border-green-200 text-green-800' :
          toast.type === 'error' ? 'bg-red-50 border border-red-200 text-red-800' :
          'bg-blue-50 border border-blue-200 text-blue-800'
        }`}>
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? <CheckCircle size={18} /> :
             toast.type === 'error' ? <AlertCircle size={18} /> :
             <Info size={18} />}
            <p className="text-sm font-medium">{toast.message}</p>
          </div>
        </div>
      )}

      {showStatusModal && selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60" onClick={() => setShowStatusModal(false)} />
          <div className="bg-white rounded-xl max-w-md w-full relative z-10">
            <div className="p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Update Booking Status</h3>
              
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                <p className="text-sm text-yellow-800">
                  Changing status from <span className="font-bold">{selectedBooking.status}</span> to{' '}
                  <span className="font-bold">{newStatus}</span>
                </p>
                {selectedBooking.grandTotal > 0 && (
                  <p className="text-sm text-yellow-800 mt-2">
                    Total Amount: <span className="font-bold">{formatCurrency(selectedBooking.grandTotal)}</span>
                  </p>
                )}
              </div>

              {newStatus === 'cancelled' && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Cancellation Reason
                  </label>
                  <textarea
                    value={statusReason}
                    onChange={(e) => setStatusReason(e.target.value)}
                    rows="3"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
                    placeholder="Why is this booking being cancelled?"
                  />
                </div>
              )}

              <div className="flex flex-col sm:flex-row justify-end gap-3">
                <button
                  onClick={() => {
                    setShowStatusModal(false);
                    setSelectedBooking(null);
                    setNewStatus('');
                    setStatusReason('');
                  }}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateStatus}
                  disabled={newStatus === 'cancelled' && !statusReason.trim()}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Update Status
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showPaymentModal && selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60" onClick={() => setShowPaymentModal(false)} />
          <div className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto relative z-10">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-800">Payment Details</h3>
              <button onClick={() => setShowPaymentModal(false)} className="p-1 hover:bg-gray-100 rounded">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                <span className="text-gray-600">Booking #</span>
                <span className="font-medium text-blue-600">{selectedBooking.bookingNumber}</span>
              </div>
              
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    {React.createElement(getPaymentMethodIcon(selectedBooking.payment?.method), { size: 18, className: "text-blue-600" })}
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Payment Method</p>
                    <p className="font-semibold text-gray-900">{getPaymentMethodLabel(selectedBooking.payment?.method)}</p>
                  </div>
                </div>
                {selectedBooking.payment?.transactionId && (
                  <p className="text-xs text-gray-500 mt-2">
                    Transaction ID: <span className="font-mono text-blue-600">{selectedBooking.payment.transactionId}</span>
                  </p>
                )}
              </div>
              
              {selectedBooking.payment?.method === 'paypal' && selectedBooking.payment?.paypalDetails && (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
                  <div className="flex items-center gap-2 mb-3">
                    <Zap size={16} className="text-[#0070ba]" />
                    <h4 className="font-semibold text-blue-800">PayPal Payment Details</h4>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Payer Name:</span>
                      <span className="font-medium text-gray-800">{selectedBooking.payment.paypalDetails.payerName || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Payer Email:</span>
                      <span className="font-medium text-gray-800">{selectedBooking.payment.paypalDetails.payerEmail || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Payer Phone:</span>
                      <span className="font-medium text-gray-800">{selectedBooking.payment.paypalDetails.payerPhone || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Order ID:</span>
                      <span className="font-mono text-xs text-blue-600">{selectedBooking.payment.paypalDetails.orderId || 'N/A'}</span>
                    </div>
                    {selectedBooking.payment.paypalDetails.notes && (
                      <div className="mt-2 pt-2 border-t border-blue-200">
                        <span className="text-gray-600">Notes:</span>
                        <p className="text-sm text-gray-700 mt-1">{selectedBooking.payment.paypalDetails.notes}</p>
                      </div>
                    )}
                    {selectedBooking.payment.paypalDetails.processedAt && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Processed At:</span>
                        <span className="font-medium text-gray-800">{new Date(selectedBooking.payment.paypalDetails.processedAt).toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {selectedBooking.payment?.method === 'card' && selectedBooking.payment?.cardDetails && (
                <div className="bg-gradient-to-r from-gray-50 to-white rounded-xl p-4 border border-gray-200">
                  <div className="flex items-center gap-2 mb-3">
                    <CreditCard size={16} className="text-blue-600" />
                    <h4 className="font-semibold text-gray-800">Card Payment Details</h4>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Card Brand:</span>
                      <span className="font-medium text-gray-800">{selectedBooking.payment.cardDetails.brand || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Last 4 Digits:</span>
                      <span className="font-mono text-gray-800">**** **** **** {selectedBooking.payment.cardDetails.last4 || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Cardholder Name:</span>
                      <span className="font-medium text-gray-800">{selectedBooking.payment.cardDetails.cardholderName || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Expiry Date:</span>
                      <span className="font-medium text-gray-800">{selectedBooking.payment.cardDetails.expiryDate || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              )}
              
              {selectedBooking.payment?.method === 'manual' && selectedBooking.payment?.manualPayment && (
                <div className="bg-gradient-to-r from-amber-50 to-yellow-50 rounded-xl p-4 border border-amber-200">
                  <div className="flex items-center gap-2 mb-3">
                    <Landmark size={16} className="text-amber-600" />
                    <h4 className="font-semibold text-amber-800">Bank Transfer Details</h4>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Bank Name:</span>
                      <span className="font-medium text-gray-800">{selectedBooking.payment.manualPayment.bankName || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Account Number:</span>
                      <span className="font-mono text-gray-800">****{selectedBooking.payment.manualPayment.accountNumber || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Receipt Number:</span>
                      <span className="font-medium text-gray-800">{selectedBooking.payment.manualPayment.receiptNumber || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Transfer Date:</span>
                      <span className="font-medium text-gray-800">{selectedBooking.payment.manualPayment.transferDate ? new Date(selectedBooking.payment.manualPayment.transferDate).toLocaleDateString() : 'N/A'}</span>
                    </div>
                    {selectedBooking.payment.manualPayment.notes && (
                      <div className="mt-2 pt-2 border-t border-amber-200">
                        <span className="text-gray-600">Notes:</span>
                        <p className="text-sm text-gray-700 mt-1">{selectedBooking.payment.manualPayment.notes}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              <div className="bg-gray-50 rounded-xl p-4">
                <h4 className="font-semibold text-gray-800 mb-3">Financial Breakdown</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Food Subtotal</span>
                    <span className="font-medium">{formatCurrency(selectedBooking.foodTotal || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tax (15%)</span>
                    <span className="font-medium">{formatCurrency(selectedBooking.taxAmount || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Service Charge (5%)</span>
                    <span className="font-medium">{formatCurrency(selectedBooking.serviceChargeAmount || 0)}</span>
                  </div>
                  <div className="border-t border-gray-200 my-2"></div>
                  <div className="flex justify-between">
                    <span className="font-bold text-gray-800">Grand Total</span>
                    <span className="font-bold text-blue-600">{formatCurrency(selectedBooking.grandTotal || 0)}</span>
                  </div>
                  {(selectedBooking.prepaymentInfo?.amount > 0 || selectedBooking.payment?.amount > 0) && (
                    <>
                      <div className="flex justify-between text-green-600">
                        <span>Paid Amount</span>
                        <span className="font-semibold">{formatCurrency(selectedBooking.prepaymentInfo?.amount || selectedBooking.payment?.amount || 0)}</span>
                      </div>
                      {selectedBooking.remainingBalance > 0 && (
                        <div className="flex justify-between text-orange-600">
                          <span>Remaining Balance</span>
                          <span className="font-semibold">{formatCurrency(selectedBooking.remainingBalance)}</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  onClick={() => setShowPaymentModal(false)}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
                >
                  Close
                </button>
                <button
                  onClick={handleUpdatePayment}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
                >
                  Mark as {selectedBooking.payment?.status === 'paid' ? 'Pending' : 'Paid'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showNoteModal && selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60" onClick={() => setShowNoteModal(false)} />
          <div className="bg-white rounded-xl max-w-md w-full relative z-10">
            <div className="p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Add Internal Note</h3>
              
              <div className="mb-4">
                <textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  rows="4"
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
                  placeholder="Add a note about this booking (only visible to restaurant staff)"
                />
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-3">
                <button
                  onClick={() => {
                    setShowNoteModal(false);
                    setSelectedBooking(null);
                    setNoteText('');
                  }}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddNote}
                  disabled={!noteText.trim()}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add Note
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 p-6 bg-gray-50 min-h-screen">
        <div className="max-w-full mx-auto space-y-6">
          <div className="flex justify-between items-start flex-wrap gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Booking Management</h1>
              <p className="text-sm text-gray-500 mt-1">
                Manage and track all restaurant bookings
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setViewMode(viewMode === 'card' ? 'list' : 'card')}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
              >
                {viewMode === 'card' ? <List size={16} /> : <Grid size={16} />}
                <span className="text-sm font-medium">{viewMode === 'card' ? 'List View' : 'Card View'}</span>
              </button>
              <button
                onClick={handleRefresh}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
              >
                <RefreshCw size={16} />
                <span className="text-sm font-medium">Refresh</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Bookings</p>
                <Calendar size={18} className="text-blue-500" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{stats.total || 0}</p>
              <p className="text-xs text-gray-400 mt-1">All time</p>
            </div>
            
            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Confirmed</p>
                <CheckCircle size={18} className="text-green-500" />
              </div>
              <p className="text-2xl font-bold text-green-600">{stats.confirmed || 0}</p>
              <p className="text-xs text-gray-400 mt-1">Active bookings</p>
            </div>
            
            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Pending</p>
                <Clock3 size={18} className="text-yellow-500" />
              </div>
              <p className="text-2xl font-bold text-yellow-600">{stats.pending || 0}</p>
              <p className="text-xs text-gray-400 mt-1">Need attention</p>
            </div>
            
            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Completed</p>
                <Award size={18} className="text-purple-500" />
              </div>
              <p className="text-2xl font-bold text-purple-600">{stats.completed || 0}</p>
              <p className="text-xs text-gray-400 mt-1">Finished</p>
            </div>
            
            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Revenue</p>
                <DollarSign size={18} className="text-emerald-500" />
              </div>
              <p className="text-xl font-bold text-emerald-600 truncate">{formatCurrency(stats.totalRevenue || 0)}</p>
              <p className="text-xs text-gray-400 mt-1">Total revenue</p>
            </div>
            
            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Avg. Value</p>
                <TrendingUp size={18} className="text-blue-500" />
              </div>
              <p className="text-xl font-bold text-blue-600 truncate">{formatCurrency(stats.averageBookingValue || 0)}</p>
              <p className="text-xs text-gray-400 mt-1">Per booking</p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="p-4">
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg border border-gray-200">
                  <CalendarIcon size={16} className="text-gray-400" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="bg-transparent border-none text-sm focus:outline-none"
                  />
                </div>

                <div className="flex-1 min-w-[250px] relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by name, booking number, phone..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={sortField}
                    onChange={(e) => {
                      setSortField(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:border-blue-500 outline-none"
                  >
                    <option value="date">Sort by Date</option>
                    <option value="bookingNumber">Sort by Booking #</option>
                    <option value="customerName">Sort by Customer</option>
                    <option value="guests">Sort by Guests</option>
                    <option value="grandTotal">Sort by Amount</option>
                  </select>
                  <button
                    onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
                    className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm hover:bg-gray-100"
                  >
                    {sortDirection === 'asc' ? '↑ Asc' : '↓ Desc'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mt-4">
                {['all', 'pending', 'confirmed', 'completed', 'cancelled', 'no-show'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => {
                      setActiveTab(tab);
                      setCurrentPage(1);
                    }}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      activeTab === tab
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {tab === 'all' ? 'All' : tab.charAt(0).toUpperCase() + tab.slice(1).replace('-', ' ')}
                    {tab !== 'all' && stats && stats[tab] > 0 && (
                      <span className={`ml-2 px-1.5 py-0.5 rounded-full text-xs ${
                        activeTab === tab ? 'bg-white/20' : 'bg-gray-300'
                      }`}>
                        {stats[tab]}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {viewMode === 'card' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {bookings.length > 0 ? (
                bookings.map((booking) => {
                  const grandTotal = booking.grandTotal || 0;
                  const paidAmount = booking.payment?.amount || booking.prepaymentInfo?.amount || 0;
                  const prepaidAmount = booking.prepaymentInfo?.amount || 0;
                  const remainingDue = booking.remainingBalance || Math.max(0, grandTotal - paidAmount);
                  const isFullyPaid = paidAmount >= grandTotal;
                  const hasPrepayment = prepaidAmount > 0;
                  const paymentMethod = booking.payment?.method;
                  const paypalDetails = booking.payment?.paypalDetails;
                  
                  return (
                    <div
                      key={booking._id}
                      className={`bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden border-l-4 ${getStatusBorderColor(booking.status)}`}
                    >
                      <div className="p-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="text-xs text-gray-500">Booking ID</p>
                            <p className="text-sm font-mono font-bold text-blue-600">{booking.bookingNumber}</p>
                          </div>
                          <div className="flex gap-1">
                            {getStatusBadge(booking.status)}
                          </div>
                        </div>
                      </div>

                      <div className="p-4 space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center flex-shrink-0">
                            <User size={16} className="text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-900 truncate">
                              {booking.customerInfo?.name || booking.user?.name || 'N/A'}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <Phone size={12} />
                              <span className="truncate">{booking.customerInfo?.phone || booking.user?.phone || 'No phone'}</span>
                            </div>
                            {booking.customerInfo?.email && (
                              <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                                <Mail size={12} />
                                <span className="truncate">{booking.customerInfo.email}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-2">
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Calendar size={14} className="text-gray-400" />
                            <span>{formatDate(booking.date)}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Clock size={14} className="text-gray-400" />
                            <span>{formatTime(booking.time)}</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-2">
                            <Users size={14} className="text-gray-400" />
                            <span className="font-medium">{booking.guests} Guests</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-2">
                            <span className="font-medium">Table {booking.tableNumber || '—'}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          <div className="p-1 bg-gray-100 rounded-lg">
                            {React.createElement(getPaymentMethodIcon(paymentMethod), { size: 12, className: "text-gray-500" })}
                          </div>
                          <span className="text-gray-500">Payment:</span>
                          <span className="font-medium text-gray-700">{getPaymentMethodLabel(paymentMethod)}</span>
                        </div>

                        {paymentMethod === 'paypal' && paypalDetails && (
                          <div className="bg-blue-50 rounded-lg p-2 text-xs">
                            <div className="flex items-center gap-1 text-blue-700 mb-1">
                              <Zap size={12} />
                              <span className="font-semibold">PayPal</span>
                            </div>
                            <p className="text-blue-600 truncate">{paypalDetails.payerEmail || 'N/A'}</p>
                            {paypalDetails.payerPhone && (
                              <p className="text-blue-500 text-[10px] mt-0.5">{paypalDetails.payerPhone}</p>
                            )}
                          </div>
                        )}

                        <div className="bg-gray-50 rounded-lg p-3 mt-2">
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-gray-500">Total Amount</span>
                            <span className="text-lg font-bold text-blue-600">{formatCurrency(grandTotal)}</span>
                          </div>
                          
                          {hasPrepayment && (
                            <div className="flex justify-between items-center mt-1 pt-1">
                              <span className="text-xs text-blue-600 flex items-center gap-1">
                                <Shield size={12} />
                                Prepaid / Deposit
                              </span>
                              <span className="text-sm font-semibold text-blue-600">
                                {formatCurrency(prepaidAmount)}
                              </span>
                            </div>
                          )}
                          
                          {!isFullyPaid && remainingDue > 0 && (
                            <div className="flex justify-between items-center mt-1">
                              <span className="text-xs text-orange-600">Remaining Due</span>
                              <span className="text-sm font-semibold text-orange-600">{formatCurrency(remainingDue)}</span>
                            </div>
                          )}
                          
                          {isFullyPaid && grandTotal > 0 && (
                            <div className="flex justify-between items-center mt-1">
                              <span className="text-xs text-green-600">Payment Status</span>
                              <span className="text-sm font-semibold text-green-600">Fully Paid ✓</span>
                            </div>
                          )}
                          
                          <div className="flex justify-between items-center mt-2 pt-2 border-t border-gray-200">
                            <span className="text-xs text-gray-500">Payment Status</span>
                            {getPaymentBadge(booking.payment)}
                          </div>
                        </div>

                        {booking.specialRequests && (
                          <div className="flex items-start gap-2 text-xs text-yellow-700 bg-yellow-50 rounded-lg p-2">
                            <AlertCircle size={12} className="flex-shrink-0 mt-0.5" />
                            <p className="line-clamp-2">{booking.specialRequests}</p>
                          </div>
                        )}
                      </div>

                      <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
                        <div className="flex gap-1">
                          <button
                            onClick={() => {
                              setSelectedBooking(booking);
                              setShowBookingModal(true);
                            }}
                            className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="View Details"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedBooking(booking);
                              setNewStatus(booking.status === 'pending' ? 'confirmed' : 
                                          booking.status === 'confirmed' ? 'completed' : 'confirmed');
                              setShowStatusModal(true);
                            }}
                            className="p-2 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="Update Status"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedBooking(booking);
                              setShowPaymentModal(true);
                            }}
                            className="p-2 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Payment Details"
                          >
                            <DollarSign size={16} />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedBooking(booking);
                              setShowNoteModal(true);
                            }}
                            className="p-2 text-gray-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                            title="Add Note"
                          >
                            <MessageCircle size={16} />
                          </button>
                        </div>
                        <div className="text-xs text-gray-400">
                          {new Date(booking.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="col-span-full">
                  <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Calendar size={32} className="text-gray-400" />
                    </div>
                    <p className="text-gray-500 font-medium">No bookings found</p>
                    <p className="text-sm text-gray-400 mt-1">Try adjusting your search or filters</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 border-b-2 border-gray-200">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Booking #</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Customer</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Date & Time</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Guests</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Table</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Payment Method</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Total Amount</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Prepaid</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Remaining</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Payment</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {bookings.length > 0 ? (
                      bookings.map((booking) => {
                        const grandTotal = booking.grandTotal || 0;
                        const prepaidAmount = booking.prepaymentInfo?.amount || 0;
                        const remainingDue = booking.remainingBalance || Math.max(0, grandTotal - (booking.payment?.amount || 0));
                        const paymentMethod = booking.payment?.method;
                        
                        return (
                          <tr key={booking._id} className="hover:bg-gray-50 transition-colors duration-150">
                            <td className="px-4 py-3">
                              <span className="text-sm font-mono font-semibold text-blue-600">{booking.bookingNumber}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div>
                                <p className="text-sm font-medium text-gray-900">
                                  {booking.customerInfo?.name || booking.user?.name || 'N/A'}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {booking.customerInfo?.phone || booking.user?.phone || 'No phone'}
                                </p>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <p className="text-sm font-medium text-gray-900">{formatDate(booking.date)}</p>
                              <p className="text-xs text-gray-500">{formatTime(booking.time)}</p>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded-full text-xs font-medium text-gray-700">
                                <Users size={12} />
                                {booking.guests}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-sm text-gray-700">
                                {booking.tableNumber ? `Table ${booking.tableNumber}` : '—'}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5">
                                {React.createElement(getPaymentMethodIcon(paymentMethod), { size: 14, className: "text-gray-400" })}
                                <span className="text-xs text-gray-600">{getPaymentMethodLabel(paymentMethod)}</span>
                                {paymentMethod === 'paypal' && booking.payment?.paypalDetails?.payerEmail && (
                                  <span className="text-xs text-blue-500 truncate max-w-[120px]" title={booking.payment.paypalDetails.payerEmail}>
                                    ({booking.payment.paypalDetails.payerEmail})
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <p className="text-sm font-bold text-gray-900">{formatCurrency(grandTotal)}</p>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {prepaidAmount > 0 ? (
                                <span className="text-sm font-medium text-blue-600">{formatCurrency(prepaidAmount)}</span>
                              ) : (
                                <span className="text-xs text-gray-400">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {remainingDue > 0 ? (
                                <span className="text-sm font-medium text-orange-600">{formatCurrency(remainingDue)}</span>
                              ) : (
                                <span className="text-xs text-green-600">Paid</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-center">
                              {getPaymentBadge(booking.payment)}
                            </td>
                            <td className="px-4 py-3 text-center">
                              {getStatusBadge(booking.status)}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  onClick={() => {
                                    setSelectedBooking(booking);
                                    setShowBookingModal(true);
                                  }}
                                  className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                  title="View Details"
                                >
                                  <Eye size={16} />
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedBooking(booking);
                                    setNewStatus(booking.status === 'pending' ? 'confirmed' : 
                                                booking.status === 'confirmed' ? 'completed' : 'confirmed');
                                    setShowStatusModal(true);
                                  }}
                                  className="p-1.5 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                  title="Update Status"
                                >
                                  <Edit2 size={16} />
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedBooking(booking);
                                    setShowPaymentModal(true);
                                  }}
                                  className="p-1.5 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                  title="Payment Details"
                                >
                                  <DollarSign size={16} />
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedBooking(booking);
                                    setShowNoteModal(true);
                                  }}
                                  className="p-1.5 text-gray-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                                  title="Add Note"
                                >
                                  <MessageCircle size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="12" className="px-4 py-12 text-center">
                          <div className="flex flex-col items-center gap-3">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                              <Calendar size={32} className="text-gray-400" />
                            </div>
                            <p className="text-gray-500 font-medium">No bookings found</p>
                            <p className="text-sm text-gray-400">Try adjusting your search or filters</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {bookings.length > 0 && pagination.pages > 1 && (
            <div className="bg-white rounded-xl border border-gray-200 px-4 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
              <p className="text-sm text-gray-600">
                Showing <span className="font-semibold">{((pagination.page - 1) * pagination.limit) + 1}</span> to{' '}
                <span className="font-semibold">{Math.min(pagination.page * pagination.limit, pagination.total)}</span> of{' '}
                <span className="font-semibold">{pagination.total}</span> bookings
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
                <div className="flex gap-1">
                  {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                    let pageNum;
                    if (pagination.pages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= pagination.pages - 2) {
                      pageNum = pagination.pages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                          currentPage === pageNum
                            ? 'bg-blue-600 text-white'
                            : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, pagination.pages))}
                  disabled={currentPage === pagination.pages}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>

        {showBookingModal && selectedBooking && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowBookingModal(false)} />
            <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto relative z-10 shadow-2xl">
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-xl text-gray-900">Booking Details</h3>
                  <p className="text-sm text-gray-500 mt-1">ID: {selectedBooking.bookingNumber}</p>
                </div>
                <button
                  onClick={() => setShowBookingModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 space-y-6">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    {getStatusBadge(selectedBooking.status)}
                    {getPaymentBadge(selectedBooking.payment)}
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Booking Date</p>
                    <p className="text-sm font-medium">{formatDate(selectedBooking.createdAt)}</p>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-5">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <User size={18} className="text-blue-600" />
                    Customer Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Full Name</p>
                      <p className="text-sm font-medium text-gray-900">
                        {selectedBooking.customerInfo?.name || selectedBooking.user?.name || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Phone Number</p>
                      <p className="text-sm font-medium text-gray-900">
                        {selectedBooking.customerInfo?.phone || selectedBooking.user?.phone || 'No phone'}
                      </p>
                    </div>
                    <div className="md:col-span-2">
                      <p className="text-xs text-gray-500 mb-1">Email Address</p>
                      <p className="text-sm font-medium text-gray-900">
                        {selectedBooking.customerInfo?.email || selectedBooking.user?.email || 'No email'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-xs text-gray-500 mb-2">Date & Time</p>
                    <p className="text-base font-semibold text-gray-900">{formatDate(selectedBooking.date)}</p>
                    <p className="text-sm text-gray-600 mt-1">{formatTime(selectedBooking.time)}</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-xs text-gray-500 mb-2">Guests & Table</p>
                    <p className="text-base font-semibold text-gray-900">{selectedBooking.guests} Guests</p>
                    <p className="text-sm text-gray-600 mt-1">Table {selectedBooking.tableNumber || 'Not assigned'}</p>
                  </div>
                </div>

                <div className="border-t border-gray-200 pt-4">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Receipt size={18} className="text-green-600" />
                    Payment Details
                  </h4>
                  
                  <div className="bg-gray-50 rounded-xl p-5 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Payment Method</span>
                      <span className="font-medium capitalize flex items-center gap-1">
                        {React.createElement(getPaymentMethodIcon(selectedBooking.payment?.method), { size: 14, className: "text-gray-500" })}
                        {getPaymentMethodLabel(selectedBooking.payment?.method)}
                      </span>
                    </div>
                    
                    {selectedBooking.payment?.transactionId && (
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Transaction ID</span>
                        <span className="font-mono text-xs text-blue-600">{selectedBooking.payment.transactionId}</span>
                      </div>
                    )}
                    
                    {selectedBooking.payment?.method === 'paypal' && selectedBooking.payment?.paypalDetails && (
                      <>
                        <div className="border-t border-gray-200 my-2"></div>
                        <div className="bg-blue-50 rounded-lg p-3 -mx-2">
                          <p className="text-xs font-semibold text-blue-800 mb-2 flex items-center gap-1">
                            <Zap size={12} />
                            PayPal Information
                          </p>
                          <div className="space-y-1 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Payer Name:</span>
                              <span className="font-medium">{selectedBooking.payment.paypalDetails.payerName || 'N/A'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Payer Email:</span>
                              <span className="font-medium">{selectedBooking.payment.paypalDetails.payerEmail || 'N/A'}</span>
                            </div>
                            {selectedBooking.payment.paypalDetails.payerPhone && (
                              <div className="flex justify-between">
                                <span className="text-gray-600">Payer Phone:</span>
                                <span className="font-medium">{selectedBooking.payment.paypalDetails.payerPhone}</span>
                              </div>
                            )}
                            {selectedBooking.payment.paypalDetails.notes && (
                              <div className="mt-2 pt-2 border-t border-blue-200">
                                <span className="text-gray-600">Notes:</span>
                                <p className="text-sm mt-1">{selectedBooking.payment.paypalDetails.notes}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                    
                    {selectedBooking.payment?.method === 'card' && selectedBooking.payment?.cardDetails && (
                      <>
                        <div className="border-t border-gray-200 my-2"></div>
                        <div className="bg-gray-100 rounded-lg p-3 -mx-2">
                          <p className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
                            <CreditCard size={12} />
                            Card Information
                          </p>
                          <div className="space-y-1 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Card Brand:</span>
                              <span className="font-medium">{selectedBooking.payment.cardDetails.brand || 'N/A'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Last 4 Digits:</span>
                              <span className="font-mono">**** **** **** {selectedBooking.payment.cardDetails.last4 || 'N/A'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Cardholder Name:</span>
                              <span className="font-medium">{selectedBooking.payment.cardDetails.cardholderName || 'N/A'}</span>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                    
                    {selectedBooking.payment?.method === 'manual' && selectedBooking.payment?.manualPayment && (
                      <>
                        <div className="border-t border-gray-200 my-2"></div>
                        <div className="bg-amber-50 rounded-lg p-3 -mx-2">
                          <p className="text-xs font-semibold text-amber-800 mb-2 flex items-center gap-1">
                            <Landmark size={12} />
                            Bank Transfer Information
                          </p>
                          <div className="space-y-1 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Bank Name:</span>
                              <span className="font-medium">{selectedBooking.payment.manualPayment.bankName || 'N/A'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Account Number:</span>
                              <span className="font-mono">****{selectedBooking.payment.manualPayment.accountNumber || 'N/A'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Receipt Number:</span>
                              <span className="font-medium">{selectedBooking.payment.manualPayment.receiptNumber || 'N/A'}</span>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                    
                    <div className="border-t border-gray-200 my-2"></div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Food Subtotal</span>
                      <span className="font-medium">{formatCurrency(selectedBooking.foodTotal || 0)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Tax (15%)</span>
                      <span className="font-medium">{formatCurrency(selectedBooking.taxAmount || 0)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Service Charge (5%)</span>
                      <span className="font-medium">{formatCurrency(selectedBooking.serviceChargeAmount || 0)}</span>
                    </div>
                    <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                      <span className="text-lg font-bold text-gray-900">Grand Total</span>
                      <span className="text-lg font-bold text-green-600">{formatCurrency(selectedBooking.grandTotal || 0)}</span>
                    </div>
                    
                    {(selectedBooking.prepaymentInfo?.amount > 0 || selectedBooking.payment?.amount > 0) && (
                      <div className="bg-blue-50 rounded-lg p-3 -mx-2">
                        <div className="flex justify-between items-center">
                          <span className="text-blue-700 font-semibold flex items-center gap-2">
                            <Shield size={16} />
                            Prepaid / Deposit Amount
                          </span>
                          <span className="text-blue-700 font-bold">{formatCurrency(selectedBooking.prepaymentInfo?.amount || selectedBooking.payment?.amount || 0)}</span>
                        </div>
                        {selectedBooking.prepaymentInfo?.processed && (
                          <div className="flex justify-between items-center mt-1 text-xs text-blue-600">
                            <span>Status:</span>
                            <span className="flex items-center gap-1">
                              <CheckCircle size={12} />
                              Processed ✓
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {selectedBooking.remainingBalance > 0 && (
                      <div className="flex justify-between items-center text-orange-600">
                        <span>Remaining Balance</span>
                        <span className="font-semibold">{formatCurrency(selectedBooking.remainingBalance)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {selectedBooking.specialRequests && (
                  <div className="border-t border-gray-200 pt-4">
                    <h4 className="font-semibold text-gray-900 mb-2">Special Requests</h4>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <p className="text-sm text-yellow-800">{selectedBooking.specialRequests}</p>
                    </div>
                  </div>
                )}

                {selectedBooking.notes && selectedBooking.notes.length > 0 && (
                  <div className="border-t border-gray-200 pt-4">
                    <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                      <FileText size={18} className="text-gray-500" />
                      Internal Notes
                    </h4>
                    <div className="space-y-2">
                      {selectedBooking.notes.map((note, idx) => (
                        <div key={idx} className="bg-gray-50 rounded-lg p-3">
                          <p className="text-sm text-gray-700">{note.content}</p>
                          <p className="text-xs text-gray-400 mt-1">
                            {new Date(note.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="border-t border-gray-200 pt-4 flex flex-wrap justify-end gap-3">
                  <button
                    onClick={() => {
                      setShowBookingModal(false);
                      setSelectedBooking(selectedBooking);
                      setShowPaymentModal(true);
                    }}
                    className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors"
                  >
                    Payment Details
                  </button>
                  <button
                    onClick={() => {
                      setShowBookingModal(false);
                      setSelectedBooking(selectedBooking);
                      setNewStatus(selectedBooking.status === 'pending' ? 'confirmed' : 
                                  selectedBooking.status === 'confirmed' ? 'completed' : 'confirmed');
                      setShowStatusModal(true);
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                  >
                    Update Status
                  </button>
                  <button
                    onClick={() => {
                      setShowBookingModal(false);
                      setSelectedBooking(selectedBooking);
                      setShowNoteModal(true);
                    }}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors"
                  >
                    Add Note
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default BookingsManagement;