// Driver status types
export type DriverStatus = 'available' | 'dispatched' | 'break' | 'off';

// Dispatch status types
export type DispatchStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';

// Location type
export interface Location {
  address: string;
  lat?: number;
  lng?: number;
}

// Vehicle type
export interface Vehicle {
  plate: string;
  model: string;
}

// Driver type
export interface Driver {
  id: string;
  name: string;
  phone: string;
  vehicle: Vehicle;
  status: DriverStatus;
}

// Customer type
export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  notes?: string;
}

// Dispatch type
export interface Dispatch {
  id: string;
  driverId: string;
  customerId: string;
  datetime: string; // ISO string for storage
  pickup: Location;
  dropoff: Location;
  status: DispatchStatus;
  calendarEventId?: string;
  notes?: string;
}

// Status color mappings
export const DRIVER_STATUS_COLORS: Record<DriverStatus, string> = {
  available: '#22C55E',
  dispatched: '#3B82F6',
  break: '#F59E0B',
  off: '#6B7280',
};

export const DISPATCH_STATUS_COLORS: Record<DispatchStatus, string> = {
  scheduled: '#3B82F6',
  in_progress: '#F97316',
  completed: '#22C55E',
  cancelled: '#EF4444',
};

// Status labels (Japanese)
export const DRIVER_STATUS_LABELS: Record<DriverStatus, string> = {
  available: '空き',
  dispatched: '配車中',
  break: '休憩',
  off: 'オフ',
};

export const DISPATCH_STATUS_LABELS: Record<DispatchStatus, string> = {
  scheduled: '予約済',
  in_progress: '配車中',
  completed: '完了',
  cancelled: 'キャンセル',
};

// Auth user type
export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  picture?: string;
}

// App state type
export interface AppState {
  drivers: Driver[];
  dispatches: Dispatch[];
  customers: Customer[];
  user: AuthUser | null;
  isAuthenticated: boolean;
}
