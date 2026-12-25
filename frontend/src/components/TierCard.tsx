import type { Tier } from '@/api';
import { formatPrice } from '@/utils';
import { QuantityPicker } from './QuantityPicker';

const MAX_PER_TIER = 10;

interface TierCardProps {
  tier: Tier;
  quantity: number;
  onChange: (quantity: number) => void;
}

export function TierCard({ tier, quantity, onChange }: TierCardProps) {
  const soldOut = tier.availableCount === 0;

  function getAvailability({ tickets, availableCount }: Tier) {
    if (tickets.length === 0) return 'Sold out';
    if (availableCount === 0) {
      return 'All reserved right now. Check back in a few minutes.';
    }
    return `${availableCount} available`;
  }

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-gray-300 bg-white p-4 shadow justify-between">
      <div className="flex flex-col gap-3">
        <header className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{tier.tier}</h2>
          <p className="text-xl font-bold">{formatPrice(tier.priceCents)}</p>
        </header>

        <p className={soldOut ? 'text-red-600' : 'text-green-700'}>
          {getAvailability(tier)}
        </p>

        <ul className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
          {tier.tickets.map((ticket) => (
            <li
              key={ticket.id}
              className={`rounded px-2 text-sm ${ticket.isHeld ? 'bg-gray-100 text-gray-400' : 'bg-gray-200'}`}
            >
              #{ticket.number}
            </li>
          ))}
        </ul>
      </div>

      <QuantityPicker
        label={tier.tier}
        value={quantity}
        max={Math.min(MAX_PER_TIER, tier.availableCount)}
        onChange={onChange}
      />
    </section>
  );
}
