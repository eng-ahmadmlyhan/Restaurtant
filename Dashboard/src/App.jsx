import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';

import DashboardHome from './pages/DashboardHome';
import BookingsManagement from './pages/BookingsManagement';
import MenuManagement from './pages/MenuManagement';
import StaffManagement from './pages/StaffManagement';
import TableManagement from './pages/TableManagement';
import RestaurantLogin from './pages/RestaurantLogin';

import Sidebar from './components/Layout/Sidebar';
import Header from './components/Layout/Header';
import Footer from './components/Layout/Footer';
import Toast from './components/Common/Toast';

import { sanitizeRestaurantData } from './utils/safeRender';
import Profile from './pages/Restaurant/Profile';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

axios.interceptors.request.use(
  config => {
    const token = localStorage.getItem('restaurant_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    config.withCredentials = true;
    return config;
  },
  error => Promise.reject(error)
);

axios.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('restaurant_token');
      localStorage.removeItem('restaurant_data');
      localStorage.removeItem('restaurant_auth');
      
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

const App = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activePage, setActivePage] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);
  const [darkMode, setDarkMode] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const storedRestaurant = localStorage.getItem('restaurant_data');
    const storedAuth = localStorage.getItem('restaurant_auth');
    const token = localStorage.getItem('restaurant_token');
    
    if (storedRestaurant && storedAuth === 'true' && token) {
      try {
        const parsedRestaurant = JSON.parse(storedRestaurant);
        const safeRestaurant = sanitizeRestaurantData(parsedRestaurant);
        setRestaurant(safeRestaurant);
        setIsAuthenticated(true);
        verifyToken(token);
      } catch (e) {
        console.error('Error parsing restaurant data:', e);
        clearAuthData();
      }
    } else {
      clearAuthData();
    }
    setLoading(false);
  }, []);

  const verifyToken = async (token) => {
    try {
      const response = await axios.get(`${API_URL}/restaurants/auth/profile`);
      if (response.data.success) {
        const safeData = sanitizeRestaurantData(response.data.data);
        setRestaurant(safeData);
        localStorage.setItem('restaurant_data', JSON.stringify(safeData));
      }
    } catch (error) {
      console.error('Token verification failed:', error);
      if (error.response?.status === 401) {
        clearAuthData();
      }
    }
  };

  const clearAuthData = () => {
    localStorage.removeItem('restaurant_token');
    localStorage.removeItem('restaurant_data');
    localStorage.removeItem('restaurant_auth');
    localStorage.removeItem('restaurant_last_login');
    setIsAuthenticated(false);
    setRestaurant(null);
  };

  const handleLogin = (restaurantData, token) => {
    const safeData = sanitizeRestaurantData(restaurantData);
    setRestaurant(safeData);
    setIsAuthenticated(true);
    localStorage.setItem('restaurant_data', JSON.stringify(safeData));
    localStorage.setItem('restaurant_auth', 'true');
    localStorage.setItem('restaurant_token', token);
    localStorage.setItem('restaurant_last_login', new Date().toISOString());
    showToast('Login successful! Welcome back.', 'success');
  };

  const handleLogout = async () => {
    try {
      showToast('Logging out...', 'info');
      await axios.post(`${API_URL}/restaurants/auth/logout`);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      clearAuthData();
      showToast('Logged out successfully', 'success');
      setTimeout(() => {
        window.location.href = '/login';
      }, 1500);
    }
  };

  const handleNavigate = (page) => {
    if (page === 'logout') {
      handleLogout();
    } else {
      setActivePage(page);
      showToast(`Navigating to ${page}`, 'info');
    }
  };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark');
  };

  useEffect(() => {
    const token = localStorage.getItem('restaurant_token');
    if (token && isAuthenticated) {
      const interval = setInterval(async () => {
        try {
          const response = await axios.post(`${API_URL}/restaurants/auth/refresh-token`);
          if (response.data.success) {
            localStorage.setItem('restaurant_token', response.data.token);
          }
        } catch (error) {
          console.error('Token refresh failed:', error);
        }
      }, 25 * 60 * 1000);
      
      return () => clearInterval(interval);
    }
  }, [isAuthenticated]);

  const renderPage = () => {
    switch(activePage) {
      case 'dashboard':
        return <DashboardHome showToast={showToast} restaurant={restaurant} />;
      case 'bookings':
        return <BookingsManagement showToast={showToast} restaurant={restaurant} />;
      case 'menu':
        return <MenuManagement showToast={showToast} restaurant={restaurant} />;
      case 'staff':
        return <StaffManagement showToast={showToast} restaurant={restaurant} />;
      case 'tables':
        return <TableManagement showToast={showToast} restaurant={restaurant} />;
      case 'profile':
        return <Profile showToast={showToast} restaurant={restaurant} />;
      default:
        return <DashboardHome showToast={showToast} restaurant={restaurant} />;
    }
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            Loading Restaurant Portal...
          </p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className={`min-h-screen ${darkMode ? 'dark bg-gray-900' : 'bg-gray-50'}`}>
        
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}

        <Routes>
          <Route 
            path="/login" 
            element={
              <RestaurantLogin 
                onLogin={handleLogin}
                darkMode={darkMode}
                toggleDarkMode={toggleDarkMode}
                showToast={showToast}
              />
            } 
          />
          
          <Route
            path="/*"
            element={
              isAuthenticated ? (
                <div className="min-h-screen bg-gray-50 dark:bg-gray-900 font-sans flex">
                  
                  <Sidebar 
                    sidebarOpen={sidebarOpen} 
                    setSidebarOpen={setSidebarOpen} 
                    onNavigate={handleNavigate}
                    activePage={activePage}
                    restaurant={restaurant}
                  />

                  <main className="flex-1 flex flex-col min-h-screen overflow-y-auto">
                    
                    <Header 
                      setSidebarOpen={setSidebarOpen}
                      searchQuery={searchQuery}
                      setSearchQuery={setSearchQuery}
                      onNotification={() => showToast('Notifications', 'info')}
                      onFilter={() => showToast('Filter dashboard', 'info')}
                      onExport={() => showToast('Export report', 'info')}
                      restaurant={restaurant}
                      onLogout={handleLogout}
                      darkMode={darkMode}
                      toggleDarkMode={toggleDarkMode}
                    />

                    {renderPage()}

                    <Footer />
                  </main>
                </div>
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

export default App;