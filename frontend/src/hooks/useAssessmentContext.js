import { useLocation } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { getApplicationContext, getCrsPreparation, getMyProfile, getLanguageAssessments, getCurrentUserLocal, getToken } from '../api';
import { normalizePreparationFacts } from '../utils/preparationNextAction';
import { subscribeEntitlements, getEntitlementState } from '../entitlementStore';

// Compose existing owned reads. No persisted assessment cache or second context owner.
export default function useAssessmentContext() {
  const [revision, setRevision] = useState(0),
    [view, setView] = useState({
      state: 'loading'
    }),
    epoch = useRef(0);
  const requestedCase = new URLSearchParams(useLocation().search).get('case_id') || undefined;
  const freshProfile = useRef(false);
  const invalidated = useRef(false);
  const token = getToken(),
    owner = getCurrentUserLocal()?.id;
  useEffect(() => {
    const invalidate = event => {
      if (event?.type) {
        freshProfile.current = true;
        invalidated.current = true;
      }
      epoch.current++;
      setView({
        state: 'loading'
      });
      setRevision(n => n + 1);
    };
    const visible = () => {
      if (document.visibilityState === 'visible') invalidate();
    };
    const events = ['nbai-workspace-data-updated', 'nbai-active-case-updated', 'nbai-bootstrap-refresh', 'userUpdated', 'storage', 'nbai-auth-state-refresh', 'focus'];
    events.forEach(e => window.addEventListener(e, invalidate));
    document.addEventListener('visibilitychange', visible);
    let access = getEntitlementState().access;
    const unsubscribe = subscribeEntitlements(() => {
      const next = getEntitlementState().access;
      if (next !== access) {
        access = next;
        invalidate();
      }
    });
    return () => {
      events.forEach(e => window.removeEventListener(e, invalidate));
      document.removeEventListener('visibilitychange', visible);
      unsubscribe();
    };
  }, []);
  useEffect(() => {
    let alive = true;
    const generation = ++epoch.current;
    const valid = () => alive && generation === epoch.current && token === getToken() && owner === getCurrentUserLocal()?.id;
    (async () => {
      try {
        const context = (await getApplicationContext(requestedCase)).data;
        normalizePreparationFacts({
          userId: owner,
          context
        });
        if (!valid()) return;
        const readsPending = [getMyProfile({
          fresh: freshProfile.current
        }), getLanguageAssessments(), getCrsPreparation(context.case_id)];
        freshProfile.current = false;
        const reads = await Promise.allSettled(readsPending);
        if (!valid()) return;
        const latest = (await getApplicationContext(requestedCase)).data;
        if (latest.case_id !== context.case_id) throw new Error('Case changed');
        const value = i => reads[i].status === 'fulfilled' ? reads[i].value.data : null;
        const facts = normalizePreparationFacts({
          userId: owner,
          context,
          profile: value(0),
          language: value(1)
        });
        if (value(2) && value(2).case_id !== context.case_id) throw new Error('Unverified declarations');
        if (valid()) setView({
          state: 'ready',
          invalidated: invalidated.current,
          owner,
          token,
          context,
          facts,
          preparation: value(2),
          partial: reads.some(r => r.status === 'rejected'),
          generation
        });
      } catch {
        if (valid()) setView({
          state: 'error',
          owner,
          token
        });
      }
    })();
    return () => {
      alive = false;
    };
  }, [owner, token, revision, requestedCase]);
  return {
    view,
    ready: view.state === 'ready' && view.owner === owner && view.token === token && (!requestedCase || Number(requestedCase) === view.context?.case_id),
    retry: () => setRevision(n => n + 1)
  };
}
