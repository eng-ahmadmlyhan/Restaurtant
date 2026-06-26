import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { LogOut, Home, Users, Utensils, Calendar, FileText, Settings, HelpCircle, LayoutDashboard, Menu, X, Moon, Sun } from 'lucide-react';
import axios from 'axios';

import SuperDashboard from './pages/SuperDashboard';
import UsersManagement from './pages/UsersManagement';
import RestaurantsManagement from './pages/RestaurantsManagement';
import MonitorBookings from './pages/MonitorBookings';

import Login from './pages/Login';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

axios.defaults.withCredentials = true;
axios.defaults.baseURL = API_URL;

axios.interceptors.request.use(
  config => {
    const token = localStorage.getItem('smarttable_token') || 
                  localStorage.getItem('token') || 
                  sessionStorage.getItem('smarttable_token') ||
                  sessionStorage.getItem('token');
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('📤 Request with token:', config.url, token.substring(0, 20) + '...');
    } else {
      console.log('📤 Request without token:', config.url);
    }
    
    return config;
  },
  error => {
    return Promise.reject(error);
  }
);

axios.interceptors.response.use(
  response => response,
  error => {
    console.log('📥 Response error:', error.response?.status, error.config?.url);
    
    if (error.response?.status === 401) {
      const isLoginPage = window.location.pathname.includes('/login');
      
      if (!isLoginPage) {
        console.log('🔒 Unauthorized - clearing auth data');
        clearAllAuthData();
        
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

const clearAllAuthData = () => {
  localStorage.removeItem('smarttable_token');
  localStorage.removeItem('smarttable_user');
  localStorage.removeItem('smarttable_auth');
  localStorage.removeItem('token');
  sessionStorage.removeItem('smarttable_token');
  sessionStorage.removeItem('token');
};

const App = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
  }, [darkMode]);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = localStorage.getItem('smarttable_token') || 
                     localStorage.getItem('token') ||
                     sessionStorage.getItem('smarttable_token') ||
                     sessionStorage.getItem('token');
        
        const storedUser = localStorage.getItem('smarttable_user');
        const storedAuth = localStorage.getItem('smarttable_auth');

        console.log('🔍 Checking auth - Token exists:', !!token);
        console.log('🔍 Checking auth - User exists:', !!storedUser);
        console.log('🔍 Checking auth - Auth flag:', storedAuth);

        if (token && storedUser && storedAuth === 'true') {
          console.log('🔍 Verifying token with backend...');
          const response = await axios.get('/auth/verify').catch(err => {
            console.error('Verification error:', err.response?.data || err.message);
            return null;
          });
          
          if (response && response.data.success) {
            console.log('✅ Token verified successfully');
            setUser(JSON.parse(storedUser));
            setIsAuthenticated(true);
          } else {
            console.log('❌ Token verification failed');
            clearAllAuthData();
          }
        } else {
          console.log('❌ Missing auth data');
          clearAllAuthData();
        }
      } catch (error) {
        console.error('Auth verification error:', error);
        clearAllAuthData();
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const handleLogin = (userData, token) => {
    console.log('✅ Login successful - Saving token and user data');
    
    setUser(userData);
    setIsAuthenticated(true);
    
    localStorage.setItem('smarttable_user', JSON.stringify(userData));
    localStorage.setItem('smarttable_auth', 'true');
    localStorage.setItem('smarttable_token', token);
    
    localStorage.setItem('token', token);
    
    sessionStorage.setItem('smarttable_token', token);
    sessionStorage.setItem('token', token);
    
    console.log('💾 Token saved:', token.substring(0, 20) + '...');
    console.log('💾 User saved:', userData.email);
  };

  const handleLogout = async () => {
    console.log('🚪 Logging out...');
    
    try {
      await axios.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      setIsAuthenticated(false);
      clearAllAuthData();
      window.location.href = '/login';
    }
  };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Loading SmartTable Platform...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className={`min-h-screen ${darkMode ? 'dark bg-gray-900' : 'bg-gray-50'}`}>
        <Routes>
          <Route 
            path="/login" 
            element={
              <Login 
                onLogin={handleLogin} 
                darkMode={darkMode}
                toggleDarkMode={toggleDarkMode}
              />
            } 
          />
          
          <Route
            path="/*"
            element={
              isAuthenticated ? (
                <AuthenticatedLayout 
                  user={user} 
                  onLogout={handleLogout}
                  sidebarOpen={sidebarOpen}
                  setSidebarOpen={setSidebarOpen}
                  darkMode={darkMode}
                  toggleDarkMode={toggleDarkMode}
                />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
        </Routes>
      </div>
    </Router>
  );
};

const AuthenticatedLayout = ({ user, onLogout, sidebarOpen, setSidebarOpen, darkMode, toggleDarkMode }) => {
  const navigate = useNavigate();
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  const menuItems = [
    { path: '/', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
    { path: '/users', icon: <Users size={18} />, label: 'Users' },
    { path: '/restaurants', icon: <Utensils size={18} />, label: 'Restaurants' },
    { path: '/bookings', icon: <Calendar size={18} />, label: 'Bookings' },
  ];

  const handleNavigation = (path) => {
    navigate(path);
    setCurrentPath(path);
    setSidebarOpen(false);
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`
        fixed lg:static inset-y-0 left-0 z-40
        w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700
        transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        flex flex-col h-full
      `}>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">ST</span>
              </div>
              <div>
                <h1 className="font-bold text-gray-800 dark:text-white text-sm">SmartTable</h1>
                <p className="text-[10px] text-gray-500 dark:text-gray-400">Admin Panel</p>
              </div>
            </div>
            <button 
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg lg:hidden"
            >
              <X size={16} className="text-gray-600 dark:text-gray-300" />
            </button>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          {menuItems.map((item) => (
            <button
              key={item.path}
              onClick={() => handleNavigation(item.path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors mb-1 ${
                currentPath === item.path
                  ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          
          <div className="flex gap-2">
            <button 
              onClick={onLogout}
              className="flex-1 p-2 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors flex items-center justify-center gap-1"
            >
              <LogOut size={14} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between lg:justify-end">
          <button 
            onClick={() => setSidebarOpen(true)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg lg:hidden"
          >
            <Menu size={20} className="text-gray-600 dark:text-gray-300" />
          </button>
          
          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-xs text-gray-500 dark:text-gray-400">System Online</span>
            </div>
            <div className="h-4 w-px bg-gray-200 dark:bg-gray-700 hidden lg:block"></div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400 hidden sm:block">
                Last login: {new Date().toLocaleDateString()}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900">
          <Routes>
            <Route path="/" element={<SuperDashboard />} />
            <Route path="/users" element={<UsersManagement />} />
            <Route path="/restaurants" element={<RestaurantsManagement />} />
            <Route path="/bookings" element={<MonitorBookings />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export default App;