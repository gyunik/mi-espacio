/**
 * speech.js — Módulo de Voz y Notas de Audio (Web Speech API + MediaRecorder API)
 * - TTS en español (es-AR / es-ES con fallback) para la voz del usuario.
 * - Grabación y reproducción de notas de voz para tarjetas de familiares o terapeutas.
 */

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window
  ? window.speechSynthesis
  : null;

let cachedVoices = [];
let activeUtteranceId = 0;
let activeAudioElement = null;
let activeAudioCleanup = null;

/**
 * Obtiene las voces en español ordenadas por prioridad (es-AR, es-ES, es-419, etc.).
 * @returns {SpeechSynthesisVoice[]}
 */
export function getSpanishVoices() {
  if (!synth) return [];

  const allVoices = synth.getVoices();
  if (allVoices.length > 0) {
    cachedVoices = allVoices;
  }

  const spanishVoices = cachedVoices.filter(
    (v) => v.lang && v.lang.toLowerCase().startsWith('es')
  );

  const priority = (voice) => {
    const lang = voice.lang.toLowerCase();
    const name = voice.name.toLowerCase();
    let score = 0;

    // Priorizar español rioplatense y latinoamericano antes que es-ES
    if (lang === 'es-ar') score += 100;
    else if (lang === 'es-uy') score += 90;
    else if (lang === 'es-419' || lang === 'es-la') score += 75;
    else if (lang === 'es-us' || lang === 'es-mx' || lang === 'es-cl' || lang === 'es-co') score += 65;
    else if (lang !== 'es-es') score += 50;
    else score += 10; // es-ES queda como último recurso

    if (
      name.includes('elena') ||
      name.includes('tomas') ||
      name.includes('natural') ||
      name.includes('online') ||
      name.includes('google')
    ) {
      score += 20;
    }
    if (voice.localService) score += 5;
    return score;
  };

  return spanishVoices.sort((a, b) => priority(b) - priority(a));
}

/**
 * Inicializa el detector de voces (asíncrono en Chrome/Android).
 * @param {Function} [onVoicesReady]
 */
export function initSpeech(onVoicesReady) {
  if (!synth) return;

  const notify = () => {
    const voices = getSpanishVoices();
    if (typeof onVoicesReady === 'function') {
      onVoicesReady(voices);
    }
  };

  notify();
  if ('onvoiceschanged' in synth) {
    synth.onvoiceschanged = notify;
  }
}

/**
 * Detiene cualquier locución TTS o nota de voz en reproducción.
 */
export function stopAllAudio() {
  activeUtteranceId += 1;
  if (synth) {
    synth.cancel();
  }
  if (typeof activeAudioCleanup === 'function') {
    const cleanup = activeAudioCleanup;
    activeAudioCleanup = null;
    cleanup();
  } else if (activeAudioElement) {
    activeAudioElement.pause();
    activeAudioElement.currentTime = 0;
    activeAudioElement = null;
  }
}

/**
 * Reproduce un texto mediante Web Speech API y resuelve al finalizar.
 * @param {string} text
 * @param {Object} [options]
 * @returns {Promise<void>}
 */
export function speak(text, options = {}) {
  const cleanText = (text || '').trim();
  if (!cleanText || !synth) {
    return Promise.resolve();
  }

  stopAllAudio();
  const currentId = activeUtteranceId;

  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(cleanText);
    const voices = getSpanishVoices();

    let selectedVoice = null;
    if (options.voiceURI) {
      selectedVoice = voices.find((v) => v.voiceURI === options.voiceURI) || null;
    }
    if (!selectedVoice && voices.length > 0) {
      selectedVoice = voices[0];
    }

    if (selectedVoice) {
      utterance.voice = selectedVoice;
      utterance.lang = selectedVoice.lang;
    } else {
      utterance.lang = 'es-AR';
    }

    utterance.rate = typeof options.rate === 'number' ? options.rate : 0.95;
    utterance.pitch = typeof options.pitch === 'number' ? options.pitch : 1.0;
    utterance.volume = 1.0;

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    utterance.onend = finish;
    utterance.onerror = finish;

    // Respaldo de seguridad para navegadores móviles
    const estimatedMs = Math.max(2500, cleanText.length * 110 + 1200);
    setTimeout(() => {
      if (activeUtteranceId === currentId) {
        finish();
      }
    }, estimatedMs);

    try {
      synth.speak(utterance);
    } catch {
      finish();
    }
  });
}

