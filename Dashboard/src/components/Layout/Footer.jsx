import React from 'react';
import { Heart } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="mt-auto px-6 py-4 bg-white border-t border-gray-200">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-2 text-sm text-gray-500">
        <p>© 2026 SmartTable Booking System. All rights reserved.</p>
        <p>Made with <Heart size={14} className="inline text-red-500" /> for better dining experiences</p>
      </div>
    </footer>
  );
};

export default Footer;