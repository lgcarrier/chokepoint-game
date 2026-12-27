import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('The English weapon appendix and CSV match the current combat rules', () => {
  const tool = fileURLToPath(new URL('../tools/weapon-reference.mjs', import.meta.url));
  execFileSync(process.execPath, [tool, '--check']);
});
