export function Logo({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
      <rect width="512" height="512" rx="112" fill="#17737a" />
      <rect x="116" y="136" width="280" height="250" rx="36" fill="#fff" />
      <rect x="116" y="136" width="280" height="64" rx="36" fill="#a2dcdd" />
      <rect x="116" y="170" width="280" height="30" fill="#a2dcdd" />
      <rect x="170" y="100" width="32" height="70" rx="16" fill="#fff" stroke="#17737a" strokeWidth="10" />
      <rect x="310" y="100" width="32" height="70" rx="16" fill="#fff" stroke="#17737a" strokeWidth="10" />
      <rect x="236" y="238" width="40" height="116" rx="9" fill="#17737a" />
      <rect x="198" y="276" width="116" height="40" rx="9" fill="#17737a" />
    </svg>
  );
}