/**
 * Reproduce una nota de voz grabada (DataURL / Base64).
 * Opcionalmente entrega 5 niveles de frecuencia en tiempo real (0..1) vía options.onLevels
 * para animar las barras del visualizador durante la reproducción.
 * @param {string} dataUrl
 * @param {Object} [options]
 * @param {Function} [options.onLevels]
 * @param {Function} [options.onFallbackPulse]
 * @returns {Promise<void>}
 */
export function playAudioDataUrl(dataUrl, options = {}) {
  if (!dataUrl) return Promise.resolve();
  stopAllAudio();

  return new Promise((resolve) => {
    const audio = new Audio(dataUrl);
    activeAudioElement = audio;

    let settled = false;
    let rafId = null;
    let ctx = null;

    const finish = () => {
      if (settled) return;
      settled = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (ctx && ctx.state !== 'closed') {
        ctx.close().catch(() => {});
        ctx = null;
      }
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {}
      if (activeAudioElement === audio) {
        activeAudioElement = null;
      }
      if (activeAudioCleanup === finish) {
        activeAudioCleanup = null;
      }
      resolve();
    };

    activeAudioCleanup = finish;

    if (typeof options.onLevels === 'function') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try {
          ctx = new AudioCtx();
          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
          }
          const source = ctx.createMediaElementSource(audio);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 128;
          analyser.smoothingTimeConstant = 0.72;
          source.connect(analyser);
          analyser.connect(ctx.destination);

          const data = new Uint8Array(analyser.frequencyBinCount);
          const binIndices = [2, 5, 9, 14, 20];

          const tick = () => {
            if (settled) return;
            analyser.getByteFrequencyData(data);
            const levels = binIndices.map((idx) => Math.min(1, (data[idx] || 0) / 160));
            options.onLevels(levels);
            rafId = requestAnimationFrame(tick);
          };
          tick();
        } catch {
          options.onFallbackPulse?.();
        }
      } else {
        options.onFallbackPulse?.();
      }
    }

    audio.onended = finish;
    audio.onerror = finish;
    audio.play().catch(finish);
  });
}

/**
 * Reproduce la tarjeta: usa nota de voz si existe y se solicita, o TTS por defecto.
 * @param {Object} card
 * @param {Object} [options]
 * @returns {Promise<void>}
 */
export function speakCard(card, options = {}) {
  if (card?.audioData && options.preferVoiceNote !== false) {
    return playAudioDataUrl(card.audioData);
  }
  return speak(card?.text || '', options);
}

/**
 * Verifica soporte de grabación con MediaRecorder API.
 * @returns {boolean}
 */
export function isAudioRecordingSupported() {
  return Boolean(
    typeof navigator !== 'undefined' &&
    navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === 'function' &&
    typeof MediaRecorder !== 'undefined'
  );
}

/**
 * Inicia una grabación de nota de voz usando MediaRecorder API.
 * Devuelve un controlador con método stop() que resuelve con un DataURL (Base64).
 * @returns {Promise<{ stop: () => Promise<string> }>}
 */
