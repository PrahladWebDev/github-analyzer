// Builds ../frontend and copies its dist/ into desktop/web-dist (cross-platform, works on Windows).
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const frontend = path.resolve(__dirname, '..', '..', 'frontend');
const target = path.resolve(__dirname, '..', 'web-dist');
const run = (cmd) => execSync(cmd, { cwd: frontend, stdio: 'inherit', shell: true });

if (!fs.existsSync(path.join(frontend, 'node_modules'))) run('npm install');
run('npm run build');

fs.rmSync(target, { recursive: true, force: true });
fs.cpSync(path.join(frontend, 'dist'), target, { recursive: true });
console.log(`Frontend copied to ${target}`);
