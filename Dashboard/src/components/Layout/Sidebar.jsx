// frontend/src/components/Sidebar.jsx
import React from 'react';
import { 
  Menu as MenuIcon, Utensils, Calendar, Coffee, Users, 
  TrendingUp, Settings, LogOut, X, Star, User
} from 'lucide-react';

const Sidebar = ({ sidebarOpen, setSidebarOpen, onNavigate, activePage, restaurant }) => {
  const menuItems = [
    { icon: MenuIcon, label: 'Dashboard', key: 'dashboard' },
    { icon: Utensils, label: 'Tables', key: 'tables' },
    { icon: Calendar, label: 'Bookings', key: 'bookings' },
    { icon: Coffee, label: 'Menu', key: 'menu' },
    { icon: Users, label: 'Staff', key: 'staff' },
    { icon: User, label: 'Profile', key: 'profile' }
  ];

  return (
    <>
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-30 lg:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`
        fixed lg:sticky top-0 left-0 h-screen w-72 bg-white border-r border-gray-200 
        transform transition-transform duration-300 ease-in-out z-40
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        flex flex-col shadow-xl lg:shadow-none
      `}>
        <div className="flex-1 overflow-y-auto">
          {/* Logo Section */}
          <div className="p-6 flex items-center justify-between border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-2 rounded-xl shadow-lg shadow-blue-500/20">
                <Utensils className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-xl text-gray-800">{restaurant?.name || 'SmartTable'}</span>
            </div>
            <button 
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-2 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <X size={20} className="text-gray-500" />
            </button>
          </div>
          
          {/* Restaurant Info - Optional */}
          {restaurant && (
            <div className="px-4 py-3 mx-4 mt-2 bg-blue-50 rounded-xl border border-blue-100">
              <div className="flex items-center gap-2">
                <Star size={16} className="text-blue-500 fill-blue-500" />
                <span className="text-xs font-medium text-blue-700">{restaurant.cuisine || 'Restaurant'}</span>
              </div>
              <p className="text-xs text-blue-600 mt-1">{restaurant.address || 'Restaurant Address'}</p>
            </div>
          )}
          
          {/* Navigation */}
          <nav className="p-4 space-y-1">
            {menuItems.map((item) => (
              <button 
                key={item.key}
                onClick={() => {
                  onNavigate?.(item.key);
                  setSidebarOpen(false);
                }}
                className={`
                  w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all
                  ${activePage === item.key 
                    ? 'bg-blue-50 text-blue-600 font-medium shadow-sm' 
                    : 'text-gray-600 hover:bg-gray-50'
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  <item.icon size={20} className={activePage === item.key ? 'text-blue-500' : 'text-gray-400'} />
                  <span className="text-sm">{item.label}</span>
                </div>
              </button>
            ))}
          </nav>
        </div>

        {/* Logout Section */}
        <div className="p-4 border-t border-gray-100">
          <button 
            onClick={() => onNavigate?.('logout')}
            className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-xl transition-colors"
          >
            <LogOut size={20} />
            <span className="text-sm font-medium">Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;