export function BrandMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" width="32" height="32" fill="none" aria-hidden="true">
      <path
        d="M24 7.5H13A4.5 4.5 0 0 0 8.5 12v8a4.5 4.5 0 0 0 4.5 4.5h11"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        className="wordmark-accent"
        x="22.4"
        y="14"
        width="4"
        height="4"
        fill="var(--color-accent)"
      />
    </svg>
  );
}
