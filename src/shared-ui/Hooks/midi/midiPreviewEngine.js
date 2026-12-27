function midiToHz(midi) {
  return 440 * 2 ** ((Number(midi) - 69) / 12);
}

function velocityGain(velocity) {
  const vel = Number(velocity);
  const unit = Number.isFinite(vel) ? Math.max(1, Math.min(127, vel)) / 127 : 0.7;
  return unit * unit;
}

function bpmNumber(value) {
  if (value == null || value === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
}

export function clampTranspose(semitones) {
  const numeric = Math.round(Number(semitones) || 0);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(-12, Math.min(12, numeric));
}

function clampMidiNumber(value) {
  const numeric = Math.round(Number(value) || 0);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(0, Math.min(127, numeric));
}

export function playbackTimeScale(sourceBpm, targetBpm) {
  const source = bpmNumber(sourceBpm);
  const target = bpmNumber(targetBpm);
  if (source == null || target == null) return 1;
  return source / target;
}

function timeScaleFor(preview, options = {}) {
  if (!options.matchTempo) return 1;
  const source = options.sourceBpm != null ? options.sourceBpm : preview && preview.bpm;
  return playbackTimeScale(source, options.songBpm);
}

export function previewDurationSec(preview, options = {}) {
  const scale = timeScaleFor(preview, options);
  return Math.max(0.12, (Number(preview && preview.durationSec) || 0.25) * scale);
}

function flattenNotes(preview, options = {}) {
  const notes = [];
  const transpose = clampTranspose(options.transpose);
  const scale = timeScaleFor(preview, options);
  const tracks = preview && Array.isArray(preview.tracks) ? preview.tracks : [];
  tracks.forEach((track) => {
    const isDrum = Boolean(track && track.isDrum);
    const list = track && Array.isArray(track.notes) ? track.notes : [];
    list.forEach((note) => {
      if (!note) return;
      const midi = clampMidiNumber(note.midi);
      notes.push({
        midi: isDrum ? midi : clampMidiNumber(midi + transpose),
        time: (Number(note.time) || 0) * scale,
        duration: Math.max(0.03, Number(note.duration) || 0.2) * scale,
        velocity: Number(note.velocity) || 80,
        isDrum,
      });
    });
  });
  notes.sort((a, b) => a.time - b.time);
  return notes;
}

function connectChain(nodes) {
  for (let i = 0; i < nodes.length - 1; i += 1) {
    nodes[i].connect(nodes[i + 1]);
  }
}

function stopNode(node, when) {
  try {
    node.stop(when);
  } catch (error) {
    // already stopped
  }
}

function playPiano(ctx, dest, note, when) {
  const freq = midiToHz(note.midi);
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const osc = ctx.createOscillator();
  const partial = ctx.createOscillator();
  const peak = 0.11 * velocityGain(note.velocity);
  const end = when + note.duration + 0.04;
  osc.type = 'triangle';
  osc.frequency.value = freq;
  partial.type = 'sine';
  partial.frequency.value = freq * 2;
  filter.type = 'lowpass';
  filter.frequency.value = 900 + velocityGain(note.velocity) * 2400;
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), when + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + note.duration);
  connectChain([osc, filter, gain, dest]);
  partial.connect(filter);
  osc.start(when);
  partial.start(when);
  stopNode(osc, end);
  stopNode(partial, end);
}

function noiseBuffer(ctx) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.2));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playDrum(ctx, dest, note, when, sharedNoise) {
  const midi = note.midi;
  const vel = velocityGain(note.velocity);
  if (midi === 35 || midi === 36) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, when);
    osc.frequency.exponentialRampToValueAtTime(42, when + 0.12);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.28 * vel, when + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);
    connectChain([osc, gain, dest]);
    osc.start(when);
    stopNode(osc, when + 0.32);
    return;
  }
  const src = ctx.createBufferSource();
  src.buffer = sharedNoise;
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  let duration = 0.12;
  if (midi === 42 || midi === 44) {
    filter.type = 'highpass';
    filter.frequency.value = 7000;
    duration = 0.05;
    gain.gain.setValueAtTime(0.12 * vel, when);
  } else if (midi === 46 || midi >= 49) {
    filter.type = 'highpass';
    filter.frequency.value = 5000;
    duration = 0.28;
    gain.gain.setValueAtTime(0.1 * vel, when);
  } else if (midi === 38 || midi === 40 || midi === 37 || midi === 39) {
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    duration = 0.16;
    gain.gain.setValueAtTime(0.22 * vel, when);
  } else {
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    duration = 0.18;
    gain.gain.setValueAtTime(0.16 * vel, when);
  }
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  connectChain([src, filter, gain, dest]);
  src.start(when);
  stopNode(src, when + duration + 0.02);
}

