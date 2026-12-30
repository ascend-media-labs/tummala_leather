import { useEffect, useRef } from 'react';
import { Bold, Italic, List, ListOrdered, RemoveFormatting, Underline } from 'lucide-react';

export default function RichTextEditor({ label = 'Detailed Description', value = '', onChange }) {
  const editorRef = useRef(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== (value || '')) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value]);

  const exec = (cmd, arg = null) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    if (editorRef.current && onChange) {
      onChange(editorRef.current.innerHTML);
    }
  };

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-xs font-medium uppercase tracking-wider text-espresso-700">
          {label}
        </label>
      )}
      <div className="overflow-hidden rounded-xl border border-beige-200 bg-white">
        <div className="flex flex-wrap items-center gap-1 border-b border-beige-200 bg-beige-50/70 px-2 py-1.5">
          <button
            type="button"
            onClick={() => exec('bold')}
            title="Bold"
            className="rounded p-1.5 text-espresso-800 hover:bg-beige-200"
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => exec('italic')}
            title="Italic"
            className="rounded p-1.5 text-espresso-800 hover:bg-beige-200"
          >
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => exec('underline')}
            title="Underline"
            className="rounded p-1.5 text-espresso-800 hover:bg-beige-200"
          >
            <Underline className="h-3.5 w-3.5" />
          </button>
          <span className="mx-1 h-4 w-px bg-beige-300" />
          <button
            type="button"
            onClick={() => exec('formatBlock', '<h3>')}
            className="rounded px-2 py-1 text-xs font-semibold text-espresso-800 hover:bg-beige-200"
          >
            H3
          </button>
          <button
            type="button"
            onClick={() => exec('formatBlock', '<p>')}
            className="rounded px-2 py-1 text-xs font-medium text-espresso-800 hover:bg-beige-200"
          >
            P
          </button>
          <span className="mx-1 h-4 w-px bg-beige-300" />
          <button
            type="button"
            onClick={() => exec('insertUnorderedList')}
            title="Bullet List"
            className="rounded p-1.5 text-espresso-800 hover:bg-beige-200"
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => exec('insertOrderedList')}
            title="Numbered List"
            className="rounded p-1.5 text-espresso-800 hover:bg-beige-200"
          >
            <ListOrdered className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => exec('removeFormat')}
            title="Clear Formatting"
            className="rounded p-1.5 text-espresso-800 hover:bg-beige-200"
          >
            <RemoveFormatting className="h-3.5 w-3.5" />
          </button>
        </div>
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={(e) => onChange?.(e.currentTarget.innerHTML)}
          className="min-h-[120px] px-3 py-2.5 text-sm text-espresso-900 focus:outline-none [&_h3]:mb-1 [&_h3]:text-base [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
        />
      </div>
    </div>
  );
}
