import fs from 'node:fs';
const raw = fs.readFileSync('D:/toan1/lint-errors-before.json', 'utf8').replace(/^\uFEFF/, '');
const data = JSON.parse(raw);
for (const f of data) {
  if (!f.messages.length) continue;
  console.log('\n### ' + f.filePath.replace('D:/toan1/', ''));
  for (const m of f.messages) {
    console.log(`  ${m.line}:${m.column}  ${m.ruleId}  ${m.message}`);
  }
}
