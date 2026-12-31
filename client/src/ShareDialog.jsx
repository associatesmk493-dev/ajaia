import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';

export default function ShareDialog({ documentId, onClose }) {
  const dialog = useRef(null);
  const [shares, setShares] = useState([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('editor');
  const [error, setError] = useState('');
  const base = `/documents/${documentId}/shares`;

  const load = () => api(base).then(setShares).catch((err) => setError(err.message));
  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
    load();
  }, []);

  async function change(action) {
    setError('');
    try {
      await action();
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function add(event) {
    event.preventDefault();
    change(async () => {
      await api(base, { method: 'PUT', body: { email, role } });
      setEmail('');
    });
  }

  return (
    <dialog ref={dialog} onClose={onClose} className="card">
      <h2>Share document</h2>
      <form onSubmit={add} className="share-form">
        <input
          type="email"
          required
          placeholder="bob@example.com"
          aria-label="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Access level">
          <option value="editor">Can edit</option>
          <option value="viewer">View only</option>
        </select>
        <button className="primary">Share</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      <ul className="share-list">
        {shares.map((share) => (
          <li key={share.user_id}>
            <span>
              {share.name} <span className="muted small">{share.email}</span>
            </span>
            <span className={`badge ${share.role}`}>{share.role === 'editor' ? 'Can edit' : 'View only'}</span>
            <button onClick={() => change(() => api(`${base}/${share.user_id}`, { method: 'DELETE' }))}>
              Remove
            </button>
          </li>
        ))}
        {shares.length === 0 && <li className="muted">Only you have access.</li>}
      </ul>
      <button onClick={() => dialog.current.close()}>Done</button>
    </dialog>
  );
}
