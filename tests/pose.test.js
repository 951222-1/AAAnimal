import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyLandmarks, PoseStabilizer, PostureTracker, PoseVisibilityPrompt } from '../src/pose.js';

function makePose({ hipY = .48, kneeY = .62, leftAnkleY = .92, rightAnkleY = .92, armsUp = false } = {}) {
  const lm = Array.from({ length: 33 }, () => ({ x: .5, y: .5, visibility: 1 }));
  lm[11].y = lm[12].y = .3;
  lm[15].y = lm[16].y = armsUp ? .12 : .44;
  lm[23].y = lm[24].y = hipY;
  lm[25].y = lm[26].y = kneeY;
  lm[27].y = leftAnkleY;
  lm[28].y = rightAnkleY;
  return lm;
}

test('pose classification prioritizes seated over raised hands and feet', () => {
  assert.equal(classifyLandmarks(makePose({ hipY: .7, kneeY: .65, leftAnkleY: .9, rightAnkleY: .7, armsUp: true })), 0);
});

test('standing pose distinguishes 4, 1, and 2 represented feet', () => {
  assert.equal(classifyLandmarks(makePose({ armsUp: true })), 4);
  assert.equal(classifyLandmarks(makePose({ leftAnkleY: .75, rightAnkleY: .93 })), 1);
  assert.equal(classifyLandmarks(makePose()), 2);
});

test('missing landmarks used by the requested pose are not scored', () => {
  const lm = makePose(); lm[15].visibility = .1;
  assert.equal(classifyLandmarks(lm), null);
});

test('one raised hand is not mistaken for the two-leg pose', () => {
  const lm = makePose(); lm[15].y = .12;
  assert.equal(classifyLandmarks(lm), null);
});

test('stabilizer emits a pose only after the hold threshold and once per pose', () => {
  const tracker = new PoseStabilizer(400);
  assert.equal(tracker.update(2, 0), null);
  assert.equal(tracker.update(2, 399), null);
  assert.equal(tracker.update(2, 400), 2);
  assert.equal(tracker.update(2, 900), null);
  assert.equal(tracker.update(4, 920), null);
  assert.equal(tracker.update(4, 1320), 4);
});

test('pose stabilizer tolerates a brief visual dropout while holding a pose', () => {
  const tracker = new PoseStabilizer(400, 150);
  assert.equal(tracker.update(2, 0), null);
  assert.equal(tracker.update(null, 100), null);
  assert.equal(tracker.update(2, 399), null);
  assert.equal(tracker.update(2, 400), 2);
});

test('posture tracker keeps the seated state through a broad middle band', () => {
  const tracker = new PostureTracker();
  assert.equal(tracker.update(makePose({ hipY: .62, kneeY: .62 }), 0), 'sitting');
  assert.equal(tracker.update(makePose({ hipY: .58, kneeY: .62 }), 100), 'sitting');
  assert.equal(tracker.update(makePose({ hipY: .50, kneeY: .62 }), 200), 'standing');
});

test('first ambiguous posture defaults to seated, matching the game start position', () => {
  const tracker = new PostureTracker();
  assert.equal(tracker.update(makePose({ hipY: .58, kneeY: .62 }), 0), 'sitting');
});

test('brief landmark dropout preserves posture, then expires to transition', () => {
  const tracker = new PostureTracker();
  assert.equal(tracker.update(makePose({ hipY: .62, kneeY: .62 }), 0), 'sitting');
  const missing = makePose(); missing.forEach(point => { point.visibility = 0; });
  assert.equal(tracker.update(missing, 100), 'sitting');
  assert.equal(tracker.update(missing, 300), 'transition');
});

test('sitting score does not require wrists or ankles to be visible', () => {
  const lm = makePose({ hipY: .62, kneeY: .62 });
  for (const i of [15, 16, 27, 28]) lm[i].visibility = 0;
  assert.equal(classifyLandmarks(lm, { posture: 'sitting' }), 0);
});

test('skeleton visibility prompt waits 1.5 seconds before appearing', () => {
  const prompt = new PoseVisibilityPrompt();
  assert.equal(prompt.update(false, 0), false);
  assert.equal(prompt.update(false, 1499), false);
  assert.equal(prompt.update(false, 1500), true);
});

test('skeleton visibility prompt hides on detection and restarts its delay', () => {
  const prompt = new PoseVisibilityPrompt();
  assert.equal(prompt.update(false, 0), false);
  assert.equal(prompt.update(false, 1500), true);
  assert.equal(prompt.update(true, 1501), false);
  assert.equal(prompt.update(false, 1600), false);
  assert.equal(prompt.update(false, 3099), false);
  assert.equal(prompt.update(false, 3100), true);
});

test('skeleton visibility prompt reset clears a pending missing interval', () => {
  const prompt = new PoseVisibilityPrompt();
  assert.equal(prompt.update(false, 0), false);
  prompt.reset();
  assert.equal(prompt.update(false, 2000), false);
});
