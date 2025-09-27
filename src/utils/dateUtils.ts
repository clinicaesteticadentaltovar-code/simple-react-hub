/**
 * Utility functions for date handling in the application
 * Centralizes date logic to avoid inconsistencies and timezone issues
 */

/**
 * Gets today's date in YYYY-MM-DD format using local timezone
 * This ensures consistency across the application
 */
export const getTodayDateString = (): string => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  
  const dateString = `${year}-${month}-${day}`;
  
  console.log('🔍 getTodayDateString called:', {
    timestamp: new Date().toISOString(),
    localDate: today.toString(),
    resultString: dateString,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
  });
  
  return dateString;
};

/**
 * Validates if a date string is in the past compared to today
 * @param dateString Date in YYYY-MM-DD format
 * @returns true if the date is in the past
 */
export const isDateInPast = (dateString: string): boolean => {
  const today = getTodayDateString();
  const isPast = dateString < today;
  
  console.log('🔍 isDateInPast validation:', {
    inputDate: dateString,
    todayDate: today,
    isPast,
    comparison: `${dateString} < ${today} = ${isPast}`
  });
  
  return isPast;
};

/**
 * Normalizes a date string by removing time part if present
 * Ensures local date interpretation to avoid timezone issues
 * @param dateString Date string that may include time
 * @returns Date string in YYYY-MM-DD format
 */
export const normalizeDateString = (dateString: string): string => {
  if (!dateString) return '';
  
  // If it's already in YYYY-MM-DD format, return as is
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return dateString;
  }
  
  // For date objects or ISO strings, ensure local interpretation
  const date = new Date(dateString + 'T12:00:00'); // Force noon to avoid timezone issues
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  const normalized = `${year}-${month}-${day}`;
  
  console.log('🔍 normalizeDateString:', {
    input: dateString,
    output: normalized,
    parsedDate: date.toString()
  });
  
  return normalized;
};

/**
 * Safely formats a date string without timezone conversion
 * @param dateString Date in YYYY-MM-DD format
 * @returns Formatted date string in DD/MM/YYYY format
 */
export const formatDateSafe = (dateString: string): string => {
  if (!dateString) return '';
  
  // Split the date string to avoid timezone conversion
  const [year, month, day] = dateString.split('-');
  
  if (!year || !month || !day) return dateString;
  
  // Create date parts without timezone conversion
  const formattedDate = `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`;
  
  console.log('🔍 formatDateSafe:', {
    input: dateString,
    output: formattedDate,
    parts: { year, month, day }
  });
  
  return formattedDate;
};

/**
 * Gets current date and time info for debugging
 */
export const getDateDebugInfo = () => {
  const now = new Date();
  return {
    iso: now.toISOString(),
    local: now.toString(),
    utc: now.toUTCString(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    offset: now.getTimezoneOffset(),
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
    formatted: getTodayDateString()
  };
};