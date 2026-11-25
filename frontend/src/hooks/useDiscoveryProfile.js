import { useEffect, useState } from 'react';
import { getCurrentUserLocal, getMyProfile, getToken } from '../api';
export default function useDiscoveryProfile() {
  const token = getToken(),
    owner = getCurrentUserLocal()?.id;
  const [revision, setRevision] = useState(0),
    [view, setView] = useState({
      state: 'loading'
    });
  useEffect(() => {
    const changed = () => setRevision(n => n + 1);
    const events = ['nbai-profile-updated', 'nbai-auth-state-refresh', 'storage'];
    events.forEach(e => window.addEventListener(e, changed));
    return () => events.forEach(e => window.removeEventListener(e, changed));
  }, []);
  useEffect(() => {
    let active = true;
    async function load() {
      setView({
        state: 'loading'
      });
      await getMyProfile().then(r => {
        if (r.data?.user_id !== owner) throw new Error('Unverified profile');
        if (active && getToken() === token && getCurrentUserLocal()?.id === owner) setView({
          state: 'ready',
          data: r.data,
          owner,
          token
        });
      }).catch(() => {
        if (active) setView({
          state: 'unavailable'
        });
      });
    }
    load();
    return () => {
      active = false;
    };
  }, [owner, token, revision]);
  return {
    ...view,
    data: view.state === 'ready' && view.owner === owner && view.token === token ? view.data : null
  };
}
