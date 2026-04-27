interface Props {
  value: number;
  max?: number;
  color?: string;
  className?: string;
  showLabel?: boolean;
}

export default function ProgressBar({ value, max = 100, color = '#6366f1', className = '', showLabel = false }: Props) {
  const pct = Math.min(100, (value / max) * 100);

  return (
    <div className={`w-full ${className}`}>
      {showLabel && (
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>{value.toFixed(1)}</span>
          <span>{max}</span>
        </div>
      )}
      <div className="w-full bg-dark-500 rounded-full h-2">
        <div
          className="h-2 rounded-full transition-all duration-700 ease-out"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
