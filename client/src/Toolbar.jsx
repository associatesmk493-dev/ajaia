import { useEditorState } from '@tiptap/react';

const heading = (level) => ({
  label: `H${level}`,
  title: `Heading ${level}`,
  active: (e) => e.isActive('heading', { level }),
  run: (c) => c.toggleHeading({ level }),
});

const BUTTONS = [
  { label: 'B', title: 'Bold (Ctrl+B)', active: (e) => e.isActive('bold'), run: (c) => c.toggleBold() },
  { label: 'I', title: 'Italic (Ctrl+I)', active: (e) => e.isActive('italic'), run: (c) => c.toggleItalic() },
  { label: 'U', title: 'Underline (Ctrl+U)', active: (e) => e.isActive('underline'), run: (c) => c.toggleUnderline() },
  heading(1),
  heading(2),
  heading(3),
  { label: '• List', title: 'Bulleted list', active: (e) => e.isActive('bulletList'), run: (c) => c.toggleBulletList() },
  { label: '1. List', title: 'Numbered list', active: (e) => e.isActive('orderedList'), run: (c) => c.toggleOrderedList() },
  { label: 'Undo', title: 'Undo (Ctrl+Z)', run: (c) => c.undo() },
  { label: 'Redo', title: 'Redo (Ctrl+Shift+Z)', run: (c) => c.redo() },
];

export default function Toolbar({ editor }) {
  const active = useEditorState({
    editor,
    selector: ({ editor: e }) => BUTTONS.map((button) => Boolean(button.active?.(e))),
  });

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      {BUTTONS.map((button, i) => (
        <button
          key={button.title}
          title={button.title}
          aria-pressed={button.active ? active[i] : undefined}
          // Keep the text selection while clicking a toolbar button.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => button.run(editor.chain().focus()).run()}
        >
          {button.label}
        </button>
      ))}
    </div>
  );
}
