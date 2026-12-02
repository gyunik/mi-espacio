/**
 * gazeControl.js — Control opcional por mirada / giro leve de cabeza para preguntas de 2 opciones (SÍ / NO).
 *
 * Corre 100% local en el navegador usando MediaPipe Face Landmarker (@mediapipe/tasks-vision).
 * No graba ni envía video a ningún servidor. Solo se carga y enciende la cámara si el usuario lo activa.
 */

const MEDIAPIPE_BUNDLE_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
const MEDIAPIPE_WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const FACE_LANDMARKER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

let landmarkerPromise = null;

async function getFaceLandmarker() {
  if (landmarkerPromise) return landmarkerPromise;

  landmarkerPromise = (async () => {
    const vision = await import(MEDIAPIPE_BUNDLE_URL);
    const { FaceLandmarker, FilesetResolver } = vision;
    const filesetResolver = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);

    try {
      return await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath: FACE_LANDMARKER_MODEL_URL,
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numFaces: 1
      });
    } catch {
      return await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath: FACE_LANDMARKER_MODEL_URL,
          delegate: 'CPU'
        },
        runningMode: 'VIDEO',
        numFaces: 1
      });
    }
  })().catch((err) => {
    landmarkerPromise = null;
    throw err;
  });

  return landmarkerPromise;
}

/**
 * Calcula una señal horizontal normalizada en coordenadas de pantalla espejo:
 * negativo (< 0) = mirando hacia la izquierda de la pantalla (SÍ / Opción A)
 * positivo (> 0) = mirando hacia la derecha de la pantalla (NO / Opción B)
 */
function computeScreenGazeSignal(landmarks) {
  if (!landmarks || landmarks.length < 474) return null;

  const mirrorX = (pt) => 1 - pt.x;

  // 1) Desplazamiento del iris dentro de cada ojo (landmarks 468 y 473)
  const eyeRatio = (c1Idx, c2Idx, irisIdx) => {
    const minX = Math.min(mirrorX(landmarks[c1Idx]), mirrorX(landmarks[c2Idx]));
    const maxX = Math.max(mirrorX(landmarks[c1Idx]), mirrorX(landmarks[c2Idx]));
    const width = maxX - minX;
    if (width < 0.008) return 0;
    const irisX = mirrorX(landmarks[irisIdx]);
    return Math.max(-0.5, Math.min(0.5, (irisX - minX) / width - 0.5));
  };

  const leftIris = eyeRatio(33, 133, 468);
  const rightIris = eyeRatio(362, 263, 473);
  const irisSignal = (leftIris + rightIris) / 2;

  // 2) Giro horizontal leve del rostro (punta de la nariz respecto a los pómulos)
  const cheekMin = Math.min(mirrorX(landmarks[234]), mirrorX(landmarks[454]));
  const cheekMax = Math.max(mirrorX(landmarks[234]), mirrorX(landmarks[454]));
  const faceWidth = cheekMax - cheekMin;
  let headSignal = 0;
  if (faceWidth > 0.05) {
    const noseX = mirrorX(landmarks[1]);
    headSignal = Math.max(-0.5, Math.min(0.5, (noseX - cheekMin) / faceWidth - 0.5));
  }

  // Combinación ponderada: muy sensible a mirada + giro natural suave sin falsos disparos
  return irisSignal * 0.65 + headSignal * 0.55;
}

/**
 * Inicia el seguimiento de mirada sobre un elemento <video>.
 * Devuelve un objeto controlador con `.stop()`.
 */
