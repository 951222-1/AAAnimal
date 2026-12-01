import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../mobile.html', import.meta.url), 'utf8');

test('dedicated mobile page enables responsive viewport and shares the game entrypoint', () => {
  assert.match(page, /<meta name="viewport" content="width=device-width, initial-scale=1(?:\.0)?"/);
  assert.match(page, /<body[^>]*data-layout="mobile"/);
  assert.match(page, /src="\/src\/main\.js"/);
});
