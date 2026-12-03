// Extracts the first base64 PNG from a REA tool-result text dump into a file.
const fs = require('fs');

const [, , src, out] = process.argv;
const text = fs.readFileSync(src, 'utf8');
const m = text.match(/"data_base64":"([A-Za-z0-9+/=]+)"/);
if (!m) {
  console.error('no data_base64 found');
  process.exit(1);
}
const buf = Buffer.from(m[1], 'base64');
fs.writeFileSync(out, buf);
console.log('wrote', out, buf.length, 'bytes');
