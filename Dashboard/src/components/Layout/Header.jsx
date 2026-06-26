import React from 'react';
import { 
  Menu as MenuIcon, UserRound
} from 'lucide-react';

const Header = ({ 
  setSidebarOpen, 
  onLogout,
  restaurant,
  userName = "Admin User",
  userRole = "Manager"
}) => {
  return (
    <header className="sticky top-0 bg-white border-b border-gray-200 z-10 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <MenuIcon size={20} className="text-gray-600" />
          </button>
          
          <div className="hidden md:block">
            <h1 className="text-xl font-bold text-gray-800">Dashboard</h1>
            <p className="text-sm text-gray-500">Welcome back, {restaurant?.name || userName}</p>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3 pl-3 border-l border-gray-200">
            <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full border-2 border-gray-200 flex items-center justify-center">
              <UserRound size={16} className="text-white" />
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-gray-800">{restaurant?.name || userName}</p>
              <p className="text-xs text-gray-500">{restaurant?.cuisine || userRole}</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;