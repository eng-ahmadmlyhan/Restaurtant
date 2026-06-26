import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Search, MapPin, Clock, Star, Filter, Utensils, X,
  Check, Loader, SlidersHorizontal, ChevronDown, Wifi, 
  Car, Coffee, Wind, Users, Leaf, Moon, Music, Compass
} from 'lucide-react';
import Layout from '../components/layout/Layout';
import Button from '../components/common/Button';
import Toast from '../components/common/Toast';
import RestaurantCard from '../components/restaurant/RestaurantCard';
import RestaurantCardSkeleton from '../components/restaurant/RestaurantCardSkeleton';
import { useAuth } from '../hooks/useAuth';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const CUISINE_TYPES = [
  'Saudi', 'Arabic', 'International', 'European', 'Indian', 'Asian', 
  'Seafood', 'Mediterranean', 'Italian', 'Japanese', 'Lebanese', 
  'American', 'Fast Food', 'Thai', 'Steakhouse', 'Fusion', 'Healthy', 'Cafe'
];

const RATING_OPTIONS = [
  { value: 4.5, label: '4.5 & above' },
  { value: 4.0, label: '4.0 & above' },
  { value: 3.5, label: '3.5 & above' },
  { value: 3.0, label: '3.0 & above' }
];

const SORT_OPTIONS = [
  { value: 'rating_desc', label: 'Highest Rated', sortBy: 'rating', sortOrder: 'desc' },
  { value: 'rating_asc', label: 'Lowest Rated', sortBy: 'rating', sortOrder: 'asc' },
  { value: 'name_asc', label: 'Name: A to Z', sortBy: 'name', sortOrder: 'asc' },
  { value: 'name_desc', label: 'Name: Z to A', sortBy: 'name', sortOrder: 'desc' },
  { value: 'newest', label: 'Newest First', sortBy: 'createdAt', sortOrder: 'desc' },
  { value: 'oldest', label: 'Oldest First', sortBy: 'createdAt', sortOrder: 'asc' },
  { value: 'popularity_desc', label: 'Most Popular', sortBy: 'totalBookings', sortOrder: 'desc' },
  { value: 'revenue_desc', label: 'Highest Revenue', sortBy: 'revenue', sortOrder: 'desc' }
];

const FEATURES = [
  { id: 'wifi', label: 'Free WiFi', icon: Wifi },
  { id: 'parking', label: 'Parking Available', icon: Car },
  { id: 'outdoor', label: 'Outdoor Seating', icon: Coffee },
  { id: 'kids', label: 'Kids Friendly', icon: Users },
  { id: 'delivery', label: 'Delivery', icon: Leaf },
  { id: 'takeaway', label: 'Takeaway', icon: Leaf },
  { id: 'reservations', label: 'Reservations', icon: Clock },
  { id: 'private', label: 'Private Room', icon: Moon },
  { id: 'valet', label: 'Valet Parking', icon: Car }
];

