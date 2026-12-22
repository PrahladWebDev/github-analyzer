const { app, BrowserWindow, Menu, protocol, net, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// The web app (../frontend) calls a relative "/api". In the browser nginx routes that to the
// backend. Here a custom app:// scheme serves the built frontend and forwards /api/* to the
// same hosted backend the mobile app uses, so the web code needs no changes.
const API_BASE = (process.env.GHANALYZER_API || 'https://ghanalyzer.prahladsingh.in').replace(/\/$/, '');
const DEV_URL = process.env.ELECTRON_DEV_URL || null;
const WEB_ROOT = path.join(__dirname, '..', 'web-dist');
const APP_ORIGIN = 'app://ghanalyzer';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.txt': 'text/plain',
};

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
]);

async function serveStatic(pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { return new Response('Bad request', { status: 400 }); }
  let file = path.normalize(path.join(WEB_ROOT, rel));
  if (!file.startsWith(WEB_ROOT)) return new Response('Forbidden', { status: 403 });

  try {
    if ((await fs.promises.stat(file)).isDirectory()) file = path.join(file, 'index.html');
  } catch { /* fall through */ }

  try {
    const body = await fs.promises.readFile(file);
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    return new Response(body, { headers: { 'Content-Type': type } });
  } catch {
    // Unknown route without a file extension -> single-page-app fallback.
    if (path.extname(rel)) return new Response('Not found', { status: 404 });
    const body = await fs.promises.readFile(path.join(WEB_ROOT, 'index.html'));
    return new Response(body, { headers: { 'Content-Type': MIME['.html'] } });
  }
}

function proxyApi(request, url) {
  const headers = new Headers(request.headers);
  headers.delete('origin');
  headers.delete('referer');
  const hasBody = !['GET', 'HEAD'].includes(request.method);
  return net.fetch(API_BASE + url.pathname + url.search, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    ...(hasBody ? { duplex: 'half' } : {}),
  }).catch(() => new Response(
    JSON.stringify({ error: 'Could not reach the analysis server. Check your internet connection.' }),
    { status: 503, headers: { 'Content-Type': 'application/json' } },
  ));
}

// "Sign in with GitHub". The website sends the visitor to GitHub and GitHub sends them back to the
// website with the token in the URL fragment (#gh_token=...). Inside the app that would leave the
// app, so sign-in runs in its own small window instead. When GitHub sends the window back with the
// token, the window closes and the main window opens the same page with that fragment, where the
// web code (frontend/src/auth.js) saves it exactly as it does in the browser.
function openGitHubSignIn(mainWin, loginPath) {
  const auth = new BrowserWindow({
    width: 520, height: 720, parent: mainWin, modal: true, autoHideMenuBar: true,
    title: 'Sign in with GitHub', backgroundColor: '#ffffff',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, partition: 'ghanalyzer-signin' },
  });
  let done = false;
  const finish = (url) => {
    if (done) return true;
    let parsed;
    try { parsed = new URL(url); } catch { return false; }
    const hash = new URLSearchParams(parsed.hash.replace(/^#/, ''));
    if (!hash.has('gh_token') && !hash.has('auth_error')) return false;
    done = true;
    const back = parsed.pathname.startsWith('/') && !parsed.pathname.startsWith('/api/') ? parsed.pathname : '/';
    mainWin.loadURL(`${DEV_URL || APP_ORIGIN}${back}${parsed.hash}`);
    if (!auth.isDestroyed()) auth.close();
    return true;
  };
  // Catch the last redirect before the website itself would load.
  auth.webContents.on('will-redirect', (event, url) => { if (finish(url)) event.preventDefault(); });
  auth.webContents.on('will-navigate', (event, url) => { if (finish(url)) event.preventDefault(); });
  auth.webContents.on('did-navigate', (_e, url) => finish(url));
  auth.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  auth.loadURL(API_BASE + loginPath);
}

function isInternal(url) {
  return url.startsWith(APP_ORIGIN) || (DEV_URL && url.startsWith(DEV_URL));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 900, minHeight: 600,
    title: 'GitHub Analyzer',
    backgroundColor: '#F5EFE3',
    autoHideMenuBar: true,
    show: false,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.once('ready-to-show', () => win.show());

  // External links (repo URLs, etc.) open in the default browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    const signIn = isInternal(url) && new URL(url).pathname === '/api/auth/github/login';
    if (signIn) {
      event.preventDefault();
      const u = new URL(url);
      openGitHubSignIn(win, u.pathname + u.search);
      return;
    }
    if (!isInternal(url)) {
      event.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
    }
  });

  win.loadURL(DEV_URL || `${APP_ORIGIN}/index.html`);
}

function buildMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'View', submenu: [
      { role: 'reload' }, { type: 'separator' },
      { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' },
      { role: 'togglefullscreen' },
      ...(app.isPackaged ? [] : [{ type: 'separator' }, { role: 'toggleDevTools' }]),
    ] },
    { label: 'Window', submenu: [{ role: 'minimize' }, { role: 'close' }] },
  ]));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });

  app.whenReady().then(() => {
    app.setAppUserModelId('com.githubanalyzer.desktop');
    protocol.handle('app', (request) => {
      const url = new URL(request.url);
      return url.pathname.startsWith('/api/') ? proxyApi(request, url) : serveStatic(url.pathname);
    });
    buildMenu();
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });

  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
