import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import SeoHead from './SeoHead.jsx';

// Keep the parent route mounted so search, filters and pagination survive Back.
export function useActionPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const action = params.get('action');
  const id = params.get('id');
  const active = useRef(location.key);
  useLayoutEffect(() => {
    active.current = location.key;
    return () => {
      active.current = null;
    };
  }, [location.key]);

  function openPage(next, recordId) {
    const query = new URLSearchParams(location.search);
    query.set('action', next);
    if (recordId != null) query.set('id', recordId);
    else query.delete('id');
    navigate(
      { search: query.toString() },
      {
        replace: Boolean(action),
        state: { fromList: !action || location.state?.fromList },
      }
    );
  }

  function back() {
    if (active.current !== location.key) return;
    if (location.state?.fromList) return navigate(-1);
    const query = new URLSearchParams(location.search);
    query.delete('action');
    query.delete('id');
    navigate({ search: query.toString() }, { replace: true });
  }
  return { action, id, openPage, back };
}

// Initialize each draft once, including on refresh. A background refetch must not
// replace the user's unsaved changes.
export function usePageDraft(action, id, record, initialize) {
  const initialized = useRef(null);
  useLayoutEffect(() => {
    if (action !== 'add' && action !== 'edit') {
      initialized.current = null;
      return;
    }
    if (action === 'edit' && !record) return;
    const key = action + ':' + id;
    if (initialized.current === key) return;
    initialized.current = key;
    initialize(action === 'edit' ? record : undefined);
  }, [action, id, record, initialize]);
}

export default function ActionPage({ title, description, onBack, children, disabled = false, plain = false }) {
  const heading = useRef(null);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <section className="min-w-0 space-y-5">
      <SeoHead title={title + ' | Tummala'} />
      <button
        type="button"
        disabled={disabled}
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-espresso-700 hover:underline disabled:opacity-50"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Back
      </button>
      <div>
        <h1
          ref={heading}
          tabIndex={-1}
          className="break-words text-2xl font-semibold text-espresso-900 outline-none sm:text-3xl"
        >
          {title}
        </h1>
        {description && <p className="mt-2 text-sm text-espresso-700">{description}</p>}
      </div>
      <div className={plain ? 'min-w-0' : 'min-w-0 rounded-2xl border border-beige-200 bg-ivory-50 p-4 sm:p-7'}>
        {children}
      </div>
    </section>
  );
}

export function RecordUnavailable({ loading, back }) {
  return (
    <ActionPage title={loading ? 'Loading...' : 'Record unavailable'} onBack={back}>
      <p role="status">
        {loading ? 'Loading details...' : 'Go back to the list and select an available record.'}
      </p>
    </ActionPage>
  );
}
