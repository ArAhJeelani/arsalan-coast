import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type { P3 } from './model.ts';

const VERSION = '1.5.0';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

/** Frames go from the camera to the model in this tab. Nothing is recorded, stored or uploaded. */
export async function startCamera(video: HTMLVideoElement, signal: AbortSignal, onHand: (p: P3[] | null) => void) {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
  let tracker: HandLandmarker | null = null, raf = 0;
  const stop = () => {
    cancelAnimationFrame(raf);
    for (const t of stream.getTracks()) t.stop();
    video.srcObject = null;
    tracker?.close();
    tracker = null;
  };
  signal.addEventListener('abort', stop, { once: true });
  if (signal.aborted) { stop(); return; }
  try {
    video.srcObject = stream;
    await video.play();
    const files = await FilesetResolver.forVisionTasks(`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`);
    const made = await HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 1 });
    if (signal.aborted) { made.close(); return; }
    tracker = made;
  } catch (e) { stop(); throw e; }
  let last = -1;
  const loop = () => {
    if (!tracker) return;
    if (video.currentTime !== last) {
      last = video.currentTime;
      const found = tracker.detectForVideo(video, performance.now()).landmarks[0];
      if (found) {
        // Image space to hand space: wrist at the origin, y up, mirrored like a mirror.
        const w = found[0]!, m = found[9]!, r = video.videoWidth / video.videoHeight;
        const palm = Math.hypot((m.x - w.x) * r, m.y - w.y, (m.z - w.z) * r) || 1;
        onHand(found.map((l) => [(-(l.x - w.x) * r) / palm, -(l.y - w.y) / palm, (-(l.z - w.z) * r) / palm]));
      } else onHand(null);
    }
    raf = requestAnimationFrame(loop);
  };
  loop();
}
