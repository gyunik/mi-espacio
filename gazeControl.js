/**
 * gazeControl.js — Control opcional por cámara local (100% privado en el navegador):
 * 1) Modo Mirada: responde SÍ / NO (o 2 opciones) mirando a izquierda o derecha.
 * 2) Barrido Automático + Gesto Facial: confirma la tarjeta resaltada abriendo la boca,
 *    parpadeando sostenido o levantando las cejas (MediaPipe FaceLandmarker + blendshapes).
 */

const MEDIAPIPE_BUNDLE_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
const MEDIAPIPE_WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const FACE_LANDMARKER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

let landmarkerPromise = null;
let landmarkerDelegate = 'GPU';

async function getFaceLandmarker({ forceCpu = false } = {}) {
  if (forceCpu && landmarkerDelegate !== 'CPU') {
    if (landmarkerPromise) {
      try {
        const old = await landmarkerPromise;
        old?.close?.();
      } catch {
        // ignore
      }
    }
    landmarkerPromise = null;
  }

  if (landmarkerPromise) return landmarkerPromise;

  landmarkerPromise = (async () => {
    const vision = await import(MEDIAPIPE_BUNDLE_URL);
    const { FaceLandmarker, FilesetResolver } = vision;
    const filesetResolver = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);

    const baseOpts = {
      runningMode: 'VIDEO',
      numFaces: 1,
      outputFaceBlendshapes: true
    };

    if (!forceCpu) {
      try {
        landmarkerDelegate = 'GPU';
        return await FaceLandmarker.createFromOptions(filesetResolver, {
          ...baseOpts,
          baseOptions: {
            modelAssetPath: FACE_LANDMARKER_MODEL_URL,
            delegate: 'GPU'
          }
        });
      } catch {
        // Fallback automático a CPU
      }
    }

    landmarkerDelegate = 'CPU';
    return await FaceLandmarker.createFromOptions(filesetResolver, {
      ...baseOpts,
      baseOptions: {
        modelAssetPath: FACE_LANDMARKER_MODEL_URL,
        delegate: 'CPU'
      }
    });
  })().catch((err) => {
    landmarkerPromise = null;
    throw err;
  });

  return landmarkerPromise;
}

/**
 * Ciclo compartido de cámara frontal + FaceLandmarker (~20 fps) con apagado seguro de tracks,
 * fallback automático GPU -> CPU y manejo de errores sin congelar la UI.
 */
function startFaceVideoLoop({ videoEl, onStatus, onReady, onFrame, onCleanup, onError }) {
  let stopped = false;
  let stream = null;
  let rafId = null;
  let lastVideoTime = -1;
  let lastLoopTs = 0;
  let lastDetectArgTs = 0;
  let lastTickTs = 0;
  let detectErrorCount = 0;
  let switchingDelegate = false;

  const stop = () => {
    if (stopped) return;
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
    onCleanup?.();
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

      onStatus?.('Cargando detector facial...');
      let landmarker = await getFaceLandmarker();
      if (stopped) {
        stop();
        return;
      }

      onReady?.();
      lastTickTs = performance.now();

      const loop = (now) => {
        if (stopped) return;
        rafId = requestAnimationFrame(loop);

        if (switchingDelegate) return;
        if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth <= 0 || videoEl.videoHeight <= 0) {
          return;
        }
        if (now - lastLoopTs < 50) return; // ~20 fps para cuidar batería
        lastLoopTs = now;

        const dt = Math.min(140, Math.max(16, now - lastTickTs));
        lastTickTs = now;

        if (videoEl.currentTime === lastVideoTime) return;
        lastVideoTime = videoEl.currentTime;

        const detectTs = Math.max(lastDetectArgTs + 1, Math.round(now));
        lastDetectArgTs = detectTs;

        let result;
        try {
          result = landmarker.detectForVideo(videoEl, detectTs);
          detectErrorCount = 0;
        } catch (err) {
          detectErrorCount += 1;
          if (landmarkerDelegate !== 'CPU' && !switchingDelegate) {
            switchingDelegate = true;
            onStatus?.('Ajustando detector facial (CPU)...');
            getFaceLandmarker({ forceCpu: true })
              .then((cpuLandmarker) => {
                if (!stopped) landmarker = cpuLandmarker;
              })
              .catch((cpuErr) => {
                if (!stopped) {
                  stop();
                  onError?.(cpuErr?.message || 'Error al analizar la cámara.');
                }
              })
              .finally(() => {
                switchingDelegate = false;
              });
          } else if (detectErrorCount >= 12) {
            stop();
            onError?.(err?.message || 'Error en el detector facial de este navegador.');
          }
          return;
        }

        onFrame?.(result, dt, now, stop);
      };

      rafId = requestAnimationFrame(loop);
    } catch (err) {
      if (stopped) return;
      const msg =
        err?.name === 'NotAllowedError'
          ? 'Permiso de cámara denegado (podés usar toque en pantalla o Espacio).'
          : err?.name === 'NotReadableError'
            ? 'Cámara ocupada por otra app o perfil. Cerrala y tocá Reanudar.'
            : err?.message || 'No se pudo iniciar la cámara.';
      stop();
      onError?.(msg);
    }
  })();

  return { stop };
}

/**
 * Calcula una señal horizontal normalizada en coordenadas de pantalla espejo:
 * negativo (< 0) = mirando hacia la izquierda de la pantalla (SÍ / Opción A)
 * positivo (> 0) = mirando hacia la derecha de la pantalla (NO / Opción B)
 */
