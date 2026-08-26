import { useMemo } from 'react';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import {
  Autoformat,
  AutoImage,
  AutoLink,
  Base64UploadAdapter,
  Bold,
  ClassicEditor,
  Essentials,
  FontBackgroundColor,
  FontColor,
  GeneralHtmlSupport,
  Heading,
  Image,
  ImageInsert,
  ImageResize,
  ImageStyle,
  ImageToolbar,
  Italic,
  Link,
  List,
  Paragraph,
  PasteFromOffice,
  RemoveFormat,
  Strikethrough,
  Underline,
} from 'ckeditor5';
import 'ckeditor5/ckeditor5.css';

const PLUGINS = [
  Autoformat,
  AutoImage,
  AutoLink,
  // Inserted/pasted images are inlined as data URLs, so no upload endpoint is needed.
  Base64UploadAdapter,
  Bold,
  Essentials,
  FontBackgroundColor,
  FontColor,
  GeneralHtmlSupport,
  Heading,
  Image,
  ImageInsert,
  ImageResize,
  ImageStyle,
  ImageToolbar,
  Italic,
  Link,
  List,
  Paragraph,
  PasteFromOffice,
  RemoveFormat,
  Strikethrough,
  Underline,
];

const TOOLBAR = [
  'undo',
  'redo',
  '|',
  'heading',
  '|',
  'bold',
  'italic',
  'underline',
  'strikethrough',
  '|',
  'fontColor',
  'fontBackgroundColor',
  '|',
  'bulletedList',
  'numberedList',
  '|',
  'link',
  'insertImage',
  '|',
  'removeFormat',
];

export default function RichTextEditor({ value, onChange, placeholder = 'Write email body content…', height = 200 }) {
  const config = useMemo(
    () => ({
      // Self-hosted open-source (GPL) distribution — see CKEditor 5 licensing.
      licenseKey: 'GPL',
      plugins: PLUGINS,
      toolbar: TOOLBAR,
      placeholder,
      heading: {
        options: [
          { model: 'paragraph', title: 'Normal', class: 'ck-heading_paragraph' },
          { model: 'heading1', view: 'h1', title: 'Heading 1', class: 'ck-heading_heading1' },
          { model: 'heading2', view: 'h2', title: 'Heading 2', class: 'ck-heading_heading2' },
          { model: 'heading3', view: 'h3', title: 'Heading 3', class: 'ck-heading_heading3' },
        ],
      },
      image: {
        toolbar: ['imageTextAlternative', '|', 'imageStyle:inline', 'imageStyle:wrapText', 'imageStyle:breakText'],
      },
      link: {
        defaultProtocol: 'https://',
        addTargetToExternalLinks: true,
      },
      // Keeps inline styles/classes that already exist in stored bodies (authored in the
      // previous editor) instead of stripping them on load.
      htmlSupport: {
        allow: [
          {
            name: /^(p|div|span|h[1-6]|strong|b|em|i|u|s|strike|a|img|ul|ol|li|blockquote|br|hr)$/,
            styles: true,
            classes: true,
            attributes: ['dir', 'data-list'],
          },
        ],
      },
    }),
    [placeholder],
  );

  return (
    <div className="wrm-rich-editor" style={{ '--wrm-rich-editor-min-height': `${height}px` }}>
      <CKEditor
        editor={ClassicEditor}
        config={config}
        data={value || ''}
        onChange={(_event, editor) => onChange(editor.getData())}
      />
    </div>
  );
}
