import React, { createContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

const API_URL = 'http://localhost:5000/api';

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('userToken'));

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  const fetchUserProfile = useCallback(async () => {
    const storedToken = localStorage.getItem('userToken');
    const storedUser = localStorage.getItem('user');

    if (storedToken && storedUser) {
      try {
        axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
        const response = await axios.get(`${API_URL}/users/profile`, {
          withCredentials: true,
          timeout: 5000
        });
        
        if (response.data.success) {
          setUser(response.data.user);
          setIsAuthenticated(true);
          localStorage.setItem('user', JSON.stringify(response.data.user));
        }
      } catch (error) {
        console.warn('Failed to fetch fresh profile, using cached data:', error);
        try {
          const parsedUser = JSON.parse(storedUser);
          setUser(parsedUser);
          setIsAuthenticated(true);
        } catch (parseError) {
          console.error('Failed to parse stored user:', parseError);
          localStorage.removeItem('userToken');
          localStorage.removeItem('user');
        }
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchUserProfile();
  }, [fetchUserProfile]);

  const login = async (email, password) => {
    try {
      const response = await axios.post(`${API_URL}/users/login`, {
        email,
        password
      }, {
        withCredentials: true,
        timeout: 10000
      });

      const { token, user } = response.data;

      localStorage.setItem('userToken', token);
      localStorage.setItem('user', JSON.stringify(user));

      setToken(token);
      setUser(user);
      setIsAuthenticated(true);

      return { success: true, user };
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Login failed');
    }
  };

  const register = async (userData) => {
    try {
      const response = await axios.post(`${API_URL}/users/register`, userData, {
        withCredentials: true,
        timeout: 10000
      });

      const { token, user } = response.data;

      localStorage.setItem('userToken', token);
      localStorage.setItem('user', JSON.stringify(user));

      setToken(token);
      setUser(user);
      setIsAuthenticated(true);

      return { success: true, user };
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Registration failed');
    }
  };

  const logout = async () => {
    try {
      await axios.post(`${API_URL}/users/logout`, {}, {
        withCredentials: true,
        timeout: 5000
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('userToken');
      localStorage.removeItem('user');
      setToken(null);
      setUser(null);
      setIsAuthenticated(false);
      
      delete axios.defaults.headers.common['Authorization'];
    }
  };

  const updateProfile = async (profileData) => {
    try {
      const response = await axios.put(`${API_URL}/users/profile`, profileData, {
        withCredentials: true,
        timeout: 10000
      });

      const updatedUser = response.data.user;
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));

      return updatedUser;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to update profile');
    }
  };

  const changePassword = async (passwordData) => {
    try {
      await axios.post(`${API_URL}/users/change-password`, {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      }, {
        withCredentials: true,
        timeout: 10000
      });
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to change password');
    }
  };

  const fetchUserActivities = async () => {
    try {
      const response = await axios.get(`${API_URL}/users/activities`, {
        withCredentials: true,
        timeout: 5000
      });
      return response.data.activities;
    } catch (error) {
      console.error('Failed to fetch activities:', error);
      return [];
    }
  };

  const uploadAvatar = async (file) => {
    try {
      const formData = new FormData();
      formData.append('avatar', file);

      console.log('📤 Uploading avatar...', {
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type
      });

      const response = await axios.post(`${API_URL}/users/upload-avatar`, formData, {
        withCredentials: true,
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        timeout: 30000,
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          console.log(`📊 Upload progress: ${percentCompleted}%`);
        }
      });

      console.log('✅ Upload response:', response.data);

      if (response.data.success) {
        const updatedUser = response.data.user;
        
        setUser(updatedUser);
        
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        if (updatedUser.avatar) {
          const imageUrl = updatedUser.avatar.startsWith('http') 
            ? updatedUser.avatar 
            : `${API_URL.replace('/api', '')}${updatedUser.avatar}?t=${Date.now()}`;
          
          try {
            await axios.get(imageUrl, { timeout: 5000 });
            console.log('✅ Avatar URL is accessible:', imageUrl);
          } catch (imgError) {
            console.warn('⚠️ Avatar URL might not be accessible:', imgError.message);
          }
        }
        
        return updatedUser;
      } else {
        throw new Error(response.data.message || 'Failed to upload avatar');
      }
    } catch (error) {
      console.error('❌ Upload avatar error:', error);
      
      if (error.code === 'ECONNABORTED') {
        throw new Error('Upload timeout. Please try again with a smaller image.');
      }
      
      if (error.response) {
        throw new Error(error.response.data?.message || 'Failed to upload avatar');
      } else if (error.request) {
        throw new Error('No response from server. Please check your connection.');
      } else {
        throw new Error(error.message || 'Failed to upload avatar');
      }
    }
  };

  const addToFavorites = async (restaurantId) => {
    try {
      const response = await axios.post(`${API_URL}/users/favorites/${restaurantId}`, {}, {
        withCredentials: true,
        timeout: 10000
      });

      setUser(prev => ({
        ...prev,
        favorites: response.data.favorites
      }));

      localStorage.setItem('user', JSON.stringify({
        ...user,
        favorites: response.data.favorites
      }));

      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to add to favorites');
    }
  };

  const removeFromFavorites = async (restaurantId) => {
    try {
      const response = await axios.delete(`${API_URL}/users/favorites/${restaurantId}`, {
        withCredentials: true,
        timeout: 10000
      });

      setUser(prev => ({
        ...prev,
        favorites: response.data.favorites
      }));

      localStorage.setItem('user', JSON.stringify({
        ...user,
        favorites: response.data.favorites
      }));

      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to remove from favorites');
    }
  };

  const refreshAvatar = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/users/profile`, {
        withCredentials: true,
        timeout: 5000
      });
      
      if (response.data.success) {
        const updatedUser = response.data.user;
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        return updatedUser.avatar;
      }
    } catch (error) {
      console.error('Failed to refresh avatar:', error);
    }
  }, []);

  return (
    <AuthContext.Provider value={{
      isAuthenticated,
      user,
      loading,
      token,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
      fetchUserActivities,
      addToFavorites,
      removeFromFavorites,
      uploadAvatar,
      refreshAvatar
    }}>
      {children}
    </AuthContext.Provider>
  );
};