export async function startVoiceRecording() {
  if (!isAudioRecordingSupported()) {
    throw new Error('La grabación de audio no está soportada en este navegador.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mimeType = MediaRecorder.isTypeSupported('audio/webm')
    ? 'audio/webm'
    : 'audio/mp4';

  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType })
    : new MediaRecorder(stream);

  const chunks = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  recorder.start();

  return {
    stream,
    stop: () =>
      new Promise((resolve, reject) => {
        recorder.onstop = () => {
          stream.getTracks().forEach((track) => track.stop());
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('No se pudo procesar el audio grabado.'));
          reader.readAsDataURL(blob);
        };
        recorder.onerror = (err) => {
          stream.getTracks().forEach((track) => track.stop());
          reject(err);
        };
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      })
  };
}

/**
 * Conecta un analizador de volumen en tiempo real al stream del micrófono
 * y entrega 5 niveles normalizados (0..1) para animar barras de voz.
 */
export function createVoiceLevelMeter(stream, onLevels) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx || !stream) return { stop: () => {} };

  let rafId = null;
  let stopped = false;
  let ctx = null;

  try {
    ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.72;
    source.connect(analyser);

    const data = new Uint8Array(analyser.frequencyBinCount);
    // 5 bandas distribuidas en frecuencias de voz humana
    const binIndices = [2, 5, 9, 14, 20];

    const tick = () => {
      if (stopped) return;
      analyser.getByteFrequencyData(data);
      const levels = binIndices.map((idx) => Math.min(1, (data[idx] || 0) / 170));
      onLevels(levels);
      rafId = requestAnimationFrame(tick);
    };
    tick();
  } catch {
    return { stop: () => {} };
  }

  return {
    stop: () => {
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (ctx && ctx.state !== 'closed') {
        ctx.close().catch(() => {});
      }
    }
  };
}

/**
 * Inicia transcripción de voz en vivo (Web Speech Recognition API) en español.
 * Devuelve un controlador con método stop(), o null si el navegador no lo soporta.
 * @param {Object} options
 * @param {string} [options.lang='es-AR']
 * @param {Function} [options.onStart]
 * @param {Function} [options.onUpdate] Recibe el texto transcrito acumulado
 * @param {Function} [options.onError]
 * @param {Function} [options.onEnd]
 */
export function startLiveTranscript({ lang = 'es-AR', onStart, onUpdate, onError, onEnd } = {}) {
  const Recognition =
    typeof window !== 'undefined' &&
    (window.SpeechRecognition || window.webkitSpeechRecognition);

  if (!Recognition) {
    onError?.('unsupported');
    return null;
  }

  let stoppedManually = false;
  let activeLang = lang;
  let rec = null;
  let committedText = '';
  let lastError = null;

  const createAndStart = () => {
    rec = new Recognition();
    rec.lang = activeLang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      onStart?.();
    };

    rec.onresult = (event) => {
      let sessionFinal = '';
      let sessionInterim = '';
      for (let i = 0; i < event.results.length; i += 1) {
        const piece = (event.results[i][0]?.transcript || '').trim();
        if (!piece) continue;
        if (event.results[i].isFinal) {
          sessionFinal = sessionFinal ? `${sessionFinal} ${piece}` : piece;
        } else {
          sessionInterim = sessionInterim ? `${sessionInterim} ${piece}` : piece;
        }
      }
      const combined = [committedText, sessionFinal, sessionInterim].filter(Boolean).join(' ').trim();
      if (typeof onUpdate === 'function') {
        onUpdate(combined);
      }
    };

    rec.onerror = (event) => {
      lastError = event.error || 'unknown';
      console.warn('[SpeechRecognition] error:', lastError);
      if (lastError === 'language-not-supported' && activeLang !== 'es-ES') {
        activeLang = 'es-ES';
        return;
      }
      if (lastError !== 'no-speech' && lastError !== 'aborted') {
        onError?.(lastError);
      }
    };

    rec.onend = () => {
      if (stoppedManually) return;
      if (lastError === 'language-not-supported' && activeLang === 'es-ES') {
        lastError = null;
        try {
          createAndStart();
          return;
        } catch {}
      }
      onEnd?.();
    };

    rec.start();
  };

  try {
    createAndStart();
  } catch (err) {
    onError?.(err?.message || 'start-failed');
    return null;
  }

  return {
    stop: () => {
      stoppedManually = true;
      try {
        rec?.stop();
      } catch {}
    }
  };
}

