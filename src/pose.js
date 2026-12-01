const MIN_VISIBILITY = 0.35;
const SEATED_ENTER_RATIO = 0.08;
const STANDING_ENTER_RATIO = 0.20;
const DEFAULT_DROPOUT_GRACE_MS = 180;

function visiblePoint(landmarks, index, threshold = MIN_VISIBILITY) {
  const point = landmarks?.[index];
  return point && (point.visibility ?? 1) >= threshold ? point : null;
}

function midpoint(landmarks, leftIndex, rightIndex) {
  const left = visiblePoint(landmarks, leftIndex);
  const right = visiblePoint(landmarks, rightIndex);
  if (!left && !right) return null;
  if (!left) return { x: right.x, y: right.y };
  if (!right) return { x: left.x, y: left.y };
  return { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 };
}

function measurePosture(landmarks) {
  const shoulders = midpoint(landmarks, 11, 12);
  const hips = midpoint(landmarks, 23, 24);
  const knees = midpoint(landmarks, 25, 26);
  if (!shoulders || !hips || !knees) return null;
  const torsoLength = Math.hypot(shoulders.x - hips.x, shoulders.y - hips.y);
  if (torsoLength < 0.08) return null;
  // Image y increases downward: positive means knees are below the hips.
  return { ratio: (knees.y - hips.y) / torsoLength };
}

function postureFromRatio(ratio, seatedThreshold = SEATED_ENTER_RATIO, standingThreshold = STANDING_ENTER_RATIO) {
  if (ratio <= seatedThreshold) return 'sitting';
  if (ratio >= standingThreshold) return 'standing';
  return 'transition';
}

export class PoseVisibilityPrompt {
  constructor(delayMs = 1500) {
    this.delayMs = delayMs;
    this.missingSince = null;
  }

  reset() {
    this.missingSince = null;
  }

  update(hasPose, timestamp = performance.now()) {
    if (hasPose) {
      this.missingSince = null;
      return false;
    }
    this.missingSince ??= timestamp;
    return timestamp - this.missingSince >= this.delayMs;
  }
}

export class PostureTracker {
  constructor({
    dropoutGraceMs = DEFAULT_DROPOUT_GRACE_MS,
    seatedEnterRatio = SEATED_ENTER_RATIO,
    standingEnterRatio = STANDING_ENTER_RATIO,
  } = {}) {
    this.dropoutGraceMs = dropoutGraceMs;
    this.seatedEnterRatio = seatedEnterRatio;
    this.standingEnterRatio = standingEnterRatio;
    this.posture = 'transition';
    this.lastValidAt = null;
  }

  reset() {
    this.posture = 'transition';
    this.lastValidAt = null;
  }

  update(landmarks, timestamp) {
    const measurement = measurePosture(landmarks);
    if (!measurement) {
      if (this.lastValidAt !== null && timestamp - this.lastValidAt <= this.dropoutGraceMs) return this.posture;
      this.posture = 'transition';
      return this.posture;
    }

    this.lastValidAt = timestamp;
    const candidate = postureFromRatio(measurement.ratio, this.seatedEnterRatio, this.standingEnterRatio);
    if (candidate !== 'transition') {
      this.posture = candidate;
    } else if (this.posture === 'transition') {
      // The game starts from a chair, so resolve the first fuzzy frame leniently.
      this.posture = 'sitting';
    }
    return this.posture;
  }
}

export function classifyLandmarks(landmarks, {
  posture,
  ankleGap = 0.07,
  handMargin = 0.02,
  minVisibility = MIN_VISIBILITY,
} = {}) {
  const currentPosture = posture ?? postureFromRatio(measurePosture(landmarks)?.ratio ?? NaN);
  if (currentPosture === 'sitting') return 0;
  if (currentPosture !== 'standing') return null;

  const leftShoulder = visiblePoint(landmarks, 11, minVisibility);
  const rightShoulder = visiblePoint(landmarks, 12, minVisibility);
  const leftWrist = visiblePoint(landmarks, 15, minVisibility);
  const rightWrist = visiblePoint(landmarks, 16, minVisibility);
  const leftAnkle = visiblePoint(landmarks, 27, minVisibility);
  const rightAnkle = visiblePoint(landmarks, 28, minVisibility);

  if (leftShoulder && rightShoulder && leftWrist && rightWrist) {
    const bothHandsUp = leftWrist.y < leftShoulder.y - handMargin
      && rightWrist.y < rightShoulder.y - handMargin;
    if (bothHandsUp) return 4;
  }

  if (leftAnkle && rightAnkle && Math.abs(leftAnkle.y - rightAnkle.y) >= ankleGap) return 1;

  if (leftShoulder && rightShoulder && leftWrist && rightWrist) {
    const bothHandsDown = leftWrist.y >= leftShoulder.y - handMargin
      && rightWrist.y >= rightShoulder.y - handMargin;
    if (bothHandsDown) return 2;
  }
  return null;
}

export class PoseStabilizer {
  constructor(holdMs = 400, dropoutGraceMs = 150) {
    this.holdMs = holdMs;
    this.dropoutGraceMs = dropoutGraceMs;
    this.candidate = null;
    this.since = 0;
    this.lastSeenAt = 0;
    this.emitted = null;
  }
  reset() { this.candidate = null; this.since = 0; this.lastSeenAt = 0; this.emitted = null; }
  update(value, timestamp) {
    if (value === null || value === undefined) {
      if (this.candidate !== null && timestamp - this.lastSeenAt <= this.dropoutGraceMs) return null;
      this.reset();
      return null;
    }
    if (value !== this.candidate) { this.candidate = value; this.since = timestamp; this.lastSeenAt = timestamp; return null; }
    this.lastSeenAt = timestamp;
    if (timestamp - this.since < this.holdMs || this.emitted === value) return null;
    this.emitted = value;
    return value;
  }
}
