import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Driver,
  Dispatch,
  Customer,
  AuthUser,
  DriverStatus,
  DispatchStatus,
} from '@/types';

// Storage keys
const STORAGE_KEYS = {
  DRIVERS: '@dispatch_manager/drivers',
  DISPATCHES: '@dispatch_manager/dispatches',
  CUSTOMERS: '@dispatch_manager/customers',
  USER: '@dispatch_manager/user',
};

// State type
interface DataState {
  drivers: Driver[];
  dispatches: Dispatch[];
  customers: Customer[];
  user: AuthUser | null;
  isLoading: boolean;
}

// Action types
type DataAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'LOAD_DATA'; payload: Partial<DataState> }
  | { type: 'SET_USER'; payload: AuthUser | null }
  | { type: 'ADD_DRIVER'; payload: Driver }
  | { type: 'UPDATE_DRIVER'; payload: Driver }
  | { type: 'DELETE_DRIVER'; payload: string }
  | { type: 'ADD_DISPATCH'; payload: Dispatch }
  | { type: 'UPDATE_DISPATCH'; payload: Dispatch }
  | { type: 'DELETE_DISPATCH'; payload: string }
  | { type: 'ADD_CUSTOMER'; payload: Customer }
  | { type: 'UPDATE_CUSTOMER'; payload: Customer }
  | { type: 'DELETE_CUSTOMER'; payload: string };

// Initial state
const initialState: DataState = {
  drivers: [],
  dispatches: [],
  customers: [],
  user: null,
  isLoading: true,
};

// Reducer
function dataReducer(state: DataState, action: DataAction): DataState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'LOAD_DATA':
      return { ...state, ...action.payload, isLoading: false };
    case 'SET_USER':
      return { ...state, user: action.payload };
    case 'ADD_DRIVER':
      return { ...state, drivers: [...state.drivers, action.payload] };
    case 'UPDATE_DRIVER':
      return {
        ...state,
        drivers: state.drivers.map((d) =>
          d.id === action.payload.id ? action.payload : d
        ),
      };
    case 'DELETE_DRIVER':
      return {
        ...state,
        drivers: state.drivers.filter((d) => d.id !== action.payload),
      };
    case 'ADD_DISPATCH':
      return { ...state, dispatches: [...state.dispatches, action.payload] };
    case 'UPDATE_DISPATCH':
      return {
        ...state,
        dispatches: state.dispatches.map((d) =>
          d.id === action.payload.id ? action.payload : d
        ),
      };
    case 'DELETE_DISPATCH':
      return {
        ...state,
        dispatches: state.dispatches.filter((d) => d.id !== action.payload),
      };
    case 'ADD_CUSTOMER':
      return { ...state, customers: [...state.customers, action.payload] };
    case 'UPDATE_CUSTOMER':
      return {
        ...state,
        customers: state.customers.map((c) =>
          c.id === action.payload.id ? action.payload : c
        ),
      };
    case 'DELETE_CUSTOMER':
      return {
        ...state,
        customers: state.customers.filter((c) => c.id !== action.payload),
      };
    default:
      return state;
  }
}

// Context type
interface DataContextType extends DataState {
  // User actions
  setUser: (user: AuthUser | null) => Promise<void>;
  logout: () => Promise<void>;
  // Driver actions
  addDriver: (driver: Omit<Driver, 'id'>) => Promise<Driver>;
  updateDriver: (driver: Driver) => Promise<void>;
  updateDriverStatus: (id: string, status: DriverStatus) => Promise<void>;
  deleteDriver: (id: string) => Promise<void>;
  // Dispatch actions
  addDispatch: (dispatch: Omit<Dispatch, 'id'>) => Promise<Dispatch>;
  updateDispatch: (dispatch: Dispatch) => Promise<void>;
  updateDispatchStatus: (id: string, status: DispatchStatus) => Promise<void>;
  deleteDispatch: (id: string) => Promise<void>;
  // Customer actions
  addCustomer: (customer: Omit<Customer, 'id'>) => Promise<Customer>;
  updateCustomer: (customer: Customer) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;
  // Utility
  getDriverById: (id: string) => Driver | undefined;
  getCustomerById: (id: string) => Customer | undefined;
  getDispatchById: (id: string) => Dispatch | undefined;
  getTodayDispatches: () => Dispatch[];
  getDispatchesByDate: (date: string) => Dispatch[];
  getAvailableDrivers: () => Driver[];
}

// Create context
const DataContext = createContext<DataContextType | undefined>(undefined);

