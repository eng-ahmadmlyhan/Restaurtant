import { 
  AlertCircle, Calendar, Clock, CheckCircle, 
  Circle, Square, RectangleHorizontal 
} from 'lucide-react';

export const getStatusConfig = (status) => {
  const configs = {
    occupied: {
      border: 'border-red-500',
      bg: 'bg-gradient-to-br from-red-50 to-red-100',
      text: 'text-red-700',
      badge: 'bg-red-500 text-white',
      label: 'Occupied',
      icon: AlertCircle,
      light: 'bg-red-100'
    },
    booked: {
      border: 'border-yellow-500',
      bg: 'bg-gradient-to-br from-yellow-50 to-yellow-100',
      text: 'text-yellow-700',
      badge: 'bg-yellow-500 text-white',
      label: 'Booked',
      icon: Calendar,
      light: 'bg-yellow-100'
    },
    reserved: {
      border: 'border-purple-500',
      bg: 'bg-gradient-to-br from-purple-50 to-purple-100',
      text: 'text-purple-700',
      badge: 'bg-purple-500 text-white',
      label: 'Reserved',
      icon: Clock,
      light: 'bg-purple-100'
    },
    available: {
      border: 'border-green-500',
      bg: 'bg-white',
      text: 'text-green-700',
      badge: 'bg-green-500 text-white',
      label: 'Available',
      icon: CheckCircle,
      light: 'bg-green-100'
    }
  };
  return configs[status] || configs.available;
};

export const getShapeIcon = (shape) => {
  switch(shape) {
    case 'round': return Circle;
    case 'square': return Square;
    case 'rectangle': return RectangleHorizontal;
    default: return Square;
  }
};