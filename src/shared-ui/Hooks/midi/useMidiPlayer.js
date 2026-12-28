import { useCallback, useEffect, useRef, useState } from 'react';
import { previewMidi } from './midiIpc';
import {
  clampClickVolume,
  clampTranspose,
  getMidiPreviewEngine,
} from './midiPreviewEngine';
import {
  displayMidiName,
  effectiveMidiField,
} from './filterMidiList';

const LAST_PLAYED_MS = 2000;

function itemName(item) {
  if (!item) return '';
  return displayMidiName(effectiveMidiField(item, 'name') || item.name || '');
}

function bpmNumber(value) {
  if (value == null || value === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
}

function sourceBpmOf(preview) {
  return bpmNumber(preview && preview.bpm) || 120;
}

export default function useMidiPlayer({ onPlayed, songBpm } = {}) {
  const [playingId, setPlayingId] = useState(null);
  const [playingName, setPlayingName] = useState('');
  const [loop, setLoopState] = useState(false);
  const [transpose, setTransposeState] = useState(0);
  const [matchTempo, setMatchTempoState] = useState(false);
  const [click, setClickState] = useState(false);
  const [clickVolume, setClickVolumeState] = useState(0.55);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const loopRef = useRef(false);
  const transposeRef = useRef(0);
  const matchTempoRef = useRef(false);
  const clickRef = useRef(false);
  const clickVolumeRef = useRef(0.55);
  const songBpmRef = useRef(songBpm);
  const sourceBpmRef = useRef(null);
  const listedBpmRef = useRef(null);
  const playingIdRef = useRef(null);
  const statusRef = useRef('idle');
  const requestRef = useRef(0);
  const lastPlayedRef = useRef({});
  const cacheRef = useRef(new Map());
  const onPlayedRef = useRef(onPlayed);
  onPlayedRef.current = onPlayed;
  loopRef.current = loop;
  songBpmRef.current = songBpm;
  statusRef.current = status;

  const stop = useCallback(() => {
    requestRef.current += 1;
    statusRef.current = 'idle';
    getMidiPreviewEngine().stop();
    setStatus('idle');
  }, []);

  const close = useCallback(() => {
    requestRef.current += 1;
    playingIdRef.current = null;
    statusRef.current = 'idle';
    getMidiPreviewEngine().clear();
    setPlayingId(null);
    setPlayingName('');
    setStatus('idle');
    setError('');
  }, []);

  const markPlayed = useCallback((id) => {
    const key = String(id || '');
    if (!key || typeof onPlayedRef.current !== 'function') return;
    const now = Date.now();
    if (now - (lastPlayedRef.current[key] || 0) < LAST_PLAYED_MS) return;
    lastPlayedRef.current[key] = now;
    onPlayedRef.current(key, { lastPlayedAt: new Date(now).toISOString() });
  }, []);

  const enginePlayOptions = useCallback((request, extra = {}) => {
    return {
      loop: loopRef.current,
      transpose: transposeRef.current,
      matchTempo: matchTempoRef.current,
      click: clickRef.current,
      clickVolume: clickVolumeRef.current,
      songBpm: songBpmRef.current,
      sourceBpm: sourceBpmRef.current,
      listedBpm: listedBpmRef.current,
      onEnded: () => {
        if (requestRef.current !== request) return;
        statusRef.current = 'idle';
        setStatus('idle');
      },
      ...extra,
    };
  }, []);

  const replayIfPlaying = useCallback(() => {
    const id = playingIdRef.current;
    if (!id || statusRef.current !== 'playing') return;
    const cached = cacheRef.current.get(id);
    if (!cached || !cached.preview) return;
    const ratio = getMidiPreviewEngine().getProgress().ratio;
    const request = requestRef.current;
    getMidiPreviewEngine().play(
      cached.preview,
      enginePlayOptions(request, { startAtRatio: ratio }),
    );
  }, [enginePlayOptions]);

  const play = useCallback(
    async (item) => {
      if (!item || !item.id || item.missing) return false;
      const id = String(item.id);
      const request = requestRef.current + 1;
      requestRef.current = request;
      playingIdRef.current = id;
      getMidiPreviewEngine().stop();
      setPlayingId(id);
      setPlayingName(itemName(item));
      setStatus('loading');
      setError('');
      let result = cacheRef.current.get(id);
      if (!result) {
        result = await previewMidi(id);
        if (request !== requestRef.current) return false;
        if (result && result.ok && result.preview) {
          cacheRef.current.set(id, result);
        }
      }
      if (request !== requestRef.current) return false;
      if (!result || result.ok === false || !result.preview) {
        setStatus('error');
        setError((result && result.error) || 'Could not preview this MIDI file.');
        return false;
      }
      sourceBpmRef.current = sourceBpmOf(result.preview);
      listedBpmRef.current = bpmNumber(effectiveMidiField(item, 'bpm'));
      const started = getMidiPreviewEngine().play(
        result.preview,
        enginePlayOptions(request),
      );
      if (!started || started.ok === false) {
        setStatus('error');
        setError((started && started.error) || 'Preview audio is not available.');
        return false;
      }
      statusRef.current = 'playing';
      setStatus('playing');
      markPlayed(id);
      return true;
    },
    [enginePlayOptions, markPlayed],
  );

  const toggle = useCallback(
    (item) => {
      if (!item || !item.id) return;
      if (playingId === item.id && status === 'playing') {
        stop();
        return;
      }
      play(item);
    },
    [play, playingId, status, stop],
  );

  const setLoop = useCallback((next) => {
    const value = Boolean(next);
    loopRef.current = value;
    setLoopState(value);
    getMidiPreviewEngine().setLoop(value);
  }, []);

  const setTranspose = useCallback(
    (next) => {
      const value = clampTranspose(next);
      if (value === transposeRef.current) return;
      transposeRef.current = value;
      setTransposeState(value);
      replayIfPlaying();
    },
    [replayIfPlaying],
  );

  const setMatchTempo = useCallback(
    (next) => {
      const value = Boolean(next);
      if (value === matchTempoRef.current) return;
      matchTempoRef.current = value;
      setMatchTempoState(value);
      replayIfPlaying();
    },
    [replayIfPlaying],
  );

  const setClick = useCallback((next) => {
    const value = Boolean(next);
    if (value === clickRef.current) return;
    clickRef.current = value;
    setClickState(value);
    getMidiPreviewEngine().setClick(value);
  }, []);

  const setClickVolume = useCallback((next) => {
    const value = clampClickVolume(next);
    if (value === clickVolumeRef.current) return;
    clickVolumeRef.current = value;
    setClickVolumeState(value);
    getMidiPreviewEngine().setClickVolume(value);
  }, []);

  const getProgress = useCallback(() => {
    return getMidiPreviewEngine().getProgress();
  }, []);

  useEffect(() => {
    songBpmRef.current = songBpm;
    if (matchTempoRef.current) replayIfPlaying();
  }, [songBpm, replayIfPlaying]);

  useEffect(() => {
    return () => {
      requestRef.current += 1;
      playingIdRef.current = null;
      getMidiPreviewEngine().clear();
    };
  }, []);

  return {
    playingId,
    playingName,
    loop,
    setLoop,
    transpose,
    setTranspose,
    matchTempo,
    setMatchTempo,
    click,
    setClick,
    clickVolume,
    setClickVolume,
    hasSongBpm: bpmNumber(songBpm) != null,
    songBpm,
    status,
    error,
    toggle,
    play,
    stop,
    close,
    getProgress,
  };
}