export function createMidiPreviewEngine(options = {}) {
  const AudioCtx = options.AudioContext
    || (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext));
  let ctx = null;
  let master = null;
  let noise = null;
  let timer = null;
  let notes = [];
  let nextIndex = 0;
  let origin = 0;
  let durationSec = 0.25;
  let looping = false;
  let onEnded = null;
  let playing = false;

  function audio() {
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = typeof AudioCtx === 'function' ? new AudioCtx() : AudioCtx;
      master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(ctx.destination);
      noise = noiseBuffer(ctx);
    }
    return ctx;
  }

  function clearTimer() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function voice(note, when) {
    const dest = master;
    if (!ctx || !dest) return;
    if (note.isDrum) playDrum(ctx, dest, note, when, noise);
    else playPiano(ctx, dest, note, when);
  }

  function pump() {
    if (!playing || !ctx) return;
    const horizon = ctx.currentTime + 0.45;
    while (nextIndex < notes.length) {
      const note = notes[nextIndex];
      const when = origin + note.time;
      if (when > horizon) break;
      if (when >= ctx.currentTime - 0.02) voice(note, Math.max(when, ctx.currentTime));
      nextIndex += 1;
    }
    const loopAt = origin + durationSec;
    if (nextIndex >= notes.length && looping && loopAt <= horizon) {
      origin = Math.max(loopAt, ctx.currentTime);
      nextIndex = 0;
    } else if (nextIndex >= notes.length && !looping && ctx.currentTime >= loopAt) {
      stop();
      if (typeof onEnded === 'function') onEnded();
      return;
    }
    timer = setTimeout(pump, 70);
  }

  function stop() {
    playing = false;
    clearTimer();
    nextIndex = 0;
    notes = [];
  }

  return {
    play(preview, playOptions = {}) {
      const ctxNow = audio();
      if (!ctxNow) return { ok: false, error: 'Preview audio is not available.' };
      stop();
      notes = flattenNotes(preview, playOptions);
      durationSec = previewDurationSec(preview, playOptions);
      looping = Boolean(playOptions.loop);
      onEnded = playOptions.onEnded || null;
      playing = true;
      if (ctxNow.state === 'suspended' && typeof ctxNow.resume === 'function') {
        ctxNow.resume();
      }
      const ratio = Number(playOptions.startAtRatio);
      const startAtRatio = Number.isFinite(ratio)
        ? Math.max(0, Math.min(1, ratio))
        : 0;
      const lead = startAtRatio > 0 ? 0 : 0.04;
      origin = ctxNow.currentTime + lead - startAtRatio * durationSec;
      const currentSec = startAtRatio * durationSec;
      nextIndex = 0;
      while (nextIndex < notes.length && notes[nextIndex].time < currentSec) {
        nextIndex += 1;
      }
      pump();
      return { ok: true };
    },
    stop() {
      const ended = playing;
      stop();
      return ended;
    },
    setLoop(next) {
      looping = Boolean(next);
    },
    isPlaying() {
      return playing;
    },
    getProgress() {
      if (!playing || !ctx || durationSec <= 0) {
        return {
          currentSec: 0,
          durationSec: playing ? durationSec : 0,
          ratio: 0,
          notes,
        };
      }
      const currentSec = Math.max(
        0,
        Math.min(durationSec, ctx.currentTime - origin),
      );
      return {
        currentSec,
        durationSec,
        ratio: currentSec / durationSec,
        notes,
      };
    },
  };
}

let sharedEngine = null;

export function getMidiPreviewEngine() {
  if (!sharedEngine) sharedEngine = createMidiPreviewEngine();
  return sharedEngine;
}

export function resetMidiPreviewEngine() {
  if (sharedEngine) sharedEngine.stop();
  sharedEngine = null;
}

export { flattenNotes };
