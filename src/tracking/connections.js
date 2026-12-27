// Canonical MediaPipe HandLandmarker.HAND_CONNECTIONS (21 landmarks per hand)
export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [5, 9], [9, 10], [10, 11], [11, 12],  // Middle
  [9, 13], [13, 14], [14, 15], [15, 16],// Ring
  [13, 17], [17, 18], [18, 19], [19, 20], // Pinky
  [0, 17],                              // Palm base
];

export const FINGERTIPS = [4, 8, 12, 16, 20];
export const KNUCKLES = [5, 9, 13, 17];
export const WRIST = 0;

// Mirror-friendly helper for mapping normalized video landmark (0..1)
// onto a canvas displaying the video with `object-fit: cover` and CSS horizontal mirror.
export function landmarkToCanvas(pt, videoW, videoH, canvasW, canvasH, mirrored = true) {
  if (!videoW || !videoH || !canvasW || !canvasH) {
    return { x: (mirrored ? 1 - pt.x : pt.x) * canvasW, y: pt.y * canvasH };
  }
  const vRatio = videoW / videoH;
  const cRatio = canvasW / canvasH;
  let drawW, drawH, offsetX, offsetY;
  if (vRatio > cRatio) {
    drawH = canvasH;
    drawW = canvasH * vRatio;
    offsetX = (canvasW - drawW) / 2;
    offsetY = 0;
  } else {
    drawW = canvasW;
    drawH = canvasW / vRatio;
    offsetX = 0;
    offsetY = (canvasH - drawH) / 2;
  }
  const nx = mirrored ? 1 - pt.x : pt.x;
  return {
    x: offsetX + nx * drawW,
    y: offsetY + pt.y * drawH,
  };
}
