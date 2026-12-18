import { useState } from 'react';
import Modal from './Modal';
import Icon from './Icon';

const THEMES = ['cream', 'light', 'dark', 'dracula', 'nord', 'synthwave', 'forest'];

// Shows the README card and the one line of Markdown to paste into a GitHub
// profile README (github.com/<you>/<you>/README.md).
export default function ReadmeCardModal({ login, onClose }) {
  const [theme, setTheme] = useState('cream');
  const [copied, setCopied] = useState(false);
  const origin = window.location.origin;
  const src = `${origin}/api/card/${encodeURIComponent(login)}.svg${theme === 'cream' ? '' : `?theme=${theme}`}`;
  const markdown = `[![${login}'s developer card](${src})](${origin}/profile/${encodeURIComponent(login)})`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Modal title="Add this card to your GitHub profile" onClose={onClose} wide>
      <div className="rounded-2xl bg-inset border border-border p-3 sm:p-5 flex justify-center">
        <img key={src} src={src} alt={`${login}'s developer card`} width="600" height="230" className="w-full max-w-[600px] h-auto" />
      </div>

      <div className="mt-4">
        <div className="text-sm font-semibold mb-2">Card colour</div>
        <div className="flex flex-wrap gap-1.5">
          {THEMES.map((t) => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              className={`chip capitalize ${t === theme ? 'chip-active' : 'hover:border-accent'}`}
              aria-pressed={t === theme}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5">
        <div className="text-sm font-semibold mb-2">Paste this into your profile README</div>
        <div className="flex gap-2 items-stretch">
          <code className="flex-1 min-w-0 text-xs bg-inset border border-border rounded-xl px-3 py-2.5 overflow-x-auto whitespace-nowrap">{markdown}</code>
          <button onClick={copy} className="btn-primary shrink-0">
            <Icon name={copied ? 'check' : 'copy'} size={16} /> {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <ol className="text-xs text-gray-400 mt-3 space-y-1 list-decimal pl-4">
          <li>
            Open the repo named exactly like your username (
            <a className="text-accent" href={`https://github.com/${login}/${login}`} target="_blank" rel="noreferrer">
              github.com/{login}/{login}
            </a>
            ). If it does not exist, create it and tick “Add a README”.
          </li>
          <li>Edit README.md, paste the line, and commit. The card updates by itself every few hours.</li>
        </ol>
      </div>
    </Modal>
  );
}
