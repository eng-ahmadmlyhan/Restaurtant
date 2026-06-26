import React, { useState, useEffect } from 'react';
import { 
  Search, Bell, Download, Filter, MoreVertical, Calendar, 
  ShieldAlert, Activity, Users, Utensils, LayoutDashboard, 
  FileText, Settings, HelpCircle, CheckCircle2, AlertCircle, 
  Ban, ChevronLeft, ChevronRight, Shield, Clock, MapPin, Info,
  RefreshCw, Plus, Edit, Trash2, Copy, Mail, Phone,
  UserCheck, UserX, UserMinus, Lock, Unlock, Send,
  Printer, Grid, List, Moon, Sun, AlertTriangle, Check, X,
  Eye, Star, Award, TrendingUp, DollarSign, Loader
} from 'lucide-react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const BASE_URL = 'http://localhost:5000';

const getAvatarUrl = (user) => {
  if (!user) return null;
  
  if (user.avatar) {
    if (user.avatar.includes('ui-avatars.com') || user.avatar.includes('http')) {
      return user.avatar;
    }
    
    if (user.avatar.startsWith('/uploads')) {
      return `${BASE_URL}${user.avatar}`;
    }
    
    if (user.avatar.startsWith('/')) {
      return `${BASE_URL}${user.avatar}`;
    }
    
    return user.avatar;
  }
  
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || user.fullName || 'User')}&background=3b82f6&color=fff&bold=true&size=128`;
};

const handleImageError = (e, userName) => {
  e.target.onerror = null;
  e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(userName || 'User')}&background=3b82f6&color=fff&bold=true&size=128`;
};

