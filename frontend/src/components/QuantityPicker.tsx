import { Button } from './Button';

interface QuantityPickerProps {
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
}

export function QuantityPicker({
  label,
  value,
  max,
  onChange,
}: QuantityPickerProps) {
  return (
    <div className="flex items-center gap-3">
      <Button
        variant="secondary"
        aria-label={`Remove one ${label} ticket`}
        className="size-9"
        disabled={value === 0}
        onClick={() => onChange(value - 1)}
      >
        -
      </Button>

      <span className="w-6 text-center font-bold">{value}</span>

      <Button
        aria-label={`Add one ${label} ticket`}
        className="size-9"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </Button>
    </div>
  );
}
