import { useEffect, useState } from 'react';

interface CountdownProps {
  until: string;
}

export function Countdown({ until }: CountdownProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const seconds = Math.max(
    0,
    Math.floor((new Date(until).getTime() - now) / 1000),
  );
  const minutes = Math.floor(seconds / 60);

  return (
    <strong>
      {minutes}:{String(seconds % 60).padStart(2, '0')}{' '}
    </strong>
  );
}