/**
 * Escucha una única frase/comando hablado (Web Speech Recognition API) en español rioplatense.
 * Pensado para el Asistente de Voz: el usuario toca una vez, habla y al hacer pausa
 * entrega el texto final automáticamente.
 *
 * @param {Object} options
 * @param {string} [options.lang='es-AR']
 * @param {Function} [options.onStart]
 * @param {Function} [options.onInterim] Texto parcial mientras habla
 * @param {Function} [options.onResult] Texto final reconocido
 * @param {Function} [options.onError] Código de error ('unsupported', 'not-allowed', 'no-speech', etc.)
 * @param {Function} [options.onEnd]
 */
export function listenSingleCommand({
  lang = 'es-AR',
  onStart,
  onInterim,
  onResult,
  onError,
  onEnd
} = {}) {
  const Recognition =
    typeof window !== 'undefined' &&
    (window.SpeechRecognition || window.webkitSpeechRecognition);

  if (!Recognition) {
    onError?.('unsupported');
    return null;
  }

  let stoppedManually = false;
  let deliveredResult = false;
  let activeLang = lang;
  let lastError = null;
  let lastTranscript = '';
  let heardSpeech = false;
  let silenceTimer = null;
  let rec = null;

  const clearSilenceTimer = () => {
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
  };

  const createAndStart = () => {
    rec = new Recognition();
    rec.lang = activeLang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      console.info('[VoiceAssistant] SpeechRecognition iniciado:', activeLang);
      onStart?.();
      clearSilenceTimer();
      // Si en 10s no detectó voz ni resultados (p. ej. micrófono incorrecto en Windows), avisar en vez de colgarse
      silenceTimer = setTimeout(() => {
        if (!heardSpeech && !deliveredResult && !stoppedManually) {
          console.warn('[VoiceAssistant] Timeout sin detección de voz (revisar micrófono seleccionado en Chrome)');
          lastError = 'no-speech';
          try {
            rec?.stop();
          } catch {}
          onError?.('no-speech');
        }
      }, 10000);
    };

    rec.onspeechstart = () => {
      heardSpeech = true;
      clearSilenceTimer();
      console.info('[VoiceAssistant] Voz detectada');
    };

    rec.onresult = (event) => {
      heardSpeech = true;
      clearSilenceTimer();
      let finalPiece = '';
      let interimPiece = '';
      for (let i = 0; i < event.results.length; i += 1) {
        const piece = (event.results[i][0]?.transcript || '').trim();
        if (!piece) continue;
        if (event.results[i].isFinal) {
          finalPiece = finalPiece ? `${finalPiece} ${piece}` : piece;
        } else {
          interimPiece = interimPiece ? `${interimPiece} ${piece}` : piece;
        }
      }

      const combined = [finalPiece, interimPiece].filter(Boolean).join(' ').trim();
      if (combined) {
        lastTranscript = combined;
        onInterim?.(combined);
      }

      if (finalPiece && !deliveredResult) {
        deliveredResult = true;
        try {
          rec?.stop();
        } catch {}
        onResult?.(finalPiece);
      }
    };

    rec.onerror = (event) => {
      clearSilenceTimer();
      lastError = event.error || 'unknown';
      console.warn('[VoiceAssistant] SpeechRecognition error:', lastError);
      if (lastError === 'language-not-supported' && activeLang !== 'es-ES') {
        activeLang = 'es-ES';
        return;
      }
      if (lastError !== 'aborted') {
        onError?.(lastError);
      }
    };

    rec.onend = () => {
      clearSilenceTimer();
      if (lastError === 'language-not-supported' && activeLang === 'es-ES' && !stoppedManually) {
        lastError = null;
        try {
          createAndStart();
          return;
        } catch {}
      }
      if (!deliveredResult && lastTranscript) {
        deliveredResult = true;
        onResult?.(lastTranscript);
      }
      onEnd?.();
    };

    rec.start();
  };

  try {
    createAndStart();
  } catch (err) {
    clearSilenceTimer();
    onError?.(err?.message || 'start-failed');
    return null;
  }

  return {
    stop: () => {
      stoppedManually = true;
      clearSilenceTimer();
      try {
        rec?.stop();
      } catch {}
    }
  };
}

