import { useEffect, useRef, useState } from 'react';
import { getAuthConfig, getMe, logout } from '../api';
import { AUTH_EVENT, getToken, loginUrl } from '../auth';
import Icon from './Icon';

// "Sign in with GitHub" — optional. Hidden when the server has no OAuth app set up.
export default function AuthButton({ onViewer }) {
  const [enabled, setEnabled] = useState(false);
  const [viewer, setViewer] = useState(null);
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    getAuthConfig()
      .then((c) => setEnabled(Boolean(c.enabled)))
      .catch(() => setEnabled(false));
  }, []);

  useEffect(() => {
    function refresh() {
      if (!getToken()) {
        setViewer(null);
        return;
      }
      getMe()
        .then(setViewer)
        .catch(() => setViewer(null));
    }
    refresh();
    window.addEventListener(AUTH_EVENT, refresh);
    return () => window.removeEventListener(AUTH_EVENT, refresh);
  }, []);

  useEffect(() => {
    onViewer?.(viewer);
  }, [viewer, onViewer]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => rootRef.current && !rootRef.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  if (!enabled && !viewer) return null;

  if (!viewer) {
    return (
      <a href={loginUrl()} className="btn-ghost" title="Sign in to see your full contribution history and get a higher GitHub limit">
        <Icon name="login" size={16} /> <span>Sign in with GitHub</span>
      </a>
    );
  }

  return (
    <div className="relative" ref={rootRef}>
      <button onClick={() => setOpen((v) => !v)} className="btn-ghost pl-1.5" aria-haspopup="menu" aria-expanded={open}>
        <img src={viewer.avatarUrl} alt="" className="w-6 h-6 rounded-full" />
        <span className="hidden sm:inline">{viewer.login}</span>
        <Icon name="chevronDown" size={14} className="text-gray-500" />
      </button>
      {open && (
        <div className="popover right-0 w-64 py-1.5" role="menu">
          <p className="px-4 py-2 text-xs text-gray-500">
            Signed in. Your own report now includes private contribution counts, and lookups use your GitHub limit.
          </p>
          <a href={`/profile/${viewer.login}`} className="menu-item" role="menuitem">
            <Icon name="user" size={16} /> My report
          </a>
          <button
            onClick={async () => {
              setOpen(false);
              await logout();
            }}
            className="menu-item"
            role="menuitem"
          >
            <Icon name="logout" size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
