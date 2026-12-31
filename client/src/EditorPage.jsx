import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import ShareDialog from './ShareDialog.jsx';
import Toolbar from './Toolbar.jsx';
import { savesSettled, useAutosave } from './useAutosave.js';

const STATUS_TEXT = { saved: 'All changes saved', unsaved: 'Unsaved changes', saving: 'Saving…', error: 'Not saved' };

export default function EditorPage({ id }) {
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    savesSettled().then(() => api(`/documents/${id}`)).then(setDoc).catch((err) => setError(err.message));
  }, [id]);

  if (error) {
    return (
      <main>
        <p className="error" role="alert">{error}</p>
        <a href="#/">Back to documents</a>
      </main>
    );
  }
  if (!doc) return <p className="center muted">Loading document…</p>;
  return <DocumentEditor doc={doc} />;
}

function DocumentEditor({ doc }) {
  const canEdit = doc.role !== 'viewer';
  const [title, setTitle] = useState(doc.title);
  const lastTitle = useRef(doc.title);
  const [sharing, setSharing] = useState(false);
  const { queue, flush, status, error } = useAutosave(doc.id, doc.version);

  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [1, 2, 3] } })],
    content: doc.content,
    editable: canEdit,
    onUpdate: ({ editor: e }) => queue({ content: e.getHTML() }),
  });

  function rename(value) {
    setTitle(value);
    // An empty title is not saved; the last valid one stays.
    if (value.trim()) {
      lastTitle.current = value;
      queue({ title: value });
    }
  }

  return (
    <main>
      <div className="actions">
        <a href="#/" className="back">← Documents</a>
        <span className="spacer" />
        {canEdit ? (
          <span className={`status ${status}`} aria-live="polite">
            {STATUS_TEXT[status]}
          </span>
        ) : (
          <span className="badge viewer">View only · owned by {doc.owner_name}</span>
        )}
        {canEdit && <button onClick={flush}>Save</button>}
        {doc.role === 'editor' && <span className="badge editor">Shared by {doc.owner_name}</span>}
        {doc.role === 'owner' && <button className="primary" onClick={() => setSharing(true)}>Share</button>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <input
        className="title"
        aria-label="Document title"
        value={title}
        maxLength={200}
        readOnly={!canEdit}
        onChange={(e) => rename(e.target.value)}
        onBlur={() => !title.trim() && setTitle(lastTitle.current)}
      />
      {canEdit && editor && <Toolbar editor={editor} />}
      <EditorContent editor={editor} className="page" />
      {sharing && <ShareDialog documentId={doc.id} onClose={() => setSharing(false)} />}
    </main>
  );
}