function computeScreenGazeSignal(landmarks) {
  if (!landmarks || landmarks.length < 474) return null;

  const mirrorX = (pt) => 1 - pt.x;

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

  const cheekMin = Math.min(mirrorX(landmarks[234]), mirrorX(landmarks[454]));
  const cheekMax = Math.max(mirrorX(landmarks[234]), mirrorX(landmarks[454]));
  const faceWidth = cheekMax - cheekMin;
  let headSignal = 0;
  if (faceWidth > 0.05) {
    const noseX = mirrorX(landmarks[1]);
    headSignal = Math.max(-0.5, Math.min(0.5, (noseX - cheekMin) / faceWidth - 0.5));
  }

  return irisSignal * 0.65 + headSignal * 0.55;
}

/**
 * Inicia el seguimiento de mirada sobre un elemento <video> para elegir A (izquierda) o B (derecha).
 */
export function createGazeController({
  videoEl,
  dwellMs = 1200,
  onStatus,
  onProgress,
  onSelect,
  onError
}) {
  let smoothed = 0;
  let hasSmoothed = false;
  const calibrationSamples = [];
  let baseline = 0;
  let calibrated = false;
  let activeSide = null;
  let dwellAccumMs = 0;
  let selected = false;

  const THRESHOLD = 0.068;

  return startFaceVideoLoop({
    videoEl,
    onStatus,
    onReady: () => onStatus?.('Calibrando centro...'),
    onCleanup: () => onProgress?.(null, 0),
    onError,
    onFrame: (result, dt, _now, stop) => {
      if (selected) return;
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
    }
  });
}

function computeLipOpenRatio(landmarks) {
  if (!landmarks || landmarks.length <= 152) return 0;
  const upperLip = landmarks[13];
  const lowerLip = landmarks[14];
  const forehead = landmarks[10];
  const chin = landmarks[152];
  if (!upperLip || !lowerLip || !forehead || !chin) return 0;
  const faceHeight = Math.hypot(chin.x - forehead.x, chin.y - forehead.y);
  if (faceHeight < 0.05) return 0;
  const mouthGap = Math.hypot(lowerLip.x - upperLip.x, lowerLip.y - upperLip.y);
  return mouthGap / faceHeight;
}

const GESTURE_CONFIG = {
  mouth: {
    label: 'Rostro OK · Abrí la boca para elegir',
    detectingLabel: '😮 Manteniendo boca abierta...',
    defaultHoldMs: 260,
    isActive: (scores, landmarks) =>
      (scores.jawOpen || 0) >= 0.25 || computeLipOpenRatio(landmarks) >= 0.068
  },
  blink: {
    label: 'Rostro OK · Cerrá los ojos ~0.5s',
    detectingLabel: '😌 Manteniendo ojos cerrados...',
    defaultHoldMs: 420,
    isActive: (scores) => ((scores.eyeBlinkLeft || 0) + (scores.eyeBlinkRight || 0)) / 2 >= 0.52
  },
  brows: {
    label: 'Rostro OK · Levantá las cejas',
    detectingLabel: '🤨 Manteniendo cejas arriba...',
    defaultHoldMs: 280,
    isActive: (scores) =>
      Math.max(
        scores.browInnerUp || 0,
        ((scores.browOuterUpLeft || 0) + (scores.browOuterUpRight || 0)) / 2
      ) >= 0.38
  }
};

/**
 * Detector continuo de gesto facial (MediaPipe blendshapes + landmarks) para confirmar
 * la tarjeta resaltada o reanudar durante el Barrido Automático.
 */
export function createGestureTriggerController({
  videoEl,
  gesture = 'mouth',
  holdMs,
  cooldownMs = 1400,
  idleLabel,
  detectingLabel,
  onStatus,
  onProgress,
  onTrigger,
  onError
}) {
  const cfg = GESTURE_CONFIG[gesture] || GESTURE_CONFIG.mouth;
  const targetHoldMs = Number(holdMs) || cfg.defaultHoldMs;
  const resolvedIdleLabel = idleLabel || cfg.label;
  const resolvedDetectingLabel = detectingLabel || cfg.detectingLabel;
  let holdAccumMs = 0;
  let waitRelease = false;
  let cooldownUntil = 0;

  return startFaceVideoLoop({
    videoEl,
    onStatus,
    onReady: () => onStatus?.(resolvedIdleLabel),
    onCleanup: () => onProgress?.(0),
    onError,
    onFrame: (result, dt, now) => {
      const landmarks = result?.faceLandmarks?.[0];
      const categories = result?.faceBlendshapes?.[0]?.categories;
      if (!landmarks && (!categories || categories.length === 0)) {
        holdAccumMs = Math.max(0, holdAccumMs - dt * 1.5);
        waitRelease = false;
        onProgress?.(0);
        onStatus?.('⚠️ No se ve el rostro frente a la cámara');
        return;
      }

      const scores = {};
      if (categories) {
        for (const c of categories) {
          scores[c.categoryName] = c.score;
        }
      }

      const active = cfg.isActive(scores, landmarks);

      if (waitRelease) {
        if (!active) {
          waitRelease = false;
        }
        onProgress?.(0);
        onStatus?.(resolvedIdleLabel);
        return;
      }

      if (now < cooldownUntil) {
        onProgress?.(0);
        return;
      }

      if (active) {
        holdAccumMs += dt;
        const pct = Math.min(100, Math.round((holdAccumMs / targetHoldMs) * 100));
        onProgress?.(pct);
        onStatus?.(resolvedDetectingLabel);

        if (holdAccumMs >= targetHoldMs) {
          holdAccumMs = 0;
          waitRelease = true;
          cooldownUntil = now + cooldownMs;
          onProgress?.(100);
          onTrigger?.();
        }
      } else {
        holdAccumMs = Math.max(0, holdAccumMs - dt * 2.4);
        const pct = Math.round((holdAccumMs / targetHoldMs) * 100);
        onProgress?.(pct);
        onStatus?.(resolvedIdleLabel);
      }
    }
  });
}
