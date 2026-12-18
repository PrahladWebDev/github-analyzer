const { AsyncLocalStorage } = require('async_hooks');

// Carries the signed-in visitor's GitHub token (if any) through one request,
// so githubService can use it without every function taking a token argument.
const storage = new AsyncLocalStorage();

function runWithContext(ctx, fn) {
  return storage.run(ctx, fn);
}

function currentToken() {
  return storage.getStore()?.token || null;
}

function currentViewer() {
  return storage.getStore()?.viewer || null;
}

module.exports = { runWithContext, currentToken, currentViewer };
