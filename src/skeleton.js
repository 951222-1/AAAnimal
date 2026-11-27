export const POSE_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 7], [0, 4], [4, 5], [5, 6], [6, 8], [9, 10],
  [11, 12], [11, 13], [13, 15], [15, 17], [15, 19], [15, 21], [17, 19],
  [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20],
  [11, 23], [12, 24], [23, 24], [23, 25], [24, 26], [25, 27], [26, 28],
  [27, 29], [28, 30], [29, 31], [30, 32], [27, 31], [28, 32],
];

export function mapLandmarkToFit(point, width, height, sourceWidth, sourceHeight) {
  if (!point || width <= 0 || height <= 0 || sourceWidth <= 0 || sourceHeight <= 0) return null;
  const scale = Math.min(width / sourceWidth, height / sourceHeight);
  const scaledWidth = sourceWidth * scale;
  const scaledHeight = sourceHeight * scale;
  const offsetX = (width - scaledWidth) / 2;
  const offsetY = (height - scaledHeight) / 2;
  return { x: offsetX + point.x * scaledWidth, y: offsetY + point.y * scaledHeight };
}

export function drawPoseSkeleton(ctx, landmarks, width, height, sourceWidth, sourceHeight, visibilityThreshold = 0.35) {
  ctx.clearRect(0, 0, width, height);
  if (!Array.isArray(landmarks) || !landmarks.length || width <= 0 || height <= 0) return 0;

  let drawn = 0;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(13, 225, 196, 0.96)';
  for (const [fromIndex, toIndex] of POSE_CONNECTIONS) {
    const from = landmarks[fromIndex];
    const to = landmarks[toIndex];
    if (!from || !to || (from.visibility ?? 1) < visibilityThreshold || (to.visibility ?? 1) < visibilityThreshold) continue;
    const a = mapLandmarkToFit(from, width, height, sourceWidth, sourceHeight);
    const b = mapLandmarkToFit(to, width, height, sourceWidth, sourceHeight);
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    drawn++;
  }

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#087f78';
  ctx.lineWidth = 2;
  for (const point of landmarks) {
    if (!point || (point.visibility ?? 1) < visibilityThreshold) continue;
    const mapped = mapLandmarkToFit(point, width, height, sourceWidth, sourceHeight);
    if (!mapped) continue;
    ctx.beginPath();
    ctx.arc(mapped.x, mapped.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  return drawn;
}
