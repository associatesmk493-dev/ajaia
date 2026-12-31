import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';

const DELAY_MS = 800;

let lastSave = Promise.resolve();
export const savesSettled = () => lastSave;

// Collects edits and saves them one request at a time, so this tab never
// conflicts with itself. A 409 stops saving until the page is reloaded.
export function useAutosave(id, initialVersion) {
  const [status, setStatus] = useState('saved');
  const [error, setError] = useState('');
  const state = useRef({ pending: {}, version: initialVersion, timer: null, saving: null, conflict: false });

  useEffect(() => {
    state.current.version = initialVersion;
  }, [initialVersion]);

  const flush = useCallback(async () => {
    const s = state.current;
    clearTimeout(s.timer);
    if (s.saving) await s.saving;
    if (s.conflict || Object.keys(s.pending).length === 0) return;

    const changes = s.pending;
    s.pending = {};
    setStatus('saving');
    s.saving = api(`/documents/${id}`, { method: 'PATCH', body: { ...changes, version: s.version } })
      .then((saved) => {
        s.version = saved.version;
        setError('');
        setStatus(Object.keys(s.pending).length ? 'unsaved' : 'saved');
      })
      .catch((err) => {
        s.pending = { ...changes, ...s.pending };
        s.conflict = err.status === 409;
        setError(err.message);
        setStatus('error');
      })
      .finally(() => {
        s.saving = null;
      });
    await s.saving;
  }, [id]);

  const queue = useCallback(
    (changes) => {
      const s = state.current;
      Object.assign(s.pending, changes);
      if (s.conflict) return;
      setStatus('unsaved');
      clearTimeout(s.timer);
      s.timer = setTimeout(flush, DELAY_MS);
    },
    [flush],
  );

  useEffect(() => {
    const warn = (event) => {
      const s = state.current;
      if (s.saving || Object.keys(s.pending).length) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      lastSave = flush();
    };
  }, [flush]);

  return { queue, flush, status, error };
}
