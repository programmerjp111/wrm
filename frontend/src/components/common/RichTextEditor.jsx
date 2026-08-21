import { useEffect, useRef } from 'react';
import Quill from 'quill';
import 'quill/dist/quill.snow.css';

const EMPTY_HTML = '<p><br></p>';

const DEFAULT_TOOLBAR = [
  ['bold', 'italic', 'underline'],
  [{ list: 'ordered' }, { list: 'bullet' }],
  ['link'],
  ['clean'],
];

function normalize(html) {
  const t = (html || '').trim();
  return t === EMPTY_HTML ? '' : t;
}

/**
 * RichTextEditor — reusable Quill wrapper
 *
 * Props:
 *   value        {string}   HTML string (controlled)
 *   onChange     {fn}       Called with HTML string on every change
 *   placeholder  {string}
 *   toolbar      {Array}    Quill toolbar config (defaults to DEFAULT_TOOLBAR)
 *   readOnly     {boolean}  Renders editor without toolbar, non-editable
 *   disabled     {boolean}  Same as readOnly
 *   className    {string}   Extra class on the wrapper div
 */
export default function RichTextEditor({
  value,
  onChange,
  placeholder = '',
  toolbar = DEFAULT_TOOLBAR,
  readOnly = false,
  disabled = false,
  className = '',
  quillRef: externalRef = null,
}) {
  const editorRef = useRef(null);
  const quillRef = useRef(null);
  const onChangeRef = useRef(onChange);

  // Keep onChange ref fresh without re-initialising Quill
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const container = editorRef.current;
    if (!container) return;

    const isReadOnly = readOnly || disabled;

    const quill = new Quill(container, {
      theme: 'snow',
      placeholder,
      readOnly: isReadOnly,
      modules: {
        toolbar: isReadOnly ? false : toolbar,
      },
    });

    quill.root.innerHTML = value || '';

    const handleChange = () => {
      onChangeRef.current?.(normalize(quill.root.innerHTML));
    };

    if (!isReadOnly) {
      quill.on('text-change', handleChange);
    }

    quillRef.current = quill;
    if (externalRef) externalRef.current = quill;

    return () => {
      quill.off('text-change', handleChange);
      quillRef.current = null;
      if (externalRef) externalRef.current = null;

      // Remove Quill-injected toolbar (critical for React StrictMode)
      container.parentElement
        ?.querySelectorAll('.ql-toolbar')
        .forEach((el) => el.remove());

      // Reset the editor node so Quill can re-init cleanly
      container.className = '';
      container.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeholder, readOnly, disabled]);
  // ↑ toolbar intentionally omitted — changing toolbar at runtime is unsupported by Quill

  // Sync external value changes when editor is not focused
  useEffect(() => {
    const quill = quillRef.current;
    if (!quill || quill.hasFocus()) return;
    const next = normalize(value);
    if (normalize(quill.root.innerHTML) !== next) {
      quill.root.innerHTML = next;
    }
  }, [value]);

  return (
    <div className={`wrm-rich-editor${className ? ` ${className}` : ''}`}>
      <div ref={editorRef} />
    </div>
  );
}