/**
 * Escucha continua para palabra de activación (ej. "René") en el Comunicador.
 * Se pausa/reanuda suavemente para no captar el propio TTS, radio o TV de la app.
 */
export function startWakeWordListener({
  lang = 'es-AR',
  onTranscript,
  onStateChange,
  onFatalError
} = {}) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    onStateChange?.('unsupported');
    onFatalError?.('unsupported');
    return null;
  }

  let activeLang = lang;
  let stopped = false;
  let paused = false;
  let rec = null;
  let restartTimer = null;
  let pauseResolvers = [];

  const resolvePauseWaiters = () => {
    if (pauseResolvers.length === 0) return;
    const waiters = pauseResolvers;
    pauseResolvers = [];
    waiters.forEach((fn) => {
      try {
        fn();
      } catch {}
    });
  };

  const clearRestart = () => {
    if (restartTimer) {
      clearTimeout(restartTimer);
      restartTimer = null;
    }
  };

  const scheduleRestart = (delayMs = 450) => {
    clearRestart();
    if (stopped || paused) return;
    restartTimer = setTimeout(() => {
      if (!stopped && !paused) startSession();
    }, delayMs);
  };

  const startSession = () => {
    if (stopped || paused || rec) return;
    try {
      const instance = new Recognition();
      rec = instance;
      instance.lang = activeLang;
      instance.continuous = true;
      instance.interimResults = true;
      instance.maxAlternatives = 1;

      instance.onstart = () => {
        if (rec === instance) onStateChange?.('listening');
      };

      instance.onresult = (event) => {
        if (paused || stopped) return;
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = (event.results[i][0]?.transcript || '').trim();
          if (!piece) continue;
          onTranscript?.(piece, Boolean(event.results[i].isFinal));
        }
      };

      instance.onerror = (event) => {
        const err = event.error || 'unknown';
        if (err === 'language-not-supported' && activeLang !== 'es-ES') {
          activeLang = 'es-ES';
          return;
        }
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          stopped = true;
          clearRestart();
          resolvePauseWaiters();
          onStateChange?.('denied');
          onFatalError?.(err);
          return;
        }
        if ((err === 'audio-capture' || err === 'network') && !paused && !stopped) {
          scheduleRestart(1200);
        }
      };

      instance.onend = () => {
        if (rec === instance) rec = null;
        resolvePauseWaiters();
        if (stopped) {
          onStateChange?.('stopped');
          return;
        }
        if (paused) {
          onStateChange?.('paused');
          return;
        }
        scheduleRestart(450);
      };

      instance.start();
    } catch {
      rec = null;
      resolvePauseWaiters();
      scheduleRestart(900);
    }
  };

  startSession();

  return {
    pause: () => {
      paused = true;
      clearRestart();
      onStateChange?.('paused');
      if (!rec) {
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          resolve();
        };
        pauseResolvers.push(done);
        try {
          rec.stop();
        } catch {
          rec = null;
          done();
          return;
        }
        setTimeout(done, 700);
      });
    },
    resume: () => {
      if (stopped) return;
      paused = false;
      scheduleRestart(350);
    },
    stop: () => {
      stopped = true;
      paused = true;
      clearRestart();
      resolvePauseWaiters();
      if (rec) {
        try {
          rec.stop();
        } catch {}
        rec = null;
      }
      onStateChange?.('stopped');
    }
  };
}
