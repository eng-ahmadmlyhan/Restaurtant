import React, { useState, useEffect } from 'react';
import { 
  DollarSign, AlertCircle, Flame, ChefHat, Search, Layers,
  Coffee, Wine, IceCream, Plus, Loader, X, Check, Package, 
  Upload, Camera, Image as ImageIcon, Eye, ChevronRight, Star,
  CheckCircle, Info, MoreVertical, Edit2, Trash2, TrendingUp, 
  Clock, Tag, ImageOff, Pizza, Salad, User, ShoppingCart, Power
} from 'lucide-react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const formatCurrency = (amount) => {
  if (amount === undefined || amount === null) return '$0.00';
  const numericAmount = typeof amount === 'number' ? amount : parseFloat(amount);
  if (isNaN(numericAmount)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(numericAmount);
};

const CATEGORIES = [
  { id: 'all', label: 'All Items', icon: Layers },
  { id: 'main', label: 'Main Dishes', icon: ChefHat },
  { id: 'appetizer', label: 'Appetizers', icon: Coffee },
  { id: 'drink', label: 'Drinks', icon: Wine },
  { id: 'dessert', label: 'Desserts', icon: IceCream },
];

const Toast = ({ message, type = 'success', onClose }) => {
  React.useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const icons = {
    success: <Check size={20} className="text-green-500" />,
    error: <X size={20} className="text-red-500" />,
    warning: <AlertCircle size={20} className="text-yellow-500" />,
    info: <Info size={20} className="text-blue-500" />
  };

  const colors = {
    success: 'bg-green-50 border-green-200',
    error: 'bg-red-50 border-red-200',
    warning: 'bg-yellow-50 border-yellow-200',
    info: 'bg-blue-50 border-blue-200'
  };

  return (
    <div className={`fixed bottom-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg ${colors[type]}`}>
      {icons[type]}
      <p className="text-sm font-medium text-gray-800">{message}</p>
      <button onClick={onClose} className="ml-4">
        <X size={16} className="text-gray-400 hover:text-gray-600" />
      </button>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, trend, color = 'blue', onClick }) => {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    red: 'bg-red-50 text-red-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600'
  };

  const iconColors = {
    blue: 'text-blue-500',
    red: 'text-red-500',
    yellow: 'text-yellow-500',
    green: 'text-green-500',
    purple: 'text-purple-500'
  };

  return (
    <div 
      onClick={onClick}
      className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all cursor-pointer"
    >
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${colors[color]}`}>
          <Icon size={20} className={iconColors[color]} />
        </div>
        {trend && (
          <span className={`text-xs font-medium px-2 py-1 rounded-full ${
            trend.includes('+') ? 'bg-green-50 text-green-600' : 
            trend.includes('-') ? 'bg-red-50 text-red-600' : 
            'bg-gray-50 text-gray-600'
          }`}>
            {trend}
          </span>
        )}
      </div>
      <div>
        <p className="text-sm text-gray-500 mb-1">{label}</p>
        <p className="text-2xl font-bold text-gray-800">{value}</p>
      </div>
    </div>
  );
};

const CategoryPill = ({ icon: Icon, label, active, count, onClick }) => (
  <button
    onClick={onClick}
    className={`
      flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap
      ${active 
        ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/20' 
        : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200'
      }
    `}
  >
    <Icon size={16} className={active ? 'text-white' : 'text-gray-500'} />
    {label}
    <span className={`
      px-1.5 py-0.5 rounded-full text-xs ml-1
      ${active ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-600'}
    `}>
      {count}
    </span>
  </button>
);

const ViewItemModal = ({ isOpen, onClose, item }) => {
  if (!isOpen || !item) return null;

  const getCategoryColor = (category) => {
    switch(category) {
      case 'main': return 'bg-blue-100 border-blue-200';
      case 'appetizer': return 'bg-green-100 border-green-200';
      case 'drink': return 'bg-purple-100 border-purple-200';
      case 'dessert': return 'bg-pink-100 border-pink-200';
      default: return 'bg-gray-100 border-gray-200';
    }
  };

  const getCategoryIcon = (category) => {
    switch(category) {
      case 'main': return <ChefHat size={48} className="text-blue-500" />;
      case 'appetizer': return <Salad size={48} className="text-green-500" />;
      case 'drink': return <Wine size={48} className="text-purple-500" />;
      case 'dessert': return <IceCream size={48} className="text-pink-500" />;
      default: return <Coffee size={48} className="text-gray-500" />;
    }
  };

  const getImageUrl = () => {
    if (item.imageUrl) return item.imageUrl;
    if (item.image) return item.image;
    return null;
  };

  const imageUrl = getImageUrl();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200">
        <div className="sticky top-0 bg-white border-b border-gray-100 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800">Item Details</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        <div className="p-6">
          <div className={`relative h-64 rounded-xl overflow-hidden mb-6 ${getCategoryColor(item.category)}`}>
            {imageUrl ? (
              <img src={imageUrl} alt={item.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center">
                {getCategoryIcon(item.category)}
                <span className="text-sm text-gray-400 mt-2">No image available</span>
              </div>
            )}
            <div className="absolute top-3 left-3 flex flex-wrap gap-2">
              {item.isDailySpecial && (
                <span className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-lg">
                  <Flame size={12} /> Special
                </span>
              )}
              {item.isPopular && (
                <span className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-lg">
                  <Star size={12} /> Popular
                </span>
              )}
              {!item.isAvailable && (
                <span className="bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-lg">
                  Out of Stock
                </span>
              )}
            </div>
          </div>

          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-2xl font-bold text-gray-800">{item.title}</h3>
              <span className="inline-block px-2 py-1 bg-gray-100 text-gray-600 rounded-lg text-xs mt-1 capitalize">
                {item.category}
              </span>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-blue-600">{formatCurrency(item.price)}</p>
            </div>
          </div>

          <div className="mb-6">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Description</h4>
            <p className="text-gray-600 leading-relaxed">{item.description}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-gray-50 p-3 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <Clock size={14} className="text-gray-400" />
                <span className="text-xs text-gray-500">Preparation Time</span>
              </div>
              <p className="font-bold text-gray-800">{item.prepTime}</p>
            </div>
            <div className="bg-gray-50 p-3 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp size={14} className="text-gray-400" />
                <span className="text-xs text-gray-500">Sold Today</span>
              </div>
              <p className="font-bold text-gray-800">{item.soldToday || 0} orders</p>
            </div>
            <div className="bg-gray-50 p-3 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle size={14} className="text-gray-400" />
                <span className="text-xs text-gray-500">Status</span>
              </div>
              <p className={`font-bold ${item.isAvailable ? 'text-green-600' : 'text-red-600'}`}>
                {item.isAvailable ? 'Available' : 'Unavailable'}
              </p>
            </div>
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-100">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const MenuCard = ({ item, onEdit, onDelete, onToggleAvailability, onView, onDuplicate }) => {
  const [isAvailable, setIsAvailable] = useState(item.isAvailable);
  const [showActions, setShowActions] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  const getCategoryIcon = (category) => {
    switch(category) {
      case 'main': return <ChefHat size={32} className="text-blue-500" />;
      case 'appetizer': return <Salad size={32} className="text-green-500" />;
      case 'drink': return <Wine size={32} className="text-purple-500" />;
      case 'dessert': return <IceCream size={32} className="text-pink-500" />;
      default: return <Coffee size={32} className="text-gray-500" />;
    }
  };

  const getCategoryColor = (category) => {
    switch(category) {
      case 'main': return 'from-blue-100 to-blue-50';
      case 'appetizer': return 'from-green-100 to-green-50';
      case 'drink': return 'from-purple-100 to-purple-50';
      case 'dessert': return 'from-pink-100 to-pink-50';
      default: return 'from-gray-100 to-gray-50';
    }
  };

  const handleToggle = () => {
    const newState = !isAvailable;
    setIsAvailable(newState);
    onToggleAvailability?.(item, newState);
  };

  const getImageUrl = () => {
    if (item.imageUrl) return item.imageUrl;
    if (item.image) return item.image;
    return null;
  };

  const imageUrl = getImageUrl();

  return (
    <div className="group bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden">
      <div className={`relative h-48 overflow-hidden bg-gradient-to-br ${getCategoryColor(item.category)}`}>
        {imageUrl && !imageError ? (
          <>
            {imageLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-10">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
            <img 
              src={imageUrl}
              alt={item.title}
              className={`w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ${
                imageLoading ? 'opacity-0' : 'opacity-100'
              }`}
              onError={() => { setImageError(true); setImageLoading(false); }}
              onLoad={() => setImageLoading(false)}
            />
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center">
            {getCategoryIcon(item.category)}
            <span className="text-xs text-gray-400 mt-2">No image available</span>
          </div>
        )}
        
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          {item.isDailySpecial && (
            <span className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-lg">
              <Flame size={12} /> Special
            </span>
          )}
          {item.isPopular && (
            <span className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-lg">
              <Star size={12} /> Popular
            </span>
          )}
          {!item.isAvailable && (
            <span className="bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-lg">
              Out of Stock
            </span>
          )}
        </div>

        <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-lg shadow-lg">
          <span className="font-bold text-gray-800">{formatCurrency(item.price)}</span>
        </div>

        <div className="absolute top-3 right-3">
          <button 
            onClick={() => setShowActions(!showActions)}
            className="p-2 bg-white/90 backdrop-blur-sm rounded-lg hover:bg-white transition-colors"
          >
            <MoreVertical size={16} className="text-gray-600" />
          </button>
          {showActions && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowActions(false)} />
              <div className="absolute right-0 mt-1 w-32 bg-white rounded-lg border border-gray-200 shadow-lg z-20">
                <button onClick={() => { onView?.(item); setShowActions(false); }} className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 first:rounded-t-lg">View</button>
                <button onClick={() => { onEdit?.(item); setShowActions(false); }} className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">Edit</button>
                <button onClick={() => { onDuplicate?.(item); setShowActions(false); }} className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">Duplicate</button>
                <button onClick={() => { onDelete?.(item); setShowActions(false); }} className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 last:rounded-b-lg">Delete</button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-bold text-gray-800 text-lg line-clamp-1 flex-1">{item.title}</h3>
        </div>

        <p className="text-gray-500 text-sm leading-relaxed mb-4 line-clamp-2">{item.description}</p>

        <div className="grid grid-cols-2 gap-2 mb-4">
          <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 p-2 rounded-lg">
            <Clock size={14} className="text-gray-400" />
            <span>{item.prepTime}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 p-2 rounded-lg">
            <TrendingUp size={14} className="text-gray-400" />
            <span>Sold: <span className="font-bold text-gray-700">{item.soldToday || 0} today</span></span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 p-2 rounded-lg">
            <Tag size={14} className="text-gray-400" />
            <span className="capitalize">{item.category}</span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <button onClick={handleToggle} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${isAvailable ? 'bg-blue-500' : 'bg-gray-300'}`}>
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-md ${isAvailable ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
            <span className="text-sm text-gray-600">{isAvailable ? 'Available' : 'Unavailable'}</span>
          </div>
          <div className="flex gap-1">
            <button onClick={() => onView?.(item)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><Eye size={16} /></button>
            <button onClick={() => onEdit?.(item)} className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"><Edit2 size={16} /></button>
            <button onClick={() => onDelete?.(item)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={16} /></button>
          </div>
        </div>
      </div>
    </div>
  );
};

const AddNewCard = ({ onClick }) => (
  <div onClick={onClick} className="group border-2 border-dashed border-gray-300 rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition-all min-h-[400px]">
    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4 text-gray-400 group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
      <Plus size={32} />
    </div>
    <h3 className="font-bold text-gray-800 text-lg mb-2">Add New Dish</h3>
    <p className="text-sm text-gray-500 max-w-[200px]">Click to add a new item with images, prices, and descriptions</p>
    <button className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm opacity-0 group-hover:opacity-100 transition-opacity">Create New Item</button>
  </div>
);

const AddItemModal = ({ isOpen, onClose, onAdd, categories }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    title: '', description: '', price: '', category: 'main',
    prepTime: '15-20 min', isAvailable: true, isDailySpecial: false, isPopular: false, 
    imageFile: null, imagePreview: null
  });
  const [errors, setErrors] = useState({});

  if (!isOpen) return null;

  const validateStep1 = () => {
    const newErrors = {};
    if (!formData.title.trim()) newErrors.title = 'Title is required';
    if (!formData.description.trim()) newErrors.description = 'Description is required';
    if (!formData.price) newErrors.price = 'Price is required';
    else if (isNaN(formData.price)) newErrors.price = 'Price must be a number';
    return newErrors;
  };

  const handleNext = () => {
    if (step === 1) {
      const stepErrors = validateStep1();
      if (Object.keys(stepErrors).length === 0) setStep(2);
      else setErrors(stepErrors);
    }
  };

  const handleBack = () => { setStep(step - 1); setErrors({}); };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size must be less than 5MB');
        return;
      }
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }
      setFormData({ 
        ...formData, 
        imageFile: file, 
        imagePreview: URL.createObjectURL(file) 
      });
    }
  };

  const handleSubmit = () => {
    onAdd({
      ...formData,
      price: parseFloat(formData.price),
    });
    onClose();
    setStep(1);
    setFormData({ 
      title: '', description: '', price: '', category: 'main', 
      prepTime: '15-20 min', isAvailable: true, isDailySpecial: false, isPopular: false, 
      imageFile: null, imagePreview: null 
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-800">Add New Menu Item</h2>
              <p className="text-sm text-gray-500 mt-1">Step {step} of 2</p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <X size={20} className="text-gray-500" />
            </button>
          </div>

          <div className="flex items-center justify-between mb-8">
            {[1, 2].map((s) => (
              <div key={s} className="flex items-center flex-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step >= s ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400'
                }`}>
                  {step > s ? <Check size={16} /> : s}
                </div>
                {s < 2 && <div className={`flex-1 h-1 mx-2 rounded ${step > s ? 'bg-blue-600' : 'bg-gray-200'}`} />}
              </div>
            ))}
          </div>

          <form onSubmit={(e) => e.preventDefault()}>
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Dish Title <span className="text-red-500">*</span></label>
                  <input type="text" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} 
                    className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.title ? 'border-red-500' : 'border-gray-200'}`} 
                    placeholder="e.g., Grilled Beef Steak" />
                  {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description <span className="text-red-500">*</span></label>
                  <textarea rows="3" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} 
                    className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none ${errors.description ? 'border-red-500' : 'border-gray-200'}`} 
                    placeholder="Describe your dish..." />
                  {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description}</p>}
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Price (USD) <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">$</span>
                      <input type="number" step="0.01" min="0" value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} 
                        className={`w-full pl-8 pr-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.price ? 'border-red-500' : 'border-gray-200'}`} 
                        placeholder="25.00" />
                    </div>
                    {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                    <select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})} 
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20">
                      {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.label}</option>)}
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Prep Time</label>
                  <select value={formData.prepTime} onChange={(e) => setFormData({...formData, prepTime: e.target.value})} 
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20">
                    <option value="5-10 min">5-10 minutes</option>
                    <option value="10-15 min">10-15 minutes</option>
                    <option value="15-20 min">15-20 minutes</option>
                    <option value="20-25 min">20-25 minutes</option>
                    <option value="25-30 min">25-30 minutes</option>
                  </select>
                </div>

                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <CheckCircle size={18} className="text-gray-400" />
                      <span className="text-sm text-gray-700">Available for ordering</span>
                    </div>
                    <button onClick={() => setFormData({...formData, isAvailable: !formData.isAvailable})} 
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${formData.isAvailable ? 'bg-blue-500' : 'bg-gray-300'}`}>
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-md ${formData.isAvailable ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Flame size={18} className="text-gray-400" />
                      <span className="text-sm text-gray-700">Mark as Daily Special</span>
                    </div>
                    <button onClick={() => setFormData({...formData, isDailySpecial: !formData.isDailySpecial})} 
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${formData.isDailySpecial ? 'bg-yellow-500' : 'bg-gray-300'}`}>
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-md ${formData.isDailySpecial ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Star size={18} className="text-gray-400" />
                      <span className="text-sm text-gray-700">Mark as Popular</span>
                    </div>
                    <button onClick={() => setFormData({...formData, isPopular: !formData.isPopular})} 
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${formData.isPopular ? 'bg-purple-500' : 'bg-gray-300'}`}>
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-md ${formData.isPopular ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center">
                  {formData.imagePreview ? (
                    <div className="space-y-4">
                      <img src={formData.imagePreview} alt="Preview" className="w-48 h-48 object-cover rounded-xl mx-auto" />
                      <button onClick={() => setFormData({...formData, imageFile: null, imagePreview: null})} 
                        className="text-sm text-red-500 hover:underline">
                        Remove Image
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                        <Camera size={32} className="text-gray-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700">Upload Dish Image</p>
                        <p className="text-xs text-gray-500 mt-1">PNG, JPG, GIF up to 5MB</p>
                      </div>
                      <label className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm cursor-pointer hover:bg-blue-700 transition-colors">
                        <Upload size={16} /> Choose Image
                        <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                      </label>
                    </div>
                  )}
                </div>
                
                <div className="bg-gray-50 p-4 rounded-xl">
                  <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                    <Eye size={16} /> Preview
                  </h4>
                  <div className="bg-white rounded-lg p-3 shadow-sm">
                    <div className="flex gap-3">
                      {formData.imagePreview ? (
                        <img src={formData.imagePreview} alt="" className="w-16 h-16 rounded-lg object-cover" />
                      ) : (
                        <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                          <ImageIcon size={24} className="text-gray-400" />
                        </div>
                      )}
                      <div className="flex-1">
                        <h5 className="font-medium text-gray-800">{formData.title || 'Dish Title'}</h5>
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{formData.description || 'Description will appear here'}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-sm font-bold text-blue-600">{formatCurrency(formData.price || 0)}</span>
                          <span className="text-xs text-gray-400">•</span>
                          <span className="text-xs text-gray-500">{formData.prepTime}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between mt-8 pt-4 border-t border-gray-200">
              {step > 1 ? (
                <button type="button" onClick={handleBack} className="px-6 py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors">
                  Back
                </button>
              ) : <div></div>}
              
              {step < 2 ? (
                <button type="button" onClick={handleNext} className="px-6 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors flex items-center gap-2">
                  Next <ChevronRight size={16} />
                </button>
              ) : (
                <button type="button" onClick={handleSubmit} className="px-6 py-2.5 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors flex items-center gap-2">
                  <Check size={16} /> Add Menu Item
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const EditItemModal = ({ isOpen, onClose, onEdit, item, categories }) => {
  const [formData, setFormData] = useState({
    title: '', description: '', price: '', category: '', prepTime: '',
    isDailySpecial: false, isPopular: false, isAvailable: true,
    imageFile: null, imagePreview: null
  });
  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (item) {
      setFormData({
        title: item.title || '', description: item.description || '', price: item.price || '',
        category: item.category || '', prepTime: item.prepTime || '',
        isDailySpecial: item.isDailySpecial || false, isPopular: item.isPopular || false,
        isAvailable: item.isAvailable !== false,
        imageFile: null, imagePreview: item.image || null
      });
    }
  }, [item]);

  const validateForm = () => {
    const newErrors = {};
    if (!formData.title.trim()) newErrors.title = 'Title is required';
    if (!formData.description.trim()) newErrors.description = 'Description is required';
    if (!formData.price) newErrors.price = 'Price is required';
    if (formData.price <= 0) newErrors.price = 'Price must be greater than 0';
    if (!formData.category) newErrors.category = 'Category is required';
    if (!formData.prepTime) newErrors.prepTime = 'Preparation time is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) { alert('Please select an image file'); return; }
      if (file.size > 5 * 1024 * 1024) { alert('Image size should be less than 5MB'); return; }
      setUploading(true);
      setFormData({ ...formData, imageFile: file, imagePreview: URL.createObjectURL(file) });
      setUploading(false);
    }
  };

  const removeImage = () => setFormData({ ...formData, imageFile: null, imagePreview: null });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    onEdit({ ...formData, _id: item._id });
  };

  if (!isOpen || !item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800">Edit Menu Item</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors"><X size={20} className="text-gray-400" /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Item Image</label>
            {formData.imagePreview ? (
              <div className="relative w-full h-48 rounded-xl overflow-hidden border-2 border-gray-200">
                <img src={formData.imagePreview} alt="Preview" className="w-full h-full object-cover" />
                <button type="button" onClick={removeImage} className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"><X size={16} /></button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-blue-400 transition-colors">
                <input type="file" id="edit-image" accept="image/*" onChange={handleImageChange} className="hidden" />
                <label htmlFor="edit-image" className="cursor-pointer flex flex-col items-center">
                  {uploading ? <Loader size={32} className="animate-spin text-blue-600 mb-2" /> : <ImageIcon size={32} className="text-gray-400 mb-2" />}
                  <span className="text-sm text-gray-600 mb-1">Click to change image</span>
                  <span className="text-xs text-gray-400">PNG, JPG, GIF up to 5MB</span>
                </label>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Item Title <span className="text-red-500">*</span></label>
            <input type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="e.g., Grilled Beef Steak" className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.title ? 'border-red-500' : 'border-gray-200'}`} />
            {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Description <span className="text-red-500">*</span></label>
            <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Describe your dish..." rows="3" className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.description ? 'border-red-500' : 'border-gray-200'}`} />
            {errors.description && <p className="mt-1 text-xs text-red-500">{errors.description}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Price (USD) <span className="text-red-500">*</span></label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">$</span>
                <input type="number" step="0.01" min="0" value={formData.price} onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })} placeholder="0.00" className={`w-full pl-8 pr-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.price ? 'border-red-500' : 'border-gray-200'}`} />
              </div>
              {errors.price && <p className="mt-1 text-xs text-red-500">{errors.price}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Category <span className="text-red-500">*</span></label>
              <select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.category ? 'border-red-500' : 'border-gray-200'}`}>
                {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.label}</option>)}
              </select>
              {errors.category && <p className="mt-1 text-xs text-red-500">{errors.category}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Preparation Time <span className="text-red-500">*</span></label>
            <input type="text" value={formData.prepTime} onChange={(e) => setFormData({ ...formData, prepTime: e.target.value })} placeholder="e.g., 15-20 min" className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${errors.prepTime ? 'border-red-500' : 'border-gray-200'}`} />
            {errors.prepTime && <p className="mt-1 text-xs text-red-500">{errors.prepTime}</p>}
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={formData.isAvailable} onChange={(e) => setFormData({ ...formData, isAvailable: e.target.checked })} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
              <span className="text-sm text-gray-700">Available for ordering</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={formData.isDailySpecial} onChange={(e) => setFormData({ ...formData, isDailySpecial: e.target.checked })} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
              <span className="text-sm text-gray-700">Mark as Daily Special</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={formData.isPopular} onChange={(e) => setFormData({ ...formData, isPopular: e.target.checked })} className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
              <span className="text-sm text-gray-700">Mark as Popular</span>
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors">Cancel</button>
            <button type="submit" disabled={uploading} className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
              {uploading ? <><Loader size={16} className="animate-spin" /> Uploading...</> : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const MenuManagement = ({ showToast: externalShowToast, restaurant }) => {
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [toast, setToast] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({
    averagePrice: 0, dailySpecials: 0, totalItems: 0
  });

  useEffect(() => { fetchMenuItems(); }, []);

  useEffect(() => { calculateStats(); }, [menuItems]);

  const showToastMessage = (message, type = 'success') => {
    setToast({ message, type });
    externalShowToast?.(message, type);
    setTimeout(() => setToast(null), 3000);
  };

  const fetchMenuItems = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/restaurants/menu`);
      if (response.data.success) setMenuItems(response.data.data);
    } catch (error) {
      console.error('Error fetching menu items:', error);
      showToastMessage('Error fetching menu items', 'error');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = () => {
    if (menuItems.length === 0) {
      setStats({ averagePrice: 0, dailySpecials: 0, totalItems: 0 });
      return;
    }
    const total = menuItems.length;
    const avgPrice = menuItems.reduce((sum, item) => sum + (item.price || 0), 0) / total;
    const dailySpecials = menuItems.filter(item => item.isDailySpecial).length;
    setStats({ averagePrice: avgPrice, dailySpecials, totalItems: total });
  };

  const handleAddItem = async (newItem) => {
    try {
      setIsLoading(true);
      const formData = new FormData();
      formData.append('title', newItem.title);
      formData.append('description', newItem.description);
      formData.append('price', newItem.price);
      formData.append('category', newItem.category);
      formData.append('prepTime', newItem.prepTime);
      formData.append('isDailySpecial', newItem.isDailySpecial);
      formData.append('isPopular', newItem.isPopular);
      formData.append('isAvailable', newItem.isAvailable);
      
      if (newItem.imageFile && newItem.imageFile instanceof File) {
        formData.append('image', newItem.imageFile);
      }

      const response = await axios.post(`${API_URL}/restaurants/menu`, formData, { 
        headers: { 'Content-Type': 'multipart/form-data' } 
      });
      
      if (response.data.success) {
        setMenuItems([...menuItems, response.data.data]);
        setShowAddModal(false);
        showToastMessage(`${newItem.title} added to menu successfully`, 'success');
      }
    } catch (error) {
      console.error('Error adding menu item:', error);
      showToastMessage(error.response?.data?.message || 'Error adding menu item', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditItem = (item) => {
    setSelectedItem(item);
    setShowEditModal(true);
  };

  const handleSaveEdit = async (updatedItem) => {
    try {
      setIsLoading(true);
      const formData = new FormData();
      formData.append('title', updatedItem.title);
      formData.append('description', updatedItem.description);
      formData.append('price', updatedItem.price);
      formData.append('category', updatedItem.category);
      formData.append('prepTime', updatedItem.prepTime);
      formData.append('isDailySpecial', updatedItem.isDailySpecial);
      formData.append('isPopular', updatedItem.isPopular);
      formData.append('isAvailable', updatedItem.isAvailable);
      
      if (updatedItem.imageFile && updatedItem.imageFile instanceof File) {
        formData.append('image', updatedItem.imageFile);
      }

      const response = await axios.put(`${API_URL}/restaurants/menu/${updatedItem._id}`, formData, { 
        headers: { 'Content-Type': 'multipart/form-data' } 
      });
      
      if (response.data.success) {
        setMenuItems(menuItems.map(item => item._id === updatedItem._id ? response.data.data : item));
        setShowEditModal(false);
        setSelectedItem(null);
        showToastMessage(`${updatedItem.title} updated successfully`, 'success');
      }
    } catch (error) {
      console.error('Error updating menu item:', error);
      showToastMessage(error.response?.data?.message || 'Error updating menu item', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteItem = async (item) => {
    if (!window.confirm(`Are you sure you want to delete ${item.title}?`)) return;
    try {
      setIsLoading(true);
      const response = await axios.delete(`${API_URL}/restaurants/menu/${item._id}`);
      if (response.data.success) {
        setMenuItems(menuItems.filter(i => i._id !== item._id));
        showToastMessage(`${item.title} deleted from menu`, 'success');
      }
    } catch (error) {
      console.error('Error deleting menu item:', error);
      showToastMessage(error.response?.data?.message || 'Error deleting menu item', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleAvailability = async (item, isAvailable) => {
    try {
      const response = await axios.patch(`${API_URL}/restaurants/menu/${item._id}/availability`, { isAvailable });
      if (response.data.success) {
        setMenuItems(menuItems.map(i => i._id === item._id ? { ...i, isAvailable } : i));
        showToastMessage(`${item.title} is now ${isAvailable ? 'available' : 'unavailable'}`, 'success');
      }
    } catch (error) {
      console.error('Error toggling availability:', error);
      showToastMessage(error.response?.data?.message || 'Error updating availability', 'error');
    }
  };

  const handleViewItem = (item) => {
    setSelectedItem(item);
    setShowViewModal(true);
  };

  const handleDuplicateItem = async (item) => {
    try {
      setIsLoading(true);
      const response = await axios.post(`${API_URL}/restaurants/menu/duplicate/${item._id}`);
      if (response.data.success) {
        setMenuItems([...menuItems, response.data.data]);
        showToastMessage(`${item.title} duplicated successfully`, 'success');
      }
    } catch (error) {
      console.error('Error duplicating item:', error);
      showToastMessage(error.response?.data?.message || 'Error duplicating item', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredItems = menuItems.filter(item => {
    const matchesSearch = item.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const categoryCounts = CATEGORIES.map(cat => ({
    ...cat,
    count: cat.id === 'all' ? menuItems.length : menuItems.filter(item => item.category === cat.id).length
  }));

  if (loading) {
    return (
      <div className="flex-1 p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading menu items...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      {isLoading && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-xl p-6 shadow-xl flex items-center gap-3">
            <Loader size={24} className="animate-spin text-blue-600" />
            <span className="text-gray-700">Processing...</span>
          </div>
        </div>
      )}

      <AddItemModal isOpen={showAddModal} onClose={() => setShowAddModal(false)} onAdd={handleAddItem} categories={CATEGORIES.filter(c => c.id !== 'all')} />
      <EditItemModal isOpen={showEditModal} onClose={() => { setShowEditModal(false); setSelectedItem(null); }} onEdit={handleSaveEdit} item={selectedItem} categories={CATEGORIES.filter(c => c.id !== 'all')} />
      <ViewItemModal isOpen={showViewModal} onClose={() => { setShowViewModal(false); setSelectedItem(null); }} item={selectedItem} />

      <div className="flex-1 p-6 space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div className="text-sm text-gray-500">Showing {filteredItems.length} of {menuItems.length} items</div>
          <div className="flex gap-3">
            <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20">
              <Plus size={18} /> Add New Item
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <StatCard icon={DollarSign} label="Average Price" value={formatCurrency(stats.averagePrice)} trend={stats.averagePrice > 0 ? `+${formatCurrency(stats.averagePrice)}` : ''} color="blue" />
          <StatCard icon={Flame} label="Daily Specials" value={`${stats.dailySpecials} items`} trend={stats.dailySpecials > 0 ? `+${stats.dailySpecials}` : ''} color="yellow" />
          <StatCard icon={ChefHat} label="Total Items" value={`${stats.totalItems} items`} trend={stats.totalItems > 0 ? `+${stats.totalItems}` : ''} color="green" />
        </div>

        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="text" placeholder="Search menu items..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {categoryCounts.map(cat => <CategoryPill key={cat.id} icon={cat.icon} label={cat.label} count={cat.count} active={activeCategory === cat.id} onClick={() => setActiveCategory(cat.id)} />)}
          </div>
        </div>

        {filteredItems.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredItems.map(item => <MenuCard key={item._id} item={item} onEdit={handleEditItem} onDelete={handleDeleteItem} onToggleAvailability={handleToggleAvailability} onView={handleViewItem} onDuplicate={handleDuplicateItem} />)}
            <AddNewCard onClick={() => setShowAddModal(true)} />
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4"><Search size={32} className="text-gray-400" /></div>
            <h3 className="text-lg font-medium text-gray-800 mb-2">No items found</h3>
            <p className="text-sm text-gray-500 mb-6">Try adjusting your search or filter</p>
            <button onClick={() => setShowAddModal(true)} className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors inline-flex items-center gap-2"><Plus size={18} /> Add Your First Item</button>
          </div>
        )}
      </div>
    </>
  );
};

export default MenuManagement;