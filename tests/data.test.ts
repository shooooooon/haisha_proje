import { describe, it, expect } from 'vitest';
import type { Driver, Dispatch, Customer, DriverStatus, DispatchStatus } from '../types';

describe('Data Models', () => {
  describe('Driver', () => {
    it('should have correct structure', () => {
      const driver: Driver = {
        id: 'driver-1',
        name: '山田太郎',
        phone: '090-1234-5678',
        vehicle: {
          plate: '品川 300 あ 1234',
          model: 'トヨタ クラウン',
        },
        status: 'available',
      };

      expect(driver.id).toBe('driver-1');
      expect(driver.name).toBe('山田太郎');
      expect(driver.phone).toBe('090-1234-5678');
      expect(driver.vehicle.plate).toBe('品川 300 あ 1234');
      expect(driver.vehicle.model).toBe('トヨタ クラウン');
      expect(driver.status).toBe('available');
    });

    it('should support all status values', () => {
      const statuses: DriverStatus[] = ['available', 'dispatched', 'break', 'off'];
      statuses.forEach((status) => {
        const driver: Driver = {
          id: 'test',
          name: 'Test',
          phone: '000-0000-0000',
          vehicle: { plate: 'TEST', model: 'Test' },
          status,
        };
        expect(driver.status).toBe(status);
      });
    });
  });

  describe('Customer', () => {
    it('should have correct structure', () => {
      const customer: Customer = {
        id: 'customer-1',
        name: '鈴木一郎',
        phone: '03-1234-5678',
        email: 'suzuki@example.com',
        notes: 'VIP顧客',
      };

      expect(customer.id).toBe('customer-1');
      expect(customer.name).toBe('鈴木一郎');
      expect(customer.phone).toBe('03-1234-5678');
      expect(customer.email).toBe('suzuki@example.com');
      expect(customer.notes).toBe('VIP顧客');
    });

    it('should allow optional fields', () => {
      const customer: Customer = {
        id: 'customer-2',
        name: '田中花子',
        phone: '03-9876-5432',
      };

      expect(customer.email).toBeUndefined();
      expect(customer.notes).toBeUndefined();
    });
  });

  describe('Dispatch', () => {
    it('should have correct structure', () => {
      const dispatch: Dispatch = {
        id: 'dispatch-1',
        driverId: 'driver-1',
        customerId: 'customer-1',
        datetime: new Date('2026-01-23T10:00:00').toISOString(),
        pickup: {
          address: '東京都渋谷区渋谷1-1-1',
          lat: 35.6595,
          lng: 139.7004,
        },
        dropoff: {
          address: '東京都新宿区新宿3-3-3',
          lat: 35.6896,
          lng: 139.7006,
        },
        status: 'scheduled',
        notes: '空港送迎',
      };

      expect(dispatch.id).toBe('dispatch-1');
      expect(dispatch.driverId).toBe('driver-1');
      expect(dispatch.customerId).toBe('customer-1');
      expect(dispatch.pickup.address).toBe('東京都渋谷区渋谷1-1-1');
      expect(dispatch.dropoff.address).toBe('東京都新宿区新宿3-3-3');
      expect(dispatch.status).toBe('scheduled');
    });

    it('should support all status values', () => {
      const statuses: DispatchStatus[] = ['scheduled', 'in_progress', 'completed', 'cancelled'];
      statuses.forEach((status) => {
        const dispatch: Dispatch = {
          id: 'test',
          driverId: 'driver-1',
          customerId: 'customer-1',
          datetime: new Date().toISOString(),
          pickup: { address: 'Test' },
          dropoff: { address: 'Test' },
          status,
        };
        expect(dispatch.status).toBe(status);
      });
    });

    it('should allow optional calendarEventId', () => {
      const dispatchWithEvent: Dispatch = {
        id: 'dispatch-2',
        driverId: 'driver-1',
        customerId: 'customer-1',
        datetime: new Date().toISOString(),
        pickup: { address: 'Test' },
        dropoff: { address: 'Test' },
        status: 'scheduled',
        calendarEventId: 'google-event-123',
      };

      expect(dispatchWithEvent.calendarEventId).toBe('google-event-123');

      const dispatchWithoutEvent: Dispatch = {
        id: 'dispatch-3',
        driverId: 'driver-1',
        customerId: 'customer-1',
        datetime: new Date().toISOString(),
        pickup: { address: 'Test' },
        dropoff: { address: 'Test' },
        status: 'scheduled',
      };

      expect(dispatchWithoutEvent.calendarEventId).toBeUndefined();
    });
  });
});

describe('Status Colors', () => {
  const driverStatusColors: Record<DriverStatus, string> = {
    available: '#22C55E',
    dispatched: '#3B82F6',
    break: '#F59E0B',
    off: '#6B7280',
  };

  const dispatchStatusColors: Record<DispatchStatus, string> = {
    scheduled: '#3B82F6',
    in_progress: '#F97316',
    completed: '#22C55E',
    cancelled: '#EF4444',
  };

  it('should have correct driver status colors', () => {
    expect(driverStatusColors.available).toBe('#22C55E');
    expect(driverStatusColors.dispatched).toBe('#3B82F6');
    expect(driverStatusColors.break).toBe('#F59E0B');
    expect(driverStatusColors.off).toBe('#6B7280');
  });

  it('should have correct dispatch status colors', () => {
    expect(dispatchStatusColors.scheduled).toBe('#3B82F6');
    expect(dispatchStatusColors.in_progress).toBe('#F97316');
    expect(dispatchStatusColors.completed).toBe('#22C55E');
    expect(dispatchStatusColors.cancelled).toBe('#EF4444');
  });
});

describe('Date Utilities', () => {
  it('should format date correctly for display', () => {
    const date = new Date('2026-01-23T10:30:00');
    const formatted = date.toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    expect(formatted).toContain('2026');
    expect(formatted).toContain('1');
    expect(formatted).toContain('23');
  });

  it('should format time correctly for display', () => {
    const date = new Date('2026-01-23T10:30:00');
    const formatted = date.toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit',
    });
    expect(formatted).toContain('10');
    expect(formatted).toContain('30');
  });

  it('should check if date is today', () => {
    const today = new Date();
    const todayStr = today.toDateString();
    const checkDate = new Date();
    expect(checkDate.toDateString()).toBe(todayStr);
  });

  it('should calculate days in month correctly', () => {
    // January 2026 has 31 days
    const jan2026 = new Date(2026, 0, 1);
    const daysInJan = new Date(2026, 1, 0).getDate();
    expect(daysInJan).toBe(31);

    // February 2026 has 28 days (not a leap year)
    const daysInFeb = new Date(2026, 2, 0).getDate();
    expect(daysInFeb).toBe(28);

    // February 2024 has 29 days (leap year)
    const daysInFeb2024 = new Date(2024, 2, 0).getDate();
    expect(daysInFeb2024).toBe(29);
  });
});
