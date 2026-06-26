import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Search, Utensils, Users, Calendar,
  X, User, Phone, Filter,
  ChevronLeft, ChevronRight, Eye, RefreshCw,
  CheckCircle, XCircle, Clock3, Grid, List,
  Info, Mail, DollarSign, CreditCard, Wallet,
  Loader, LogOut, MapPin, CalendarDays, Clock,
  ArrowUpDown, SlidersHorizontal, Award
} from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const BookingMonitoring = () => {
  const navigate = useNavigate();
  
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    confirmed: 0,
    completed: 0,
    revenue: { total: 0, completed: 0, averagePerBooking: 0, todayRevenue: 0 }
  });
  const [todayStats, setTodayStats] = useState({
    total: 0,
    confirmed: 0,
    completed: 0,
    totalGuests: 0,
    totalRevenue: 0,
    averagePerGuest: 0
  });

  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [showNotification, setShowNotification] = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [filters, setFilters] = useState({
    status: 'all',
    restaurant: 'all',
    date: '',
    startDate: '',
    endDate: '',
    sortBy: 'date',
    sortOrder: 'desc'
  });

  const [filterOptions, setFilterOptions] = useState({
    restaurants: ['all'],
    dateRange: {
      min: '',
      max: ''
    }
  });

  const [viewMode, setViewMode] = useState('cards');
  const searchTimeoutRef = useRef(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 1
  });

  const [token, setToken] = useState(localStorage.getItem('smarttable_token') || localStorage.getItem('token'));
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
  }, [token]);

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setViewMode('cards');
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  const checkAuth = () => {
    const storedToken = localStorage.getItem('smarttable_token') || localStorage.getItem('token');
    const storedAuth = localStorage.getItem('smarttable_auth');
    
    if (!storedToken || !storedAuth || storedAuth !== 'true') {
      showNotificationMessage('Please login first', 'error');
      setTimeout(() => {
        navigate('/login');
      }, 1500);
      return;
    }

    setToken(storedToken);
    setAuthChecked(true);
  };

  const handleAuthError = () => {
    localStorage.removeItem('smarttable_token');
    localStorage.removeItem('smarttable_user');
    localStorage.removeItem('smarttable_auth');
    localStorage.removeItem('token');
    setToken(null);
    showNotificationMessage('Session expired. Please login again.', 'error');
    setTimeout(() => {
      navigate('/login');
    }, 1500);
  };

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage,
        limit: itemsPerPage,
        restaurantId: filters.restaurant !== 'all' ? filters.restaurant : '',
        search: searchQuery,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder
      });

      if (filters.status === 'confirmed') {
        params.append('status', 'confirmed');
      } else if (filters.status === 'completed') {
        params.append('status', 'completed');
      } else {
        params.append('status', 'confirmed,completed');
      }

      if (filters.date) {
        params.append('startDate', filters.date);
        params.append('endDate', filters.date);
      } else if (filters.startDate && filters.endDate) {
        params.append('startDate', filters.startDate);
        params.append('endDate', filters.endDate);
      }

      const response = await axios.get(`${API_URL}/admin/bookings?${params}`);
      
      if (response.data.success) {
        setBookings(response.data.data);
        setFilteredBookings(response.data.data);
        setStats(response.data.stats);
        setTodayStats(response.data.todayStats);
        setPagination(response.data.pagination);

        const restaurants = ['all', ...new Set(response.data.data.map(b => b.restaurant?.name || b.restaurantName))];
        setFilterOptions(prev => ({
          ...prev,
          restaurants
        }));
      }
    } catch (error) {
      if (error.response?.status === 401) {
        handleAuthError();
      } else {
        showNotificationMessage(error.response?.data?.message || 'Failed to load bookings', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [currentPage, filters, searchQuery]);

  useEffect(() => {
    if (authChecked) {
      fetchBookings();
    }
  }, [authChecked, currentPage, filters, searchQuery]);

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchInput(value);
    
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    searchTimeoutRef.current = setTimeout(() => {
      setSearchQuery(value);
      setCurrentPage(1);
    }, 500);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    setSearchQuery(searchInput);
    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setSearchQuery('');
    setCurrentPage(1);
  };

  const showNotificationMessage = (message, type) => {
    setShowNotification({ type, message });
    setTimeout(() => setShowNotification(null), 3000);
  };

  const handleRefreshData = () => {
    fetchBookings();
    showNotificationMessage('Data refreshed', 'info');
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setFilters({
      status: 'all',
      restaurant: 'all',
      date: '',
      startDate: '',
      endDate: '',
      sortBy: 'date',
      sortOrder: 'desc'
    });
    setSearchInput('');
    setSearchQuery('');
    setCurrentPage(1);
    setShowFilterPanel(false);
    showNotificationMessage('Filters reset', 'info');
  };

  const handleViewBooking = (booking) => {
    setSelectedBooking(booking);
    setShowBookingModal(true);
  };

  const getStatusBadge = (status) => {
    const statuses = {
      confirmed: { 
        label: 'Confirmed', 
        color: 'bg-green-100 text-green-700 border-green-200', 
        icon: CheckCircle 
      },
      completed: { 
        label: 'Completed', 
        color: 'bg-blue-100 text-blue-700 border-blue-200', 
        icon: Award 
      },
      pending: { 
        label: 'Pending', 
        color: 'bg-yellow-100 text-yellow-700 border-yellow-200', 
        icon: Clock3 
      },
      cancelled: { 
        label: 'Cancelled', 
        color: 'bg-red-100 text-red-700 border-red-200', 
        icon: XCircle 
      }
    };
    const { label, color, icon: Icon } = statuses[status] || statuses.confirmed;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${color}`}>
        <Icon size={12} />
        {label}
      </span>
    );
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const getPaymentStatusBadge = (payment) => {
    if (!payment) return null;
    
    const statuses = {
      paid: { label: 'Paid', color: 'bg-green-100 text-green-700', icon: CheckCircle },
      pending: { label: 'Pending', color: 'bg-yellow-100 text-yellow-700', icon: Clock3 },
      failed: { label: 'Failed', color: 'bg-red-100 text-red-700', icon: XCircle },
      refunded: { label: 'Refunded', color: 'bg-purple-100 text-purple-700', icon: Wallet }
    };
    
    const status = statuses[payment.status] || statuses.pending;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${status.color}`}>
        <status.icon size={12} />
        {status.label}
      </span>
    );
  };

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;

  if (!authChecked || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-2xl shadow-lg">
          <Loader size={48} className="animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading bookings...</p>
          <p className="text-sm text-gray-400 mt-2">Please wait</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {showNotification && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-xl shadow-2xl animate-slideIn ${
          showNotification.type === 'success' 
            ? 'bg-green-50 border border-green-200 text-green-800' 
            : showNotification.type === 'error'
            ? 'bg-red-50 border border-red-200 text-red-800'
            : 'bg-blue-50 border border-blue-200 text-blue-800'
        }`}>
          <div className="flex items-center gap-3">
            {showNotification.type === 'success' ? (
              <CheckCircle size={20} className="text-green-600" />
            ) : showNotification.type === 'error' ? (
              <XCircle size={20} className="text-red-600" />
            ) : (
              <Info size={20} className="text-blue-600" />
            )}
            <p className="text-sm font-medium">{showNotification.message}</p>
          </div>
        </div>
      )}

      <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2 flex items-center gap-2">
              <Calendar className="text-blue-600" size={28} />
              Bookings Management
            </h1>
            <p className="text-sm text-gray-500">
              View and monitor all confirmed and completed reservations
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleRefreshData}
              className="p-2.5 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition shadow-sm hover:shadow"
              title="Refresh Data"
            >
              <RefreshCw size={18} className="text-gray-600" />
            </button>

            <div className="hidden md:flex bg-white rounded-xl p-1 border border-gray-200 shadow-sm">
              <button
                onClick={() => setViewMode('cards')}
                className={`p-2 rounded-lg transition flex items-center gap-1 ${
                  viewMode === 'cards'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                title="Cards View"
              >
                <Grid size={16} />
                <span className="text-xs">Cards</span>
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-2 rounded-lg transition flex items-center gap-1 ${
                  viewMode === 'table'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                title="Table View"
              >
                <List size={16} />
                <span className="text-xs">Table</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-500">Total Bookings</span>
              <div className="p-2 bg-blue-100 rounded-lg">
                <Calendar size={18} className="text-blue-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
            <p className="text-xs text-blue-600 mt-2 flex items-center gap-1">
              <CheckCircle size={12} />
              {stats.confirmed} confirmed • {stats.completed} completed
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-500">Confirmed</span>
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle size={18} className="text-green-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-green-600">{stats.confirmed}</p>
            <p className="text-xs text-green-600 mt-2">
              {Math.round((stats.confirmed / (stats.total || 1)) * 100)}% of total
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-500">Completed</span>
              <div className="p-2 bg-purple-100 rounded-lg">
                <Award size={18} className="text-purple-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-purple-600">{stats.completed}</p>
            <p className="text-xs text-purple-600 mt-2">
              {Math.round((stats.completed / (stats.total || 1)) * 100)}% completed
            </p>
          </div>

          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-500">Total Revenue</span>
              <div className="p-2 bg-emerald-100 rounded-lg">
                <DollarSign size={18} className="text-emerald-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-emerald-600">{formatCurrency(stats.revenue?.total || 0)}</p>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          <button
            onClick={() => handleFilterChange('status', 'all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
              filters.status === 'all'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Calendar size={16} />
            All
            <span className={`text-xs ${filters.status === 'all' ? 'text-white/80' : 'text-gray-400'}`}>
              ({stats.total})
            </span>
          </button>
          <button
            onClick={() => handleFilterChange('status', 'confirmed')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
              filters.status === 'confirmed'
                ? 'bg-green-600 text-white shadow-md'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <CheckCircle size={16} />
            Confirmed
            <span className={`text-xs ${filters.status === 'confirmed' ? 'text-white/80' : 'text-gray-400'}`}>
              ({stats.confirmed})
            </span>
          </button>
          <button
            onClick={() => handleFilterChange('status', 'completed')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
              filters.status === 'completed'
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Award size={16} />
            Completed
            <span className={`text-xs ${filters.status === 'completed' ? 'text-white/80' : 'text-gray-400'}`}>
              ({stats.completed})
            </span>
          </button>
        </div>

        <div className="mb-6">
          <form onSubmit={handleSearchSubmit} className="bg-white rounded-xl border border-gray-200 shadow-sm p-2 flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 px-3">
              <Search size={20} className="text-gray-400" />
              <input
                type="text"
                placeholder="Search by booking number, customer name, restaurant..."
                value={searchInput}
                onChange={handleSearchChange}
                className="w-full py-2.5 text-sm focus:outline-none bg-transparent"
              />
            </div>
            
            {searchInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition"
              >
                <X size={18} />
              </button>
            )}

            <button
              type="submit"
              className="md:hidden px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm font-medium"
            >
              Search
            </button>

            <button
              type="button"
              onClick={() => setShowFilterPanel(!showFilterPanel)}
              className={`px-4 py-2.5 rounded-lg transition flex items-center gap-2 ${
                showFilterPanel 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <SlidersHorizontal size={18} />
              <span className="text-sm font-medium hidden sm:inline">Filters</span>
              {(filters.restaurant !== 'all' || filters.date || filters.startDate) && (
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition text-sm font-medium"
            >
              Reset
            </button>

            <select
              value={filters.sortBy}
              onChange={(e) => handleFilterChange('sortBy', e.target.value)}
              className="px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition text-sm font-medium border-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="date">Sort by Date</option>
              <option value="guests">Sort by Guests</option>
              <option value="total">Sort by Amount</option>
            </select>

            <button
              type="button"
              onClick={() => handleFilterChange('sortOrder', filters.sortOrder === 'desc' ? 'asc' : 'desc')}
              className="p-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
              title={filters.sortOrder === 'desc' ? 'Descending' : 'Ascending'}
            >
              <ArrowUpDown size={18} className={filters.sortOrder === 'desc' ? 'rotate-180' : ''} />
            </button>
          </form>
        </div>

        {showFilterPanel && (
          <div className="mb-6 bg-white rounded-xl border border-gray-200 shadow-lg p-5 animate-slideDown">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <Filter size={18} className="text-blue-600" />
                Advanced Filters
              </h3>
              <button
                onClick={() => setShowFilterPanel(false)}
                className="p-1.5 hover:bg-gray-100 rounded-lg transition"
              >
                <X size={18} className="text-gray-500" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                  <Utensils size={14} />
                  Restaurant
                </label>
                <select
                  value={filters.restaurant}
                  onChange={(e) => handleFilterChange('restaurant', e.target.value)}
                  className="w-full p-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {filterOptions.restaurants.map(restaurant => (
                    <option key={restaurant} value={restaurant}>
                      {restaurant === 'all' ? 'All Restaurants' : restaurant}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                  <CalendarDays size={14} />
                  Specific Date
                </label>
                <input
                  type="date"
                  value={filters.date}
                  onChange={(e) => {
                    handleFilterChange('date', e.target.value);
                    handleFilterChange('startDate', '');
                    handleFilterChange('endDate', '');
                  }}
                  className="w-full p-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div className="col-span-1 md:col-span-1">
                <label className="block text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                  <Calendar size={14} />
                  Date Range
                </label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    placeholder="From"
                    value={filters.startDate}
                    onChange={(e) => {
                      handleFilterChange('startDate', e.target.value);
                      handleFilterChange('date', '');
                    }}
                    className="flex-1 p-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <input
                    type="date"
                    placeholder="To"
                    value={filters.endDate}
                    onChange={(e) => {
                      handleFilterChange('endDate', e.target.value);
                      handleFilterChange('date', '');
                    }}
                    className="flex-1 p-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {(filters.restaurant !== 'all' || filters.date || filters.startDate || filters.endDate) && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-500 mb-2">Active Filters:</p>
                <div className="flex flex-wrap gap-2">
                  {filters.restaurant !== 'all' && (
                    <span className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs flex items-center gap-1">
                      <Utensils size={12} />
                      {filters.restaurant}
                    </span>
                  )}
                  {filters.date && (
                    <span className="px-3 py-1.5 bg-green-50 text-green-700 rounded-lg text-xs flex items-center gap-1">
                      <CalendarDays size={12} />
                      {formatDate(filters.date)}
                    </span>
                  )}
                  {filters.startDate && filters.endDate && (
                    <span className="px-3 py-1.5 bg-purple-50 text-purple-700 rounded-lg text-xs flex items-center gap-1">
                      <Calendar size={12} />
                      {formatDate(filters.startDate)} - {formatDate(filters.endDate)}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {searchQuery && (
          <div className="mb-4 text-sm text-gray-500 flex items-center gap-2">
            <Search size={14} />
            Search results for: "{searchQuery}"
            {filteredBookings.length === 0 && ' - No results found'}
            {filteredBookings.length > 0 && ` - ${filteredBookings.length} booking(s) found`}
          </div>
        )}

        {viewMode === 'cards' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBookings.length > 0 ? (
              filteredBookings.map((booking) => (
                <div 
                  key={booking._id} 
                  className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden group"
                >
                  <div className={`p-4 border-b ${
                    booking.status === 'confirmed' 
                      ? 'bg-gradient-to-r from-green-50 to-white border-green-100'
                      : 'bg-gradient-to-r from-purple-50 to-white border-purple-100'
                  }`}>
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded-lg">
                          {booking.bookingNumber}
                        </span>
                        <h3 className="font-semibold text-gray-800 mt-2 flex items-center gap-1">
                          <Utensils size={16} className="text-orange-600" />
                          {booking.restaurantName}
                        </h3>
                      </div>
                      {getStatusBadge(booking.status)}
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="flex items-center gap-3 mb-4 p-3 bg-gray-50 rounded-lg">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center">
                        <User size={18} className="text-blue-700" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-800 text-sm">
                          {booking.customerInfo?.name || booking.user?.name}
                        </p>
                        <p className="text-xs text-gray-500 flex items-center gap-1">
                          <Phone size={12} />
                          {booking.customerInfo?.phone || booking.user?.phone || 'No phone'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div className="bg-gray-50 p-2 rounded-lg">
                        <p className="text-xs text-gray-500 flex items-center gap-1 mb-1">
                          <Calendar size={12} />
                          Date
                        </p>
                        <p className="text-sm font-medium text-gray-800">{formatDate(booking.date)}</p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded-lg">
                        <p className="text-xs text-gray-500 flex items-center gap-1 mb-1">
                          <Clock size={12} />
                          Time
                        </p>
                        <p className="text-sm font-medium text-gray-800">{booking.time}</p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded-lg">
                        <p className="text-xs text-gray-500 flex items-center gap-1 mb-1">
                          <Users size={12} />
                          Guests
                        </p>
                        <p className="text-sm font-medium text-gray-800">{booking.guests}</p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded-lg">
                        <p className="text-xs text-gray-500 flex items-center gap-1 mb-1">
                          <MapPin size={12} />
                          Table
                        </p>
                        <p className="text-sm font-medium text-gray-800">
                          {booking.tableNumber ? `#${booking.tableNumber}` : '—'}
                        </p>
                      </div>
                    </div>

                    {booking.payment && (
                      <div className="mb-4 p-3 bg-purple-50 rounded-lg flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CreditCard size={16} className="text-purple-600" />
                          <span className="text-xs text-purple-700 capitalize">{booking.payment.method}</span>
                        </div>
                        {getPaymentStatusBadge(booking.payment)}
                      </div>
                    )}

                    <div className={`flex items-center justify-between p-3 rounded-lg ${
                      booking.status === 'confirmed' ? 'bg-green-50' : 'bg-purple-50'
                    }`}>
                      <span className="text-sm font-medium text-gray-700">Total Amount</span>
                      <span className={`text-lg font-bold ${
                        booking.status === 'confirmed' ? 'text-green-600' : 'text-purple-600'
                      }`}>
                        {formatCurrency(booking.totals?.total || 0)}
                      </span>
                    </div>

                    {booking.specialRequests && (
                      <div className="mt-3 p-3 bg-yellow-50 rounded-lg">
                        <p className="text-xs text-gray-600 line-clamp-2">
                          <span className="font-medium text-yellow-700">Note:</span> {booking.specialRequests}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="p-4 bg-gradient-to-r from-gray-50 to-white border-t border-gray-100">
                    <button
                      onClick={() => handleViewBooking(booking)}
                      className="w-full py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2 text-sm font-medium shadow-md hover:shadow-lg"
                    >
                      <Eye size={16} />
                      View Details
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full p-12 text-center">
                <div className="bg-white rounded-xl border border-gray-200 p-8">
                  <Calendar size={64} className="text-gray-300 mx-auto mb-4" />
                  <p className="text-lg font-medium text-gray-600">No bookings found</p>
                  <p className="text-sm text-gray-400 mt-2">Try adjusting your filters or search criteria</p>
                </div>
              </div>
            )}
          </div>
        )}

        {viewMode === 'table' && (
          <div className="hidden md:block bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase">ID</th>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Restaurant</th>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Customer</th>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Table</th>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Time</th>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Guests</th>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Total</th>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Payment</th>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredBookings.map((booking, index) => (
                    <tr 
                      key={booking._id} 
                      className={`hover:bg-blue-50 transition-colors ${
                        index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'
                      }`}
                    >
                      <td className="px-4 py-4">
                        <span className="text-sm font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded-lg">
                          {booking.bookingNumber}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                            <Utensils size={14} className="text-orange-600" />
                          </div>
                          <span className="text-sm font-medium text-gray-800">{booking.restaurantName}</span>
                        </div>
                       </td>
                      <td className="px-4 py-4">
                        <div>
                          <p className="text-sm font-medium text-gray-800">
                            {booking.customerInfo?.name || booking.user?.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {booking.customerInfo?.phone || booking.user?.phone || '—'}
                          </p>
                        </div>
                       </td>
                      <td className="px-4 py-4">
                        <span className="text-sm font-medium text-gray-600">
                          {booking.tableNumber ? `#${booking.tableNumber}` : '—'}
                        </span>
                       </td>
                      <td className="px-4 py-4">
                        <span className="text-sm text-gray-600">{formatDate(booking.date)}</span>
                       </td>
                      <td className="px-4 py-4">
                        <span className="text-sm font-medium text-gray-700">{booking.time}</span>
                       </td>
                      <td className="px-4 py-4">
                        <span className="text-sm text-gray-600">{booking.guests}</span>
                       </td>
                      <td className="px-4 py-4">
                        <span className={`text-sm font-bold ${
                          booking.status === 'confirmed' ? 'text-green-600' : 'text-purple-600'
                        }`}>
                          {formatCurrency(booking.totals?.total || 0)}
                        </span>
                       </td>
                      <td className="px-4 py-4">
                        {booking.payment ? getPaymentStatusBadge(booking.payment) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                       </td>
                      <td className="px-4 py-4">
                        {getStatusBadge(booking.status)}
                       </td>
                      <td className="px-4 py-4">
                        <button
                          onClick={() => handleViewBooking(booking)}
                          className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Eye size={18} />
                        </button>
                       </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {filteredBookings.length > 0 && (
          <div className="mt-6 bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex flex-col sm:flex-row justify-between items-center gap-4">
            <span className="text-sm text-gray-600">
              Showing <span className="font-medium">{indexOfFirstItem + 1}</span> to{' '}
              <span className="font-medium">{Math.min(indexOfLastItem, pagination.total)}</span> of{' '}
              <span className="font-medium">{pagination.total}</span> bookings
            </span>
            
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className={`px-4 py-2 border border-gray-200 rounded-lg text-sm transition flex items-center gap-1 ${
                  currentPage === 1
                    ? 'opacity-50 cursor-not-allowed bg-gray-100'
                    : 'hover:bg-gray-50 hover:border-gray-300 bg-white'
                }`}
              >
                <ChevronLeft size={16} />
                Previous
              </button>
              
              <div className="flex gap-1">
                {[...Array(Math.min(5, pagination.pages))].map((_, i) => {
                  let pageNum = i + 1;
                  if (pagination.pages > 5 && currentPage > 3) {
                    pageNum = currentPage - 3 + i;
                  }
                  if (pageNum <= pagination.pages) {
                    return (
                      <button
                        key={i}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-10 h-10 rounded-lg text-sm font-medium transition ${
                          currentPage === pageNum
                            ? 'bg-blue-600 text-white shadow-md'
                            : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  }
                  return null;
                })}
              </div>

              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, pagination.pages))}
                disabled={currentPage === pagination.pages}
                className={`px-4 py-2 border border-gray-200 rounded-lg text-sm transition flex items-center gap-1 ${
                  currentPage === pagination.pages
                    ? 'opacity-50 cursor-not-allowed bg-gray-100'
                    : 'hover:bg-gray-50 hover:border-gray-300 bg-white'
                }`}
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {showBookingModal && selectedBooking && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowBookingModal(false)} />
            
            <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden relative z-10 shadow-2xl">
              <div className={`sticky top-0 text-white p-6 flex justify-between items-center ${
                selectedBooking.status === 'confirmed' 
                  ? 'bg-gradient-to-r from-green-600 to-green-700'
                  : 'bg-gradient-to-r from-purple-600 to-purple-700'
              }`}>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-xl">
                    <Calendar size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">Booking Details</h3>
                    <p className="text-sm text-white/80">View only - {selectedBooking.bookingNumber}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowBookingModal(false)}
                  className="p-2 hover:bg-white/20 rounded-xl transition"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div className={`p-4 rounded-xl ${
                    selectedBooking.status === 'confirmed' 
                      ? 'bg-green-50 border border-green-200'
                      : 'bg-purple-50 border border-purple-200'
                  }`}>
                    <p className="text-xs text-gray-500 mb-1">Booking Status</p>
                    <div className="flex items-center justify-between">
                      {getStatusBadge(selectedBooking.status)}
                      <span className="text-xs text-gray-500">
                        {new Date(selectedBooking.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  
                  <div className="bg-purple-50 border border-purple-200 p-4 rounded-xl">
                    <p className="text-xs text-purple-600 mb-1">Payment Status</p>
                    <div className="flex items-center justify-between">
                      {selectedBooking.payment 
                        ? getPaymentStatusBadge(selectedBooking.payment)
                        : <span className="text-sm text-gray-500">No payment</span>
                      }
                      <span className="text-xs text-purple-600">
                        {selectedBooking.payment?.method || '—'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="bg-white border border-gray-200 rounded-xl p-4">
                      <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                        <Utensils size={18} className="text-orange-600" />
                        Restaurant Information
                      </h4>
                      <div className="space-y-2">
                        <p className="text-sm text-gray-700">
                          <span className="font-medium">Name:</span> {selectedBooking.restaurantName}
                        </p>
                        {selectedBooking.restaurant && (
                          <>
                            <p className="text-sm text-gray-700">
                              <span className="font-medium">Cuisine:</span> {selectedBooking.restaurant.cuisine?.join(', ')}
                            </p>
                            <p className="text-sm text-gray-700">
                              <span className="font-medium">Location:</span> {selectedBooking.restaurant.location?.address}
                            </p>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-xl p-4">
                      <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                        <User size={18} className="text-blue-600" />
                        Customer Information
                      </h4>
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                            <User size={18} className="text-blue-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">
                              {selectedBooking.customerInfo?.name || selectedBooking.user?.name}
                            </p>
                            <p className="text-xs text-gray-500">Customer</p>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-2 bg-gray-50 rounded-lg">
                            <p className="text-xs text-gray-500">Phone</p>
                            <p className="text-sm font-medium text-gray-800">
                              {selectedBooking.customerInfo?.phone || selectedBooking.user?.phone || '—'}
                            </p>
                          </div>
                          <div className="p-2 bg-gray-50 rounded-lg">
                            <p className="text-xs text-gray-500">Email</p>
                            <p className="text-sm font-medium text-gray-800 truncate">
                              {selectedBooking.customerInfo?.email || selectedBooking.user?.email || '—'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="bg-white border border-gray-200 rounded-xl p-4">
                      <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                        <Calendar size={18} className="text-green-600" />
                        Booking Details
                      </h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-3 bg-gray-50 rounded-lg">
                          <p className="text-xs text-gray-500">Date</p>
                          <p className="text-sm font-medium text-gray-800">{formatDate(selectedBooking.date)}</p>
                        </div>
                        <div className="p-3 bg-gray-50 rounded-lg">
                          <p className="text-xs text-gray-500">Time</p>
                          <p className="text-sm font-medium text-gray-800">{selectedBooking.time}</p>
                        </div>
                        <div className="p-3 bg-gray-50 rounded-lg">
                          <p className="text-xs text-gray-500">Guests</p>
                          <p className="text-sm font-medium text-gray-800">{selectedBooking.guests}</p>
                        </div>
                        <div className="p-3 bg-gray-50 rounded-lg">
                          <p className="text-xs text-gray-500">Table</p>
                          <p className="text-sm font-medium text-gray-800">{selectedBooking.tableNumber || 'Not assigned'}</p>
                        </div>
                        <div className="p-3 bg-gray-50 rounded-lg">
                          <p className="text-xs text-gray-500">Table Type</p>
                          <p className="text-sm font-medium text-gray-800 capitalize">{selectedBooking.tableType || 'Regular'}</p>
                        </div>
                        <div className="p-3 bg-gray-50 rounded-lg">
                          <p className="text-xs text-gray-500">Occasion</p>
                          <p className="text-sm font-medium text-gray-800 capitalize">{selectedBooking.occasion || 'None'}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-xl p-4">
                      <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                        <DollarSign size={18} className="text-emerald-600" />
                        Payment Details
                      </h4>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                          <span className="text-sm text-gray-600">Subtotal</span>
                          <span className="font-medium text-gray-800">{formatCurrency(selectedBooking.totals?.subtotal || 0)}</span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                          <span className="text-sm text-gray-600">Tax (15%)</span>
                          <span className="font-medium text-gray-800">{formatCurrency(selectedBooking.totals?.tax || 0)}</span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                          <span className="text-sm text-gray-600">Service Charge (5%)</span>
                          <span className="font-medium text-gray-800">{formatCurrency(selectedBooking.totals?.serviceCharge || 0)}</span>
                        </div>
                        {selectedBooking.totals?.discount > 0 && (
                          <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                            <span className="text-sm text-red-600">Discount</span>
                            <span className="font-medium text-red-600">-{formatCurrency(selectedBooking.totals.discount)}</span>
                          </div>
                        )}
                        <div className={`flex justify-between items-center p-4 rounded-lg ${
                          selectedBooking.status === 'confirmed' ? 'bg-green-50' : 'bg-purple-50'
                        }`}>
                          <span className="font-semibold text-gray-700">Total</span>
                          <span className={`text-xl font-bold ${
                            selectedBooking.status === 'confirmed' ? 'text-green-600' : 'text-purple-600'
                          }`}>
                            {formatCurrency(selectedBooking.totals?.total || 0)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {selectedBooking.specialRequests && (
                  <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                    <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                      <Info size={18} className="text-yellow-600" />
                      Special Requests
                    </h4>
                    <p className="text-sm text-gray-700">{selectedBooking.specialRequests}</p>
                  </div>
                )}

                {selectedBooking.internalNotes && selectedBooking.internalNotes.length > 0 && (
                  <div className="mt-6 bg-gray-50 border border-gray-200 rounded-xl p-4">
                    <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                      <Info size={18} className="text-gray-600" />
                      Internal Notes
                    </h4>
                    <div className="space-y-2">
                      {selectedBooking.internalNotes.map((note, index) => (
                        <div key={index} className="p-2 bg-white rounded-lg">
                          <p className="text-sm text-gray-700">{note.note}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            Added by {note.addedBy?.name} • {new Date(note.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 p-4 flex justify-end">
                <button
                  onClick={() => setShowBookingModal(false)}
                  className="px-6 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-100 transition font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingMonitoring;