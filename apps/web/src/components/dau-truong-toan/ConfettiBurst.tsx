const CONFETTI_PIECES = [
  { left: '6%', delay: '0s', color: '#22c55e' },
  { left: '14%', delay: '0.18s', color: '#facc15' },
  { left: '22%', delay: '0.07s', color: '#38bdf8' },
  { left: '31%', delay: '0.24s', color: '#f97316' },
  { left: '40%', delay: '0.12s', color: '#a855f7' },
  { left: '49%', delay: '0.03s', color: '#ec4899' },
  { left: '58%', delay: '0.2s', color: '#22c55e' },
  { left: '67%', delay: '0.1s', color: '#facc15' },
  { left: '76%', delay: '0.26s', color: '#38bdf8' },
  { left: '84%', delay: '0.15s', color: '#f97316' },
  { left: '92%', delay: '0.05s', color: '#a855f7' },
] as const;

export function ConfettiBurst({ active }: { active: boolean }) {
  if (!active) return null;

  return (
    <div className="dt-confetti" aria-hidden="true">
      {CONFETTI_PIECES.map((piece, idx) => (
        <span
          key={idx}
          className="dt-confetti__piece"
          style={{
            left: piece.left,
            animationDelay: piece.delay,
            backgroundColor: piece.color,
          }}
        />
      ))}
    </div>
  );
}
