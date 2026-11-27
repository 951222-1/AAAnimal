export function countdownSequence(seconds = 3) {
  return Array.from({ length: seconds }, (_, index) => seconds - index);
}

export function fullscreenButtonLabel(isFullscreen) {
  return isFullscreen ? '縮小畫面' : '全螢幕';
}
