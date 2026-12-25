import type { Tier } from '@/api';
import { formatPrice } from '@/utils';

interface TierCardProps {
  tier: Tier;
}

export function TierCard({ tier }: TierCardProps) {
  const soldOut = tier.availableCount === 0;

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-gray-300 bg-white p-4 shadow">
      <header className="flex items-center justify-between">
        <h2 className="text-xl font-bold">{tier.tier}</h2>
        <p className="text-xl font-bold">{formatPrice(tier.priceCents)}</p>
      </header>

      <p className={soldOut ? 'text-red-600' : 'text-green-700'}>
        {soldOut ? 'Sold Out' : `${tier.availableCount} available`}
      </p>

      <ul className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
        {tier.tickets.map((ticket) => (
          <li key={ticket.id} className="rounded bg-gray-200 px-2 text-sm">
            #{ticket.number}
          </li>
        ))}
      </ul>
    </section>
  );
}