const Checkbox = ({ label, checked, onChange, count, icon: Icon }) => (
  <label className="flex items-center justify-between cursor-pointer group py-2 px-3 rounded-lg hover:bg-gray-50 transition-colors">
    <div className="flex items-center gap-3">
      <div 
        className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
          checked ? 'bg-blue-600 border-blue-600' : 'border-gray-300 group-hover:border-blue-400'
        }`}
        onClick={onChange}
      >
        {checked && <Check size={14} className="text-white" />}
      </div>
      {Icon && <Icon size={16} className="text-gray-500" />}
      <span className="text-sm text-gray-700">{label}</span>
    </div>
    {count !== undefined && count > 0 && <span className="text-xs text-gray-400">({count})</span>}
  </label>
);

const RatingFilter = ({ selected, onChange }) => (
  <div className="space-y-2">
    {RATING_OPTIONS.map((option) => (
      <label key={option.value} className="flex items-center justify-between cursor-pointer py-2 px-3 rounded-lg hover:bg-gray-50">
        <div className="flex items-center gap-3">
          <div 
            className={`w-5 h-5 rounded-md border-2 flex items-center justify-center ${
              selected === option.value ? 'bg-blue-600 border-blue-600' : 'border-gray-300'
            }`}
            onClick={() => onChange(option.value)}
          >
            {selected === option.value && <Check size={14} className="text-white" />}
          </div>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                size={14}
                className={star <= Math.floor(option.value) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
              />
            ))}
          </div>
          <span className="text-sm text-gray-600">{option.label}</span>
        </div>
      </label>
    ))}
  </div>
);

const CityFilter = ({ cities, selected, onChange, counts }) => {
  const [showAll, setShowAll] = useState(false);
  const displayCities = showAll ? cities : cities.slice(0, 6);
  
  if (cities.length === 0) return null;
  
  return (
    <div className="space-y-2">
      {displayCities.map((city) => (
        <Checkbox
          key={city}
          label={city}
          checked={selected.includes(city)}
          onChange={() => onChange(city)}
          count={counts[city]}
        />
      ))}
      {cities.length > 6 && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="text-sm text-blue-600 hover:text-blue-700 mt-2 px-3"
        >
          {showAll ? 'Show less' : `Show all ${cities.length} cities`}
        </button>
      )}
    </div>
  );
};

const FilterSidebar = ({ 
  filters, 
  onFilterChange, 
  onClear, 
  isOpen, 
  onClose, 
  cuisineCounts = {},
  cities = [],
  cityCounts = {}
}) => {
  const FilterContent = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-lg text-gray-900">Filters</h3>
        <button 
          onClick={onClear}
          className="text-sm text-blue-600 hover:text-blue-700 font-medium"
        >
          Reset All
        </button>
      </div>

      <div className="space-y-3">
        <h4 className="font-medium text-gray-900">Sort By</h4>
        <select
          value={filters.sort}
          onChange={(e) => onFilterChange('sort', e.target.value)}
          className="w-full px-4 py-2.5 rounded-lg border border-gray-200 bg-white text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-200 outline-none"
        >
          {SORT_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {cities.length > 0 && (
        <div className="space-y-3">
          <h4 className="font-medium text-gray-900">City</h4>
          <CityFilter 
            cities={cities}
            selected={filters.city}
            onChange={(city) => onFilterChange('city', city)}
            counts={cityCounts}
          />
        </div>
      )}

      <div className="space-y-3">
        <h4 className="font-medium text-gray-900">Rating</h4>
        <RatingFilter 
          selected={filters.rating}
          onChange={(rating) => onFilterChange('rating', rating)}
        />
      </div>

      <div className="space-y-3">
        <h4 className="font-medium text-gray-900">Cuisine</h4>
        <div className="max-h-60 overflow-y-auto">
          {CUISINE_TYPES.map((cuisine) => {
            const count = cuisineCounts[cuisine.toLowerCase()] || 0;
            if (count === 0) return null;
            return (
              <Checkbox
                key={cuisine}
                label={cuisine}
                checked={filters.cuisine.includes(cuisine)}
                onChange={() => onFilterChange('cuisine', cuisine)}
                count={count}
              />
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <h4 className="font-medium text-gray-900">Features & Amenities</h4>
        <div className="grid grid-cols-2 gap-1">
          {FEATURES.map((feature) => (
            <button
              key={feature.id}
              onClick={() => onFilterChange('features', feature.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all ${
                filters.features.includes(feature.id)
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <feature.icon size={14} />
              <span>{feature.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <h4 className="font-medium text-gray-900">Availability</h4>
        <button
          onClick={() => onFilterChange('openNow', !filters.openNow)}
          className={`w-full py-3 px-4 rounded-lg border text-sm font-medium transition-all flex items-center justify-between ${
            filters.openNow 
              ? 'bg-blue-600 text-white border-blue-600' 
              : 'bg-white text-gray-700 border-gray-200 hover:border-blue-300'
          }`}
        >
          <span>Open Now</span>
          <div className={`w-10 h-5 rounded-full p-0.5 transition-colors ${
            filters.openNow ? 'bg-white' : 'bg-gray-400'
          }`}>
            <div className={`w-4 h-4 rounded-full bg-blue-600 transform transition-transform ${
              filters.openNow ? 'translate-x-5' : 'translate-x-0'
            }`} />
          </div>
        </button>
      </div>
    </div>
  );

  if (isOpen) {
    return (
      <div className="fixed inset-0 z-50 lg:hidden">
        <div className="fixed inset-0 bg-black/50" onClick={onClose} />
        <div className="fixed top-0 right-0 bottom-0 w-80 bg-white p-6 shadow-xl overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-lg">Filters</h3>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <X size={24} />
            </button>
          </div>
          <FilterContent />
          <div className="mt-6">
            <Button variant="primary" className="w-full" onClick={onClose}>
              Apply Filters
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="hidden lg:block w-80 bg-white rounded-xl border border-gray-200 p-6 sticky top-24 shadow-sm h-[calc(100vh-120px)] overflow-y-auto">
      <FilterContent />
    </div>
  );
};

const SearchSection = ({ onSearch, totalResults, loading, searchQuery: initialQuery }) => {
  const [query, setQuery] = useState(initialQuery || '');
  const [popularSearches] = useState([
    'Saudi Cuisine', 'Seafood', 'Italian', 'Fast Food', 'Cafe', 'International'
  ]);

  useEffect(() => {
    setQuery(initialQuery || '');
  }, [initialQuery]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(query);
  };

  const handlePopularSearch = (term) => {
    setQuery(term);
    onSearch(term);
  };

  return (
    <div className="bg-gradient-to-br from-blue-600 to-blue-700 py-16">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-2xl mb-4 backdrop-blur-sm">
              <Utensils size={32} className="text-white" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">
              Find Your Perfect <span className="text-blue-200">Dining Experience</span>
            </h1>
            <p className="text-blue-100 text-lg">
              Discover the best restaurants in your city and book a table with ease
            </p>
          </div>

          <form onSubmit={handleSubmit} className="relative mb-6">
            <div className="relative shadow-lg rounded-2xl overflow-hidden">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by restaurant name, cuisine, or city..."
                className="w-full px-6 py-4 pl-14 text-gray-700 placeholder-gray-400 bg-white border-0 focus:ring-2 focus:ring-blue-400 outline-none text-base"
              />
              <div className="absolute left-0 top-0 bottom-0 flex items-center pl-4">
                <Search size={20} className="text-gray-400" />
              </div>
              <button
                type="submit"
                className="absolute right-0 top-0 bottom-0 px-8 bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                <Search size={18} />
                <span className="hidden sm:inline">Search</span>
              </button>
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="text-sm text-blue-100">Popular:</span>
            {popularSearches.map((term) => (
              <button
                key={term}
                onClick={() => handlePopularSearch(term)}
                className="px-3 py-1.5 text-sm bg-white/20 hover:bg-white/30 text-white rounded-full transition-colors backdrop-blur-sm"
              >
                {term}
              </button>
            ))}
          </div>

          {!loading && totalResults > 0 && (
            <div className="text-center mt-6">
              <p className="text-blue-100">
                Found <span className="font-semibold text-white">{totalResults}</span> restaurants
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const Pagination = ({ currentPage, totalPages, onPageChange }) => {
  const pages = [];

  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) {
      pages.push(i);
    }
  } else {
    if (currentPage <= 3) {
      pages.push(1, 2, 3, '...', totalPages);
    } else if (currentPage >= totalPages - 2) {
      pages.push(1, '...', totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
    }
  }

  return (
    <div className="flex items-center justify-center gap-2 mt-8">
      <button 
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
      >
        Previous
      </button>
      
      {pages.map((page, index) => (
        <button 
          key={index}
          onClick={() => typeof page === 'number' && onPageChange(page)}
          disabled={page === '...'}
          className={`w-10 h-10 rounded-lg font-medium text-sm transition-colors ${
            page === currentPage 
              ? 'bg-blue-600 text-white shadow-md' 
              : page === '...'
                ? 'bg-transparent text-gray-400 cursor-default'
                : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
          }`}
        >
          {page}
        </button>
      ))}
      
      <button 
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
      >
        Next
      </button>
    </div>
  );
};

const ActiveFilters = ({ filters, onRemove, onClearAll, sortLabel }) => {
  const activeFilters = [];
  
  if (sortLabel && sortLabel !== 'Highest Rated') {
    activeFilters.push({ type: 'sort', value: 'sort', label: `Sort: ${sortLabel}` });
  }
  
  if (filters.city && filters.city.length > 0) {
    filters.city.forEach(city => activeFilters.push({ type: 'city', value: city, label: `City: ${city}` }));
  }
  
  if (filters.cuisine && filters.cuisine.length > 0) {
    filters.cuisine.forEach(cuisine => activeFilters.push({ type: 'cuisine', value: cuisine, label: cuisine }));
  }
  
  if (filters.rating) {
    activeFilters.push({ type: 'rating', value: filters.rating, label: `${filters.rating}+ Stars` });
  }
  
  if (filters.features && filters.features.length > 0) {
    filters.features.forEach(feature => {
      const featureLabel = FEATURES.find(f => f.id === feature)?.label || feature;
      activeFilters.push({ type: 'features', value: feature, label: featureLabel });
    });
  }
  
  if (filters.openNow) {
    activeFilters.push({ type: 'openNow', value: true, label: 'Open Now' });
  }
  
  if (activeFilters.length === 0) return null;
  
  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      <span className="text-sm text-gray-500">Active filters:</span>
      {activeFilters.map((filter, index) => (
        <span
          key={index}
          className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm"
        >
          {filter.label}
          <button
            onClick={() => onRemove(filter.type, filter.value)}
            className="ml-1 hover:text-blue-900"
          >
            <X size={14} />
          </button>
        </span>
      ))}
      <button
        onClick={onClearAll}
        className="text-sm text-red-600 hover:text-red-700 ml-2"
      >
        Clear all
      </button>
    </div>
  );
};

function RestaurantsList() {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [cuisineCounts, setCuisineCounts] = useState({});
  const [cities, setCities] = useState([]);
  const [cityCounts, setCityCounts] = useState({});
  
  const [filters, setFilters] = useState({
    sort: 'rating_desc',
    cuisine: [],
    city: [],
    rating: null,
    features: [],
    openNow: false
  });

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 9,
    total: 0,
    pages: 1
  });

  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const searchQuery = searchParams.get('search') || '';

  const currentSortLabel = useMemo(() => {
    const sortOption = SORT_OPTIONS.find(opt => opt.value === filters.sort);
    return sortOption?.label || 'Highest Rated';
  }, [filters.sort]);

  useEffect(() => {
    const cityParam = searchParams.get('city');
    const cuisineParam = searchParams.get('cuisine');
    const ratingParam = searchParams.get('rating');
    const sortParam = searchParams.get('sort');
    const openNowParam = searchParams.get('openNow');

    setFilters(prev => ({
      ...prev,
      sort: sortParam || 'rating_desc',
      city: cityParam ? cityParam.split(',') : [],
      cuisine: cuisineParam ? cuisineParam.split(',') : [],
      rating: ratingParam ? parseFloat(ratingParam) : null,
      openNow: openNowParam === 'true'
    }));
  }, []);

  const handleFilterChange = (category, value) => {
    setFilters(prev => {
      let newFilters;
      
      if (category === 'sort') {
        newFilters = { ...prev, [category]: value };
      } else if (category === 'rating') {
        newFilters = { ...prev, rating: prev.rating === value ? null : value };
      } else if (category === 'openNow') {
        newFilters = { ...prev, openNow: value };
      } else {
        const currentArray = [...prev[category]];
        const index = currentArray.indexOf(value);
        
        if (index === -1) {
          currentArray.push(value);
        } else {
          currentArray.splice(index, 1);
        }
        
        newFilters = { ...prev, [category]: currentArray };
      }

      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (newFilters.sort !== 'rating_desc') params.append('sort', newFilters.sort);
      if (newFilters.city.length > 0) params.append('city', newFilters.city.join(','));
      if (newFilters.cuisine.length > 0) params.append('cuisine', newFilters.cuisine.join(','));
      if (newFilters.rating) params.append('rating', newFilters.rating);
      if (newFilters.openNow) params.append('openNow', 'true');
      
      navigate(`/restaurants${params.toString() ? '?' + params.toString() : ''}`, { replace: true });
      
      return newFilters;
    });
    setCurrentPage(1);
  };

  const handleRemoveFilter = (category, value) => {
    if (category === 'sort') {
      handleFilterChange('sort', 'rating_desc');
    } else if (category === 'rating') {
      handleFilterChange('rating', null);
    } else if (category === 'openNow') {
      handleFilterChange('openNow', false);
    } else {
      const currentArray = [...filters[category]];
      const index = currentArray.indexOf(value);
      if (index !== -1) {
        currentArray.splice(index, 1);
        setFilters(prev => ({ ...prev, [category]: currentArray }));
        setCurrentPage(1);
        
        const params = new URLSearchParams(location.search);
        if (currentArray.length === 0) {
          params.delete(category);
        } else {
          params.set(category, currentArray.join(','));
        }
        navigate(`/restaurants${params.toString() ? '?' + params.toString() : ''}`, { replace: true });
      }
    }
  };

  const handleClearFilters = () => {
    setFilters({
      sort: 'rating_desc',
      cuisine: [],
      city: [],
      rating: null,
      features: [],
      openNow: false
    });
    setCurrentPage(1);
    navigate('/restaurants');
  };

  const handleSearch = (query) => {
    if (query.trim()) {
      navigate(`/restaurants?search=${encodeURIComponent(query.trim())}`);
    } else {
      navigate('/restaurants');
    }
  };

  const handleRestaurantClick = (id) => {
    navigate(`/restaurant/${id}`);
  };

  const handleBook = (restaurantId) => {
    if (!isAuthenticated) {
      setToast({ message: 'Please login to book a table', type: 'warning' });
      setTimeout(() => navigate('/login'), 1500);
      return;
    }
    navigate(`/restaurant/${restaurantId}`);
  };

  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        setLoading(true);
        
        const sortOption = SORT_OPTIONS.find(opt => opt.value === filters.sort);
        const sortBy = sortOption?.sortBy || 'rating';
        const sortOrder = sortOption?.sortOrder || 'desc';
        
        const params = new URLSearchParams({
          page: currentPage,
          limit: pagination.limit,
          sortBy: sortBy,
          sortOrder: sortOrder
        });

        if (searchQuery) {
          params.append('search', searchQuery);
        }

        if (filters.city && filters.city.length > 0) {
          params.append('city', filters.city.join(','));
        }

        if (filters.cuisine && filters.cuisine.length > 0) {
          params.append('cuisine', filters.cuisine.join(','));
        }

        if (filters.rating) {
          params.append('minRating', filters.rating);
        }

        if (filters.openNow) {
          params.append('openNow', 'true');
        }

        console.log('Fetching with params:', params.toString());
        console.log('Sort by:', sortBy, 'Order:', sortOrder);

        const response = await axios.get(`${API_URL}/restaurants?${params}`);

        if (response.data.success) {
          setRestaurants(response.data.data || []);
          setPagination(response.data.pagination || {
            page: currentPage,
            limit: 9,
            total: 0,
            pages: 1
          });
          
          if (response.data.cuisineCounts) {
            setCuisineCounts(response.data.cuisineCounts);
          }
          
          if (response.data.filters?.cities) {
            setCities(response.data.filters.cities);
          }
          
          if (response.data.cityCounts) {
            setCityCounts(response.data.cityCounts);
          }
        }
      } catch (error) {
        console.error('Error fetching restaurants:', error);
        setToast({ message: 'Failed to load restaurants', type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    const timeoutId = setTimeout(() => {
      fetchRestaurants();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [currentPage, searchQuery, filters.sort, filters.city, filters.cuisine, filters.rating, filters.openNow, pagination.limit]);

  const activeFilterCount = useMemo(() => {
    let count = (filters.city?.length || 0) + 
                (filters.cuisine?.length || 0) + 
                (filters.features?.length || 0) + 
                (filters.rating ? 1 : 0) + 
                (filters.openNow ? 1 : 0);
    
    if (filters.sort !== 'rating_desc') count++;
    
    return count;
  }, [filters]);

  return (
    <Layout>
      <SearchSection 
        onSearch={handleSearch}
        totalResults={pagination.total}
        loading={loading}
        searchQuery={searchQuery}
      />
      
      <main className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <FilterSidebar 
            filters={filters}
            onFilterChange={handleFilterChange}
            onClear={handleClearFilters}
            isOpen={showFilters}
            onClose={() => setShowFilters(false)}
            cuisineCounts={cuisineCounts}
            cities={cities}
            cityCounts={cityCounts}
          />

          <div className="flex-1">
            <div className="lg:hidden mb-4">
              <button 
                className="w-full py-3 bg-white border border-gray-200 rounded-lg flex items-center justify-center gap-2 text-sm font-medium shadow-sm hover:bg-gray-50 transition-colors relative"
                onClick={() => setShowFilters(true)}
              >
                <Filter size={16} /> 
                Show Filters
                {activeFilterCount > 0 && (
                  <span className="absolute -top-2 -right-2 w-5 h-5 bg-blue-600 text-white text-xs rounded-full flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            <ActiveFilters 
              filters={filters}
              onRemove={handleRemoveFilter}
              onClearAll={handleClearFilters}
              sortLabel={currentSortLabel}
            />

            <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-4 w-full sm:w-auto">
                <span className="text-sm text-gray-500">Sort by:</span>
                <select 
                  value={filters.sort}
                  onChange={(e) => handleFilterChange('sort', e.target.value)}
                  className="flex-1 sm:flex-none px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-sm focus:border-blue-500 outline-none"
                >
                  {SORT_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="text-sm">
                {!loading && (
                  <p className="font-medium text-gray-900">
                    Showing {restaurants.length} of {pagination.total} restaurants
                  </p>
                )}
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <RestaurantCardSkeleton key={n} />
                ))}
              </div>
            ) : restaurants.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {restaurants.map((restaurant) => (
                  <RestaurantCard 
                    key={restaurant._id}
                    restaurant={restaurant}
                    onBook={handleBook}
                    onClick={handleRestaurantClick}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
                <Utensils size={48} className="mx-auto text-gray-300 mb-4" />
                <h3 className="text-xl font-bold text-gray-900 mb-2">No restaurants found</h3>
                <p className="text-gray-500 mb-6">
                  Try adjusting your filters or search criteria
                </p>
                <Button variant="primary" onClick={handleClearFilters}>
                  Clear all filters
                </Button>
              </div>
            )}

            {pagination.pages > 1 && !loading && (
              <Pagination 
                currentPage={pagination.page}
                totalPages={pagination.pages}
                onPageChange={setCurrentPage}
              />
            )}
          </div>
        </div>
      </main>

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

export default RestaurantsList;