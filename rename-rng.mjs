import fs from 'node:fs';
const raw = fs.readFileSync('D:/toan1/lint-errors-before.json', 'utf8').replace(/^\uFEFF/, '');
const data = JSON.parse(raw);

let total = 0;
let problems = 0;
for (const f of data) {
  const rngMsgs = f.messages.filter(
    (m) =>
      m.ruleId === '@typescript-eslint/no-unused-vars' &&
      m.message.startsWith("'rng' is defined but never used"),
  );
  if (!rngMsgs.length) continue;
  const content = fs.readFileSync(f.filePath, 'utf8');
  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  const lines = content.split(/\r?\n/);
  const byLine = new Map();
  for (const m of rngMsgs) {
    if (!byLine.has(m.line)) byLine.set(m.line, []);
    byLine.get(m.line).push(m.column);
  }
  let fileChanges = 0;
  for (const [lineNo, cols] of byLine) {
    cols.sort((a, b) => b - a); // descending so earlier columns are not shifted
    for (const col of cols) {
      const idx = col - 1;
      const current = lines[lineNo - 1];
      const token = current.slice(idx, idx + 3);
      if (token !== 'rng') {
        console.log(`MISMATCH ${f.filePath}:${lineNo}:${col} expected 'rng', got '${token}'`);
        problems++;
        continue;
      }
      lines[lineNo - 1] = current.slice(0, idx) + '_rng' + current.slice(idx + 3);
      total++;
      fileChanges++;
    }
  }
  console.log(`${f.filePath.replace('D:/toan1/', '')}: ${fileChanges} rng renames`);
  fs.writeFileSync(f.filePath, lines.join(eol));
}
console.log(`\nTotal renamed: ${total}; mismatches: ${problems}`);
if (problems) process.exitCode = 1;
