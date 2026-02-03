import React, { useState, useEffect } from 'react';
import { Booking, BookingStatus } from '../types';
import { HOURLY_RATE } from '../constants';
import { generateId } from '../services/bookingService'; // Import generator
import { X, Save, Trash2, AlertCircle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: (booking: Booking) => void;
  onDelete: (id: string) => void;
  initialDate: Date;
  initialEndDate?: Date; // Added prop for drag-select end
  existingBooking?: Booking | null;
}

const BookingModal: React.FC<Props> = ({ 
  isOpen, onClose, onSave, onDelete, initialDate, initialEndDate, existingBooking 
}) => {
  const [clientName, setClientName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<BookingStatus>(BookingStatus.CONFIRMED);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
      if (existingBooking) {
        setClientName(existingBooking.clientName);
        setPhoneNumber(existingBooking.phoneNumber);
        setStartTime(formatDateTimeLocal(new Date(existingBooking.startTime)));
        setEndTime(formatDateTimeLocal(new Date(existingBooking.endTime)));
        setNotes(existingBooking.notes);
        setStatus(existingBooking.status);
      } else {
        // New booking
        setClientName('');
        setPhoneNumber('');
        setStartTime(formatDateTimeLocal(initialDate));
        
        let end = initialEndDate;
        if (!end) {
            // Fallback default 1 hour
            end = new Date(initialDate);
            end.setHours(end.getHours() + 1);
        }
        setEndTime(formatDateTimeLocal(end));
        
        setNotes('');
        setStatus(BookingStatus.CONFIRMED);
      }
    }
  }, [isOpen, existingBooking, initialDate, initialEndDate]);

  // Helper to format Date to input datetime-local string
  const formatDateTimeLocal = (date: Date) => {
    const pad = (n: number) => n < 10 ? '0' + n : n;
    return date.getFullYear() +
      '-' + pad(date.getMonth() + 1) +
      '-' + pad(date.getDate()) +
      'T' + pad(date.getHours()) +
      ':' + pad(date.getMinutes());
  };

  const handleSave = () => {
    if (!clientName || !startTime || !endTime) {
      setError('Խնդրում եմ լրացնել բոլոր պարտադիր դաշտերը:');
      return;
    }

    const startObj = new Date(startTime);
    const endObj = new Date(endTime);
    
    if (endObj <= startObj) {
        setError('Ավարտի ժամը պետք է լինի սկզբի ժամից հետո:');
        return;
    }

    const durationHours = (endObj.getTime() - startObj.getTime()) / (1000 * 60 * 60);
    const price = Math.round(durationHours * HOURLY_RATE);

    const booking: Booking = {
      id: existingBooking ? existingBooking.id : generateId(), // Use robust ID
      clientName,
      phoneNumber,
      startTime: startTime,
      endTime: endTime,
      status,
      notes,
      price
    };

    onSave(booking);
    onClose();
  };

  if (!isOpen) return null;

  const statusLabels: Record<string, string> = {
    [BookingStatus.CONFIRMED]: 'Հաստատված',
    [BookingStatus.PENDING]: 'Սպասվող',
    [BookingStatus.CANCELLED]: 'Չեղարկված',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-800 border border-slate-700 rounded-xl w-full max-w-md shadow-2xl overflow-hidden animate-fade-in">
        
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-slate-700 bg-slate-900/50">
          <h2 className="text-xl font-bold text-slate-100">
            {existingBooking ? 'Խմբագրել Ամրագրումը' : 'Նոր Ամրագրում'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          
          {error && (
            <div className="bg-red-900/50 border border-red-500/50 text-red-200 p-3 rounded-lg flex items-center gap-2 text-sm">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Հաճախորդի Անուն *</label>
            <input 
              type="text" 
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              placeholder="Օրինակ՝ Արմեն Սարգսյան"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Հեռախոսահամար</label>
            <input 
              type="tel" 
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              placeholder="+374 99 123456"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Սկիզբ *</label>
              <input 
                type="datetime-local" 
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-purple-500 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Ավարտ *</label>
              <input 
                type="datetime-local" 
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-purple-500 outline-none text-sm"
              />
            </div>
          </div>

          <div>
             <label className="block text-sm font-medium text-slate-400 mb-1">Կարգավիճակ</label>
             <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-700">
                {(Object.values(BookingStatus) as BookingStatus[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatus(s)}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      status === s 
                      ? 'bg-purple-600 text-white shadow-sm' 
                      : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {statusLabels[s] || s}
                  </button>
                ))}
             </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Նշումներ</label>
            <textarea 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none h-20 resize-none"
              placeholder="Microphone, beat, և այլն..."
            />
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-700 bg-slate-900/50 flex justify-between">
          <div className="flex items-center gap-2">
            {existingBooking && (
               <button 
               type="button"
               onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation(); // Safety
                  if(confirm('Վստա՞հ եք, որ ուզում եք ջնջել:')) {
                      onDelete(existingBooking.id);
                      onClose();
                  }
               }}
               className="flex items-center gap-2 text-red-400 hover:text-red-300 px-3 py-2 rounded-lg hover:bg-red-500/10 transition z-50 pointer-events-auto"
               title="Ջնջել"
             >
               <Trash2 size={18} />
               <span className="hidden sm:inline">Ջնջել</span>
             </button>
            )}
            <button
                type="button"
                onClick={() => setClientName('Ժողով')}
                className="px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-sm font-medium transition"
            >
                Ժողով
            </button>
          </div>

          <div className="flex gap-3">
            <button 
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-300 hover:text-white transition"
            >
              Չեղարկել
            </button>
            <button 
              type="button"
              onClick={handleSave}
              className="bg-purple-600 hover:bg-purple-500 text-white px-6 py-2 rounded-lg font-medium shadow-lg shadow-purple-900/20 flex items-center gap-2 transition"
            >
              <Save size={18} />
              Պահպանել
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingModal;