import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const cameraCss = readFileSync(new URL('../src/camera.css', import.meta.url), 'utf8');

test('fullscreen question card uses only opaque background colors', () => {
  const rules = [...cameraCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const questionRules = rules.filter(([, selectors]) =>
    selectors.split(',').some(selector => selector.trim() === '#app.camera-on .question-card'));
  const backgrounds = questionRules.flatMap(([, , declarations]) =>
    [...declarations.matchAll(/(?:background|background-color)\s*:\s*([^;]+);/g)]
      .map(([, value]) => value.trim().toLowerCase()));

  assert.ok(backgrounds.length > 0, 'fullscreen question card must define a background');
  assert.ok(backgrounds.every(value => ['#fff', '#ffffff', 'white'].includes(value)), `expected opaque white, got ${backgrounds.join(', ')}`);
});
