import React, { useState, useEffect, useRef } from 'react';
import { getBookings, syncBookings, checkAvailability, initializeCloudSync, generateId } from './services/bookingService';
import { Booking } from './types';
import Calendar from './components/Calendar';
import BookingModal from './components/BookingModal';
import AssistantPanel from './components/AssistantPanel';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Mic2, Share2, Link as LinkIcon, Loader2 } from 'lucide-react';

const App: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  
  // Ref to track when the last local update happened.
  // We use this to ignore incoming server data that might be stale.
  const ignoreFetchUntilRef = useRef<number>(0);
  
  const [modalStart, setModalStart] = useState<Date>(new Date());
  const [modalEnd, setModalEnd] = useState<Date>(new Date());

  // Check if we are in "Online" mode
  const syncId = new URLSearchParams(window.location.search).get('sync_id');

  const loadData = async () => {
      // If a local change happened recently (within last 10 seconds), 
      // do not update state from server to avoid "flickering" or reverting changes.
      if (Date.now() < ignoreFetchUntilRef.current) {
          return;
      }

      const data = await getBookings();
      
      // Check again before setting state, in case user acted while fetch was in flight
      if (Date.now() < ignoreFetchUntilRef.current) {
          return;
      }

      if (data) {
          setBookings(data);
      }
  };

  useEffect(() => {
    loadData();

    // Poll for changes if online (every 4 seconds)
    let interval: number;
    if (syncId) {
        interval = window.setInterval(loadData, 4000);
    }
    return () => clearInterval(interval);
  }, [syncId]);

  // Jump by 1 week
  const handleDateChange = (weeks: number) => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + (weeks * 7));
    setCurrentDate(newDate);
  };

  const openNewBooking = (start: Date, end: Date) => {
    setModalStart(start);
    setModalEnd(end);
    setSelectedBooking(null);
    setIsModalOpen(true);
  };

  const openEditBooking = (booking: Booking) => {
    setModalStart(new Date(booking.startTime));
    setModalEnd(new Date(booking.endTime));
    setSelectedBooking(booking);
    setIsModalOpen(true);
  };

  const handleSaveBooking = async (booking: Booking) => {
    // Conflict check
    if (!selectedBooking && !checkAvailability(bookings, booking.startTime, booking.endTime, booking.id)) {
      alert("Այս ժամին արդեն կա գրանցում!");
      return;
    }
    
    if (!checkAvailability(bookings, booking.startTime, booking.endTime, booking.id)) {
         if(!confirm('Այս ժամին արդեն կա գրանցում: Շարունակե՞լ:')) {
            return;
         }
    }

    // Pause fetching for 10 seconds to allow server to catch up
    ignoreFetchUntilRef.current = Date.now() + 10000;

    let updatedBookings: Booking[] = [];
    
    setBookings(prev => {
        let newBookings: Booking[];
        // Check if editing or creating
        const exists = prev.some(b => b.id === booking.id);
        
        if (exists) {
            newBookings = prev.map(b => b.id === booking.id ? booking : b);
        } else {
            // Ensure ID exists (double check)
            if (!booking.id) booking.id = generateId();
            newBookings = [...prev, booking];
        }
        updatedBookings = newBookings;
        return newBookings;
    });

    // Sync the calculated state
    // We use setTimeout to ensure this runs after the render cycle closes, just in case
    setTimeout(async () => {
        if(updatedBookings.length > 0) {
            await syncBookings(updatedBookings);
        }
    }, 0);
  };

  const handleDeleteBooking = async (id: string) => {
    // Pause fetching for 10 seconds to prevent the deleted item from coming back
    ignoreFetchUntilRef.current = Date.now() + 10000;

    let updatedBookings: Booking[] = [];

    setBookings(prev => {
        const newBookings = prev.filter(b => b.id !== id);
        updatedBookings = newBookings;
        return newBookings;
    });

    // Sync the updated list to server
    setTimeout(async () => {
        await syncBookings(updatedBookings);
    }, 0);
  };

  const handleGoOnline = async () => {
    if (syncId) {
        navigator.clipboard.writeText(window.location.href);
        alert("Հղումը պատճենվեց: Ուղարկեք այն մյուսներին:");
    } else {
        if(!confirm("Ցանկանու՞մ եք ստեղծել ընդհանուր հղում: Սա թույլ կտա աշխատել թիմով:")) return;
        setIsSyncing(true);
        const newId = await initializeCloudSync(bookings);
        setIsSyncing(false);
        if (newId) {
            const newUrl = `${window.location.protocol}//${window.location.host}${window.location.pathname}?sync_id=${newId}`;
            window.location.href = newUrl;
        } else {
            alert("Սխալ՝ չհաջողվեց միանալ ամպին:");
        }
    }
  };

  const getWeekRange = (d: Date) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    
    const start = new Date(date);
    start.setDate(diff);
    
    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    const monthNames = ["Հունվ", "Փետ", "Մարտ", "Ապր", "Մայ", "Հուն", "Հուլ", "Օգս", "Սեպ", "Հոկ", "Նոյ", "Դեկ"];
    
    return `${start.getDate()} ${monthNames[start.getMonth()]} - ${end.getDate()} ${monthNames[end.getMonth()]}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans text-slate-200">
      
      {/* Navbar */}
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-30 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-900/20">
              <Mic2 className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">StudioFlow</h1>
              <div className="flex items-center gap-2">
                 <p className="text-xs text-slate-400 hidden sm:block">Ձայնագրման Ստուդիայի Կառավարում</p>
                 {syncId && <span className="text-[10px] bg-green-500/20 text-green-400 px-1.5 rounded border border-green-500/30">Online</span>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
              <div className="flex items-center bg-slate-800 rounded-lg p-1 border border-slate-700">
                <button 
                  onClick={() => handleDateChange(-1)}
                  className="p-2 hover:bg-slate-700 rounded-md text-slate-400 hover:text-white transition"
                  title="Նախորդ շաբաթ"
                >
                  <ChevronLeft size={20}/>
                </button>
                <div className="hidden sm:flex px-4 items-center gap-2 text-sm font-medium min-w-[160px] justify-center text-slate-200">
                   <CalendarIcon size={16} className="text-purple-400"/>
                   {getWeekRange(currentDate)}
                </div>
                <button 
                  onClick={() => handleDateChange(1)}
                  className="p-2 hover:bg-slate-700 rounded-md text-slate-400 hover:text-white transition"
                  title="Հաջորդ շաբաթ"
                >
                  <ChevronRight size={20}/>
                </button>
              </div>

              <button 
                onClick={handleGoOnline}
                disabled={isSyncing}
                className={`p-2 rounded-lg border transition flex items-center gap-2 text-sm font-medium ${
                    syncId 
                    ? 'bg-green-600/10 border-green-500/50 text-green-400 hover:bg-green-600/20' 
                    : 'bg-purple-600 hover:bg-purple-500 text-white border-transparent'
                }`}
              >
                  {isSyncing ? <Loader2 size={18} className="animate-spin"/> : (syncId ? <LinkIcon size={18}/> : <Share2 size={18}/>)}
                  <span className="hidden sm:inline">{syncId ? 'Share' : 'Go Online'}</span>
              </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1600px] mx-auto w-full p-2 sm:p-4 pb-20">
        <Calendar 
          currentDate={currentDate} 
          bookings={bookings}
          onRangeSelect={openNewBooking}
          onBookingClick={openEditBooking}
          onDeleteBooking={handleDeleteBooking}
        />
      </main>

      {/* Booking Form Modal */}
      <BookingModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveBooking}
        onDelete={handleDeleteBooking}
        initialDate={modalStart}
        initialEndDate={modalEnd}
        existingBooking={selectedBooking}
      />

      {/* AI Assistant */}
      <AssistantPanel bookings={bookings} currentDate={currentDate} />

    </div>
  );
};

export default App;