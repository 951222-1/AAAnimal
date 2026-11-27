import test from 'node:test';
import assert from 'node:assert/strict';
import { drawPoseSkeleton, mapLandmarkToFit } from '../src/skeleton.js';

const fakeContext = () => ({ clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, arc() {}, fill() {} });

test('landmarks map to the same center when video and viewport have matching aspect ratios', () => {
  assert.deepEqual(
    mapLandmarkToFit({ x: .25, y: .75 }, 1600, 900, 1600, 900),
    { x: 400, y: 675 },
  );
});

test('contain mapping keeps the full body visible in a portrait viewport', () => {
  const center = mapLandmarkToFit({ x: .5, y: .5 }, 900, 900, 1600, 900);
  const top = mapLandmarkToFit({ x: .5, y: 0 }, 900, 900, 1600, 900);
  assert.deepEqual(center, { x: 450, y: 450 });
  assert.equal(top.y, 196.875);
});

test('skeleton renderer skips low-visibility landmark connections', () => {
  const landmarks = Array.from({ length: 33 }, (_, i) => ({ x: i / 40, y: i / 40, visibility: 1 }));
  const allVisible = drawPoseSkeleton(fakeContext(), landmarks, 640, 480, 640, 480);
  landmarks[15].visibility = .1;
  const withOcclusion = drawPoseSkeleton(fakeContext(), landmarks, 640, 480, 640, 480);
  assert.ok(allVisible > 0);
  assert.ok(withOcclusion < allVisible);
});

test('skeleton renderer safely clears and returns zero when landmarks are missing', () => {
  assert.equal(drawPoseSkeleton(fakeContext(), [], 640, 480, 640, 480), 0);
});
