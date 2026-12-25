const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

interface BaseTicket {
  id: number;
  number: number;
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
  tickets: BaseTicket[];
}

export interface Booking {
  id: number;
  status: 'pending' | 'confirmed' | 'failed' | 'expired';
  totalCents: number;
  tickets: Ticket[];
}

export interface BookingItem {
  tierId: number;
  quantity: number;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, options);
  const data = await res.json();
  if (!res.ok) throw new Error(String(data.message));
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
