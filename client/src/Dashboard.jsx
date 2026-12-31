import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { savesSettled } from './useAutosave.js';

const open = (id) => {
  window.location.hash = `#/doc/${id}`;
};

const ROLE_LABEL = { owner: 'Owner', editor: 'Can edit', viewer: 'View only' };

const formatDate = (value) =>
  new Date(value).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

function DocumentList({ title, documents, emptyText, onDelete }) {
  return (
    <section>
      <h2 className="section-title">
        {title} <span>{documents.length}</span>
      </h2>
      {documents.length === 0 ? (
        <p className="empty">{emptyText}</p>
      ) : (
        <ul className="doc-grid">
          {documents.map((doc) => (
            <li key={doc.id} className="doc-card">
              <div className="doc-thumb" aria-hidden="true">
                <i /><i /><i /><i />
              </div>
              <div className="doc-info">
                <a href={`#/doc/${doc.id}`}>{doc.title}</a>
                <span className="muted small">
                  {doc.role !== 'owner' && `${doc.owner_name} · `}
                  {formatDate(doc.updated_at)}
                </span>
                <div className="doc-footer">
                  <span className={`badge ${doc.role}`}>{ROLE_LABEL[doc.role]}</span>
                  {onDelete && (
                    <button className="ghost danger" onClick={() => onDelete(doc)}>Delete</button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Dashboard({ user }) {
  const [documents, setDocuments] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileInput = useRef(null);

  const load = () => savesSettled().then(() => api('/documents')).then(setDocuments).catch((err) => setError(err.message));
  useEffect(() => {
    load();
  }, []);

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const create = () => run(async () => open((await api('/documents', { method: 'POST', body: {} })).id));

  function importFile(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    run(async () => open((await api('/documents/import', { method: 'POST', body })).id));
  }

  function remove(doc) {
    if (!window.confirm(`Delete "${doc.title}"? This cannot be undone.`)) return;
    run(async () => {
      await api(`/documents/${doc.id}`, { method: 'DELETE' });
      await load();
    });
  }

  return (
    <main className="wide">
      <div className="hero">
        <div>
          <h1>Hello, {user.name}</h1>
          <p className="muted">Pick up where you left off, or start something new.</p>
        </div>
        <div className="hero-actions">
          <button onClick={() => fileInput.current.click()} disabled={busy}>Import file</button>
          <button className="primary" onClick={create} disabled={busy}>+ New document</button>
          <input ref={fileInput} type="file" accept=".txt,.md,.docx" onChange={importFile} hidden />
        </div>
      </div>
      <p className="hint">Import supports .txt, .md and .docx up to 1 MB. Images are not imported.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {documents === null ? (
        !error && <p className="muted">Loading documents…</p>
      ) : (
        <>
          <DocumentList
            title="My documents"
            documents={documents.filter((d) => d.role === 'owner')}
            emptyText="No documents yet. Create one or import a file."
            onDelete={remove}
          />
          <DocumentList
            title="Shared with me"
            documents={documents.filter((d) => d.role !== 'owner')}
            emptyText="Nothing has been shared with you yet."
          />
        </>
      )}
    </main>
  );
}
