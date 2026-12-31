import { useEffect, useState } from 'react';
import { api } from './api.js';
import Dashboard from './Dashboard.jsx';
import EditorPage from './EditorPage.jsx';
import Login from './Login.jsx';

function useHashRoute() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash.match(/^#\/doc\/([\w-]+)$/)?.[1];
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const documentId = useHashRoute();

  useEffect(() => {
    api('/auth/me').then(setUser).catch(() => setUser(null));
  }, []);

  if (user === undefined) return <p className="center muted">Loading…</p>;
  if (!user) return <Login onSignedIn={setUser} />;

  async function signOut() {
    await api('/auth/logout', { method: 'POST' });
    window.location.hash = '';
    setUser(null);
  }

  return (
    <>
      <header className="topbar">
        <a href="#/" className="brand">
          <span className="logo" aria-hidden="true">D</span>
          Draftroom
        </a>
        <span className="avatar" aria-hidden="true">{user.name[0]}</span>
        <span className="who">{user.name}</span>
        <button className="ghost" onClick={signOut}>Sign out</button>
      </header>
      {documentId ? <EditorPage key={documentId} id={documentId} /> : <Dashboard user={user} />}
    </>
  );
}
