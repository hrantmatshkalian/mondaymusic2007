import React, { useState, useCallback } from 'react';
import { Booking, BookingStatus } from '../types';
import { HOURS_ARRAY, STUDIO_OPEN_HOUR } from '../constants';
import { Clock, Moon, X } from 'lucide-react';

interface Props {
  currentDate: Date;
  bookings: Booking[];
  onRangeSelect: (start: Date, end: Date) => void;
  onBookingClick: (booking: Booking) => void;
  onDeleteBooking: (id: string) => void;
}

// Color Palette for clients
const CLIENT_COLORS = [
  'bg-slate-700/90 border-slate-600', // Default fallback
  'bg-blue-600/90 border-blue-500',
  'bg-indigo-600/90 border-indigo-500',
  'bg-violet-600/90 border-violet-500',
  'bg-purple-600/90 border-purple-500',
  'bg-fuchsia-600/90 border-fuchsia-500',
  'bg-pink-600/90 border-pink-500',
  'bg-rose-600/90 border-rose-500',
  'bg-orange-600/90 border-orange-500',
  'bg-amber-600/90 border-amber-500',
  'bg-emerald-600/90 border-emerald-500',
  'bg-teal-600/90 border-teal-500',
  'bg-cyan-600/90 border-cyan-500',
  'bg-sky-600/90 border-sky-500',
];

const getClientColor = (name: string) => {
  if (name === 'Ժողով') return 'bg-red-600 border-red-500'; // Higher contrast
  if (!name) return CLIENT_COLORS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % (CLIENT_COLORS.length - 1) + 1; 
  return CLIENT_COLORS[index];
};

