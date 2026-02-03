export enum BookingStatus {
  CONFIRMED = 'confirmed',
  PENDING = 'pending',
  CANCELLED = 'cancelled',
}

export interface Booking {
  id: string;
  clientName: string;
  phoneNumber: string;
  startTime: string; // ISO String
  endTime: string;   // ISO String
  status: BookingStatus;
  notes: string;
  price: number;
}

export interface DailySchedule {
  date: string; // YYYY-MM-DD
  bookings: Booking[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}
