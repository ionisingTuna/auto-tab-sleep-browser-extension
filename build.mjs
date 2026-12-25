import { readFile, writeFile } from 'node:fs/promises';
const files = ['policy.mjs', 'worker.js', 'form-guard.js', 'popup.js', 'options.js'];
for (const file of files) {
  const generated = await readFile(new URL(`./.build/${file}`, import.meta.url));
  const target = new URL(file, import.meta.url);
  if (process.argv.includes('--check')) {
    const committed = await readFile(target);
    if (!generated.equals(committed)) throw new Error(`${file} is out of date; run npm run build.`);
  } else await writeFile(target, generated);
}
