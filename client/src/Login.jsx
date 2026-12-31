import { useState } from 'react';
import { api } from './api.js';

export default function Login({ onSignedIn }) {
  const [email, setEmail] = useState('alice@example.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      onSignedIn(await api('/auth/login', { method: 'POST', body: { email, password } }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <section className="auth-hero">
        <div className="brand">
          <span className="logo" aria-hidden="true">D</span>
          Draftroom
        </div>
        <h2>Write it once.<br />Share it with your team.</h2>
        <p>A calm, focused editor for notes, plans and drafts.</p>
        <ul>
          <li>Rich text with autosave</li>
          <li>Import .txt, .md and .docx files</li>
          <li>Share with view or edit access</li>
        </ul>
      </section>
      <form className="auth-form" onSubmit={submit}>
        <h1>Welcome back</h1>
        <p className="muted">Sign in to open your documents.</p>
        <label>
          Email
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <div className="demo">
          <strong>Demo accounts</strong>
          <div className="chips">
            {['alice', 'bob', 'carol'].map((name) => (
              <button type="button" key={name} onClick={() => setEmail(`${name}@example.com`)}>
                {name}@example.com
              </button>
            ))}
          </div>
          <span>Password for all three: <code>demo1234</code></span>
        </div>
      </form>
    </div>
  );
}