const UsersManagement = () => {
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCity, setFilterCity] = useState('all');
  const [filterRole, setFilterRole] = useState('all');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [showNotification, setShowNotification] = useState(null);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [viewMode, setViewMode] = useState('table');
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 1
  });
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0
  });
  const [filters, setFilters] = useState({
    cities: [],
    roles: []
  });

  const getAuthToken = () => {
    return localStorage.getItem('token') || 
           localStorage.getItem('smarttable_token') || 
           sessionStorage.getItem('token') || 
           sessionStorage.getItem('smarttable_token');
  };

  const isAuthenticated = () => {
    const token = getAuthToken();
    return !!token;
  };

  const createAxiosConfig = () => {
    const token = getAuthToken();
    
    if (!token) {
      showNotificationMessage('error', 'Authentication required');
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

  const showNotificationMessage = (type, message) => {
    setShowNotification({ type, message });
    setTimeout(() => setShowNotification(null), 3000);
  };

  const fetchUsers = async () => {
    if (!isAuthenticated()) {
      showNotificationMessage('error', 'Session expired. Please login again');
      setTimeout(() => window.location.href = '/login', 2000);
      return;
    }

    try {
      setLoading(true);
      const config = createAxiosConfig();
      if (!config) return;

      const params = new URLSearchParams({
        page: currentPage,
        limit: itemsPerPage,
        ...(filterStatus !== 'all' && { status: filterStatus }),
        ...(filterRole !== 'all' && { role: filterRole }),
        ...(filterCity !== 'all' && { city: filterCity }),
        ...(searchQuery && { search: searchQuery })
      });

      const response = await axios.get(`${API_URL}/admin/users?${params}`, config);

      if (response.data.success) {
        setUsers(response.data.data || []);
        setPagination(response.data.pagination || {
          page: 1,
          limit: 10,
          total: 0,
          pages: 1
        });
        setFilters(response.data.filters || {
          cities: [],
          roles: []
        });
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      
      if (error.response?.status === 401) {
        showNotificationMessage('error', 'Session expired. Please login again');
        setTimeout(() => window.location.href = '/login', 2000);
      } else {
        showNotificationMessage('error', error.response?.data?.message || 'Error fetching users');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    if (!isAuthenticated()) return;

    try {
      const config = createAxiosConfig();
      if (!config) return;

      const response = await axios.get(`${API_URL}/admin/users/stats`, config);

      if (response.data.success) {
        setStats(response.data.data || {});
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  useEffect(() => {
    const token = getAuthToken();
    
    if (!token) {
      showNotificationMessage('error', 'Please login to access this page');
      setTimeout(() => window.location.href = '/login', 2000);
      return;
    }

    fetchUsers();
    fetchStats();
  }, []);

  useEffect(() => {
    if (isAuthenticated()) {
      fetchUsers();
    }
  }, [currentPage, filterStatus, filterRole, filterCity, searchQuery]);

  useEffect(() => {
    setFilterStatus(activeTab);
    setCurrentPage(1);
  }, [activeTab]);

  const handleViewUser = async (user) => {
    try {
      setLoading(true);
      const config = createAxiosConfig();
      if (!config) return;

      const response = await axios.get(`${API_URL}/admin/users/${user._id}`, config);

      if (response.data.success) {
        setSelectedUser(response.data.data);
        setShowViewModal(true);
      }
    } catch (error) {
      console.error('Error fetching user details:', error);
      showNotificationMessage('error', error.response?.data?.message || 'Error fetching user details');
    } finally {
      setLoading(false);
      setOpenDropdownId(null);
    }
  };

  const handleToggleStatus = async (user) => {
    try {
      setLoading(true);
      const config = createAxiosConfig();
      if (!config) return;

      const newStatus = user.status === 'active' ? 'inactive' : 'active';
      const response = await axios.patch(
        `${API_URL}/admin/users/${user._id}/status`,
        { status: newStatus },
        config
      );

      if (response.data.success) {
        showNotificationMessage('success', `${user.name} status changed to ${newStatus}`);
        fetchUsers();
        fetchStats();
      }
    } catch (error) {
      console.error('Error toggling status:', error);
      showNotificationMessage('error', error.response?.data?.message || 'Error updating status');
    } finally {
      setLoading(false);
      setOpenDropdownId(null);
    }
  };

  const handleRefresh = () => {
    fetchUsers();
    fetchStats();
    showNotificationMessage('info', 'Data refreshed');
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === currentUsers.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(currentUsers.map(u => u._id));
    }
  };

  const handleSelectUser = (id) => {
    if (selectedUsers.includes(id)) {
      setSelectedUsers(selectedUsers.filter(uid => uid !== id));
    } else {
      setSelectedUsers([...selectedUsers, id]);
    }
  };

  const handleApplyFilter = () => {
    setShowFilterMenu(false);
    setCurrentPage(1);
    showNotificationMessage('success', 'Filters applied');
  };

  const handleResetFilters = () => {
    setFilterStatus('all');
    setFilterRole('all');
    setFilterCity('all');
    setSearchQuery('');
    setActiveTab('all');
    setCurrentPage(1);
    showNotificationMessage('info', 'Filters reset');
  };

  const currentUsers = users;

  const cities = ['all', ...(filters.cities || [])];
  const roles = ['all', 'customer', 'restaurant_owner', 'admin'];
  const statuses = ['all', 'active', 'inactive', 'banned'];

  const getStatusBadge = (status) => {
    const statuses = {
      active: { label: 'Active', color: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800', icon: UserCheck },
      inactive: { label: 'Inactive', color: 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800', icon: UserMinus },
      banned: { label: 'Banned', color: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800', icon: Ban }
    };
    const { label, color, icon: Icon } = statuses[status] || statuses.inactive;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${color}`}>
        <Icon size={10} />
        {label}
      </span>
    );
  };

  const getRoleBadge = (role) => {
    const roles = {
      customer: { label: 'Customer', color: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800' },
      restaurant_owner: { label: 'Restaurant Owner', color: 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800' },
      admin: { label: 'Admin', color: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800' }
    };
    const { label, color } = roles[role] || roles.customer;
    return (
      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${color}`}>
        {label}
      </span>
    );
  };

  const UserMobileCard = ({ user }) => (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-3">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="relative">
            <img 
              src={getAvatarUrl(user)}
              alt={user.name || 'User'} 
              className="w-12 h-12 rounded-full object-cover border border-gray-200 dark:border-gray-600"
              onError={(e) => handleImageError(e, user.name)}
            />
            {user.status === 'active' && (
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-800"></span>
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-800 dark:text-white">{user.name}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{user.email}</p>
          </div>
        </div>
        <div className="flex gap-1">
          <button 
            onClick={() => handleViewUser(user)}
            className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition"
          >
            <Eye size={14} className="text-blue-600" />
          </button>
          <button 
            onClick={() => handleToggleStatus(user)}
            className={`p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition ${
              user.status === 'active' ? 'text-yellow-600' : 'text-green-600'
            }`}
          >
            {user.status === 'active' ? 
              <UserMinus size={14} /> : 
              <UserCheck size={14} />
            }
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
          <Phone size={12} />
          <span>{user.phone || 'No phone'}</span>
        </div>
        <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
          <MapPin size={12} />
          <span>{user.city || 'N/A'}</span>
        </div>
        <div className="flex items-center gap-1">
          {getRoleBadge(user.role)}
        </div>
        <div className="flex items-center gap-1">
          {getStatusBadge(user.status)}
        </div>
        <div className="col-span-2 flex items-center gap-1 text-gray-500 dark:text-gray-400">
          <Calendar size={12} />
          <span>Joined: {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="p-3 md:p-4 lg:p-6">
      {loading && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-lg flex items-center gap-3">
            <Loader className="w-5 h-5 animate-spin text-blue-600" />
            <span className="text-sm text-gray-700 dark:text-gray-300">Loading...</span>
          </div>
        </div>
      )}

      {showNotification && (
        <div className={`fixed top-4 right-4 z-50 p-3 md:p-4 rounded-lg shadow-lg animate-slideIn ${
          showNotification.type === 'success' 
            ? 'bg-green-50 border border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400' 
            : showNotification.type === 'warning'
            ? 'bg-orange-50 border border-orange-200 text-orange-800 dark:bg-orange-900/20 dark:border-orange-800 dark:text-orange-400'
            : showNotification.type === 'error'
            ? 'bg-red-50 border border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400'
            : 'bg-blue-50 border border-blue-200 text-blue-800 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-400'
        }`}>
          <div className="flex items-center gap-2">
            {showNotification.type === 'success' ? (
              <Check size={16} className="text-green-600 dark:text-green-400" />
            ) : showNotification.type === 'warning' ? (
              <AlertTriangle size={16} className="text-orange-600 dark:text-orange-400" />
            ) : showNotification.type === 'error' ? (
              <AlertCircle size={16} className="text-red-600 dark:text-red-400" />
            ) : (
              <Info size={16} className="text-blue-600 dark:text-blue-400" />
            )}
            <p className="text-xs md:text-sm font-medium">{showNotification.message}</p>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-gray-800 dark:text-white mb-1">
            User Management
          </h1>
          <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400">
            Manage and monitor all platform users, their roles and activities.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:flex-none">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 md:w-64"
            />
          </div>

          <button 
            onClick={handleRefresh}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition shrink-0"
          >
            <RefreshCw size={16} className="text-gray-600 dark:text-gray-400" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <div className="bg-white dark:bg-gray-800 p-3 md:p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <p className="text-xs md:text-sm text-gray-500 mb-1">Total Users</p>
          <p className="text-xl md:text-2xl font-bold text-gray-800 dark:text-white">{stats.totalUsers || 0}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-3 md:p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <p className="text-xs md:text-sm text-gray-500 mb-1">Active</p>
          <p className="text-xl md:text-2xl font-bold text-green-600">{stats.activeUsers || 0}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-3 md:p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <p className="text-xs md:text-sm text-gray-500 mb-1">Inactive</p>
          <p className="text-xl md:text-2xl font-bold text-yellow-600">{stats.inactiveUsers || 0}</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
        <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 w-full sm:w-auto">
          <button
            onClick={() => {
              setActiveTab('all');
              setCurrentPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
              activeTab === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            All Users ({stats.totalUsers || 0})
          </button>
          <button
            onClick={() => {
              setActiveTab('active');
              setCurrentPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
              activeTab === 'active'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            Active ({stats.activeUsers || 0})
          </button>
          <button
            onClick={() => {
              setActiveTab('inactive');
              setCurrentPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
              activeTab === 'inactive'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            Inactive ({stats.inactiveUsers || 0})
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative">
            <button 
              onClick={() => setShowFilterMenu(!showFilterMenu)}
              className="flex items-center gap-1 px-3 py-1.5 border border-gray-200 dark:border-gray-600 rounded-lg text-xs hover:bg-gray-50 dark:hover:bg-gray-700 transition bg-white dark:bg-gray-800"
            >
              <Filter size={12} />
              Filter
              {(filterStatus !== 'all' || filterRole !== 'all' || filterCity !== 'all') && (
                <span className="ml-1 w-1.5 h-1.5 bg-blue-600 rounded-full"></span>
              )}
            </button>
            
            {showFilterMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-30">
                <div className="p-3 border-b border-gray-200 dark:border-gray-700">
                  <h4 className="font-medium text-sm text-gray-800 dark:text-white">Filter Options</h4>
                </div>
                
                <div className="p-3">
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Status</label>
                  <select 
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full p-2 border border-gray-200 dark:border-gray-600 rounded-lg text-sm mb-3 bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                  >
                    {statuses.map(status => (
                      <option key={status} value={status}>
                        {status === 'all' ? 'All Status' : status.charAt(0).toUpperCase() + status.slice(1)}
                      </option>
                    ))}
                  </select>
                  
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">Role</label>
                  <select 
                    value={filterRole}
                    onChange={(e) => setFilterRole(e.target.value)}
                    className="w-full p-2 border border-gray-200 dark:border-gray-600 rounded-lg text-sm mb-3 bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                  >
                    {roles.map(role => (
                      <option key={role} value={role}>
                        {role === 'all' ? 'All Roles' : role === 'restaurant_owner' ? 'Restaurant Owner' : role.charAt(0).toUpperCase() + role.slice(1)}
                      </option>
                    ))}
                  </select>
                  
                  <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">City</label>
                  <select 
                    value={filterCity}
                    onChange={(e) => setFilterCity(e.target.value)}
                    className="w-full p-2 border border-gray-200 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                  >
                    {cities.map(city => (
                      <option key={city} value={city}>
                        {city === 'all' ? 'All Cities' : city}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="p-3 border-t border-gray-200 dark:border-gray-700 flex justify-between gap-2">
                  <button 
                    onClick={handleResetFilters}
                    className="flex-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 px-3 py-1.5 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                  >
                    Reset
                  </button>
                  <button 
                    onClick={handleApplyFilter}
                    className="flex-1 text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700"
                  >
                    Apply
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="hidden md:block bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left">
                  <input 
                    type="checkbox"
                    checked={selectedUsers.length === currentUsers.length && currentUsers.length > 0}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300">User</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300">Contact</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300">Location</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300">Role</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300">Joined</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {currentUsers.length > 0 ? (
                currentUsers.map((user) => (
                  <tr key={user._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition">
                    <td className="px-4 py-3">
                      <input 
                        type="checkbox"
                        checked={selectedUsers.includes(user._id)}
                        onChange={() => handleSelectUser(user._id)}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <img 
                            src={getAvatarUrl(user)}
                            alt={user.name || 'User'} 
                            className="w-8 h-8 rounded-full object-cover border border-gray-200 dark:border-gray-600"
                            onError={(e) => handleImageError(e, user.name)}
                          />
                          {user.status === 'active' && (
                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white dark:border-gray-800"></span>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-800 dark:text-white">{user.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Phone size={12} className="text-gray-400" />
                        <span className="text-xs text-gray-600 dark:text-gray-400">{user.phone || 'No phone'}</span>
                      </div>
                      {user.email && (
                        <div className="flex items-center gap-1 mt-1">
                          <Mail size={12} className="text-gray-400" />
                          <span className="text-xs text-gray-600 dark:text-gray-400 truncate max-w-[120px]">{user.email}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <MapPin size={12} className="text-gray-400" />
                        <span className="text-xs text-gray-600 dark:text-gray-400">{user.city || 'N/A'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {getRoleBadge(user.role)}
                    </td>
                    <td className="px-4 py-3">
                      {getStatusBadge(user.status)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-gray-600 dark:text-gray-400">
                        {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => handleViewUser(user)}
                          className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition group"
                          title="View Details"
                        >
                          <Eye size={16} className="text-blue-600 group-hover:scale-110 transition" />
                        </button>
                        
                        <button 
                          onClick={() => handleToggleStatus(user)}
                          className={`p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition group ${
                            user.status === 'active' ? 'text-yellow-600' : 'text-green-600'
                          }`}
                          title={user.status === 'active' ? 'Deactivate' : 'Activate'}
                        >
                          {user.status === 'active' ? 
                            <UserMinus size={16} className="group-hover:scale-110 transition" /> : 
                            <UserCheck size={16} className="group-hover:scale-110 transition" />
                          }
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                    {loading ? 'Loading users...' : 'No users found matching your filters'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pagination.total > 0 && (
          <div className="p-3 border-t border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row justify-between items-center gap-3">
            <span className="text-xs text-gray-500">
              Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} users
            </span>
            <div className="flex gap-2">
              <button 
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className={`p-1 rounded-lg transition ${
                  currentPage === 1 
                    ? 'opacity-50 cursor-not-allowed' 
                    : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <ChevronLeft size={14} className="text-gray-500" />
              </button>
              <span className="px-2 py-1 text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button 
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, pagination.pages))}
                disabled={currentPage === pagination.pages}
                className={`p-1 rounded-lg transition ${
                  currentPage === pagination.pages 
                    ? 'opacity-50 cursor-not-allowed' 
                    : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <ChevronRight size={14} className="text-gray-500" />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="md:hidden">
        {currentUsers.length > 0 ? (
          currentUsers.map((user) => (
            <UserMobileCard key={user._id} user={user} />
          ))
        ) : (
          <div className="text-center py-8 text-sm text-gray-500 dark:text-gray-400">
            {loading ? 'Loading users...' : 'No users found matching your filters'}
          </div>
        )}
        
        {pagination.total > 0 && (
          <div className="mt-4 flex justify-between items-center">
            <button 
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className={`px-3 py-2 rounded-lg text-sm ${
                currentPage === 1 
                  ? 'opacity-50 cursor-not-allowed bg-gray-100 dark:bg-gray-800' 
                  : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Page {pagination.page} of {pagination.pages}
            </span>
            <button 
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, pagination.pages))}
              disabled={currentPage === pagination.pages}
              className={`px-3 py-2 rounded-lg text-sm ${
                currentPage === pagination.pages 
                  ? 'opacity-50 cursor-not-allowed bg-gray-100 dark:bg-gray-800' 
                  : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {showViewModal && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60" onClick={() => setShowViewModal(false)} />
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-2xl relative z-10 max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white dark:bg-gray-800 p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
              <h3 className="font-bold text-gray-800 dark:text-white">User Details</h3>
              <button onClick={() => setShowViewModal(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                <X size={18} className="text-gray-500" />
              </button>
            </div>
            <div className="p-6">
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="relative self-center sm:self-auto">
                  <img 
                    src={getAvatarUrl(selectedUser)}
                    alt={selectedUser.name} 
                    className="w-20 h-20 rounded-full object-cover border-2 border-gray-200 dark:border-gray-700"
                    onError={(e) => handleImageError(e, selectedUser.name)}
                  />
                  {selectedUser.status === 'active' && (
                    <span className="absolute bottom-1 right-1 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white dark:border-gray-800"></span>
                  )}
                </div>
                <div className="text-center sm:text-left">
                  <h4 className="font-bold text-xl text-gray-800 dark:text-white mb-1">{selectedUser.name}</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2 break-all">{selectedUser.email}</p>
                  <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                    {getStatusBadge(selectedUser.status)}
                    {getRoleBadge(selectedUser.role)}
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1">
                    <Phone size={12} /> Phone
                  </p>
                  <p className="text-sm text-gray-800 dark:text-white break-all">{selectedUser.phone || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1">
                    <MapPin size={12} /> City
                  </p>
                  <p className="text-sm text-gray-800 dark:text-white">{selectedUser.city || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1">
                    <Calendar size={12} /> Joined Date
                  </p>
                  <p className="text-sm text-gray-800 dark:text-white">
                    {selectedUser.createdAt ? new Date(selectedUser.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    }) : 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1">
                    <Clock size={12} /> Last Active
                  </p>
                  <p className="text-sm text-gray-800 dark:text-white">
                    {selectedUser.lastLogin ? new Date(selectedUser.lastLogin).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    }) : 'Never'}
                  </p>
                </div>
              </div>

              {selectedUser.address && (
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Address</p>
                  <p className="text-sm text-gray-800 dark:text-white break-words">
                    {selectedUser.address.street && `${selectedUser.address.street}, `}
                    {selectedUser.address.city && `${selectedUser.address.city}, `}
                    {selectedUser.address.state && `${selectedUser.address.state}, `}
                    {selectedUser.address.zipCode && `${selectedUser.address.zipCode}`}
                  </p>
                </div>
              )}

              {selectedUser.restaurant && (
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Restaurant</p>
                  <p className="text-sm text-gray-800 dark:text-white break-words">{selectedUser.restaurant}</p>
                </div>
              )}
            </div>
            <div className="sticky bottom-0 bg-white dark:bg-gray-800 p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end">
              <button 
                onClick={() => setShowViewModal(false)}
                className="px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersManagement;