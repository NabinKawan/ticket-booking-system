import {
  ApiError,
  payBooking,
  type Booking,
  type BookingStatus,
  type TestCard,
} from '@/api';
import { formatPrice } from '@/utils';
import { Countdown } from './Countdown';
import { Button } from './Button';
import { useEffect, useState } from 'react';

const MESSAGES: Record<BookingStatus, string> = {
  pending: 'Your tickets are reserved. Please complete your payment.',
  confirmed: 'Payment successful! Your tickets are booked.',
  failed: 'Payment failed! Your ticket reservation has been released',
  expired: 'Your reservation has expired. Please book again',
};

interface CheckoutProps {
  booking: Booking;
  onChange: (booking: Booking) => void;
  onClose: () => void;
}

export function Checkout({ booking, onChange, onClose }: CheckoutProps) {
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState('');

  const isPending = booking.status === 'pending';
  const heltUntil = booking.tickets[0]?.heldUntil;

  useEffect(() => {
    if (!isPending) return;

    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isPending]);

  async function pay(card: TestCard) {
    setError('');
    setIsPaying(true);
    try {
      onChange(await payBooking(booking.id, card));
    } catch (error) {
      const status = error instanceof ApiError ? error.status : undefined;

      if (status === 402) onChange({ ...booking, status: 'failed' });
      else if (status === 410) onChange({ ...booking, status: 'expired' });
      else setError('Something went wrong. Please try to pay again.');
    } finally {
      setIsPaying(false);
    }
  }

  return (
    <section className="flex max-w-lg flex-col gap-4 rounded-lg border border-gray-300 bg-white p-6 shadow">
      <h2 className="text-xl font-bold">{MESSAGES[booking.status]}</h2>

      <ul>
        {booking.tickets.map((ticket) => (
          <li key={ticket.id}>
            {ticket.tier.name} #{ticket.number}
          </li>
        ))}
      </ul>

      <p>
        Total: <strong>{formatPrice(booking.totalCents)}</strong>
      </p>

      {error && (
        <p role="alert" className="rounded bg-red-100 p-3 text-red-800">
          {error}
        </p>
      )}

      {isPending && heltUntil && (
        <>
          <p>
            Time left to pay: <Countdown until={heltUntil} />
          </p>

          <div className="flex gap-3">
            <Button
              className="px-6 py-3"
              disabled={isPaying}
              onClick={() => pay('card_ok')}
            >
              {isPaying ? 'Paying...' : 'Pay'}
            </Button>
            <Button
              variant="secondary"
              className="px-6 py-3"
              disabled={isPaying}
              onClick={() => pay('card_declined')}
            >
              Pay with declined card
            </Button>
          </div>
        </>
      )}

      <Button
        variant="secondary"
        className="px-6 py-3"
        disabled={isPaying}
        onClick={onClose}
      >
        Back to tickets
      </Button>
    </section>
  );
}
