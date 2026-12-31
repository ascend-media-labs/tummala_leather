export function SkeletonBox({ className = '' }) {
  return <div className={`animate-pulse rounded-xl bg-beige-200/70 ${className}`} />;
}

export function ProductCardSkeleton() {
  return (
    <div className="rounded-2xl border border-beige-200 bg-ivory-50 p-4">
      <SkeletonBox className="aspect-square w-full rounded-xl" />
      <SkeletonBox className="mt-4 h-4 w-3/4" />
      <SkeletonBox className="mt-2 h-3 w-1/2" />
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 4 }) {
  return (
    <div className="space-y-3 rounded-2xl border border-beige-200 bg-ivory-50 p-5">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: cols }).map((__, cIdx) => (
            <SkeletonBox key={cIdx} className="h-4 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}
