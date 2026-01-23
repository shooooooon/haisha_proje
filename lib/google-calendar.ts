import { Dispatch, Customer, Driver } from '@/types';

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';

export interface CalendarEvent {
  id?: string;
  summary: string;
  description?: string;
  location?: string;
  start: {
    dateTime: string;
    timeZone?: string;
  };
  end: {
    dateTime: string;
    timeZone?: string;
  };
  reminders?: {
    useDefault: boolean;
    overrides?: Array<{
      method: 'email' | 'popup';
      minutes: number;
    }>;
  };
}

// Get list of calendars
export async function getCalendars(accessToken: string) {
  try {
    const response = await fetch(`${CALENDAR_API_BASE}/users/me/calendarList`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch calendars');
    }

    const data = await response.json();
    return data.items || [];
  } catch (error) {
    console.error('Error fetching calendars:', error);
    return [];
  }
}

// Create calendar event from dispatch
export async function createCalendarEvent(
  accessToken: string,
  dispatch: Dispatch,
  driver?: Driver,
  customer?: Customer,
  calendarId: string = 'primary'
): Promise<string | null> {
  try {
    const startDate = new Date(dispatch.datetime);
    const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // 1 hour duration

    const event: CalendarEvent = {
      summary: `配車: ${customer?.name || '顧客未設定'}`,
      description: buildEventDescription(dispatch, driver, customer),
      location: dispatch.pickup.address,
      start: {
        dateTime: startDate.toISOString(),
        timeZone: 'Asia/Tokyo',
      },
      end: {
        dateTime: endDate.toISOString(),
        timeZone: 'Asia/Tokyo',
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 30 },
          { method: 'popup', minutes: 10 },
        ],
      },
    };

    const response = await fetch(`${CALENDAR_API_BASE}/calendars/${calendarId}/events`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(event),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Calendar API error:', errorData);
      throw new Error('Failed to create calendar event');
    }

    const data = await response.json();
    return data.id;
  } catch (error) {
    console.error('Error creating calendar event:', error);
    return null;
  }
}

// Update calendar event
export async function updateCalendarEvent(
  accessToken: string,
  eventId: string,
  dispatch: Dispatch,
  driver?: Driver,
  customer?: Customer,
  calendarId: string = 'primary'
): Promise<boolean> {
  try {
    const startDate = new Date(dispatch.datetime);
    const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);

    const event: CalendarEvent = {
      summary: `配車: ${customer?.name || '顧客未設定'}`,
      description: buildEventDescription(dispatch, driver, customer),
      location: dispatch.pickup.address,
      start: {
        dateTime: startDate.toISOString(),
        timeZone: 'Asia/Tokyo',
      },
      end: {
        dateTime: endDate.toISOString(),
        timeZone: 'Asia/Tokyo',
      },
    };

    const response = await fetch(
      `${CALENDAR_API_BASE}/calendars/${calendarId}/events/${eventId}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(event),
      }
    );

    return response.ok;
  } catch (error) {
    console.error('Error updating calendar event:', error);
    return false;
  }
}

// Delete calendar event
export async function deleteCalendarEvent(
  accessToken: string,
  eventId: string,
  calendarId: string = 'primary'
): Promise<boolean> {
  try {
    const response = await fetch(
      `${CALENDAR_API_BASE}/calendars/${calendarId}/events/${eventId}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    return response.ok || response.status === 404; // 404 means already deleted
  } catch (error) {
    console.error('Error deleting calendar event:', error);
    return false;
  }
}

// Get calendar events for a date range
export async function getCalendarEvents(
  accessToken: string,
  startDate: Date,
  endDate: Date,
  calendarId: string = 'primary'
) {
  try {
    const params = new URLSearchParams({
      timeMin: startDate.toISOString(),
      timeMax: endDate.toISOString(),
      singleEvents: 'true',
      orderBy: 'startTime',
    });

    const response = await fetch(
      `${CALENDAR_API_BASE}/calendars/${calendarId}/events?${params}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch calendar events');
    }

    const data = await response.json();
    return data.items || [];
  } catch (error) {
    console.error('Error fetching calendar events:', error);
    return [];
  }
}

// Build event description
function buildEventDescription(
  dispatch: Dispatch,
  driver?: Driver,
  customer?: Customer
): string {
  const lines: string[] = [];

  lines.push('【配車情報】');
  lines.push('');

  if (customer) {
    lines.push(`顧客: ${customer.name}`);
    lines.push(`電話: ${customer.phone}`);
    lines.push('');
  }

  if (driver) {
    lines.push(`ドライバー: ${driver.name}`);
    lines.push(`車両: ${driver.vehicle.model} (${driver.vehicle.plate})`);
    lines.push(`連絡先: ${driver.phone}`);
    lines.push('');
  }

  lines.push(`出発地: ${dispatch.pickup.address}`);
  lines.push(`目的地: ${dispatch.dropoff.address}`);

  if (dispatch.notes) {
    lines.push('');
    lines.push(`メモ: ${dispatch.notes}`);
  }

  return lines.join('\n');
}

// Sync dispatch to Google Calendar
export async function syncDispatchToCalendar(
  accessToken: string,
  dispatch: Dispatch,
  driver?: Driver,
  customer?: Customer
): Promise<string | null> {
  if (dispatch.calendarEventId) {
    // Update existing event
    const success = await updateCalendarEvent(
      accessToken,
      dispatch.calendarEventId,
      dispatch,
      driver,
      customer
    );
    return success ? dispatch.calendarEventId : null;
  } else {
    // Create new event
    return createCalendarEvent(accessToken, dispatch, driver, customer);
  }
}
