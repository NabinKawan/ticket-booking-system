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
      <button
        type="button"
        aria-label={`Remove one ${label} ticket`}
        className="size-9 rounded-full bg-gray-200 disabled:opacity-40"
        disabled={value === 0}
        onClick={() => onChange(value - 1)}
      >
        -
      </button>

      <span className="w-6 text-center font-bold">{value}</span>

      <button
        type="button"
        aria-label={`Add one ${label} ticket`}
        className="size-9 rounded-full bg-gray-200 disabled:opacity-40"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
