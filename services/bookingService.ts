import { Booking, BookingStatus } from "../types";

const STORAGE_KEY = 'studioflow_bookings';
const API_BASE = 'https://jsonblob.com/api/jsonBlob';

// Helper to get sync_id from URL
const getSyncId = () => {
  const params = new URLSearchParams(window.location.search);
  return params.get('sync_id');
};

export const getBookings = async (): Promise<Booking[]> => {
  const syncId = getSyncId();
  
  if (syncId) {
    try {
      // Add timestamp and cache control to prevent stale data
      const response = await fetch(`${API_BASE}/${syncId}?_t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache'
        }
      });
      if (response.ok) {
        const data = await response.json();
        return Array.isArray(data) ? data : [];
      }
    } catch (e) {
      console.error("Error fetching sync data", e);
    }
    // Return empty array on failure is risky, but better than hanging.
    // In a real app, we'd handle offline state better.
    return [];
  } else {
    // Fallback to local
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  }
};

// Replaces individual save/delete logic with a full sync
// This ensures the server gets exactly what the UI shows
export const syncBookings = async (bookings: Booking[]): Promise<boolean> => {
  const syncId = getSyncId();
  if (syncId) {
    try {
      await fetch(`${API_BASE}/${syncId}`, {
        method: 'PUT',
        headers: { 
            'Content-Type': 'application/json',
            'Cache-Control': 'no-cache'
        },
        body: JSON.stringify(bookings)
      });
      return true;
    } catch (e) {
      console.error("Sync error", e);
      alert("Սխալ՝ տվյալները չհաջողվեց պահպանել ամպում: Ստուգեք ինտերնետը:");
      return false;
    }
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    return true;
  }
};

export const checkAvailability = (bookings: Booking[], start: string, end: string, excludeId?: string): boolean => {
  const newStart = new Date(start).getTime();
  const newEnd = new Date(end).getTime();

  return !bookings.some(b => {
    if (excludeId && b.id === excludeId) return false;
    if (b.status === BookingStatus.CANCELLED) return false;
    
    const bStart = new Date(b.startTime).getTime();
    const bEnd = new Date(b.endTime).getTime();

    return (newStart < bEnd && newEnd > bStart);
  });
};

// Create a new Cloud Sync Session
export const initializeCloudSync = async (currentBookings: Booking[]): Promise<string | null> => {
  try {
    const response = await fetch(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(currentBookings)
    });
    
    if (response.ok) {
        const location = response.headers.get('Location');
        const parts = location?.split('/');
        return parts ? parts[parts.length - 1] : null;
    }
  } catch (e) {
    console.error("Init sync error", e);
  }
  return null;
};

// Fallback UUID generator
export const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};