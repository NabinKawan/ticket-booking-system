const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

interface BaseTicket {
  id: number;
  number: number;
}

export interface TierTicket extends BaseTicket {
  isHeld: boolean;
}

export interface Ticket extends BaseTicket {
  heldUntil: string | null;
  tier: { name: string };
}

export interface Tier {
  tierId: number;
  tier: string;
  priceCents: number;
  availableCount: number;
  tickets: TierTicket[];
}

export interface Booking {
  id: number;
  status: BookingStatus;
  totalCents: number;
  tickets: Ticket[];
}

export interface BookingItem {
  tierId: number;
  quantity: number;
}

export type BookingStatus = 'pending' | 'confirmed' | 'failed' | 'expired';
export type TestCard = 'card_ok' | 'card_declined';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, options);
  const data = await res.json();
  if (!res.ok) throw new ApiError(res.status, String(data.message));
  return data;
}

export const getTiers = () => request<Tier[]>('/tickets');

export const createBookings = (items: BookingItem[], idempotencyKey: string) =>
  request<Booking>('/bookings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({ userId: 'demo-user', items }),
  });

export const payBooking = (bookingId: number, card: TestCard) =>
  request<Booking>(`/bookings/${bookingId}/pay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ card }),
  });