export function createGazeController({
  videoEl,
  dwellMs = 1200,
  onStatus,
  onProgress,
  onSelect,
  onError
}) {
  let stopped = false;
  let stream = null;
  let rafId = null;
  let lastVideoTime = -1;
  let lastDetectTs = 0;

  let smoothed = 0;
  let hasSmoothed = false;
  let calibrationSamples = [];
  let baseline = 0;
  let calibrated = false;

  let activeSide = null;
  let dwellAccumMs = 0;
  let lastTickTs = 0;
  let selected = false;

  const THRESHOLD = 0.068;

  const stop = () => {
    stopped = true;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (stream) {
      stream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      stream = null;
    }
    if (videoEl) {
      videoEl.srcObject = null;
    }
    onProgress?.(null, 0);
  };

  (async () => {
    try {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        throw new Error('Tu navegador no admite acceso a la cámara frontal.');
      }

      onStatus?.('Activando cámara...');
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 320 },
          height: { ideal: 240 }
        },
        audio: false
      });

      if (stopped) {
        stop();
        return;
      }

      if (videoEl) {
        videoEl.srcObject = stream;
        await videoEl.play().catch(() => {});
      }

      onStatus?.('Cargando detector de mirada...');
      const landmarker = await getFaceLandmarker();
      if (stopped) {
        stop();
        return;
      }

      onStatus?.('Calibrando centro...');
      lastTickTs = performance.now();

      const loop = (now) => {
        if (stopped || selected) return;
        rafId = requestAnimationFrame(loop);

        if (!videoEl || videoEl.readyState < 2) return;
        if (now - lastDetectTs < 50) return; // ~20 fps para cuidar batería
        lastDetectTs = now;

        const dt = Math.min(140, Math.max(16, now - lastTickTs));
        lastTickTs = now;

        if (videoEl.currentTime === lastVideoTime) return;
        lastVideoTime = videoEl.currentTime;

        const result = landmarker.detectForVideo(videoEl, now);
        const landmarks = result?.faceLandmarks?.[0];

        if (!landmarks) {
          dwellAccumMs = Math.max(0, dwellAccumMs - dt * 1.4);
          onProgress?.(activeSide, Math.round((dwellAccumMs / dwellMs) * 100));
          onStatus?.('Ubicá el rostro frente a la cámara');
          return;
        }

        const raw = computeScreenGazeSignal(landmarks);
        if (raw === null) return;

        smoothed = hasSmoothed ? smoothed * 0.62 + raw * 0.38 : raw;
        hasSmoothed = true;

        // Auto-calibración inicial breve (~10 cuadros = ~0.5s)
        if (!calibrated) {
          calibrationSamples.push(smoothed);
          if (calibrationSamples.length >= 10) {
            const avg =
              calibrationSamples.reduce((sum, v) => sum + v, 0) / calibrationSamples.length;
            baseline = Math.max(-0.1, Math.min(0.1, avg));
            calibrated = true;
            onStatus?.('👁️ Mirá la opción que elegís');
          }
          return;
        }

        const delta = smoothed - baseline;
        let targetSide = null;
        if (delta < -THRESHOLD) {
          targetSide = 'A';
        } else if (delta > THRESHOLD) {
          targetSide = 'B';
        }

        if (targetSide) {
          if (activeSide === targetSide) {
            dwellAccumMs += dt;
          } else {
            activeSide = targetSide;
            dwellAccumMs = dt;
          }
          const pct = Math.min(100, Math.round((dwellAccumMs / dwellMs) * 100));
          onStatus?.(
            targetSide === 'A'
              ? '⬅️ Detectando mirada izquierda...'
              : '➡️ Detectando mirada derecha...'
          );
          onProgress?.(targetSide, pct);

          if (dwellAccumMs >= dwellMs) {
            selected = true;
            onProgress?.(targetSide, 100);
            stop();
            onSelect?.(targetSide);
          }
        } else {
          dwellAccumMs = Math.max(0, dwellAccumMs - dt * 1.6);
          if (dwellAccumMs === 0) activeSide = null;
          const pct = Math.round((dwellAccumMs / dwellMs) * 100);
          onProgress?.(activeSide, pct);
          onStatus?.('👁️ Mirá izquierda o derecha ~1s');
        }
      };

      rafId = requestAnimationFrame(loop);
    } catch (err) {
      if (stopped) return;
      const msg =
        err?.name === 'NotAllowedError'
          ? 'Permiso de cámara denegado (podés responder tocando la pantalla).'
          : err?.message || 'No se pudo iniciar la cámara.';
      stop();
      onError?.(msg);
    }
  })();

  return { stop };
}
