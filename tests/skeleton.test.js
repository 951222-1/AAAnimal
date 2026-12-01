import test from 'node:test';
import assert from 'node:assert/strict';
import { drawPoseSkeleton, mapLandmarkToFit, sortPosesForDisplay } from '../src/skeleton.js';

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

test('mirrored camera mapping places the detected left landmark on screen-right', () => {
  assert.deepEqual(
    mapLandmarkToFit({ x: .25, y: .5 }, 1600, 900, 1600, 900, true),
    { x: 1200, y: 450 },
  );
});

test('cover mapping fills a portrait camera stage and keeps the center aligned', () => {
  const center = mapLandmarkToFit({ x: .5, y: .5 }, 390, 844, 640, 480, false, 'cover');
  const leftEdge = mapLandmarkToFit({ x: 0, y: 0 }, 390, 844, 640, 480, false, 'cover');
  assert.ok(Math.abs(center.x - 195) < 1e-6);
  assert.ok(Math.abs(center.y - 422) < 1e-6);
  assert.ok(Math.abs(leftEdge.x + 367.6666666667) < 1e-4);
});

test('mirrored camera sorts dual-player landmarks into visible screen order', () => {
  const poses = [{ center: .2, id: 'raw-left' }, { center: .8, id: 'raw-right' }];
  assert.deepEqual(sortPosesForDisplay(poses, true).map(p => p.id), ['raw-right', 'raw-left']);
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
