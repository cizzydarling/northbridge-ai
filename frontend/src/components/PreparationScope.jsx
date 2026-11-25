import { cloneElement, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getCurrentUserLocal, getToken } from '../api';
// Lifecycle boundary only: the existing API/context/store remain authoritative.
export default function PreparationScope({
  children,
  resetOnCase = true,
  viewKey = ""
}) {
  const location = useLocation(),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    const changed = () => setRevision(n => n + 1);
    const context = event => {
      if (resetOnCase && event.detail?.domains?.includes('context')) changed();
    };
    // Same-account bootstrap refresh keeps unsaved work and the existing access ticket.
    // BootstrapGate and each page own that refresh; remount only at scope boundaries.
    const events = ['storage', 'nbai-auth-state-refresh', ...(resetOnCase ? ['nbai-active-case-updated'] : [])];
    events.forEach(e => window.addEventListener(e, changed));
    window.addEventListener('nbai-workspace-data-updated', context);
    return () => {
      events.forEach(e => window.removeEventListener(e, changed));
      window.removeEventListener('nbai-workspace-data-updated', context);
    };
  }, [resetOnCase]);
  return cloneElement(children, {
    key: getCurrentUserLocal()?.id + ':' + getToken() + ':' + (resetOnCase ? new URLSearchParams(location.search).get('case_id') : '') + ':' + revision + ':' + viewKey
  });
}
