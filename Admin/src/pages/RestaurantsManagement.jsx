import React, { useState, useEffect } from 'react';
import { 
  Search, Bell, Download, Filter, MoreVertical, MapPin, Star, Clock,
  CheckCircle, XCircle, AlertCircle, Plus, Edit, Trash2, Eye, Copy,
  Mail, Phone, Globe, DollarSign, CreditCard, Award, TrendingUp,
  Users, Calendar, Utensils, LayoutDashboard, FileText, Settings,
  HelpCircle, Menu, X, ChevronLeft, ChevronRight, RefreshCw,
  Lock, Unlock, Ban, Check, AlertTriangle, Info, Printer,
  Grid, List, Moon, Sun, Shield, Percent, Wallet, Upload, ImageIcon,
  BarChart, PieChart, TrendingDown, ThumbsUp, MessageCircle, Flag,
  Images, Camera, Trash, Edit2, Maximize2, SlidersHorizontal, Key
} from 'lucide-react';
import axios from 'axios';
import AddRestaurantModal from '../components/AddRestaurantModal';
import EditRestaurantModal from '../components/EditRestaurantModal';
import ChangePasswordModal from '../components/ChangePasswordModal';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30000,
});

const ImageWithFallback = ({ src, alt, className, fallbackSrc, ...props }) => {
  const [imgSrc, setImgSrc] = useState(null);
  const [error, setError] = useState(false);
  
  const defaultImage = `${API_BASE_URL}/uploads/restaurants/default-restaurant.jpg`;
  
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
      console.warn('Invalid image path:', src);
      setImgSrc(defaultImage);
    }
    
    setError(false);
  }, [src]);

  const handleError = () => {
    if (!error) {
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

const RatingStars = ({ rating, size = 14 }) => {
  const fullStars = Math.floor(rating);
  const halfStar = rating % 1 >= 0.5;
  const emptyStars = 5 - fullStars - (halfStar ? 1 : 0);
  
  return (
    <div className="flex items-center gap-0.5">
      {[...Array(fullStars)].map((_, i) => (
        <Star key={`full-${i}`} size={size} className="text-yellow-500 fill-yellow-500" />
      ))}
      {halfStar && (
        <div className="relative">
          <Star size={size} className="text-gray-300 dark:text-gray-600" />
          <div className="absolute inset-0 overflow-hidden w-1/2">
            <Star size={size} className="text-yellow-500 fill-yellow-500" />
          </div>
        </div>
      )}
      {[...Array(emptyStars)].map((_, i) => (
        <Star key={`empty-${i}`} size={size} className="text-gray-300 dark:text-gray-600" />
      ))}
    </div>
  );
};

const getStatusBadge = (status) => {
  const statuses = {
    active: { label: 'Active', color: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800', icon: CheckCircle },
    pending: { label: 'Pending', color: 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800', icon: Clock },
    inactive: { label: 'Inactive', color: 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700', icon: XCircle },
    closed: { label: 'Closed', color: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800', icon: Ban }
  };
  const { label, color, icon: Icon } = statuses[status] || statuses.inactive;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${color}`}>
      <Icon size={10} />
      {label}
    </span>
  );
};

const RestaurantsManagement = () => {
  const [activeTab, setActiveTab] = useState('all');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showNotification, setShowNotification] = useState(null);
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCity, setFilterCity] = useState('all');
  const [filterRating, setFilterRating] = useState('all');
  const [selectedRestaurants, setSelectedRestaurants] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(8);
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [showImagePreviewModal, setShowImagePreviewModal] = useState(false);
  
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [selectedRestaurantForPassword, setSelectedRestaurantForPassword] = useState(null);
  
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [selectedReview, setSelectedReview] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState(null);
  
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [imageCaption, setImageCaption] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [authError, setAuthError] = useState(false);
  const [reviewReply, setReviewReply] = useState('');
  
  const [filters, setFilters] = useState({
    cities: [],
    categories: [],
    statusCounts: {}
  });
  const [stats, setStats] = useState({
    totalRestaurants: 0,
    activeRestaurants: 0,
    pendingRestaurants: 0,
    totalRevenue: 0,
    averageRating: 0,
    totalRatings: 0,
    restaurantsWithRatings: 0
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 8,
    total: 0,
    pages: 1,
    hasNextPage: false,
    hasPrevPage: false
  });

  const [restaurants, setRestaurants] = useState([]);

  const getAuthToken = () => {
    return localStorage.getItem('token') || 
           localStorage.getItem('smarttable_token') || 
           sessionStorage.getItem('token') || 
           sessionStorage.getItem('smarttable_token');
  };

  const isAuthenticated = () => {
    return !!getAuthToken();
  };

  const getAuthHeaders = () => {
    const token = getAuthToken();
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  };

  const showNotificationMessage = (type, message) => {
    setShowNotification({ type, message });
    setTimeout(() => setShowNotification(null), 3000);
  };

  const handleOpenChangePassword = (restaurant) => {
    setSelectedRestaurantForPassword(restaurant);
    setShowChangePasswordModal(true);
    setOpenDropdownId(null);
  };

  const handlePasswordChangeSuccess = (message) => {
    showNotificationMessage('success', message);
    fetchRestaurants();
    fetchStats();
  };

  const fetchRestaurants = async () => {
    if (!isAuthenticated()) {
      setAuthError(true);
      showNotificationMessage('error', 'Session expired. Please login again');
      setTimeout(() => {
        window.location.href = '/login';
      }, 2000);
      return;
    }

    try {
      setLoading(true);

      const params = new URLSearchParams({
        page: currentPage,
        limit: itemsPerPage,
        ...(filterStatus !== 'all' && { status: filterStatus }),
        ...(filterCity !== 'all' && { city: filterCity }),
        ...(filterRating !== 'all' && { rating: filterRating }),
        ...(searchQuery && { search: searchQuery })
      });

      const response = await apiClient.get(`/api/admin/restaurants?${params}`, {
        headers: getAuthHeaders()
      });
      
      if (response.data.success) {
        setRestaurants(response.data.data || []);
        setPagination(response.data.pagination || {
          page: 1,
          limit: 8,
          total: 0,
          pages: 1,
          hasNextPage: false,
          hasPrevPage: false
        });
        setFilters(response.data.filters || {
          cities: [],
          categories: [],
          statusCounts: {}
        });
        
        const statsData = response.data.stats || {};
        setStats({
          totalRestaurants: statsData.totalRestaurants || 0,
          activeRestaurants: statsData.activeRestaurants || 0,
          pendingRestaurants: statsData.pendingRestaurants || 0,
          totalRevenue: statsData.totalRevenue || 0,
          averageRating: statsData.averageRating || 0,
          totalRatings: statsData.totalRatings || 0,
          restaurantsWithRatings: statsData.restaurantsWithRatings || 0
        });
      }
    } catch (error) {
      console.error('Error fetching restaurants:', error);
      
      if (error.response?.status === 401) {
        setAuthError(true);
        localStorage.removeItem('token');
        localStorage.removeItem('smarttable_token');
        localStorage.removeItem('smarttable_user');
        localStorage.removeItem('smarttable_auth');
        
        showNotificationMessage('error', 'Session expired. Please login again');
        setTimeout(() => {
          window.location.href = '/login';
        }, 2000);
      } else {
        showNotificationMessage('error', error.response?.data?.message || 'Error fetching restaurants');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    if (!isAuthenticated()) return;

    try {
      setStatsLoading(true);
      const response = await apiClient.get('/api/admin/restaurants/stats/overview', {
        headers: getAuthHeaders()
      });
      
      if (response.data.success && response.data.data) {
        const overview = response.data.data.overview?.[0] || {};
        
        setStats({
          totalRestaurants: overview.totalRestaurants || 0,
          activeRestaurants: overview.activeRestaurants || 0,
          pendingRestaurants: overview.pendingRestaurants || 0,
          totalRevenue: overview.totalRevenue || 0,
          averageRating: overview.avgRating || 0,
          totalRatings: overview.totalRatings || 0,
          restaurantsWithRatings: overview.restaurantsWithRatings || 0
        });
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  const handleViewRestaurant = async (restaurant) => {
    try {
      setLoading(true);
      const response = await apiClient.get(
        `/api/admin/restaurants/${restaurant._id}/full`,
        { headers: getAuthHeaders() }
      );
      if (response.data.success) {
        setSelectedRestaurant(response.data.data);
        setShowViewModal(true);
      }
    } catch (error) {
      console.error('View error:', error);
      showNotificationMessage('error', error.response?.data?.message || 'Error fetching restaurant details');
    } finally {
      setLoading(false);
      setOpenDropdownId(null);
    }
  };

  const handleEditRestaurant = (restaurant) => {
    setSelectedRestaurantId(restaurant._id);
    setShowEditModal(true);
    setOpenDropdownId(null);
  };

  const handleDeleteRestaurant = (restaurant) => {
    setSelectedRestaurant(restaurant);
    setShowDeleteConfirm(true);
    setOpenDropdownId(null);
  };

  const handleConfirmDelete = async () => {
    try {
      setLoading(true);
      const response = await apiClient.delete(
        `/api/admin/restaurants/${selectedRestaurant._id}`,
        { headers: getAuthHeaders() }
      );
      if (response.data.success) {
        showNotificationMessage('success', `${selectedRestaurant.name} deleted successfully`);
        fetchRestaurants();
        fetchStats();
      }
    } catch (error) {
      console.error('Delete error:', error);
      showNotificationMessage('error', error.response?.data?.message || 'Error deleting restaurant');
    } finally {
      setLoading(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleToggleStatus = async (restaurant) => {
    try {
      const newStatus = restaurant.status === 'active' ? 'inactive' : 'active';
      const response = await apiClient.patch(
        `/api/admin/restaurants/${restaurant._id}/status`,
        { status: newStatus },
        { headers: getAuthHeaders() }
      );

      if (response.data.success) {
        showNotificationMessage('success', `${restaurant.name} status changed to ${newStatus}`);
        fetchRestaurants();
        fetchStats();
      }
    } catch (error) {
      console.error('Toggle status error:', error);
      showNotificationMessage('error', error.response?.data?.message || 'Error updating status');
    }
    setOpenDropdownId(null);
  };

  const handleViewReviews = (restaurant) => {
    setSelectedRestaurant(restaurant);
    setShowReviewModal(true);
    setOpenDropdownId(null);
  };

  const handleReplyToReview = (review) => {
    setSelectedReview(review);
    setReviewReply('');
  };

  const submitReviewReply = async () => {
    if (!reviewReply.trim()) {
      showNotificationMessage('error', 'Please enter a reply');
      return;
    }

    try {
      setLoading(true);
      const response = await apiClient.post(
        `/api/admin/restaurants/${selectedRestaurant._id}/reviews/${selectedReview._id}/reply`,
        { reply: reviewReply },
        { headers: getAuthHeaders() }
      );

      if (response.data.success) {
        showNotificationMessage('success', 'Reply added successfully');
        setSelectedReview(null);
        setReviewReply('');
        handleViewRestaurant(selectedRestaurant);
      }
    } catch (error) {
      console.error('Reply error:', error);
      showNotificationMessage('error', error.response?.data?.message || 'Error adding reply');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveReview = async (review) => {
    try {
      setLoading(true);
      const response = await apiClient.patch(
        `/api/admin/restaurants/${selectedRestaurant._id}/reviews/${review._id}/approve`,
        {},
        { headers: getAuthHeaders() }
      );

      if (response.data.success) {
        showNotificationMessage('success', 'Review approved successfully');
        handleViewRestaurant(selectedRestaurant);
      }
    } catch (error) {
      console.error('Approve review error:', error);
      showNotificationMessage('error', error.response?.data?.message || 'Error approving review');
    } finally {
      setLoading(false);
    }
  };

  const handleRejectReview = async (review) => {
    try {
      setLoading(true);
      const response = await apiClient.patch(
        `/api/admin/restaurants/${selectedRestaurant._id}/reviews/${review._id}/reject`,
        {},
        { headers: getAuthHeaders() }
      );

      if (response.data.success) {
        showNotificationMessage('success', 'Review rejected successfully');
        handleViewRestaurant(selectedRestaurant);
      }
    } catch (error) {
      console.error('Reject review error:', error);
      showNotificationMessage('error', error.response?.data?.message || 'Error rejecting review');
    } finally {
      setLoading(false);
    }
  };

  const handleViewGallery = (restaurant) => {
    setSelectedRestaurant(restaurant);
    setShowGalleryModal(true);
    setOpenDropdownId(null);
  };

  const handleDeleteGalleryImage = async (restaurantId, imageId) => {
    if (!confirm('Are you sure you want to delete this image?')) return;
    
    try {
      setLoading(true);
      const response = await apiClient.delete(
        `/api/admin/restaurants/${restaurantId}/gallery/${imageId}`,
        { headers: getAuthHeaders() }
      );
      
      if (response.data.success) {
        showNotificationMessage('success', 'Image deleted successfully');
        if (selectedRestaurant && selectedRestaurant._id === restaurantId) {
          const updatedRestaurant = { ...selectedRestaurant };
          updatedRestaurant.gallery = updatedRestaurant.gallery.filter(img => img._id !== imageId);
          setSelectedRestaurant(updatedRestaurant);
        }
        fetchRestaurants();
      }
    } catch (error) {
      console.error('Delete gallery image error:', error);
      showNotificationMessage('error', error.response?.data?.message || 'Error deleting image');
    } finally {
      setLoading(false);
    }
  };

  const handleSetPrimaryGalleryImage = async (restaurantId, imageId) => {
    try {
      setLoading(true);
      const response = await apiClient.patch(
        `/api/admin/restaurants/${restaurantId}/gallery/${imageId}/primary`,
        {},
        { headers: getAuthHeaders() }
      );
      
      if (response.data.success) {
        showNotificationMessage('success', 'Primary image updated successfully');
        fetchRestaurants();
        if (selectedRestaurant && selectedRestaurant._id === restaurantId) {
          handleViewRestaurant(selectedRestaurant);
        }
      }
    } catch (error) {
      console.error('Set primary image error:', error);
      showNotificationMessage('error', error.response?.data?.message || 'Error setting primary image');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedRestaurants.length) return;

    try {
      setLoading(true);
      const response = await apiClient.delete(
        '/api/admin/restaurants/bulk',
        {
          headers: getAuthHeaders(),
          data: { ids: selectedRestaurants }
        }
      );

      if (response.data.success) {
        showNotificationMessage('success', response.data.message);
        setSelectedRestaurants([]);
        fetchRestaurants();
        fetchStats();
      }
    } catch (error) {
      console.error('Bulk delete error:', error);
      showNotificationMessage('error', error.response?.data?.message || 'Error deleting restaurants');
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshData = () => {
    if (isAuthenticated()) {
      fetchRestaurants();
      fetchStats();
      showNotificationMessage('info', 'Data refreshed');
    }
  };

  const handleResetFilters = () => {
    setFilterStatus('all');
    setFilterCity('all');
    setFilterRating('all');
    setSearchQuery('');
    setActiveTab('all');
    setCurrentPage(1);
    showNotificationMessage('info', 'Filters reset');
  };

  const toggleDropdown = (id) => {
    setOpenDropdownId(openDropdownId === id ? null : id);
  };

  const handleSelectAll = () => {
    if (selectedRestaurants.length === currentRestaurants.length && currentRestaurants.length > 0) {
      setSelectedRestaurants([]);
    } else {
      setSelectedRestaurants(currentRestaurants.map(r => r._id));
    }
  };

  const handleSelectRestaurant = (id) => {
    if (selectedRestaurants.includes(id)) {
      setSelectedRestaurants(selectedRestaurants.filter(rid => rid !== id));
    } else {
      setSelectedRestaurants([...selectedRestaurants, id]);
    }
  };

  const handleCopyLink = (restaurant) => {
    navigator.clipboard.writeText(`${window.location.origin}/restaurant/${restaurant._id}`);
    showNotificationMessage('success', 'Link copied to clipboard');
    setOpenDropdownId(null);
  };

  const ViewRestaurantModal = () => (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60" onClick={() => setShowViewModal(false)} />
      <div className="bg-white dark:bg-gray-800 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-auto relative z-10">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex justify-between items-center">
          <h3 className="font-bold text-lg text-gray-800 dark:text-white">Restaurant Details</h3>
          <button onClick={() => setShowViewModal(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            <X size={18} className="text-gray-600 dark:text-gray-400" />
          </button>
        </div>
        
        <div className="p-6">
          {selectedRestaurant && (
            <>
              <div className="mb-6">
                <div className="flex gap-4">
                  <ImageWithFallback 
                    src={selectedRestaurant.image} 
                    alt={selectedRestaurant.name} 
                    className="w-24 h-24 rounded-lg object-cover cursor-pointer hover:opacity-90 transition"
                    onClick={() => {
                      setSelectedImage({ url: selectedRestaurant.image, caption: 'Main Image' });
                      setShowImagePreviewModal(true);
                    }}
                  />
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-xl text-gray-800 dark:text-white mb-1">{selectedRestaurant.name}</h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{selectedRestaurant.owner}</p>
                        <div className="flex gap-2">
                          {getStatusBadge(selectedRestaurant.status)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-2 mb-1">
                          <RatingStars rating={selectedRestaurant.rating || 0} size={18} />
                          <span className="text-lg font-bold text-gray-800 dark:text-white">
                            {(selectedRestaurant.rating || 0).toFixed(1)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500">
                          Based on {selectedRestaurant.totalRatings || 0} ratings
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {selectedRestaurant.gallery && selectedRestaurant.gallery.length > 0 && (
                  <div className="mt-4">
                    <h5 className="font-medium text-sm text-gray-800 dark:text-white mb-2 flex items-center gap-2">
                      <Images size={16} />
                      Gallery ({selectedRestaurant.gallery.length} images)
                    </h5>
                    <div className="grid grid-cols-6 gap-2">
                      {selectedRestaurant.gallery.map((image) => (
                        <div key={image._id} className="relative group">
                          <ImageWithFallback 
                            src={image.url} 
                            alt={image.caption || 'Gallery'} 
                            className="w-full h-16 object-cover rounded-lg cursor-pointer hover:opacity-90 transition"
                            onClick={() => {
                              setSelectedImage(image);
                              setShowImagePreviewModal(true);
                            }}
                          />
                          {image.isPrimary && (
                            <div className="absolute top-1 left-1 bg-green-500 text-white text-xs px-1 rounded-full">
                              Primary
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              <div className="grid grid-cols-3 gap-6">
                <div className="col-span-1 space-y-4">
                  <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                    <h5 className="font-medium text-sm text-gray-800 dark:text-white mb-2">Contact Information</h5>
                    <div className="space-y-2">
                      <p className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-1">
                        <Mail size={12} /> {selectedRestaurant.email}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-1">
                        <Phone size={12} /> {selectedRestaurant.phone}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-1">
                        <MapPin size={12} /> {selectedRestaurant.location}
                      </p>
                    </div>
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                    <h5 className="font-medium text-sm text-gray-800 dark:text-white mb-2">Business Details</h5>
                    <div className="space-y-2">
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        <span className="font-medium">Category:</span> {selectedRestaurant.category}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        <span className="font-medium">Tables:</span> {selectedRestaurant.tables}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        <span className="font-medium">Opening Hours:</span> {selectedRestaurant.openingHours}
                      </p>
                    </div>
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                    <h5 className="font-medium text-sm text-gray-800 dark:text-white mb-2">Financial Summary</h5>
                    <div className="space-y-2">
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        <span className="font-medium">Revenue:</span> ${(selectedRestaurant.revenue || 0).toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        <span className="font-medium">Commission:</span> ${(selectedRestaurant.commission || 0).toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        <span className="font-medium">Total Bookings:</span> {selectedRestaurant.totalBookings || 0}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="col-span-1 space-y-4">
                  <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                    <h5 className="font-medium text-sm text-gray-800 dark:text-white mb-3">Rating Distribution</h5>
                    <div className="space-y-2">
                      {[5, 4, 3, 2, 1].map(rating => {
                        const count = selectedRestaurant.ratingBreakdown?.[rating.toString()] || 0;
                        const percentage = selectedRestaurant.totalRatings > 0 
                          ? (count / selectedRestaurant.totalRatings) * 100 
                          : 0;
                        return (
                          <div key={rating} className="flex items-center gap-2 text-xs">
                            <span className="w-8 text-gray-600 dark:text-gray-400">{rating} ★</span>
                            <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-yellow-500 rounded-full"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                            <span className="w-12 text-gray-500 dark:text-gray-400">{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {selectedRestaurant.features && selectedRestaurant.features.length > 0 && (
                    <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                      <h5 className="font-medium text-sm text-gray-800 dark:text-white mb-2">Features</h5>
                      <div className="flex flex-wrap gap-1">
                        {selectedRestaurant.features.map((feature, index) => (
                          <span key={index} className="px-2 py-1 bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 rounded-full text-xs">
                            {feature}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="col-span-1 space-y-4">
                  <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                    <div className="flex justify-between items-center mb-3">
                      <h5 className="font-medium text-sm text-gray-800 dark:text-white">Recent Reviews</h5>
                      <button
                        onClick={() => {
                          setShowViewModal(false);
                          handleViewReviews(selectedRestaurant);
                        }}
                        className="text-xs text-blue-600 hover:text-blue-700"
                      >
                        View All
                      </button>
                    </div>
                    
                    {selectedRestaurant.reviews && selectedRestaurant.reviews.length > 0 ? (
                      <div className="space-y-3 max-h-60 overflow-y-auto">
                        {selectedRestaurant.reviews.slice(0, 3).map((review, index) => (
                          <div key={index} className="border-b border-gray-200 dark:border-gray-600 last:border-0 pb-2 last:pb-0">
                            <div className="flex justify-between items-start mb-1">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 bg-gray-300 dark:bg-gray-600 rounded-full flex items-center justify-center">
                                  <Users size={12} className="text-gray-500" />
                                </div>
                                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                                  {review.userName || 'Anonymous'}
                                </span>
                              </div>
                              <div className="flex items-center">
                                <RatingStars rating={review.rating} size={10} />
                              </div>
                            </div>
                            <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">{review.comment}</p>
                            <div className="flex justify-between items-center mt-1">
                              <span className="text-xs text-gray-400">{new Date(review.date).toLocaleDateString()}</span>
                              {review.status === 'pending' && (
                                <span className="px-1.5 py-0.5 bg-yellow-100 text-yellow-700 rounded-full text-xs">
                                  Pending
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500 text-center py-2">No reviews yet</p>
                    )}
                  </div>

                  {selectedRestaurant.description && (
                    <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                      <h5 className="font-medium text-sm text-gray-800 dark:text-white mb-2">Description</h5>
                      <p className="text-xs text-gray-600 dark:text-gray-400">{selectedRestaurant.description}</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
        
        <div className="sticky bottom-0 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600 p-4 flex justify-end gap-3">
          <button
            onClick={() => setShowViewModal(false)}
            className="px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 transition"
          >
            Close
          </button>
          <button
            onClick={() => {
              setShowViewModal(false);
              handleViewReviews(selectedRestaurant);
            }}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm transition"
          >
            View All Reviews
          </button>
          <button
            onClick={() => {
              setShowViewModal(false);
              handleEditRestaurant(selectedRestaurant);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition"
          >
            Edit Restaurant
          </button>
        </div>
      </div>
    </div>
  );

  const GalleryModal = () => (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/80" onClick={() => setShowGalleryModal(false)} />
      <div className="bg-white dark:bg-gray-800 rounded-xl max-w-6xl w-full max-h-[90vh] overflow-auto relative z-10">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex justify-between items-center">
          <h3 className="font-bold text-lg text-gray-800 dark:text-white">
            <Images size={18} className="inline mr-2" />
            Gallery - {selectedRestaurant?.name}
          </h3>
          <button onClick={() => setShowGalleryModal(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            <X size={18} className="text-gray-600 dark:text-gray-400" />
          </button>
        </div>
        
        <div className="p-6">
          <div>
            <h4 className="font-medium text-sm text-gray-800 dark:text-white mb-3">
              Gallery Images ({selectedRestaurant?.gallery?.length || 0})
            </h4>
            {selectedRestaurant?.gallery && selectedRestaurant.gallery.length > 0 ? (
              <div className="grid grid-cols-4 gap-4">
                {selectedRestaurant.gallery.map((image) => (
                  <div key={image._id} className="relative group">
                    <ImageWithFallback 
                      src={image.url} 
                      alt={image.caption || 'Gallery'} 
                      className="w-full h-48 object-cover rounded-lg border-2 border-gray-200 dark:border-gray-700"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition rounded-lg flex items-center justify-center gap-2">
                      {!image.isPrimary && (
                        <button
                          onClick={() => handleSetPrimaryGalleryImage(selectedRestaurant._id, image._id)}
                          className="p-2 bg-white rounded hover:bg-gray-100"
                          title="Set as primary"
                        >
                          <Star size={16} className="text-yellow-600" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteGalleryImage(selectedRestaurant._id, image._id)}
                        className="p-2 bg-white rounded hover:bg-gray-100"
                        title="Delete"
                      >
                        <Trash size={16} className="text-red-600" />
                      </button>
                      <button
                        onClick={() => {
                          setSelectedImage(image);
                          setShowImagePreviewModal(true);
                        }}
                        className="p-2 bg-white rounded hover:bg-gray-100"
                        title="View full size"
                      >
                        <Maximize2 size={16} className="text-gray-600" />
                      </button>
                    </div>
                    {image.isPrimary && (
                      <div className="absolute top-2 left-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                        Primary
                      </div>
                    )}
                    {image.caption && (
                      <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">{image.caption}</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-8">No gallery images yet</p>
            )}
          </div>
        </div>
        
        <div className="sticky bottom-0 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600 p-4 flex justify-end">
          <button
            onClick={() => setShowGalleryModal(false)}
            className="px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );

  const ImagePreviewModal = () => (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/90" onClick={() => setShowImagePreviewModal(false)} />
      <div className="relative z-10 max-w-4xl w-full">
        <button
          onClick={() => setShowImagePreviewModal(false)}
          className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-lg text-white"
        >
          <X size={24} />
        </button>
        <img 
          src={selectedImage?.url} 
          alt={selectedImage?.caption || 'Restaurant image'} 
          className="w-full h-auto rounded-lg"
          onError={(e) => {
            e.target.src = `${API_BASE_URL}/uploads/restaurants/default-restaurant.jpg`;
          }}
        />
        {selectedImage?.caption && (
          <p className="mt-4 text-center text-white text-lg">{selectedImage.caption}</p>
        )}
      </div>
    </div>
  );

  const ReviewsModal = () => (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60" onClick={() => setShowReviewModal(false)} />
      <div className="bg-white dark:bg-gray-800 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-auto relative z-10">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex justify-between items-center">
          <h3 className="font-bold text-lg text-gray-800 dark:text-white">
            Reviews - {selectedRestaurant?.name}
          </h3>
          <button onClick={() => setShowReviewModal(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            <X size={18} className="text-gray-600 dark:text-gray-400" />
          </button>
        </div>
        
        <div className="p-6">
          <div className="grid grid-cols-4 gap-3 mb-6">
            <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg text-center">
              <p className="text-2xl font-bold text-gray-800 dark:text-white">
                {(selectedRestaurant?.rating || 0).toFixed(1)}
              </p>
              <RatingStars rating={selectedRestaurant?.rating || 0} size={12} />
              <p className="text-xs text-gray-500 mt-1">Average</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg text-center">
              <p className="text-2xl font-bold text-gray-800 dark:text-white">
                {selectedRestaurant?.totalRatings || 0}
              </p>
              <p className="text-xs text-gray-500">Total Ratings</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg text-center">
              <p className="text-2xl font-bold text-gray-800 dark:text-white">
                {selectedRestaurant?.reviews?.length || 0}
              </p>
              <p className="text-xs text-gray-500">Total Reviews</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg text-center">
              <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                {selectedRestaurant?.reviews?.filter(r => r.status === 'pending').length || 0}
              </p>
              <p className="text-xs text-gray-500">Pending</p>
            </div>
          </div>

          <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <h4 className="font-medium text-sm text-gray-800 dark:text-white mb-3">Rating Distribution</h4>
            <div className="space-y-2">
              {[5, 4, 3, 2, 1].map(rating => {
                const count = selectedRestaurant?.ratingBreakdown?.[rating.toString()] || 0;
                const percentage = (selectedRestaurant?.totalRatings || 0) > 0 
                  ? (count / (selectedRestaurant?.totalRatings || 1)) * 100 
                  : 0;
                return (
                  <div key={rating} className="flex items-center gap-2 text-sm">
                    <span className="w-8 text-gray-600 dark:text-gray-400">{rating} ★</span>
                    <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-yellow-500 rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="w-12 text-gray-500 dark:text-gray-400">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-3">
              <h4 className="font-medium text-sm text-gray-800 dark:text-white">All Reviews</h4>
            </div>
            
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {selectedRestaurant?.reviews && selectedRestaurant.reviews.length > 0 ? (
                selectedRestaurant.reviews.map((review, index) => (
                  <div key={index} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gray-300 dark:bg-gray-600 rounded-full flex items-center justify-center">
                          <Users size={14} className="text-gray-500" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-800 dark:text-white">
                            {review.userName || 'Anonymous'}
                          </p>
                          <p className="text-xs text-gray-500">{new Date(review.date).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <RatingStars rating={review.rating} size={12} />
                        <span className="text-xs font-medium">{review.rating}.0</span>
                      </div>
                    </div>
                    
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{review.comment}</p>
                    
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        {review.status === 'pending' && (
                          <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs">
                            Pending Approval
                          </span>
                        )}
                        {review.status === 'approved' && (
                          <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs">
                            Approved
                          </span>
                        )}
                        {review.status === 'rejected' && (
                          <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs">
                            Rejected
                          </span>
                        )}
                      </div>
                      
                      <div className="flex gap-2">
                        {review.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleApproveReview(review)}
                              className="p-1 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"
                              title="Approve"
                            >
                              <Check size={14} />
                            </button>
                            <button
                              onClick={() => handleRejectReview(review)}
                              className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                              title="Reject"
                            >
                              <X size={14} />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleReplyToReview(review)}
                          className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                          title="Reply"
                        >
                          <MessageCircle size={14} />
                        </button>
                      </div>
                    </div>
                    
                    {review.reply && (
                      <div className="mt-3 pl-4 border-l-2 border-blue-200 dark:border-blue-800">
                        <p className="text-xs text-gray-500 mb-1">Admin Reply:</p>
                        <p className="text-sm text-gray-700 dark:text-gray-300">{review.reply.text}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(review.reply.date).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                    
                    {selectedReview && selectedReview._id === review._id && (
                      <div className="mt-3">
                        <textarea
                          value={reviewReply}
                          onChange={(e) => setReviewReply(e.target.value)}
                          placeholder="Write your reply..."
                          className="w-full p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                          rows="2"
                        />
                        <div className="flex justify-end gap-2 mt-2">
                          <button
                            onClick={() => setSelectedReview(null)}
                            className="px-3 py-1 text-xs border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={submitReviewReply}
                            disabled={loading}
                            className="px-3 py-1 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                          >
                            Send Reply
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-center text-gray-500 py-8">No reviews yet</p>
              )}
            </div>
          </div>
        </div>
        
        <div className="sticky bottom-0 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600 p-4 flex justify-end">
          <button
            onClick={() => setShowReviewModal(false)}
            className="px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );

  const DeleteConfirmationModal = () => (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60" onClick={() => setShowDeleteConfirm(false)} />
      <div className="bg-white dark:bg-gray-800 rounded-xl max-w-md w-full relative z-10">
        <div className="p-6 text-center">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle size={32} className="text-red-600 dark:text-red-400" />
          </div>
          <h3 className="font-bold text-lg text-gray-800 dark:text-white mb-2">Delete Restaurant</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
            Are you sure you want to delete "{selectedRestaurant?.name}"? This action cannot be undone.
            {selectedRestaurant?.reviews?.length > 0 && (
              <span className="block mt-2 text-yellow-600">
                This restaurant has {selectedRestaurant.reviews.length} reviews that will also be deleted.
              </span>
            )}
            {selectedRestaurant?.gallery?.length > 0 && (
              <span className="block mt-2 text-yellow-600">
                This restaurant has {selectedRestaurant.gallery.length} gallery images that will be deleted.
              </span>
            )}
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setShowDeleteConfirm(false)}
              className="flex-1 px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmDelete}
              disabled={loading}
              className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm transition disabled:opacity-50"
            >
              {loading ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const ChangePasswordButton = ({ restaurant, variant = 'dropdown' }) => {
    if (variant === 'dropdown') {
      return (
        <button
          onClick={() => handleOpenChangePassword(restaurant)}
          className="w-full px-3 py-1.5 text-left text-xs hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-blue-600 dark:text-blue-400"
        >
          <Key size={12} /> Change Password
        </button>
      );
    }
    
    return (
      <button
        onClick={() => handleOpenChangePassword(restaurant)}
        className="px-2 py-1 text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition flex items-center gap-1"
        title="Change Password"
      >
        <Key size={12} />
        <span>Change Password</span>
      </button>
    );
  };

  useEffect(() => {
    const token = getAuthToken();
    
    if (!token) {
      setAuthError(true);
      showNotificationMessage('error', 'Please login to access this page');
      setTimeout(() => {
        window.location.href = '/login';
      }, 2000);
      return;
    }

    fetchRestaurants();
    fetchStats();
  }, []);

  useEffect(() => {
    if (isAuthenticated()) {
      fetchRestaurants();
    }
  }, [currentPage, filterStatus, filterCity, filterRating, searchQuery]);

  useEffect(() => {
    setFilterStatus(activeTab);
    setCurrentPage(1);
  }, [activeTab]);

  const currentRestaurants = restaurants;

  if (authError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg">
          <AlertCircle size={48} className="text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Session Expired</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">Please login again to continue</p>
          <button
            onClick={() => window.location.href = '/login'}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {loading && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-lg flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-sm text-gray-700 dark:text-gray-300">Loading...</span>
          </div>
        </div>
      )}

      {showNotification && (
        <div className={`fixed top-4 right-4 z-50 p-3 md:p-4 rounded-lg shadow-lg animate-slideIn ${
          showNotification.type === 'success' 
            ? 'bg-green-50 border border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400' 
            : showNotification.type === 'error'
            ? 'bg-red-50 border border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400'
            : 'bg-blue-50 border border-blue-200 text-blue-800 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-400'
        }`}>
          <div className="flex items-center gap-2">
            {showNotification.type === 'success' ? (
              <Check size={16} className="text-green-600 dark:text-green-400" />
            ) : showNotification.type === 'error' ? (
              <AlertCircle size={16} className="text-red-600 dark:text-red-400" />
            ) : (
              <Info size={16} className="text-blue-600 dark:text-blue-400" />
            )}
            <p className="text-xs md:text-sm font-medium">{showNotification.message}</p>
          </div>
        </div>
      )}

      <div className="p-4 md:p-6 lg:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-white mb-2">
              Restaurant Management
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Manage partner restaurants and monitor performance
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleRefreshData}
              className="p-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition"
              title="Refresh data"
            >
              <RefreshCw size={18} className="text-gray-600 dark:text-gray-400" />
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition"
            >
              <Plus size={16} />
              Add Restaurant
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">Total Restaurants</span>
              <Utensils size={18} className="text-blue-600 dark:text-blue-400" />
            </div>
            <p className="text-2xl font-bold text-gray-800 dark:text-white">
              {statsLoading ? '...' : stats.totalRestaurants || 0}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">Active</span>
              <CheckCircle size={18} className="text-green-600 dark:text-green-400" />
            </div>
            <p className="text-2xl font-bold text-gray-800 dark:text-white">
              {statsLoading ? '...' : stats.activeRestaurants || 0}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">Pending Approval</span>
              <Clock size={18} className="text-yellow-600 dark:text-yellow-400" />
            </div>
            <p className="text-2xl font-bold text-gray-800 dark:text-white">
              {statsLoading ? '...' : stats.pendingRestaurants || 0}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">Avg Rating</span>
              <Star size={18} className="text-yellow-500" />
            </div>
            <p className="text-2xl font-bold text-gray-800 dark:text-white">
              {statsLoading ? '...' : (stats.averageRating || 0).toFixed(1)}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Based on {stats.totalRatings || 0} ratings
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">Total Revenue</span>
              <DollarSign size={18} className="text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="text-2xl font-bold text-gray-800 dark:text-white">
              {statsLoading ? '...' : `$${(stats.totalRevenue || 0).toLocaleString()}`}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Search by name, owner, location..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="inactive">Inactive</option>
                <option value="closed">Closed</option>
              </select>

              <select
                value={filterCity}
                onChange={(e) => {
                  setFilterCity(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="all">All Cities</option>
                {filters.cities?.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>

              <select
                value={filterRating}
                onChange={(e) => {
                  setFilterRating(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="all">All Ratings</option>
                <option value="4.5">4.5+ Stars</option>
                <option value="4.0">4.0+ Stars</option>
                <option value="3.0">3.0+ Stars</option>
              </select>

              {(filterStatus !== 'all' || filterCity !== 'all' || filterRating !== 'all') && (
                <button
                  onClick={handleResetFilters}
                  className="px-3 py-2 text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 flex items-center gap-1"
                >
                  <X size={16} />
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 flex flex-wrap gap-4 text-xs text-gray-500 dark:text-gray-400">
            <span>Showing {restaurants.length} of {pagination.total} restaurants</span>
            {filters.statusCounts?.active > 0 && (
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                {filters.statusCounts.active} Active
              </span>
            )}
            {filters.statusCounts?.pending > 0 && (
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                {filters.statusCounts.pending} Pending
              </span>
            )}
          </div>
        </div>

        <div className="flex justify-between items-center mb-4">
          <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-0.5">
            <button
              onClick={() => {
                setActiveTab('all');
                setCurrentPage(1);
              }}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${
                activeTab === 'all'
                  ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              All
            </button>
            <button
              onClick={() => {
                setActiveTab('active');
                setCurrentPage(1);
              }}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${
                activeTab === 'active'
                  ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Active
            </button>
            <button
              onClick={() => {
                setActiveTab('pending');
                setCurrentPage(1);
              }}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${
                activeTab === 'pending'
                  ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Pending
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-0.5">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-md transition ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
                title="Grid View"
              >
                <Grid size={18} />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-2 rounded-md transition ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
                title="Table View"
              >
                <List size={18} />
              </button>
            </div>

            {selectedRestaurants.length > 0 && (
              <div className="p-1.5 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg flex items-center gap-2">
                <span className="text-xs text-blue-700 dark:text-blue-400 px-2">
                  {selectedRestaurants.length} selected
                </span>
                <button
                  onClick={handleBulkDelete}
                  className="px-2 py-1 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {currentRestaurants.length > 0 ? (
              currentRestaurants.map((restaurant) => (
                <div key={restaurant._id} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden hover:shadow-md transition">
                  <div className="relative h-40 bg-gray-100 dark:bg-gray-700 group">
                    <ImageWithFallback 
                      src={restaurant.image} 
                      alt={restaurant.name} 
                      className="w-full h-full object-cover"
                    />
                    {restaurant.gallery && restaurant.gallery.length > 0 && (
                      <div className="absolute top-2 left-8 bg-black/60 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                        <Images size={12} />
                        <span>{restaurant.gallery.length}</span>
                      </div>
                    )}
                    <div className="absolute top-2 left-2">
                      <input
                        type="checkbox"
                        checked={selectedRestaurants.includes(restaurant._id)}
                        onChange={() => handleSelectRestaurant(restaurant._id)}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </div>
                    <div className="absolute top-2 right-2">
                      {getStatusBadge(restaurant.status)}
                    </div>
                    <button
                      onClick={() => handleViewGallery(restaurant)}
                      className="absolute bottom-2 right-2 bg-black/60 hover:bg-black/70 text-white p-1.5 rounded-lg transition opacity-0 group-hover:opacity-100"
                      title="View Gallery"
                    >
                      <Images size={16} />
                    </button>
                  </div>

                  <div className="p-3">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-semibold text-gray-800 dark:text-white line-clamp-1">{restaurant.name}</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{restaurant.owner}</p>
                      </div>
                      <div className="relative">
                        <button
                          onClick={() => toggleDropdown(restaurant._id)}
                          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
                        >
                          <MoreVertical size={16} className="text-gray-600 dark:text-gray-400" />
                        </button>

                        {openDropdownId === restaurant._id && (
                          <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-20">
                            <button
                              onClick={() => handleViewRestaurant(restaurant)}
                              className="w-full px-3 py-1.5 text-left text-xs hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-gray-700 dark:text-gray-300"
                            >
                              <Eye size={12} /> View Details
                            </button>
                            <button
                              onClick={() => handleEditRestaurant(restaurant)}
                              className="w-full px-3 py-1.5 text-left text-xs hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-gray-700 dark:text-gray-300"
                            >
                              <Edit size={12} /> Edit
                            </button>
                            <button
                              onClick={() => handleViewGallery(restaurant)}
                              className="w-full px-3 py-1.5 text-left text-xs hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-gray-700 dark:text-gray-300"
                            >
                              <Images size={12} /> Gallery
                              {restaurant.gallery?.length > 0 && (
                                <span className="ml-auto bg-blue-100 text-blue-700 text-xs px-1.5 rounded-full">
                                  {restaurant.gallery.length}
                                </span>
                              )}
                            </button>
                            <button
                              onClick={() => handleCopyLink(restaurant)}
                              className="w-full px-3 py-1.5 text-left text-xs hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-gray-700 dark:text-gray-300"
                            >
                              <Copy size={12} /> Copy Link
                            </button>
                            <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
                            <ChangePasswordButton restaurant={restaurant} variant="dropdown" />
                            <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
                            <button
                              onClick={() => handleToggleStatus(restaurant)}
                              className="w-full px-3 py-1.5 text-left text-xs hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-gray-700 dark:text-gray-300"
                            >
                              {restaurant.status === 'active' ? <Lock size={12} /> : <Unlock size={12} />}
                              {restaurant.status === 'active' ? 'Deactivate' : 'Activate'}
                            </button>
                            <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
                            <button
                              onClick={() => handleDeleteRestaurant(restaurant)}
                              className="w-full px-3 py-1.5 text-left text-xs hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-red-600 dark:text-red-400"
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 mb-2 text-xs text-gray-600 dark:text-gray-400">
                      <MapPin size={12} className="text-gray-400" />
                      <span className="truncate">{restaurant.location}</span>
                    </div>

                    <div className="mb-2">
                      <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{restaurant.category}</span>
                    </div>

                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-1">
                        <RatingStars rating={restaurant.rating || 0} size={12} />
                        <span className="text-xs text-gray-700 dark:text-gray-300 ml-1">{(restaurant.rating || 0).toFixed(1)}</span>
                        <span className="text-xs text-gray-400">({restaurant.reviewsCount || restaurant.reviews?.length || 0})</span>
                      </div>
                      <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        ${(restaurant.revenue || 0).toLocaleString()}
                      </div>
                    </div>

                    <div className="mt-2 pt-2 border-t border-gray-100 dark:border-gray-700">
                      <ChangePasswordButton restaurant={restaurant} variant="inline" />
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-12 text-gray-500 dark:text-gray-400">
                No restaurants found
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                  <tr>
                    <th className="px-4 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={selectedRestaurants.length === currentRestaurants.length && currentRestaurants.length > 0}
                        onChange={handleSelectAll}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Restaurant</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Location</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Category</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Rating</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Reviews</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Gallery</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Revenue</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {currentRestaurants.length > 0 ? (
                    currentRestaurants.map((restaurant) => (
                      <tr key={restaurant._id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedRestaurants.includes(restaurant._id)}
                            onChange={() => handleSelectRestaurant(restaurant._id)}
                            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <ImageWithFallback 
                              src={restaurant.image} 
                              alt={restaurant.name} 
                              className="w-10 h-10 rounded-lg object-cover"
                            />
                            <div>
                              <p className="font-medium text-sm text-gray-800 dark:text-white">{restaurant.name}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">{restaurant.owner}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
                            <MapPin size={14} className="text-gray-400" />
                            {restaurant.city}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{restaurant.category}</td>
                        <td className="px-4 py-3">{getStatusBadge(restaurant.status)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <RatingStars rating={restaurant.rating || 0} size={14} />
                            <span className="text-sm text-gray-600 dark:text-gray-400 ml-1">{(restaurant.rating || 0).toFixed(1)}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <MessageCircle size={14} className="text-gray-400" />
                            <span className="text-sm text-gray-600 dark:text-gray-400">
                              {restaurant.reviewsCount || restaurant.reviews?.length || 0}
                            </span>
                            {restaurant.reviews?.filter(r => r.status === 'pending').length > 0 && (
                              <span className="ml-1 bg-yellow-100 text-yellow-700 text-xs px-1.5 rounded-full">
                                {restaurant.reviews.filter(r => r.status === 'pending').length} new
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleViewGallery(restaurant)}
                            className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
                          >
                            <Images size={14} />
                            <span>{restaurant.gallery?.length || 0}</span>
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                            ${(restaurant.revenue || 0).toLocaleString()}
                          </span>
                        </td>
                        <td className="px-4 py-3 relative">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleOpenChangePassword(restaurant)}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition"
                              title="Change Password"
                            >
                              <Key size={16} />
                            </button>
                            <button
                              onClick={() => toggleDropdown(restaurant._id)}
                              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
                            >
                              <MoreVertical size={16} className="text-gray-600 dark:text-gray-400" />
                            </button>
                          </div>

                          {openDropdownId === restaurant._id && (
                            <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-20">
                              <button
                                onClick={() => handleViewRestaurant(restaurant)}
                                className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-gray-700 dark:text-gray-300"
                              >
                                <Eye size={14} /> View
                              </button>
                              <button
                                onClick={() => handleEditRestaurant(restaurant)}
                                className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-gray-700 dark:text-gray-300"
                              >
                                <Edit size={14} /> Edit
                              </button>
                              <button
                                onClick={() => handleViewGallery(restaurant)}
                                className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-gray-700 dark:text-gray-300"
                              >
                                <Images size={14} /> Gallery
                                {restaurant.gallery?.length > 0 && (
                                  <span className="ml-auto bg-blue-100 text-blue-700 text-xs px-1.5 rounded-full">
                                    {restaurant.gallery.length}
                                  </span>
                                )}
                              </button>
                              <button
                                onClick={() => handleCopyLink(restaurant)}
                                className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-gray-700 dark:text-gray-300"
                              >
                                <Copy size={14} /> Copy Link
                              </button>
                              <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
                              <button
                                onClick={() => handleToggleStatus(restaurant)}
                                className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-gray-700 dark:text-gray-300"
                              >
                                {restaurant.status === 'active' ? <Lock size={14} /> : <Unlock size={14} />}
                                {restaurant.status === 'active' ? 'Deactivate' : 'Activate'}
                              </button>
                              <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
                              <button
                                onClick={() => handleDeleteRestaurant(restaurant)}
                                className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-red-600 dark:text-red-400"
                              >
                                <Trash2 size={14} /> Delete
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="10" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                        No restaurants found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {pagination.total > 0 && (
          <div className="mt-4 px-4 py-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row justify-between items-center gap-3">
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={!pagination.hasPrevPage}
                className={`p-2 border border-gray-200 dark:border-gray-700 rounded-lg transition ${
                  !pagination.hasPrevPage
                    ? 'opacity-50 cursor-not-allowed'
                    : 'hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <ChevronLeft size={16} className="text-gray-600 dark:text-gray-400" />
              </button>
              <span className="px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-lg text-sm">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, pagination.pages))}
                disabled={!pagination.hasNextPage}
                className={`p-2 border border-gray-200 dark:border-gray-700 rounded-lg transition ${
                  !pagination.hasNextPage
                    ? 'opacity-50 cursor-not-allowed'
                    : 'hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <ChevronRight size={16} className="text-gray-600 dark:text-gray-400" />
              </button>
            </div>
          </div>
        )}
      </div>

      <AddRestaurantModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => {
          fetchRestaurants();
          fetchStats();
        }}
        getAuthHeaders={getAuthHeaders}
        showNotification={showNotificationMessage}
      />

      <EditRestaurantModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedRestaurantId(null);
        }}
        restaurantId={selectedRestaurantId}
        onSuccess={() => {
          fetchRestaurants();
          fetchStats();
        }}
        getAuthHeaders={getAuthHeaders}
        showNotification={showNotificationMessage}
      />

      {showViewModal && <ViewRestaurantModal />}
      {showGalleryModal && <GalleryModal />}
      {showImagePreviewModal && <ImagePreviewModal />}
      {showReviewModal && <ReviewsModal />}
      {showDeleteConfirm && <DeleteConfirmationModal />}
      
      <ChangePasswordModal
        isOpen={showChangePasswordModal}
        onClose={() => setShowChangePasswordModal(false)}
        restaurant={selectedRestaurantForPassword}
        onSuccess={handlePasswordChangeSuccess}
        getAuthHeaders={getAuthHeaders}
      />
    </div>
  );
};

export default RestaurantsManagement;