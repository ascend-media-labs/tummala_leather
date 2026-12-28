export function LoadingScreen({ label = 'Loading Tummala Atelier...' }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 p-8 text-center">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-beige-300 border-t-leather-600" />
      <p className="text-sm font-medium text-espresso-700">{label}</p>
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div className="card-pastel mx-auto max-w-md p-6 text-center">
      <h3 className="text-xl font-semibold text-espresso-900">{title}</h3>
      {message && <p className="mt-2 text-sm text-espresso-700">{message}</p>}
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-4">
          Try Again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', description, action }) {
  return (
    <div className="card-pastel mx-auto max-w-md p-8 text-center">
      <h3 className="text-xl font-semibold text-espresso-900">{title}</h3>
      {description && <p className="mt-2 text-sm text-espresso-700">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
