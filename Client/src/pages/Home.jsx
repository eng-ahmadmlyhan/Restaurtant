import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, MapPin, Star, ChevronLeft, Utensils, 
  Clock, User, ChefHat, Users, CheckCircle, 
  Sparkles, Crown, Gift, TrendingUp, Coffee, Loader
} from 'lucide-react';
import Layout from '../components/layout/Layout';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import Toast from '../components/common/Toast';
import RestaurantCard from '../components/restaurant/RestaurantCard';
import { useAuth } from '../hooks/useAuth';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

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
      console.warn('مسار صورة غير معروف:', src);
      setImgSrc(defaultImage);
    }
    
    setError(false);
  }, [src]);

  const handleError = () => {
    if (!error) {
      console.log(`❌ فشل تحميل الصورة: ${imgSrc}`);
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

const HeroSection = ({ onSearch, restaurantsCount = 0 }) => {
  const [location, setLocation] = useState('');
  const [query, setQuery] = useState('');
  const [popularSearches] = useState(['Italian', 'Sushi', 'Burger', 'Pizza', 'Indian']);

  const handleSearch = (e) => {
    e.preventDefault();
    onSearch({ location, query });
  };

  return (
    <section className="relative bg-gradient-to-br from-gray-50 to-blue-50 py-8 sm:py-12 md:py-16 lg:py-20 overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div className="order-2 lg:order-1">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl opacity-75 group-hover:opacity-100 blur transition duration-500"></div>
              <ImageWithFallback 
                src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80" 
                alt="Restaurant Interior" 
                className="relative rounded-2xl shadow-2xl w-full object-cover h-[250px] sm:h-[300px] md:h-[400px] lg:h-[500px]"
              />
              <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                  <CheckCircle size={20} className="text-white" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Featured Restaurant</p>
                  <p className="font-bold text-sm">La Bella Italia</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="order-1 lg:order-2 space-y-4 sm:space-y-5 md:space-y-6">
            <div className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-sm px-3 sm:px-4 py-1 sm:py-1.5 rounded-full shadow-sm border border-blue-100">
              <Sparkles size={14} className="text-blue-600" />
              <span className="text-xs sm:text-sm font-medium text-blue-600">Discover, Book, Enjoy</span>
            </div>
            
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold text-gray-900 leading-tight">
              Your Perfect Table <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">
                is Waiting
              </span> <br />
              For You
            </h1>
            
            <p className="text-gray-500 text-sm sm:text-base md:text-lg leading-relaxed max-w-lg">
              Book at the best restaurants in town with just one click. Browse menus, view photos, and secure your seat at the finest culinary destinations.
            </p>

            <form onSubmit={handleSearch} className="bg-white p-2 sm:p-3 rounded-2xl shadow-lg border border-gray-100 flex flex-col sm:flex-row gap-2 max-w-2xl mt-4 sm:mt-6 lg:mt-8">
              <div className="flex-1 relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 sm:w-5 sm:h-5" />
                <input 
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Where do you want to eat?" 
                  className="w-full pl-9 sm:pl-10 pr-3 py-2 sm:py-3 text-xs sm:text-sm rounded-xl bg-gray-50 border border-gray-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                />
              </div>
              <div className="w-px bg-gray-200 hidden sm:block"></div>
              <div className="flex-1 relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 sm:w-5 sm:h-5" />
                <input 
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cuisine or restaurant name" 
                  className="w-full pl-9 sm:pl-10 pr-3 py-2 sm:py-3 text-xs sm:text-sm rounded-xl bg-gray-50 border border-gray-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                />
              </div>
              <Button type="submit" className="w-full sm:w-auto px-4 sm:px-6 text-sm sm:text-base rounded-xl">
                <Search className="w-4 h-4 sm:w-5 sm:h-5" /> Search
              </Button>
            </form>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-gray-500">Popular:</span>
              {popularSearches.map((term) => (
                <button
                  key={term}
                  onClick={() => setQuery(term)}
                  className="px-2 sm:px-3 py-1 bg-white rounded-full text-xs text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition-colors border border-gray-200 shadow-sm"
                >
                  {term}
                </button>
              ))}
            </div>

            <p className="text-xs sm:text-sm text-gray-400 flex items-center gap-2">
              <span className="text-green-600 font-bold text-sm sm:text-base">{restaurantsCount}+</span>
              restaurants registered in your area
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

const PopularRestaurants = ({ restaurants, onBook, onRestaurantClick, loading }) => {
  if (loading) {
    return (
      <section className="py-8 sm:py-12 md:py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="flex justify-center items-center py-12">
            <Loader className="w-8 h-8 animate-spin text-blue-600" />
            <span className="ml-2 text-gray-600">Loading restaurants...</span>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-8 sm:py-12 md:py-16 bg-white">
      <div className="container mx-auto px-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-6 sm:mb-8 md:mb-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp size={20} className="text-blue-600" />
              <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900">Popular Near You</h2>
            </div>
            <p className="text-sm sm:text-base text-gray-500">Most requested restaurants this week based on visitor reviews</p>
          </div>
          <Button 
            variant="secondary" 
            className="hidden sm:flex text-sm sm:text-base" 
            icon={ChevronLeft}
            onClick={() => window.location.href = '/restaurants'}
          >
            View All
          </Button>
        </div>
        
        {restaurants.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 md:gap-6 lg:gap-8">
            {restaurants.slice(0, 3).map((restaurant) => (
              <RestaurantCard 
                key={restaurant._id}
                restaurant={restaurant}
                onBook={onBook}
                onClick={onRestaurantClick}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-gray-50 rounded-2xl">
            <Utensils size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-500">No restaurants available at the moment</p>
          </div>
        )}

        <div className="mt-6 sm:mt-8 text-center sm:hidden">
          <Button 
            variant="secondary" 
            className="w-full text-sm" 
            icon={ChevronLeft}
            onClick={() => window.location.href = '/restaurants'}
          >
            View All Restaurants
          </Button>
        </div>
      </div>
    </section>
  );
};

const FeaturedExperience = ({ featuredRestaurant }) => {
  const [isHovered, setIsHovered] = useState(false);

  if (!featuredRestaurant) return null;

  return (
    <section className="py-8 sm:py-12 md:py-16 bg-gradient-to-br from-gray-50 to-blue-50">
      <div className="container mx-auto px-4">
        <div 
          className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 lg:p-12 shadow-xl border border-gray-100 flex flex-col lg:flex-row gap-6 sm:gap-8 lg:gap-12 items-center transform transition-all duration-500 hover:scale-[1.02]"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div className="lg:w-1/2 relative group">
            <div className={`absolute -inset-2 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl opacity-0 group-hover:opacity-75 blur transition duration-500 ${isHovered ? 'opacity-75' : ''}`}></div>
            <ImageWithFallback 
              src={featuredRestaurant.image} 
              alt={featuredRestaurant.name} 
              className="relative rounded-xl sm:rounded-2xl shadow-xl w-full object-cover h-[200px] sm:h-[250px] md:h-[300px] lg:h-[400px]"
            />
            <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm rounded-full px-3 py-1 shadow-lg">
              <span className="text-xs font-medium text-blue-600">Featured Restaurant</span>
            </div>
          </div>
          
          <div className="lg:w-1/2 space-y-4 sm:space-y-5 md:space-y-6">
            <Badge color="blue" className="inline-flex">
              <span className="mr-1">Featured Weekly Offer</span>
            </Badge>
            
            <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900">
              Enjoy Special Dish at <br />
              <span className="text-blue-600">{featuredRestaurant.name}</span>
            </h2>
            
            <p className="text-sm sm:text-base text-gray-500 leading-relaxed">
              {featuredRestaurant.description || `Join us this evening for the chef's innovative dish, handmade with the finest ingredients. An unforgettable taste experience awaits you.`}
            </p>
            
            <div className="space-y-3 sm:space-y-4 pt-2 sm:pt-4">
              <div className="flex items-center gap-3 sm:gap-4 text-gray-600">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white">
                  <MapPin size={16} className="sm:w-5 sm:h-5" />
                </div>
                <span className="text-sm sm:text-base font-medium">{featuredRestaurant.location}</span>
              </div>
              <div className="flex items-center gap-3 sm:gap-4 text-gray-600">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center text-white">
                  <Clock size={16} className="sm:w-5 sm:h-5" />
                </div>
                <span className="text-sm sm:text-base font-medium">{featuredRestaurant.openingHours || 'Open Now'}</span>
              </div>
              <div className="flex items-center gap-3 sm:gap-4 text-gray-600">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-yellow-500 to-yellow-600 flex items-center justify-center text-white">
                  <Star size={16} className="sm:w-5 sm:h-5" />
                </div>
                <span className="text-sm sm:text-base font-medium">{featuredRestaurant.rating || 0} Rating ({featuredRestaurant.reviewsCount || 0} reviews)</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-2 sm:pt-4">
              <Button 
                className="w-full sm:w-auto text-sm sm:text-base" 
                icon={Coffee}
                onClick={() => window.location.href = `/restaurant/${featuredRestaurant._id}`}
              >
                Book Experience
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const CuisineExplorer = ({ onCuisineSelect, cuisineCounts }) => {
  const cuisines = [
    { id: 1, name: "Grill", icon: "🥩", color: "orange" },
    { id: 2, name: "Indian", icon: "🍛", color: "red" },
    { id: 3, name: "French", icon: "🥐", color: "blue" },
    { id: 4, name: "Arabic", icon: "🌯", color: "green" },
    { id: 5, name: "Japanese", icon: "🍣", color: "purple" },
    { id: 6, name: "Italian", icon: "🍝", color: "yellow" }
  ];

  return (
    <section className="py-8 sm:py-12 md:py-16 bg-white">
      <div className="container mx-auto px-4 text-center">
        <div className="max-w-2xl mx-auto mb-6 sm:mb-8 md:mb-10">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-2">Explore by Cuisine</h2>
          <p className="text-sm sm:text-base text-gray-500">Taste flavors from around the world without leaving your city</p>
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4">
          {cuisines.map((c) => {
            const count = cuisineCounts[c.name.toLowerCase()] || 0;
            return (
              <button
                key={c.id}
                onClick={() => onCuisineSelect(c.name)}
                className="group p-4 sm:p-5 md:p-6 rounded-xl sm:rounded-2xl border border-gray-100 hover:border-blue-200 hover:bg-blue-50 transition-all cursor-pointer flex flex-col items-center gap-2 md:gap-3"
              >
                <div className="text-2xl sm:text-3xl md:text-4xl group-hover:scale-110 transition-transform">{c.icon}</div>
                <h3 className="font-bold text-xs sm:text-sm md:text-base text-gray-900">{c.name}</h3>
                <span className="text-[10px] sm:text-xs text-gray-400">{count} restaurants</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const UniqueExperiences = ({ experiences, onBook, onRestaurantClick, loading }) => {
  if (loading) return null;

  return (
    <section className="py-8 sm:py-12 md:py-16 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="mb-6 sm:mb-8 md:mb-10 max-w-2xl">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles size={20} className="text-blue-600" />
            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900">Unique Experiences We Recommend</h2>
          </div>
          <p className="text-sm sm:text-base text-gray-500">Carefully selected by our taste experts</p>
        </div>
        
        {experiences.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 md:gap-6 lg:gap-8">
            {experiences.map((exp) => (
              <RestaurantCard 
                key={exp._id}
                restaurant={exp}
                onBook={onBook}
                onClick={onRestaurantClick}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-2xl">
            <Sparkles size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-500">No experiences available at the moment</p>
          </div>
        )}
        
        <div className="mt-8 sm:mt-10 md:mt-12 text-center">
          <Button 
            className="mx-auto px-8 sm:px-10 md:px-12 py-2 sm:py-3 text-sm sm:text-base rounded-xl" 
            icon={Sparkles}
            onClick={() => window.location.href = '/restaurants?featured=true'}
          >
            Discover More Experiences
          </Button>
        </div>
      </div>
    </section>
  );
};

const RestaurantOwnerCTA = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (email) {
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 3000);
      setEmail('');
    }
  };

  return (
    <section className="py-12 sm:py-16 md:py-20 bg-gradient-to-br from-gray-900 via-gray-800 to-blue-900 text-white text-center relative overflow-hidden">
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full mb-6">
            <Gift size={14} className="text-yellow-400" />
            <span className="text-xs sm:text-sm font-medium">Special Offer for Restaurant Owners</span>
          </div>

          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-4 sm:mb-6">
            Own a Restaurant?
          </h2>
          
          <p className="text-sm sm:text-base md:text-lg text-gray-300 mb-6 sm:mb-8 max-w-2xl mx-auto px-4">
            Join thousands of successful restaurants using <span className="text-blue-400 font-bold">TableBook</span> to manage bookings and increase sales. Start your digital journey today.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center items-center px-4 mb-8">
            <Button 
              variant="primary" 
              className="text-sm sm:text-base px-6 sm:px-8 py-2 sm:py-3 min-w-[200px]"
              onClick={() => window.location.href = '/restaurant-owner'}
            >
              List Your Restaurant
            </Button>
            <Button 
              variant="outline" 
              className="border-white text-white hover:bg-white/10 text-sm sm:text-base px-6 sm:px-8 py-2 sm:py-3 min-w-[200px]"
              onClick={() => window.location.href = '/about'}
            >
              Learn More
            </Button>
          </div>

          <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-6 sm:p-8 border border-white/10">
            <div className="flex flex-col sm:flex-row items-center gap-4 justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                  <CheckCircle size={24} />
                </div>
                <div className="text-left">
                  <p className="text-sm text-gray-300">Get started with</p>
                  <p className="font-bold text-lg">30-day free trial</p>
                </div>
              </div>
              
              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:border-blue-400 w-full sm:w-64"
                />
                <Button type="submit" variant="primary" className="whitespace-nowrap">
                  {submitted ? 'Thanks!' : 'Claim Trial'}
                </Button>
              </form>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-gray-400">
            <span className="flex items-center gap-1"><CheckCircle size={12} /> No credit card required</span>
            <span className="flex items-center gap-1"><CheckCircle size={12} /> Cancel anytime</span>
            <span className="flex items-center gap-1"><CheckCircle size={12} /> 24/7 support</span>
          </div>
        </div>
      </div>
    </section>
  );
};

function Home() {
  const [toast, setToast] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [restaurantsCount, setRestaurantsCount] = useState(0);
  const [cuisineCounts, setCuisineCounts] = useState({});
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${API_URL}/restaurants?limit=10&status=active`);
        
        if (response.data.success) {
          setRestaurants(response.data.data || []);
          setRestaurantsCount(response.data.pagination?.total || 0);
          
          const counts = {};
          response.data.data.forEach(restaurant => {
            if (restaurant.cuisine && Array.isArray(restaurant.cuisine)) {
              restaurant.cuisine.forEach(cuisine => {
                const cuisineLower = cuisine.toLowerCase();
                counts[cuisineLower] = (counts[cuisineLower] || 0) + 1;
              });
            }
          });
          setCuisineCounts(counts);
        }
      } catch (error) {
        console.error('Error fetching restaurants:', error);
        setToast({ message: 'Failed to load restaurants', type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurants();
  }, []);

  const handleBook = (restaurantId) => {
    if (!isAuthenticated) {
      setToast({ message: 'Please login to book a table', type: 'warning' });
      setTimeout(() => navigate('/login'), 1500);
      return;
    }
    navigate(`/restaurant/${restaurantId}`);
  };

  const handleRestaurantClick = (restaurantId) => {
    navigate(`/restaurant/${restaurantId}`);
  };

  const handleSearch = ({ location, query }) => {
    navigate(`/restaurants?location=${encodeURIComponent(location)}&search=${encodeURIComponent(query)}`);
  };

  const handleCuisineSelect = (cuisine) => {
    navigate(`/restaurants?cuisine=${encodeURIComponent(cuisine)}`);
  };

  const featuredRestaurant = restaurants.find(r => r.rating > 4) || restaurants[0];

  return (
    <Layout>
      <HeroSection onSearch={handleSearch} restaurantsCount={restaurantsCount} />
      
      <PopularRestaurants 
        restaurants={restaurants}
        onBook={handleBook}
        onRestaurantClick={handleRestaurantClick}
        loading={loading}
      />
      
      <FeaturedExperience featuredRestaurant={featuredRestaurant} />
      
      <CuisineExplorer onCuisineSelect={handleCuisineSelect} cuisineCounts={cuisineCounts} />
      
      <UniqueExperiences 
        experiences={restaurants.filter(r => r.rating >= 4.5).slice(0, 3)}
        onBook={handleBook}
        onRestaurantClick={handleRestaurantClick}
        loading={loading}
      />
      
      <RestaurantOwnerCTA />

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

export default Home;