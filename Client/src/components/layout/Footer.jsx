import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Facebook, Twitter, Instagram, Mail, Phone, 
  Utensils, Award, MapPin
} from 'lucide-react';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white pt-12 sm:pt-16 pb-6 sm:pb-8 border-t border-gray-100">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10 md:gap-12 mb-8 sm:mb-12">
          <div>
            <div className="flex items-center gap-2 text-blue-600 font-bold text-lg sm:text-xl mb-4">
              <div className="w-6 h-6 sm:w-7 sm:h-7 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center text-white">
                <Utensils size={12} />
              </div>
              TableBook
            </div>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed mb-4">
              The world's smartest dining reservation platform. Book tables, view menus, and manage your culinary journey effortlessly.
            </p>
            <div className="flex gap-2 sm:gap-3">
              {[Facebook, Twitter, Instagram].map((Icon, index) => (
                <a 
                  key={index}
                  href="#" 
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gray-50 flex items-center justify-center text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                >
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>
          
          <div>
            <h4 className="font-bold text-gray-900 mb-4 text-sm sm:text-base">For Restaurants</h4>
            <ul className="space-y-2 text-xs sm:text-sm text-gray-500">
              <li><Link to="/list-restaurant" className="hover:text-blue-600 transition-colors">List Your Restaurant</Link></li>
              <li><Link to="/management" className="hover:text-blue-600 transition-colors">Management Software</Link></li>
              <li><Link to="/pricing" className="hover:text-blue-600 transition-colors">Pricing Plans</Link></li>
              <li><Link to="/success-stories" className="hover:text-blue-600 transition-colors">Success Stories</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-gray-900 mb-4 text-sm sm:text-base">Explore</h4>
            <ul className="space-y-2 text-xs sm:text-sm text-gray-500">
              <li><Link to="/restaurants?featured=true" className="hover:text-blue-600 transition-colors">Featured Restaurants</Link></li>
              <li><Link to="/cuisines" className="hover:text-blue-600 transition-colors">Cuisines</Link></li>
              <li><Link to="/new-openings" className="hover:text-blue-600 transition-colors">New Openings</Link></li>
              <li><Link to="/gift-cards" className="hover:text-blue-600 transition-colors">Gift Cards</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-gray-900 mb-4 text-sm sm:text-base">Support</h4>
            <ul className="space-y-2 text-xs sm:text-sm text-gray-500 mb-4">
              <li><Link to="/faq" className="hover:text-blue-600 transition-colors">FAQ</Link></li>
              <li><Link to="/contact" className="hover:text-blue-600 transition-colors">Contact Us</Link></li>
              <li><Link to="/privacy" className="hover:text-blue-600 transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-blue-600 transition-colors">Terms of Service</Link></li>
            </ul>
            <div className="space-y-2 text-xs sm:text-sm text-gray-500">
              <p className="flex items-center gap-2">
                <Mail size={14} className="text-blue-500" /> 
                <a href="mailto:support@tablebook.com" className="hover:text-blue-600">support@tablebook.com</a>
              </p>
              <p className="flex items-center gap-2">
                <Phone size={14} className="text-blue-500" /> 
                <a href="tel:+15550001234" className="hover:text-blue-600">+1 (555) 000-1234</a>
              </p>
            </div>
          </div>
        </div>
        
        <div className="border-t border-gray-100 pt-4 sm:pt-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs sm:text-sm text-gray-400">
              &copy; {currentYear} TableBook. All rights reserved. Made with ❤️ for food lovers.
            </p>
            <div className="flex items-center gap-4">
              <Award size={16} className="text-blue-500" />
              <span className="text-xs text-gray-400">Trusted by 10,000+ restaurants</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;