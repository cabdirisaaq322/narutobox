const fs = require('fs');
const layout = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const keep = ['tag', 'cls', 'rect', 'display', 'pos', 'bg', 'radius', 'pad', 'gap', 'cols', 'color', 'fs', 'fw', 'lh', 'tt', 'border', 'text', 'bgImage', 'html'];
const keys = process.argv.slice(3);
for (const key of keys) {
  const val = layout[key];
  console.log('\n=== ' + key + ' ===');
  if (val == null) { console.log('null'); continue; }
  const arr = Array.isArray(val) ? val : [val];
  for (const item of arr) {
    const o = {};
    for (const k of keep) if (item && item[k] !== undefined && item[k] !== null && item[k] !== '') o[k] = item[k];
    console.log(JSON.stringify(o));
  }
}
