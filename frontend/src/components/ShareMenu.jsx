import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import ShareSummary from './ShareSummary';
import ExportImageButton from './ExportImageButton';
import ExportPDFButton from './ExportPDFButton';

// One "Share" button instead of five: links, text, Markdown, image and PDF.
export default function ShareMenu({ data, summary, reportRef }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={rootRef}>
      <button onClick={() => setOpen((v) => !v)} className="btn-ghost" aria-haspopup="menu" aria-expanded={open}>
        <Icon name="share" size={16} /> Share
        <Icon name="chevronDown" size={14} className="text-gray-500" />
      </button>
      {open && (
        <div className="popover right-0 w-64 py-1.5" role="menu">
          <ShareSummary data={data} />
          <div className="border-t border-border my-1.5" />
          <ExportImageButton targetRef={reportRef} filename={`${data.profile.login}-github-personality`} />
          <ExportPDFButton data={data} summary={summary} />
        </div>
      )}
    </div>
  );
}
