import { useEffect, useState } from 'react';
import { TierCard } from './components/TierCard';
import {
  createBookings,
  getTiers,
  type Booking,
  type BookingItem,
  type Tier,
} from './api';
import { Button } from './components/Button';
import { Checkout } from './components/Checkout';

function App() {
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [error, setError] = useState('');
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [booking, setBooking] = useState<Booking>();
  const [isBooking, setIsBooking] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(crypto.randomUUID());

  const loadTiers = () =>
    getTiers()
      .then(setTiers)
      .catch(() =>
        setError(
          'Could not load tickets at the moment. Please try again in a moment.',
        ),
      );

  const items: BookingItem[] = tiers
    .map(({ tierId }) => ({ tierId, quantity: quantities[tierId] }))
    .filter(({ quantity }) => quantity > 0);

  useEffect(() => {
    loadTiers();
  }, []);

  function changeBooking(tierId: number, quantity: number) {
    setQuantities({ ...quantities, [tierId]: quantity });
    setIdempotencyKey(crypto.randomUUID());
  }

  async function book() {
    setError('');
    setIsBooking(true);

    try {
      setBooking(await createBookings(items, idempotencyKey));
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setIsBooking(false);
      loadTiers();
    }
  }

  function reset() {
    setBooking(undefined);
    setQuantities({});
    setIdempotencyKey(crypto.randomUUID());
    loadTiers();
  }

  return (
    <main className="max-w-auto p-10">
      <h1 className="mb-6 text-3xl font-bold">Concert tickets</h1>

      {error && (
        <p role="alert" className="mb-4 rounded bg-red-100 p-2 text-red-800">
          {error}
        </p>
      )}

      {booking ? (
        <Checkout booking={booking} onChange={setBooking} onClose={reset} />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            {tiers.map((tier) => (
              <TierCard
                key={tier.tierId}
                tier={tier}
                quantity={quantities[tier.tierId] ?? 0}
                onChange={(quantity) => changeBooking(tier.tierId, quantity)}
              />
            ))}
          </div>

          <Button
            className="mt-6 px-6 py-3"
            disabled={items.length === 0 || isBooking}
            onClick={book}
          >
            {isBooking ? 'Booking...' : 'Book'}
          </Button>
        </>
      )}
    </main>
  );
}

export default App;
