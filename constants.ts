export const STUDIO_OPEN_HOUR = 9; // 09:00 AM
export const STUDIO_CLOSE_HOUR = 22; // 10:00 PM (Grid ends here, Night starts)

export const HOURS_ARRAY = Array.from(
  { length: STUDIO_CLOSE_HOUR - STUDIO_OPEN_HOUR },
  (_, i) => STUDIO_OPEN_HOUR + i
);

export const HOURLY_RATE = 5000; // AMD placeholder