// Generate unique ID
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Provider component
export function DataProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(dataReducer, initialState);

  // Load data from storage on mount
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [driversJson, dispatchesJson, customersJson, userJson] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.DRIVERS),
        AsyncStorage.getItem(STORAGE_KEYS.DISPATCHES),
        AsyncStorage.getItem(STORAGE_KEYS.CUSTOMERS),
        AsyncStorage.getItem(STORAGE_KEYS.USER),
      ]);

      dispatch({
        type: 'LOAD_DATA',
        payload: {
          drivers: driversJson ? JSON.parse(driversJson) : getSampleDrivers(),
          dispatches: dispatchesJson ? JSON.parse(dispatchesJson) : getSampleDispatches(),
          customers: customersJson ? JSON.parse(customersJson) : getSampleCustomers(),
          user: userJson ? JSON.parse(userJson) : null,
        },
      });
    } catch (error) {
      console.error('Failed to load data:', error);
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  // Save helpers
  const saveDrivers = async (drivers: Driver[]) => {
    await AsyncStorage.setItem(STORAGE_KEYS.DRIVERS, JSON.stringify(drivers));
  };

  const saveDispatches = async (dispatches: Dispatch[]) => {
    await AsyncStorage.setItem(STORAGE_KEYS.DISPATCHES, JSON.stringify(dispatches));
  };

  const saveCustomers = async (customers: Customer[]) => {
    await AsyncStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
  };

  const saveUser = async (user: AuthUser | null) => {
    if (user) {
      await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } else {
      await AsyncStorage.removeItem(STORAGE_KEYS.USER);
    }
  };

  // User actions
  const setUser = useCallback(async (user: AuthUser | null) => {
    dispatch({ type: 'SET_USER', payload: user });
    await saveUser(user);
  }, []);

  const logout = useCallback(async () => {
    dispatch({ type: 'SET_USER', payload: null });
    await AsyncStorage.removeItem(STORAGE_KEYS.USER);
  }, []);

  // Driver actions
  const addDriver = useCallback(async (driverData: Omit<Driver, 'id'>): Promise<Driver> => {
    const driver: Driver = { ...driverData, id: generateId() };
    dispatch({ type: 'ADD_DRIVER', payload: driver });
    const newDrivers = [...state.drivers, driver];
    await saveDrivers(newDrivers);
    return driver;
  }, [state.drivers]);

  const updateDriver = useCallback(async (driver: Driver) => {
    dispatch({ type: 'UPDATE_DRIVER', payload: driver });
    const newDrivers = state.drivers.map((d) => (d.id === driver.id ? driver : d));
    await saveDrivers(newDrivers);
  }, [state.drivers]);

  const updateDriverStatus = useCallback(async (id: string, status: DriverStatus) => {
    const driver = state.drivers.find((d) => d.id === id);
    if (driver) {
      const updated = { ...driver, status };
      dispatch({ type: 'UPDATE_DRIVER', payload: updated });
      const newDrivers = state.drivers.map((d) => (d.id === id ? updated : d));
      await saveDrivers(newDrivers);
    }
  }, [state.drivers]);

  const deleteDriver = useCallback(async (id: string) => {
    dispatch({ type: 'DELETE_DRIVER', payload: id });
    const newDrivers = state.drivers.filter((d) => d.id !== id);
    await saveDrivers(newDrivers);
  }, [state.drivers]);

  // Dispatch actions
  const addDispatch = useCallback(async (dispatchData: Omit<Dispatch, 'id'>): Promise<Dispatch> => {
    const newDispatch: Dispatch = { ...dispatchData, id: generateId() };
    dispatch({ type: 'ADD_DISPATCH', payload: newDispatch });
    const newDispatches = [...state.dispatches, newDispatch];
    await saveDispatches(newDispatches);
    return newDispatch;
  }, [state.dispatches]);

  const updateDispatch = useCallback(async (dispatchItem: Dispatch) => {
    dispatch({ type: 'UPDATE_DISPATCH', payload: dispatchItem });
    const newDispatches = state.dispatches.map((d) =>
      d.id === dispatchItem.id ? dispatchItem : d
    );
    await saveDispatches(newDispatches);
  }, [state.dispatches]);

  const updateDispatchStatus = useCallback(async (id: string, status: DispatchStatus) => {
    const dispatchItem = state.dispatches.find((d) => d.id === id);
    if (dispatchItem) {
      const updated = { ...dispatchItem, status };
      dispatch({ type: 'UPDATE_DISPATCH', payload: updated });
      const newDispatches = state.dispatches.map((d) => (d.id === id ? updated : d));
      await saveDispatches(newDispatches);
    }
  }, [state.dispatches]);

  const deleteDispatch = useCallback(async (id: string) => {
    dispatch({ type: 'DELETE_DISPATCH', payload: id });
    const newDispatches = state.dispatches.filter((d) => d.id !== id);
    await saveDispatches(newDispatches);
  }, [state.dispatches]);

  // Customer actions
  const addCustomer = useCallback(async (customerData: Omit<Customer, 'id'>): Promise<Customer> => {
    const customer: Customer = { ...customerData, id: generateId() };
    dispatch({ type: 'ADD_CUSTOMER', payload: customer });
    const newCustomers = [...state.customers, customer];
    await saveCustomers(newCustomers);
    return customer;
  }, [state.customers]);

  const updateCustomer = useCallback(async (customer: Customer) => {
    dispatch({ type: 'UPDATE_CUSTOMER', payload: customer });
    const newCustomers = state.customers.map((c) => (c.id === customer.id ? customer : c));
    await saveCustomers(newCustomers);
  }, [state.customers]);

  const deleteCustomer = useCallback(async (id: string) => {
    dispatch({ type: 'DELETE_CUSTOMER', payload: id });
    const newCustomers = state.customers.filter((c) => c.id !== id);
    await saveCustomers(newCustomers);
  }, [state.customers]);

  // Utility functions
  const getDriverById = useCallback((id: string) => {
    return state.drivers.find((d) => d.id === id);
  }, [state.drivers]);

  const getCustomerById = useCallback((id: string) => {
    return state.customers.find((c) => c.id === id);
  }, [state.customers]);

  const getDispatchById = useCallback((id: string) => {
    return state.dispatches.find((d) => d.id === id);
  }, [state.dispatches]);

  const getTodayDispatches = useCallback(() => {
    const today = new Date().toISOString().split('T')[0];
    return state.dispatches.filter((d) => d.datetime.startsWith(today));
  }, [state.dispatches]);

  const getDispatchesByDate = useCallback((date: string) => {
    return state.dispatches.filter((d) => d.datetime.startsWith(date));
  }, [state.dispatches]);

  const getAvailableDrivers = useCallback(() => {
    return state.drivers.filter((d) => d.status === 'available');
  }, [state.drivers]);

  const value: DataContextType = {
    ...state,
    setUser,
    logout,
    addDriver,
    updateDriver,
    updateDriverStatus,
    deleteDriver,
    addDispatch,
    updateDispatch,
    updateDispatchStatus,
    deleteDispatch,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    getDriverById,
    getCustomerById,
    getDispatchById,
    getTodayDispatches,
    getDispatchesByDate,
    getAvailableDrivers,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

// Hook to use data context
export function useData() {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}

// Sample data generators
function getSampleDrivers(): Driver[] {
  return [
    {
      id: 'driver1',
      name: '田中 太郎',
      phone: '090-1234-5678',
      vehicle: { plate: '品川 300 あ 1234', model: 'トヨタ クラウン' },
      status: 'available',
    },
    {
      id: 'driver2',
      name: '佐藤 花子',
      phone: '090-2345-6789',
      vehicle: { plate: '品川 300 い 5678', model: 'ホンダ アコード' },
      status: 'dispatched',
    },
    {
      id: 'driver3',
      name: '鈴木 一郎',
      phone: '090-3456-7890',
      vehicle: { plate: '品川 300 う 9012', model: '日産 フーガ' },
      status: 'break',
    },
    {
      id: 'driver4',
      name: '山田 次郎',
      phone: '090-4567-8901',
      vehicle: { plate: '品川 300 え 3456', model: 'トヨタ アルファード' },
      status: 'off',
    },
  ];
}

function getSampleCustomers(): Customer[] {
  return [
    { id: 'customer1', name: '株式会社ABC', phone: '03-1234-5678' },
    { id: 'customer2', name: '山本 美咲', phone: '080-1111-2222' },
    { id: 'customer3', name: '有限会社XYZ', phone: '03-9876-5432' },
  ];
}

function getSampleDispatches(): Dispatch[] {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  return [
    {
      id: 'dispatch1',
      driverId: 'driver2',
      customerId: 'customer1',
      datetime: new Date(today.setHours(10, 0, 0, 0)).toISOString(),
      pickup: { address: '東京都渋谷区渋谷1-1-1' },
      dropoff: { address: '東京都新宿区新宿2-2-2' },
      status: 'in_progress',
      notes: 'VIP対応',
    },
    {
      id: 'dispatch2',
      driverId: 'driver1',
      customerId: 'customer2',
      datetime: new Date(today.setHours(14, 30, 0, 0)).toISOString(),
      pickup: { address: '東京都港区六本木3-3-3' },
      dropoff: { address: '東京都千代田区丸の内4-4-4' },
      status: 'scheduled',
    },
    {
      id: 'dispatch3',
      driverId: 'driver1',
      customerId: 'customer3',
      datetime: new Date(tomorrow.setHours(9, 0, 0, 0)).toISOString(),
      pickup: { address: '東京都品川区品川5-5-5' },
      dropoff: { address: '東京都目黒区目黒6-6-6' },
      status: 'scheduled',
    },
  ];
}