const Calendar: React.FC<Props> = ({ currentDate, bookings, onRangeSelect, onBookingClick, onDeleteBooking }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ dayIdx: number, hour: number } | null>(null);
  const [dragEnd, setDragEnd] = useState<{ dayIdx: number, hour: number } | null>(null);

  const getStartOfWeek = (d: Date) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(date.setDate(diff));
  };

  const startOfWeek = getStartOfWeek(currentDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    return d;
  });

  const getDayBookings = (date: Date) => {
    return bookings.filter(b => {
      const d = new Date(b.startTime);
      return (
        d.getDate() === date.getDate() &&
        d.getMonth() === date.getMonth() &&
        d.getFullYear() === date.getFullYear()
      );
    });
  };

  // Drag Handlers
  const handleMouseDown = (dayIdx: number, hour: number) => {
    setIsDragging(true);
    setDragStart({ dayIdx, hour });
    setDragEnd({ dayIdx, hour });
  };

  const handleMouseEnter = (dayIdx: number, hour: number) => {
    if (isDragging && dragStart && dragStart.dayIdx === dayIdx) {
      setDragEnd({ dayIdx, hour });
    }
  };

  const handleMouseUp = () => {
    if (isDragging && dragStart && dragEnd) {
      const day = weekDays[dragStart.dayIdx];
      const startH = Math.min(dragStart.hour, dragEnd.hour);
      const endH = Math.max(dragStart.hour, dragEnd.hour);

      const startDate = new Date(day);
      startDate.setHours(startH, 0, 0, 0);

      const endDate = new Date(day);
      endDate.setHours(endH + 1, 0, 0, 0);

      onRangeSelect(startDate, endDate);
    }
    setIsDragging(false);
    setDragStart(null);
    setDragEnd(null);
  };

  const getBookingStyle = (booking: Booking) => {
    const start = new Date(booking.startTime);
    const end = new Date(booking.endTime);
    
    const startHour = start.getHours() + start.getMinutes() / 60;
    const endHour = end.getHours() + end.getMinutes() / 60;
    
    if (startHour >= 22) return null;

    const ROW_HEIGHT = 48;
    const top = (startHour - STUDIO_OPEN_HOUR) * ROW_HEIGHT; 
    let height = (endHour - startHour) * ROW_HEIGHT;
    
    if (endHour > 22) {
       height = (22 - startHour) * ROW_HEIGHT;
    }

    const colorClass = getClientColor(booking.clientName);

    return {
      top: `${top}px`,
      height: `${height}px`,
      className: `absolute left-1 right-1 rounded border-l-4 p-1.5 cursor-pointer hover:brightness-110 transition shadow-md z-10 ${colorClass} text-[10px] sm:text-xs overflow-hidden leading-tight flex flex-col justify-start group`
    };
  };

  const getStatusDotColor = (status: BookingStatus) => {
      switch (status) {
          case BookingStatus.CONFIRMED: return 'bg-green-400 shadow-[0_0_5px_rgba(74,222,128,0.8)]';
          case BookingStatus.PENDING: return 'bg-yellow-400 shadow-[0_0_5px_rgba(250,204,21,0.8)]';
          case BookingStatus.CANCELLED: return 'bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.8)]';
          default: return 'bg-gray-400';
      }
  };

  const renderBookingContent = (booking: Booking) => (
    <>
        <div className="flex justify-between items-start gap-1 w-full">
            <div className="flex items-center gap-1.5 min-w-0">
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${getStatusDotColor(booking.status)}`} />
                <div className="font-semibold text-white truncate text-[11px] leading-tight">
                    {booking.clientName}
                </div>
            </div>
            
            <button 
                onMouseDown={(e) => e.stopPropagation()} // Stop drag initiation
                onClick={(e) => {
                    e.stopPropagation();
                    if(confirm('Ջնջե՞լ գրանցումը:')) onDeleteBooking(booking.id);
                }}
                className="text-white/80 hover:text-white bg-black/10 hover:bg-red-500 rounded p-0.5 transition flex-shrink-0 -mr-0.5 -mt-0.5 z-50"
                title="Ջնջել"
            >
                <X size={14} />
            </button>
        </div>
        {booking.notes && (
            <div className="text-[10px] text-white/70 truncate mt-0.5 pl-3.5 border-l border-white/10 ml-0.5">
            {booking.notes}
            </div>
        )}
    </>
  );

  const weekDayNames = ['Երկ', 'Երք', 'Չոր', 'Հնգ', 'Ուրբ', 'Շբթ', 'Կիր'];
  const ROW_HEIGHT = 48;

  return (
    <div 
      className="bg-slate-800 rounded-xl border border-slate-700 shadow-xl overflow-hidden flex flex-col h-auto select-none"
      onMouseUp={handleMouseUp}
    >
      {/* Header Row */}
      <div className="grid grid-cols-8 border-b border-slate-700 bg-slate-900/50 flex-none sticky top-0 z-20">
        <div className="p-2 border-r border-slate-700 flex items-center justify-center">
            <Clock className="text-purple-500" size={20}/>
        </div>
        {weekDays.map((day, idx) => {
            const isToday = new Date().toDateString() === day.toDateString();
            return (
                <div key={idx} className={`p-2 text-center border-r border-slate-700/50 last:border-r-0 ${isToday ? 'bg-purple-500/10' : ''}`}>
                    <div className="text-[10px] text-slate-400 uppercase font-bold">{weekDayNames[idx]}</div>
                    <div className={`text-sm sm:text-base font-bold ${isToday ? 'text-purple-400' : 'text-slate-200'}`}>
                        {day.getDate()}
                    </div>
                </div>
            );
        })}
      </div>
      
      {/* Body */}
      <div className="flex-1 relative bg-slate-900/20" id="calendar-scroll">
         <div className="grid grid-cols-8"> 
            
            <div className="col-span-1 border-r border-slate-700 bg-slate-900/30">
                {HOURS_ARRAY.map((hour) => (
                    <div key={hour} className={`h-[${ROW_HEIGHT}px] border-b border-slate-700/50 flex justify-center items-start pt-1`} style={{ height: ROW_HEIGHT }}>
                        <span className="text-[10px] font-medium text-slate-500">
                            {hour}:00
                        </span>
                    </div>
                ))}
            </div>

            {weekDays.map((day, dayIdx) => (
                <div key={dayIdx} className="col-span-1 border-r border-slate-700/50 last:border-r-0 relative group">
                    {HOURS_ARRAY.map((hour) => {
                        const isSelected = isDragging && dragStart && dragEnd && 
                            dayIdx === dragStart.dayIdx &&
                            hour >= Math.min(dragStart.hour, dragEnd.hour) &&
                            hour <= Math.max(dragStart.hour, dragEnd.hour);

                        return (
                            <div 
                                key={hour}
                                onMouseDown={() => handleMouseDown(dayIdx, hour)}
                                onMouseEnter={() => handleMouseEnter(dayIdx, hour)}
                                className={`border-b border-slate-700/20 transition cursor-pointer relative ${isSelected ? 'bg-purple-500/20' : 'hover:bg-slate-700/30'}`}
                                style={{ height: ROW_HEIGHT }}
                            >
                                 <div className="absolute top-1/2 w-full border-t border-slate-700/10 border-dashed pointer-events-none"></div>
                            </div>
                        )
                    })}

                    {getDayBookings(day).map((booking) => {
                        const style = getBookingStyle(booking);
                        if (!style) return null;
                        return (
                            <div 
                                key={booking.id}
                                style={{ top: style.top, height: style.height }}
                                className={style.className}
                                onClick={(e) => { e.stopPropagation(); onBookingClick(booking); }}
                            >
                                {renderBookingContent(booking)}
                            </div>
                        );
                    })}
                </div>
            ))}
         </div>
      </div>

      {/* Night Row */}
      <div className="grid grid-cols-8 border-t-2 border-slate-600 bg-slate-900/80">
        <div className="p-3 border-r border-slate-700 flex flex-col items-center justify-center text-slate-400">
             <Moon size={18} className="text-indigo-400 mb-1" />
             <span className="text-[10px] text-center font-bold">Գիշեր</span>
             <span className="text-[9px]">22:00 - 09:00</span>
        </div>
        {weekDays.map((day, idx) => {
             const nightBookings = getDayBookings(day).filter(b => {
                 const h = new Date(b.startTime).getHours();
                 return h >= 22 || h < 9;
             });

             return (
                 <div key={idx} 
                      className="p-1 border-r border-slate-700/50 last:border-r-0 min-h-[80px] hover:bg-slate-800/50 cursor-pointer flex flex-col gap-1"
                      onClick={() => {
                          const start = new Date(day); start.setHours(22,0,0,0);
                          const end = new Date(day); end.setDate(end.getDate() + 1); end.setHours(9,0,0,0);
                          onRangeSelect(start, end);
                      }}
                 >
                     {nightBookings.map(b => (
                         <div 
                            key={b.id}
                            onClick={(e) => { e.stopPropagation(); onBookingClick(b); }}
                            className={`text-[10px] px-1.5 py-1.5 rounded text-white overflow-hidden ${getClientColor(b.clientName)} border-l-2 relative group`}
                         >
                            <div className="flex justify-between items-center pr-1">
                                <span className="truncate font-semibold flex items-center gap-1">
                                    <div className={`w-1.5 h-1.5 rounded-full ${getStatusDotColor(b.status)}`} />
                                    {b.clientName}
                                </span>
                                <button 
                                    onMouseDown={(e) => e.stopPropagation()}
                                    onClick={(e) => { e.stopPropagation(); if(confirm('Ջնջե՞լ:')) onDeleteBooking(b.id); }}
                                    className="p-1 hover:bg-black/20 rounded text-white/70 hover:text-white transition z-50 flex-shrink-0"
                                >
                                    <X size={12}/>
                                </button>
                            </div>
                            {b.notes && <div className="truncate opacity-80 text-[9px] mt-0.5">{b.notes}</div>}
                         </div>
                     ))}
                     {nightBookings.length === 0 && (
                         <div className="h-full flex items-center justify-center">
                             <span className="text-slate-600 text-xs">+</span>
                         </div>
                     )}
                 </div>
             )
        })}
      </div>
    </div>
  );
};

export default Calendar;