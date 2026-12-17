/**
 * Faint outlined geometric shapes that drift in the page margins,
 * matching the artifact's background decoration. Purely decorative.
 */
export function DecoSquare({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 200"
      className={`deco-float pointer-events-none absolute select-none ${className}`}
      fill="none"
    >
      <rect x="30" y="30" width="140" height="140" stroke="#191511" strokeOpacity="0.14" strokeWidth="1.5" transform="rotate(18 100 100)" />
      <rect x="62" y="62" width="76" height="76" stroke="#d63224" strokeOpacity="0.16" strokeWidth="1.5" transform="rotate(18 100 100)" />
    </svg>
  );
}

export function DecoCircle({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 200"
      className={`deco-spin pointer-events-none absolute select-none ${className}`}
      fill="none"
    >
      <circle cx="100" cy="100" r="86" stroke="#191511" strokeOpacity="0.12" strokeWidth="1.5" />
      <circle cx="100" cy="100" r="58" stroke="#2b4bff" strokeOpacity="0.14" strokeWidth="1.5" />
      <line x1="14" y1="100" x2="186" y2="100" stroke="#191511" strokeOpacity="0.1" strokeWidth="1" />
      <line x1="100" y1="14" x2="100" y2="186" stroke="#191511" strokeOpacity="0.1" strokeWidth="1" />
    </svg>
  );
}
