import test from 'node:test';
import assert from 'node:assert/strict';
import { countdownSequence, fullscreenButtonLabel } from '../src/fullscreen.js';

test('game start countdown defaults to three, two, one', () => {
  assert.deepEqual(countdownSequence(), [3, 2, 1]);
});

test('fullscreen button label switches to a shrink-screen action while fullscreen', () => {
  assert.equal(fullscreenButtonLabel(false), '全螢幕');
  assert.equal(fullscreenButtonLabel(true), '縮小畫面');
});
