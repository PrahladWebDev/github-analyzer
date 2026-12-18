import { useState } from 'react';
import Icon from './Icon';

// html2canvas ships its own lightweight CSS color parser, which doesn't
// reliably understand the `rgb(var(--x) / <alpha>)` syntax Tailwind uses for
// our theme colors — it can silently fall back to a duller default fill,
// which is why exports were coming out dim. We sidestep that by copying each
// element's browser-resolved (already plain rgb/rgba) computed color values
// onto the clone before html2canvas ever has to parse anything itself.
export function flattenComputedColors(sourceRoot, cloneRoot) {
  const props = ['color', 'backgroundColor', 'borderColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor'];
  const sourceEls = [sourceRoot, ...sourceRoot.querySelectorAll('*')];
  const cloneEls = [cloneRoot, ...cloneRoot.querySelectorAll('*')];

  sourceEls.forEach((sourceEl, i) => {
    const cloneEl = cloneEls[i];
    if (!cloneEl || !cloneEl.style) return;
    const computed = window.getComputedStyle(sourceEl);
    props.forEach((prop) => {
      const value = computed.getPropertyValue(prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`));
      if (value) cloneEl.style[prop] = value;
    });
  });
}

// Renders an element to a PNG and downloads it. Shared by the report export
// and the "Wrapped" story's "Save this slide".
export async function exportElementAsImage(element, filename) {
  const { default: html2canvas } = await import('html2canvas');
  const resolvedBackground = window.getComputedStyle(document.body).backgroundColor;
  const canvas = await html2canvas(element, {
    backgroundColor: resolvedBackground,
    // Never drop below 2x — capping this at the screen's own (often 1x)
    // devicePixelRatio was the main cause of blurry exports on standard
    // (non-retina) displays. Cap the top end so file size stays sane on
    // very high-DPI phones.
    scale: Math.min(3, Math.max(2, window.devicePixelRatio || 1)),
    useCORS: true,
    logging: false,
    onclone: (clonedDoc, clonedEl) => {
      flattenComputedColors(element, clonedEl);
    }
  });
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not create image');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename || 'github-personality-report'}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function ExportImageButton({ targetRef, filename }) {
  const [status, setStatus] = useState('idle'); // idle | working | done | error

  async function handleExport() {
    if (!targetRef?.current) return;
    setStatus('working');
    try {
      await exportElementAsImage(targetRef.current, filename);
      setStatus('done');
      setTimeout(() => setStatus('idle'), 2000);
    } catch (err) {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 2000);
    }
  }

  return (
    <button onClick={handleExport} disabled={status === 'working'} className="menu-item disabled:opacity-50" role="menuitem">
      <Icon name="image" size={16} />
      {status === 'working' && 'Exporting…'}
      {status === 'done' && 'Saved'}
      {status === 'error' && 'Export failed — try again'}
      {status === 'idle' && 'Download as image'}
    </button>
  );
}
