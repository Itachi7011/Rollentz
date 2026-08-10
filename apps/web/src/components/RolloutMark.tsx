interface RolloutMarkProps {
  size?: number;
  percentage?: number; // 0-100, how much of the ring is "rolled out" (filled)
  className?: string;
}

/**
 * The one recurring visual signature for Rollentz: a ring gauge showing a
 * rollout percentage, exactly like the dial you'd watch while shipping a
 * feature to production. Used as the logo mark (fixed at 65%) and reused at
 * different percentages anywhere the product wants to visualize "how far
 * along" something is.
 */
export function RolloutMark({ size = 28, percentage = 65, className }: RolloutMarkProps) {
  const radius = 10;
  const circumference = 2 * Math.PI * radius;
  const filled = (percentage / 100) * circumference;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r={radius} stroke="var(--color-border)" strokeWidth="2.5" />
      <circle
        cx="12"
        cy="12"
        r={radius}
        stroke="var(--color-primary)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference}`}
        transform="rotate(-90 12 12)"
      />
      <circle cx="12" cy="12" r="3" fill="var(--color-accent)" />
    </svg>
  );
}
