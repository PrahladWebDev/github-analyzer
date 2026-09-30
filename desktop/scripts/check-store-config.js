// Stops `npm run dist:store` early if the Partner Center values were never filled in.
const { build } = require('../package.json');
const bad = Object.entries(build.appx).filter(([, v]) => typeof v === 'string' && v.includes('REPLACE_WITH'));
if (bad.length) {
  console.error('\nMicrosoft Store identity is not set. Edit desktop/package.json > build.appx and replace:');
  bad.forEach(([k, v]) => console.error(`  ${k}: ${v}`));
  console.error('\nCopy them from Partner Center > your app > Product identity.\n');
  process.exit(1);
}
