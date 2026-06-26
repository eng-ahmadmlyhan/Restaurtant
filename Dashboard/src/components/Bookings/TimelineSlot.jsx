import React from 'react';

const TimelineSlot = ({ table, slotIndex, time, index, onSlotClick }) => {
  const booking = table.booking;
  
  if (!booking) {
    return (
      <div 
        onClick={() => onSlotClick?.(table, time, index)}
        className="border-r border-gray-100 h-8 sm:h-10 md:h-12 bg-gray-50/30 hover:bg-blue-50/50 cursor-pointer transition-colors"
      />
    );
  }

  const isBooked = booking.slotIndex?.includes(index);
  const isStart = booking.slotIndex?.[0] === index;
  
  if (!isBooked) {
    return (
      <div 
        onClick={() => onSlotClick?.(table, time, index)}
        className="border-r border-gray-100 h-8 sm:h-10 md:h-12 bg-gray-50/30 hover:bg-blue-50/50 cursor-pointer transition-colors"
      />
    );
  }
  
  if (!isStart) {
    return (
      <div className="border-r border-gray-100 h-8 sm:h-10 md:h-12 bg-blue-50/30" />
    );
  }

  return (
    <div 
      onClick={() => onSlotClick?.(table, time, index, booking)}
      className={`
        border-r border-gray-100 p-1 sm:p-1.5 md:p-2 relative group cursor-pointer
        ${booking.status === 'pending' ? 'bg-yellow-50 hover:bg-yellow-100' : 'bg-blue-50 hover:bg-blue-100'}
        transition-colors h-8 sm:h-10 md:h-12 overflow-hidden
      `}
    >
      <div className="text-[10px] sm:text-xs font-medium text-gray-800 truncate leading-tight">
        {booking.name}
      </div>
      <div className="text-[8px] sm:text-[10px] text-gray-500 truncate leading-tight">
        {booking.time}
      </div>
      
      {/* Mobile tooltip on long press (optional enhancement) */}
      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-current opacity-0 group-hover:opacity-100 transition-opacity" 
           style={{ color: booking.status === 'pending' ? '#eab308' : '#3b82f6' }} />
    </div>
  );
};

export default TimelineSlot;