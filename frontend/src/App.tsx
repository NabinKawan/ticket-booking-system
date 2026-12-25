import { useEffect, useState } from 'react';
import { TierCard } from './components/TierCard';
import { getTiers, type Tier } from './api';

function App() {
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    getTiers()
      .then(setTiers)
      .catch(() =>
        setError(
          'Could not load tickets at the momenet. Please try again in a moment.',
        ),
      );
  }, []);

  return (
    <main className="max-w-auto p-10">
      <h1 className="mb-6 text-3xl font-bold">Concert tickets</h1>

      {error && (
        <p role="alert" className="rounded bg-red-100 p-2 text-red-800">
          {error}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {tiers.map((tier) => (
          <TierCard tier={tier} />
        ))}
      </div>
    </main>
  );
}

export default App;
