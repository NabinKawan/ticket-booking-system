const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export interface Ticket {
  id: number;
  number: number;
}

export interface Tier {
  tierId: number;
  tier: string;
  priceCents: number;
  availableCount: number;
  tickets: Ticket[];
}

async function request<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`);
  const data = await res.json();
  if (!res.ok) throw new Error(String(data.message));
  return data;
}

export const getTiers = () => request<Tier[]>('/tickets');
