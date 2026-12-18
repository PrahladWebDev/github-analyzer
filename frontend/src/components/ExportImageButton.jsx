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

// Renders an element to a canvas. `scale` defaults to a sharp 2–3x.
export async function renderElementToCanvas(element, scale) {
  const { default: html2canvas } = await import('html2canvas');
  const resolvedBackground = window.getComputedStyle(document.body).backgroundColor;
  return html2canvas(element, {
    backgroundColor: resolvedBackground,
    // Never drop below 2x — capping this at the screen's own (often 1x)
    // devicePixelRatio was the main cause of blurry exports on standard
    // (non-retina) displays. Cap the top end so file size stays sane on
    // very high-DPI phones.
    scale: scale || Math.min(3, Math.max(2, window.devicePixelRatio || 1)),
    useCORS: true,
    logging: false,
    onclone: (clonedDoc, clonedEl) => {
      // The copy would replay entrance animations from their first frame
      // (text at opacity 0), so freeze everything at its final state.
      const freeze = clonedDoc.createElement('style');
      freeze.textContent = '*, *::before, *::after { animation: none !important; transition: none !important; }';
      clonedDoc.head.appendChild(freeze);
      flattenComputedColors(element, clonedEl);
    }
  });
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Renders an element to a PNG and downloads it. Shared by the report export
// and the "Wrapped" story's "Save slide".
export async function exportElementAsImage(element, filename) {
  const canvas = await renderElementToCanvas(element);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not create image');
  downloadBlob(blob, `${filename || 'github-personality-report'}.png`);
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
