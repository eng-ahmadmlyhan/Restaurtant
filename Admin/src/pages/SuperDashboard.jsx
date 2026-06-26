import React, { useState, useEffect, useCallback } from 'react';
import { 
  Search, Bell, Download, Filter, MoreVertical, Calendar, 
  Shield, Activity, Users, Utensils, LayoutDashboard, 
  FileText, Settings, HelpCircle, CheckCircle2, AlertCircle, 
  ChevronLeft, ChevronRight, Clock, MapPin, Star, Info,
  RefreshCw, Eye, Edit, Trash2, Copy, Mail, Phone,
  ArrowUpRight, ArrowDownRight, TrendingUp, DollarSign,
  Printer, Grid, List, AlertTriangle, Check, X, Plus,
  BarChart3, PieChart, LineChart, Wallet, CreditCard,
  TrendingDown, Award, Target, Globe, Smartphone, Ban,
  User, Calendar as CalendarIcon, Clock as ClockIcon, Users as UsersIcon
} from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const SuperDashboard = () => {
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState({
    stats: {
      totalRevenue: 0,
      totalBookings: 0,
      totalUsers: 0,
      totalRestaurants: 0,
      activeUsers: 0,
      activeRestaurants: 0,
      pendingRestaurants: 0,
      completedBookings: 0,
      confirmedBookings: 0,
      averageRating: 0,
      totalCommission: 0,
      averageBookingValue: 0,
      inactiveUsers: 0,
      bannedUsers: 0,
      restaurantOwners: 0,
      admins: 0,
      customers: 0,
      todayBookings: 0,
      todayRevenue: 0,
      newUsersToday: 0,
      pendingApprovals: 0
    },
    revenueData: [],
    bookingData: [],
    recentBookings: [],
    topRestaurants: [],
    recentUsers: [],
    statusDistribution: {
      restaurants: {},
      bookings: {},
      users: {}
    },
    changes: {
      revenue: '0',
      bookings: '0',
      users: '0',
      restaurants: '0'
    }
  });

  const [timeRange, setTimeRange] = useState('month');
  const [bookingsViewMode, setBookingsViewMode] = useState('table');
  const [usersViewMode, setUsersViewMode] = useState('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotification, setShowNotification] = useState(null);
  const [selectedChart, setSelectedChart] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);
  const [chartType, setChartType] = useState('bar');
  const [token, setToken] = useState(localStorage.getItem('smarttable_token') || localStorage.getItem('token'));
  const [authChecked, setAuthChecked] = useState(false);

  const getAuthToken = () => {
    return localStorage.getItem('smarttable_token') || 
           localStorage.getItem('token') || 
           sessionStorage.getItem('smarttable_token') || 
           sessionStorage.getItem('token');
  };

  const isAuthenticated = () => {
    const token = getAuthToken();
    return !!token;
  };

  const createAxiosConfig = () => {
    const token = getAuthToken();
    
    if (!token) {
      showNotificationMessage('Authentication required', 'error');
      return null;
    }

    return {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      withCredentials: true
    };
  };

  useEffect(() => {
    const token = getAuthToken();
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = () => {
    const storedToken = getAuthToken();
    const storedUser = localStorage.getItem('smarttable_user');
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

  const fetchUserStats = async (config) => {
    try {
      const usersResponse = await axios.get(`${API_URL}/admin/users/stats`, config);
      
      if (usersResponse.data && usersResponse.data.success) {
        const userData = usersResponse.data.data || {};
        return {
          totalUsers: userData.totalUsers || 0,
          activeUsers: userData.activeUsers || 0,
          inactiveUsers: userData.inactiveUsers || 0,
          bannedUsers: userData.bannedUsers || 0,
          restaurantOwners: userData.restaurantOwners || 0,
          admins: userData.admins || 0,
          customers: userData.customers || 0
        };
      }
      return {
        totalUsers: 0,
        activeUsers: 0,
        inactiveUsers: 0,
        bannedUsers: 0,
        restaurantOwners: 0,
        admins: 0,
        customers: 0
      };
    } catch (error) {
      console.error('Error fetching user stats:', error);
      return {
        totalUsers: 0,
        activeUsers: 0,
        inactiveUsers: 0,
        bannedUsers: 0,
        restaurantOwners: 0,
        admins: 0,
        customers: 0
      };
    }
  };

  const fetchRecentUsers = async (config) => {
    try {
      const recentUsersResponse = await axios.get(
        `${API_URL}/admin/users?page=1&limit=10&sortBy=createdAt&sortOrder=desc`,
        config
      );
      return recentUsersResponse.data?.data || [];
    } catch (error) {
      console.error('Error fetching recent users:', error);
      return [];
    }
  };

  const fetchNewUsersToday = async (config) => {
    try {
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      
      const response = await axios.get(
        `${API_URL}/admin/users?page=1&limit=1000&fromDate=${todayStr}&toDate=${todayStr}`,
        config
      );
      
      return response.data?.data?.length || 0;
    } catch (error) {
      console.error('Error fetching new users today:', error);
      return 0;
    }
  };

  const fetchBookingAnalytics = async (config, range) => {
    try {
      const bookingsResponse = await axios.get(
        `${API_URL}/admin/bookings/analytics?period=${range}`,
        config
      );
      
      if (bookingsResponse.data && bookingsResponse.data.success) {
        const data = bookingsResponse.data.data || {};
        return {
          general: {
            total: data.general?.total || 0,
            totalRevenue: data.general?.totalRevenue || 0,
            avgBookingValue: data.general?.avgBookingValue || 0,
            completedBookings: data.general?.completedBookings || 0,
            confirmedBookings: data.general?.confirmedBookings || 0,
            statusDistribution: data.general?.statusDistribution || {}
          }
        };
      }
      return {
        general: {
          total: 0,
          totalRevenue: 0,
          avgBookingValue: 0,
          completedBookings: 0,
          confirmedBookings: 0,
          statusDistribution: {}
        }
      };
    } catch (error) {
      console.error('Error fetching booking analytics:', error);
      return {
        general: {
          total: 0,
          totalRevenue: 0,
          avgBookingValue: 0,
          completedBookings: 0,
          confirmedBookings: 0,
          statusDistribution: {}
        }
      };
    }
  };

  const fetchTodayBookings = async (config) => {
    try {
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      
      const response = await axios.get(
        `${API_URL}/admin/bookings?page=1&limit=1000&startDate=${todayStr}&endDate=${todayStr}`,
        config
      );
      
      let todayBookings = 0;
      let todayRevenue = 0;
      
      if (response.data && response.data.success) {
        const bookings = response.data.data || [];
        todayBookings = bookings.length;
        todayRevenue = bookings.reduce((sum, booking) => sum + (booking.totals?.total || 0), 0);
      }
      
      return { todayBookings, todayRevenue };
    } catch (error) {
      console.error('Error fetching today bookings:', error);
      return { todayBookings: 0, todayRevenue: 0 };
    }
  };

  const fetchRestaurantStats = async (config, range) => {
    try {
      const restaurantsResponse = await axios.get(
        `${API_URL}/admin/restaurants/stats/overview?period=${range}`,
        config
      );
      
      if (restaurantsResponse.data && restaurantsResponse.data.success) {
        const statsData = restaurantsResponse.data.data?.overview?.[0] || {};
        return {
          totalRestaurants: statsData.totalRestaurants || 0,
          activeRestaurants: statsData.activeRestaurants || 0,
          pendingRestaurants: statsData.pendingRestaurants || 0,
          averageRating: statsData.averageRating || 0,
          totalCommission: statsData.totalCommission || 0,
          statusDistribution: restaurantsResponse.data.data?.statusDistribution || {}
        };
      }
      return {
        totalRestaurants: 0,
        activeRestaurants: 0,
        pendingRestaurants: 0,
        averageRating: 0,
        totalCommission: 0,
        statusDistribution: {}
      };
    } catch (error) {
      console.error('Error fetching restaurant stats:', error);
      return {
        totalRestaurants: 0,
        activeRestaurants: 0,
        pendingRestaurants: 0,
        averageRating: 0,
        totalCommission: 0,
        statusDistribution: {}
      };
    }
  };

  const fetchRecentBookings = async (config) => {
    try {
      const recentBookingsResponse = await axios.get(
        `${API_URL}/admin/bookings?page=1&limit=10&status=confirmed`,
        config
      );
      return recentBookingsResponse.data?.data || [];
    } catch (error) {
      console.error('Error fetching recent bookings:', error);
      return [];
    }
  };

  const fetchTopRestaurants = async (config) => {
    try {
      const restaurantsListResponse = await axios.get(
        `${API_URL}/admin/restaurants?page=1&limit=10&sortBy=rating&sortOrder=desc`,
        config
      );
      
      if (restaurantsListResponse.data && restaurantsListResponse.data.success) {
        const restaurants = (restaurantsListResponse.data.data || []);
        return restaurants
          .filter(r => r.rating > 0)
          .sort((a, b) => (b.rating || 0) - (a.rating || 0))
          .slice(0, 5)
          .map(r => ({
            _id: r._id,
            name: r.name,
            rating: r.rating || 0,
            bookings: r.totalBookings || 0,
            revenue: r.revenue || 0,
            growth: 0
          }));
      }
      return [];
    } catch (error) {
      console.error('Error fetching top restaurants:', error);
      return [];
    }
  };

  const fetchMonthlyRevenueData = async (config) => {
    try {
      const months = [];
      const monthsNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      
      for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const monthName = monthsNames[date.getMonth()];
        const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
        const endDate = new Date(year, month, 0).toISOString().split('T')[0];
        
        months.push({ year, month, name: monthName, startDate, endDate });
      }
      
      const monthlyData = await Promise.all(
        months.map(async ({ name, startDate, endDate }) => {
          try {
            const response = await axios.get(
              `${API_URL}/admin/bookings?page=1&limit=1000&startDate=${startDate}&endDate=${endDate}`,
              config
            );
            
            let revenue = 0;
            let bookingsCount = 0;
            
            if (response.data && response.data.success) {
              const bookings = response.data.data || [];
              bookingsCount = bookings.length;
              revenue = bookings.reduce((sum, b) => sum + (b.totals?.total || 0), 0);
            }
            
            return { month: name, revenue, bookings: bookingsCount };
          } catch (error) {
            console.error(`Error fetching data for ${name}:`, error);
            return { month: name, revenue: 0, bookings: 0 };
          }
        })
      );
      
      return monthlyData;
    } catch (error) {
      console.error('Error fetching monthly revenue:', error);
      return [];
    }
  };

  const fetchPreviousPeriodStats = async (config, currentRange) => {
    try {
      const now = new Date();
      let previousStartDate, previousEndDate;
      
      switch(currentRange) {
        case 'day':
          previousStartDate = new Date(now);
          previousStartDate.setDate(now.getDate() - 2);
          previousEndDate = new Date(now);
          previousEndDate.setDate(now.getDate() - 1);
          break;
        case 'week':
          previousStartDate = new Date(now);
          previousStartDate.setDate(now.getDate() - 14);
          previousEndDate = new Date(now);
          previousEndDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          previousStartDate = new Date(now);
          previousStartDate.setMonth(now.getMonth() - 2);
          previousEndDate = new Date(now);
          previousEndDate.setMonth(now.getMonth() - 1);
          break;
        case 'year':
          previousStartDate = new Date(now);
          previousStartDate.setFullYear(now.getFullYear() - 2);
          previousEndDate = new Date(now);
          previousEndDate.setFullYear(now.getFullYear() - 1);
          break;
        default:
          previousStartDate = new Date(now);
          previousStartDate.setMonth(now.getMonth() - 2);
          previousEndDate = new Date(now);
          previousEndDate.setMonth(now.getMonth() - 1);
      }
      
      const startStr = previousStartDate.toISOString().split('T')[0];
      const endStr = previousEndDate.toISOString().split('T')[0];
      
      const bookingsResponse = await axios.get(
        `${API_URL}/admin/bookings?page=1&limit=1000&startDate=${startStr}&endDate=${endStr}`,
        config
      );
      
      let totalRevenue = 0;
      let totalBookings = 0;
      
      if (bookingsResponse.data?.success) {
        const bookings = bookingsResponse.data.data || [];
        totalBookings = bookings.length;
        totalRevenue = bookings.reduce((sum, b) => sum + (b.totals?.total || 0), 0);
      }
      
      const usersResponse = await axios.get(
        `${API_URL}/admin/users?page=1&limit=1000&fromDate=${startStr}&toDate=${endStr}`,
        config
      );
      
      const totalUsers = usersResponse.data?.data?.length || 0;
      
      return {
        totalRevenue,
        totalBookings,
        totalUsers
      };
    } catch (error) {
      console.error('Error fetching previous period stats:', error);
      return { totalRevenue: 0, totalBookings: 0, totalUsers: 0 };
    }
  };

  const calculateChangePercentage = (current, previous) => {
    if (previous === 0) return current > 0 ? '+100' : '0';
    const change = ((current - previous) / previous) * 100;
    return (change > 0 ? '+' : '') + change.toFixed(1);
  };

  const fetchDashboardData = useCallback(async () => {
    if (!isAuthenticated()) {
      handleAuthError();
      return;
    }

    setRefreshing(true);
    try {
      const config = createAxiosConfig();
      if (!config) {
        setLoading(false);
        setRefreshing(false);
        return;
      }

      const [
        userStats,
        recentUsers,
        bookingAnalytics,
        restaurantStats,
        recentBookings,
        topRestaurants,
        todayBookingsData,
        newUsersToday,
        monthlyRevenueData,
        previousPeriodStats
      ] = await Promise.all([
        fetchUserStats(config),
        fetchRecentUsers(config),
        fetchBookingAnalytics(config, timeRange),
        fetchRestaurantStats(config, timeRange),
        fetchRecentBookings(config),
        fetchTopRestaurants(config),
        fetchTodayBookings(config),
        fetchNewUsersToday(config),
        fetchMonthlyRevenueData(config),
        fetchPreviousPeriodStats(config, timeRange)
      ]);

      console.log('All data fetched successfully:', {
        userStats,
        bookingAnalytics,
        restaurantStats,
        todayBookingsData,
        newUsersToday,
        monthlyRevenueDataLength: monthlyRevenueData.length
      });

      const revenueChange = calculateChangePercentage(
        bookingAnalytics.general.totalRevenue,
        previousPeriodStats.totalRevenue
      );
      
      const bookingsChange = calculateChangePercentage(
        bookingAnalytics.general.total,
        previousPeriodStats.totalBookings
      );
      
      const usersChange = calculateChangePercentage(
        userStats.totalUsers,
        previousPeriodStats.totalUsers
      );
      
      const restaurantsChange = calculateChangePercentage(
        restaurantStats.totalRestaurants,
        restaurantStats.totalRestaurants > 0 ? restaurantStats.totalRestaurants - 5 : 0
      );

      setDashboardData({
        stats: {
          totalRevenue: bookingAnalytics.general.totalRevenue || 0,
          totalBookings: bookingAnalytics.general.total || 0,
          totalUsers: userStats.totalUsers || 0,
          totalRestaurants: restaurantStats.totalRestaurants || 0,
          activeUsers: userStats.activeUsers || 0,
          inactiveUsers: userStats.inactiveUsers || 0,
          bannedUsers: userStats.bannedUsers || 0,
          restaurantOwners: userStats.restaurantOwners || 0,
          admins: userStats.admins || 0,
          customers: userStats.customers || 0,
          activeRestaurants: restaurantStats.activeRestaurants || 0,
          pendingRestaurants: restaurantStats.pendingRestaurants || 0,
          completedBookings: bookingAnalytics.general.completedBookings || 0,
          confirmedBookings: bookingAnalytics.general.confirmedBookings || 0,
          averageRating: restaurantStats.averageRating || 0,
          totalCommission: restaurantStats.totalCommission || 0,
          averageBookingValue: bookingAnalytics.general.avgBookingValue || 0,
          todayBookings: todayBookingsData.todayBookings,
          todayRevenue: todayBookingsData.todayRevenue,
          newUsersToday: newUsersToday,
          pendingApprovals: restaurantStats.pendingRestaurants || 0
        },
        revenueData: monthlyRevenueData,
        bookingData: monthlyRevenueData.map(d => ({ month: d.month, bookings: d.bookings })),
        recentBookings: recentBookings,
        recentUsers: recentUsers,
        topRestaurants: topRestaurants,
        statusDistribution: {
          bookings: bookingAnalytics.general.statusDistribution || {},
          restaurants: restaurantStats.statusDistribution || {},
          users: {
            active: userStats.activeUsers || 0,
            inactive: userStats.inactiveUsers || 0,
            banned: userStats.bannedUsers || 0
          }
        },
        changes: {
          revenue: revenueChange,
          bookings: bookingsChange,
          users: usersChange,
          restaurants: restaurantsChange
        }
      });

      showNotificationMessage('Dashboard data updated successfully', 'success');
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      
      if (error.response?.status === 401) {
        handleAuthError();
      } else {
        showNotificationMessage('Failed to load dashboard data. Please try again.', 'error');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [timeRange]);

  useEffect(() => {
    if (authChecked) {
      fetchDashboardData();
    }
  }, [authChecked, timeRange]);

  const showNotificationMessage = (message, type) => {
    setShowNotification({ type, message });
    setTimeout(() => setShowNotification(null), 3000);
  };

  const handleRefresh = () => {
    fetchDashboardData();
  };

  const handleTimeRangeChange = (range) => {
    setTimeRange(range);
    showNotificationMessage(`Switched to ${range} view`, 'info');
  };

  const handleChartTypeChange = (type) => {
    setChartType(type);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  const formatNumber = (num) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const getStatusBadge = (status) => {
    const statuses = {
      confirmed: { label: 'Confirmed', color: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle2 },
      pending: { label: 'Pending', color: 'bg-yellow-100 text-yellow-700 border-yellow-200', icon: Clock },
      completed: { label: 'Completed', color: 'bg-blue-100 text-blue-700 border-blue-200', icon: Check },
      cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-700 border-red-200', icon: X },
      active: { label: 'Active', color: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle2 },
      inactive: { label: 'Inactive', color: 'bg-gray-100 text-gray-700 border-gray-200', icon: X },
      banned: { label: 'Banned', color: 'bg-red-100 text-red-700 border-red-200', icon: Ban },
      premium: { label: 'Premium', color: 'bg-purple-100 text-purple-700 border-purple-200', icon: Award },
      basic: { label: 'Basic', color: 'bg-blue-100 text-blue-700 border-blue-200', icon: Target }
    };
    const statusInfo = statuses[status] || { 
      label: status, 
      color: 'bg-gray-100 text-gray-700 border-gray-200', 
      icon: Info 
    };
    const Icon = statusInfo.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${statusInfo.color}`}>
        <Icon size={10} />
        {statusInfo.label}
      </span>
    );
  };

  const getRoleBadge = (role) => {
    const roles = {
      customer: { label: 'Customer', color: 'bg-blue-100 text-blue-700 border-blue-200' },
      restaurant_owner: { label: 'Restaurant Owner', color: 'bg-purple-100 text-purple-700 border-purple-200' },
      admin: { label: 'Admin', color: 'bg-amber-100 text-amber-700 border-amber-200' }
    };
    const { label, color } = roles[role] || roles.customer;
    return (
      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${color}`}>
        {label}
      </span>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const renderBarChart = () => {
    if (!dashboardData.revenueData.length) {
      return (
        <div className="h-48 flex items-center justify-center text-gray-400">
          No revenue data available
        </div>
      );
    }

    const maxRevenue = Math.max(...dashboardData.revenueData.map(d => d.revenue));
    
    return (
      <div className="h-48 flex items-end justify-between gap-2">
        {dashboardData.revenueData.map((data, index) => (
          <div key={index} className="flex-1 flex flex-col items-center gap-1 group">
            <div className="relative w-full">
              <div 
                className="w-full bg-gradient-to-t from-blue-500 to-blue-400 rounded-t-lg transition-all duration-300 hover:from-blue-600 hover:to-blue-500 cursor-pointer"
                style={{ height: maxRevenue ? `${(data.revenue / maxRevenue) * 120}px` : '20px' }}
                onClick={() => setSelectedChart(data.month)}
              >
                <div className="opacity-0 group-hover:opacity-100 absolute -top-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[8px] rounded py-0.5 px-1 whitespace-nowrap z-10">
                  {formatCurrency(data.revenue)}
                </div>
              </div>
            </div>
            <span className="text-[10px] text-gray-500">{data.month}</span>
          </div>
        ))}
      </div>
    );
  };

  const renderLineChart = () => {
    if (!dashboardData.revenueData.length) {
      return (
        <div className="h-48 flex items-center justify-center text-gray-400">
          No revenue data available
        </div>
      );
    }

    const maxRevenue = Math.max(...dashboardData.revenueData.map(d => d.revenue));
    const minRevenue = Math.min(...dashboardData.revenueData.map(d => d.revenue));
    
    return (
      <div className="h-48 relative">
        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <linearGradient id="lineGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
            </linearGradient>
          </defs>
          
          {dashboardData.revenueData.length > 0 && (
            <>
              <polygon
                points={`0,100 ${dashboardData.revenueData.map((data, index) => {
                  const x = (index / (dashboardData.revenueData.length - 1)) * 100;
                  const y = maxRevenue > minRevenue 
                    ? 100 - ((data.revenue - minRevenue) / (maxRevenue - minRevenue)) * 80
                    : 50;
                  return `${x},${y}`;
                }).join(' ')} 100,100`}
                fill="url(#lineGradient)"
              />
              
              <polyline
                points={dashboardData.revenueData.map((data, index) => {
                  const x = (index / (dashboardData.revenueData.length - 1)) * 100;
                  const y = maxRevenue > minRevenue 
                    ? 100 - ((data.revenue - minRevenue) / (maxRevenue - minRevenue)) * 80
                    : 50;
                  return `${x},${y}`;
                }).join(' ')}
                fill="none"
                stroke="#3B82F6"
                strokeWidth="2"
              />
              
              {dashboardData.revenueData.map((data, index) => {
                const x = (index / (dashboardData.revenueData.length - 1)) * 100;
                const y = maxRevenue > minRevenue 
                  ? 100 - ((data.revenue - minRevenue) / (maxRevenue - minRevenue)) * 80
                  : 50;
                return (
                  <g key={index}>
                    <circle
                      cx={x}
                      cy={y}
                      r="2"
                      fill="#3B82F6"
                      className="cursor-pointer hover:r-3 transition-all"
                      onClick={() => setSelectedChart(data.month)}
                    />
                    <circle
                      cx={x}
                      cy={y}
                      r="4"
                      fill="white"
                      stroke="#3B82F6"
                      strokeWidth="1.5"
                      className="cursor-pointer opacity-0 hover:opacity-100 transition-opacity"
                      onClick={() => setSelectedChart(data.month)}
                    />
                  </g>
                );
              })}
            </>
          )}
        </svg>

        <div className="flex justify-between mt-2 px-1">
          {dashboardData.revenueData.map((data, index) => (
            <span key={index} className="text-[10px] text-gray-500">
              {data.month}
            </span>
          ))}
        </div>

        {selectedChart && (
          <div className="absolute top-0 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs rounded-lg py-1 px-2">
            {dashboardData.revenueData.find(d => d.month === selectedChart)?.revenue 
              ? formatCurrency(dashboardData.revenueData.find(d => d.month === selectedChart)?.revenue)
              : ''}
          </div>
        )}
      </div>
    );
  };

  const renderBookingsTable = () => {
    const filteredBookings = dashboardData.recentBookings.filter(booking => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          booking.bookingNumber?.toLowerCase().includes(query) ||
          booking.restaurantName?.toLowerCase().includes(query) ||
          booking.customerInfo?.name?.toLowerCase().includes(query)
        );
      }
      return true;
    });

    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentBookings = filteredBookings.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredBookings.length / itemsPerPage);

    return (
      <>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px]">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Booking ID</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Restaurant</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Customer</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Date</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Time</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Amount</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {currentBookings.length > 0 ? (
                currentBookings.map((booking) => (
                  <tr key={booking._id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-2 text-xs font-medium text-blue-600">{booking.bookingNumber || 'N/A'}</td>
                    <td className="px-4 py-2 text-xs text-gray-800">{booking.restaurantName || 'N/A'}</td>
                    <td className="px-4 py-2 text-xs text-gray-600">
                      {booking.customerInfo?.name || booking.user?.name || 'N/A'}
                    </td>
                    <td className="px-4 py-2 text-xs text-gray-600">{booking.date ? formatDate(booking.date) : 'N/A'}</td>
                    <td className="px-4 py-2 text-xs text-gray-600">{booking.time || 'N/A'}</td>
                    <td className="px-4 py-2 text-xs font-medium text-gray-800">
                      {formatCurrency(booking.totals?.total || 0)}
                    </td>
                    <td className="px-4 py-2">{getStatusBadge(booking.status)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-gray-500">
                    No bookings found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {filteredBookings.length > 0 && (
          <div className="p-3 border-t border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-3">
            <span className="text-xs text-gray-500">
              Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredBookings.length)} of {filteredBookings.length}
            </span>
            <div className="flex gap-2">
              <button 
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className={`p-1 rounded-lg transition ${
                  currentPage === 1 
                    ? 'opacity-50 cursor-not-allowed' 
                    : 'hover:bg-gray-100'
                }`}
              >
                <ChevronLeft size={14} className="text-gray-500" />
              </button>
              <span className="px-2 py-1 text-xs bg-blue-50 text-blue-600 rounded">
                Page {currentPage} of {totalPages}
              </span>
              <button 
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className={`p-1 rounded-lg transition ${
                  currentPage === totalPages 
                    ? 'opacity-50 cursor-not-allowed' 
                    : 'hover:bg-gray-100'
                }`}
              >
                <ChevronRight size={14} className="text-gray-500" />
              </button>
            </div>
          </div>
        )}
      </>
    );
  };

  const renderBookingsCards = () => {
    const filteredBookings = dashboardData.recentBookings.filter(booking => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          booking.bookingNumber?.toLowerCase().includes(query) ||
          booking.restaurantName?.toLowerCase().includes(query) ||
          booking.customerInfo?.name?.toLowerCase().includes(query)
        );
      }
      return true;
    });

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
        {filteredBookings.length > 0 ? (
          filteredBookings.map((booking) => (
            <div key={booking._id} className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-all p-4">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="text-xs text-gray-500">Booking ID</p>
                  <p className="text-sm font-medium text-blue-600">{booking.bookingNumber || 'N/A'}</p>
                </div>
                {getStatusBadge(booking.status)}
              </div>
              
              <div className="space-y-2 mb-3">
                <div className="flex items-center gap-2">
                  <Utensils size={14} className="text-gray-400" />
                  <span className="text-sm font-medium text-gray-800">{booking.restaurantName || 'N/A'}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <User size={14} className="text-gray-400" />
                  <span className="text-sm text-gray-600">{booking.customerInfo?.name || booking.user?.name || 'N/A'}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <CalendarIcon size={14} className="text-gray-400" />
                  <span className="text-sm text-gray-600">{booking.date ? formatDate(booking.date) : 'N/A'}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <ClockIcon size={14} className="text-gray-400" />
                  <span className="text-sm text-gray-600">{booking.time || 'N/A'}</span>
                </div>
              </div>
              
              <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                <span className="text-xs text-gray-500">Total Amount</span>
                <span className="text-sm font-bold text-gray-800">{formatCurrency(booking.totals?.total || 0)}</span>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full text-center py-8 text-gray-500">
            No bookings found
          </div>
        )}
      </div>
    );
  };

  const renderUsersTable = () => {
    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">User</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Email</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Role</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Status</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {dashboardData.recentUsers.slice(0, 5).map((user) => (
              <tr key={user._id} className="hover:bg-gray-50 transition">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <img 
                      src={user.avatar || `https://ui-avatars.com/api/?name=${user.name}&background=3b82f6&color=fff&bold=true`} 
                      alt={user.name} 
                      className="w-6 h-6 rounded-full object-cover"
                    />
                    <span className="text-xs font-medium text-gray-800">{user.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-gray-600">{user.email}</td>
                <td className="px-4 py-3">{getRoleBadge(user.role)}</td>
                <td className="px-4 py-3">{getStatusBadge(user.status)}</td>
                <td className="px-4 py-3 text-xs text-gray-600">{formatDate(user.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderUsersCards = () => {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
        {dashboardData.recentUsers.slice(0, 6).map((user) => (
          <div key={user._id} className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-all p-4">
            <div className="flex items-center gap-3 mb-3">
              <img 
                src={user.avatar || `https://ui-avatars.com/api/?name=${user.name}&background=3b82f6&color=fff&bold=true`} 
                alt={user.name} 
                className="w-10 h-10 rounded-full object-cover"
              />
              <div className="flex-1">
                <h4 className="text-sm font-medium text-gray-800">{user.name}</h4>
                <p className="text-xs text-gray-500">{user.email}</p>
              </div>
            </div>
            
            <div className="flex justify-between items-center mb-2">
              {getRoleBadge(user.role)}
              {getStatusBadge(user.status)}
            </div>
            
            <div className="flex items-center gap-2 text-xs text-gray-500 mt-2">
              <CalendarIcon size={12} />
              <span>Joined {formatDate(user.createdAt)}</span>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const stats = [
    {
      title: 'Total Revenue',
      value: formatCurrency(dashboardData.stats.totalRevenue),
      change: dashboardData.changes.revenue,
      trend: parseFloat(dashboardData.changes.revenue) >= 0 ? 'up' : 'down',
      icon: DollarSign,
      color: 'blue',
      bg: 'bg-blue-50',
      details: `Avg: ${formatCurrency(dashboardData.stats.averageBookingValue)}`
    },
    {
      title: 'Total Bookings',
      value: formatNumber(dashboardData.stats.totalBookings),
      change: dashboardData.changes.bookings,
      trend: parseFloat(dashboardData.changes.bookings) >= 0 ? 'up' : 'down',
      icon: Calendar,
      color: 'purple',
      bg: 'bg-purple-50',
      details: `${formatNumber(dashboardData.stats.completedBookings)} completed`
    },
    {
      title: 'Total Users',
      value: formatNumber(dashboardData.stats.totalUsers),
      change: dashboardData.changes.users,
      trend: parseFloat(dashboardData.changes.users) >= 0 ? 'up' : 'down',
      icon: Users,
      color: 'cyan',
      bg: 'bg-cyan-50',
      details: `${formatNumber(dashboardData.stats.activeUsers)} active`
    },
    {
      title: 'Restaurants',
      value: formatNumber(dashboardData.stats.totalRestaurants),
      change: dashboardData.changes.restaurants,
      trend: parseFloat(dashboardData.changes.restaurants) >= 0 ? 'up' : 'down',
      icon: Utensils,
      color: 'indigo',
      bg: 'bg-indigo-50',
      details: `${dashboardData.stats.pendingRestaurants} pending approval`
    }
  ];

  if (!authChecked || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-2xl shadow-lg">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading dashboard data...</p>
          <p className="text-sm text-gray-400 mt-2">Please wait</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 bg-gray-50 min-h-screen">
      {showNotification && (
        <div className={`fixed top-4 right-4 z-50 p-3 md:p-4 rounded-lg shadow-lg animate-slideIn ${
          showNotification.type === 'success' 
            ? 'bg-green-50 border border-green-200 text-green-800' 
            : showNotification.type === 'error'
            ? 'bg-red-50 border border-red-200 text-red-800'
            : 'bg-blue-50 border border-blue-200 text-blue-800'
        }`}>
          <div className="flex items-center gap-2">
            {showNotification.type === 'success' ? (
              <Check size={16} className="text-green-600" />
            ) : showNotification.type === 'error' ? (
              <AlertTriangle size={16} className="text-red-600" />
            ) : (
              <Info size={16} className="text-blue-600" />
            )}
            <p className="text-xs md:text-sm font-medium">{showNotification.message}</p>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-1 flex items-center gap-2">
            <LayoutDashboard className="text-blue-600" size={28} />
            Dashboard Overview
          </h1>
          <p className="text-sm text-gray-500">
            Welcome back! Here's what's happening with your platform today.
            {refreshing && <span className="ml-2 text-blue-600">(Refreshing...)</span>}
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="flex bg-gray-100 rounded-lg p-0.5">
            {['day', 'week', 'month', 'year'].map((range) => (
              <button
                key={range}
                onClick={() => handleTimeRangeChange(range)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize ${
                  timeRange === range
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {range === 'day' ? '24h' : range === 'week' ? '7d' : range === 'month' ? '30d' : '12m'}
              </button>
            ))}
          </div>

          <button 
            onClick={handleRefresh}
            disabled={refreshing}
            className={`p-2 hover:bg-gray-100 rounded-lg transition ${
              refreshing ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <RefreshCw size={16} className={`text-gray-600 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="text-xs text-gray-500 mb-1">{stat.title}</p>
                <h3 className="text-xl font-bold text-gray-800">{stat.value}</h3>
                <div className={`flex items-center gap-1 mt-1 text-xs font-medium ${
                  stat.trend === 'up' ? 'text-green-600' : stat.trend === 'down' ? 'text-red-600' : 'text-gray-500'
                }`}>
                  {stat.trend === 'up' && <ArrowUpRight size={14} />}
                  {stat.trend === 'down' && <ArrowDownRight size={14} />}
                  <span>{stat.change}%</span>
                </div>
              </div>
              <div className={`p-2 rounded-lg ${stat.bg}`}>
                <stat.icon className={`text-${stat.color}-600`} size={20} />
              </div>
            </div>
            <p className="text-xs text-gray-500">{stat.details}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="bg-white p-3 rounded-lg border border-gray-200 hover:shadow-md transition">
          <p className="text-xs text-gray-500">Today's Bookings</p>
          <p className="text-lg font-bold text-blue-600">{dashboardData.stats.todayBookings || 0}</p>
          <p className="text-[10px] text-gray-400 mt-1">Bookings today</p>
        </div>
        <div className="bg-white p-3 rounded-lg border border-gray-200 hover:shadow-md transition">
          <p className="text-xs text-gray-500">New Users Today</p>
          <p className="text-lg font-bold text-purple-600">{dashboardData.stats.newUsersToday || 0}</p>
          <p className="text-[10px] text-gray-400 mt-1">Registered today</p>
        </div>
        <div className="bg-white p-3 rounded-lg border border-gray-200 hover:shadow-md transition">
          <p className="text-xs text-gray-500">Pending Approvals</p>
          <p className="text-lg font-bold text-amber-600">{dashboardData.stats.pendingApprovals || 0}</p>
          <p className="text-[10px] text-amber-600 mt-1">Need attention</p>
        </div>
      </div>

      {dashboardData.stats.totalUsers > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-white p-3 rounded-lg border border-gray-200">
            <p className="text-xs text-gray-500">Active Users</p>
            <p className="text-lg font-bold text-green-600">{formatNumber(dashboardData.stats.activeUsers)}</p>
            <p className="text-[10px] text-gray-400 mt-1">{((dashboardData.stats.activeUsers / dashboardData.stats.totalUsers) * 100 || 0).toFixed(1)}% of total</p>
          </div>
          <div className="bg-white p-3 rounded-lg border border-gray-200">
            <p className="text-xs text-gray-500">Inactive</p>
            <p className="text-lg font-bold text-yellow-600">{formatNumber(dashboardData.stats.inactiveUsers)}</p>
          </div>
          <div className="bg-white p-3 rounded-lg border border-gray-200">
            <p className="text-xs text-gray-500">Banned</p>
            <p className="text-lg font-bold text-red-600">{formatNumber(dashboardData.stats.bannedUsers)}</p>
          </div>
          <div className="bg-white p-3 rounded-lg border border-gray-200">
            <p className="text-xs text-gray-500">Restaurant Owners</p>
            <p className="text-lg font-bold text-purple-600">{formatNumber(dashboardData.stats.restaurantOwners)}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-blue-50 rounded-lg">
                <TrendingUp size={16} className="text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-800">
                {chartType === 'bar' ? 'Monthly Revenue' : 'Revenue Trend'}
              </h3>
            </div>
            <div className="flex gap-1 bg-gray-100 rounded-lg p-0.5">
              <button 
                onClick={() => handleChartTypeChange('bar')}
                className={`p-1.5 rounded-lg transition-all ${
                  chartType === 'bar' 
                    ? 'bg-white text-blue-600 shadow-sm' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                title="Bar Chart"
              >
                <BarChart3 size={16} />
              </button>
              <button 
                onClick={() => handleChartTypeChange('line')}
                className={`p-1.5 rounded-lg transition-all ${
                  chartType === 'line' 
                    ? 'bg-white text-blue-600 shadow-sm' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                title="Line Chart"
              >
                <LineChart size={16} />
              </button>
            </div>
          </div>

          {chartType === 'bar' ? renderBarChart() : renderLineChart()}

          <div className="flex justify-between mt-4 pt-3 border-t border-gray-200">
            <div>
              <p className="text-xs text-gray-500">Average Revenue</p>
              <p className="text-sm font-bold text-gray-800">
                {dashboardData.stats.averageBookingValue > 0 
                  ? formatCurrency(dashboardData.stats.averageBookingValue * 30)
                  : formatCurrency(0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Total Bookings</p>
              <p className="text-sm font-bold text-gray-800">
                {formatNumber(dashboardData.stats.totalBookings)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Commission</p>
              <p className="text-sm font-bold text-green-600">
                {formatCurrency(dashboardData.stats.totalCommission)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 bg-amber-50 rounded-lg">
              <Star size={16} className="text-amber-600" />
            </div>
            <h3 className="font-semibold text-gray-800">Top Restaurants</h3>
          </div>

          <div className="space-y-3">
            {dashboardData.topRestaurants.length > 0 ? (
              dashboardData.topRestaurants.map((restaurant, index) => (
                <div key={restaurant._id || index} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg transition cursor-pointer"
                     onClick={() => showNotificationMessage(`Viewing ${restaurant.name} details`, 'info')}>
                  <div className="flex items-center gap-2">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      index === 0 ? 'bg-amber-100 text-amber-700' :
                      index === 1 ? 'bg-gray-100 text-gray-700' :
                      index === 2 ? 'bg-orange-100 text-orange-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      #{index + 1}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-800">{restaurant.name}</p>
                      <div className="flex items-center gap-1">
                        <Star size={8} className="text-amber-400 fill-amber-400" />
                        <span className="text-[10px] text-gray-500">{restaurant.rating?.toFixed(1) || '0.0'}</span>
                        <span className="text-[10px] text-gray-400">•</span>
                        <span className="text-[10px] text-gray-500">{restaurant.bookings || 0} bookings</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-gray-800">{formatCurrency(restaurant.revenue || 0)}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center text-gray-500 py-4">No restaurant data available</p>
            )}
          </div>

          <button 
            onClick={() => navigate('/admin/restaurants')}
            className="w-full mt-3 text-xs text-blue-600 hover:text-blue-700 font-medium text-center"
          >
            View All Restaurants →
          </button>
        </div>
      </div>

      {dashboardData.recentUsers.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mb-6">
          <div className="p-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex items-center gap-2">
              <Users size={16} className="text-blue-600" />
              <h3 className="font-semibold text-gray-800">Recent Users</h3>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="flex bg-gray-100 rounded-lg p-0.5">
                <button 
                  onClick={() => setUsersViewMode('table')}
                  className={`p-1.5 rounded-lg transition ${
                    usersViewMode === 'table'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-600'
                  }`}
                  title="Table View"
                >
                  <List size={14} />
                </button>
                <button 
                  onClick={() => setUsersViewMode('cards')}
                  className={`p-1.5 rounded-lg transition ${
                    usersViewMode === 'cards'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-600'
                  }`}
                  title="Cards View"
                >
                  <Grid size={14} />
                </button>
              </div>
              
              <button 
                onClick={() => navigate('/admin/users')}
                className="text-xs text-blue-600 hover:text-blue-700"
              >
                View All →
              </button>
            </div>
          </div>
          
          {usersViewMode === 'table' ? renderUsersTable() : renderUsersCards()}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-gray-500" />
            <h3 className="font-semibold text-gray-800">Recent Bookings</h3>
          </div>
          
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-none">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
              <input
                type="text"
                placeholder="Search bookings..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full sm:w-64 pl-7 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            
            <div className="flex bg-gray-100 rounded-lg p-0.5">
              <button 
                onClick={() => setBookingsViewMode('table')}
                className={`p-1.5 rounded-lg transition ${
                  bookingsViewMode === 'table'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600'
                }`}
                title="Table View"
              >
                <List size={14} />
              </button>
              <button 
                onClick={() => setBookingsViewMode('cards')}
                className={`p-1.5 rounded-lg transition ${
                  bookingsViewMode === 'cards'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600'
                }`}
                title="Cards View"
              >
                <Grid size={14} />
              </button>
            </div>
          </div>
        </div>

        {bookingsViewMode === 'table' ? renderBookingsTable() : renderBookingsCards()}
      </div>
    </div>
  );
};

export default SuperDashboard;