import { useCallback, useEffect, useRef, useState } from 'react';
import { previewMidi } from './midiIpc';
import { getMidiPreviewEngine } from './midiPreviewEngine';
import {
  displayMidiName,
  effectiveMidiField,
} from './filterMidiList';

const LAST_PLAYED_MS = 2000;

function itemName(item) {
  if (!item) return '';
  return displayMidiName(effectiveMidiField(item, 'name') || item.name || '');
}

export default function useMidiPlayer({ onPlayed } = {}) {
  const [playingId, setPlayingId] = useState(null);
  const [playingName, setPlayingName] = useState('');
  const [loop, setLoopState] = useState(false);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const loopRef = useRef(false);
  const requestRef = useRef(0);
  const lastPlayedRef = useRef({});
  const cacheRef = useRef(new Map());
  const onPlayedRef = useRef(onPlayed);
  onPlayedRef.current = onPlayed;
  loopRef.current = loop;

  const stop = useCallback(() => {
    requestRef.current += 1;
    getMidiPreviewEngine().stop();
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

  const play = useCallback(
    async (item) => {
      if (!item || !item.id || item.missing) return false;
      const id = String(item.id);
      const request = requestRef.current + 1;
      requestRef.current = request;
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
        setPlayingId(null);
        setPlayingName('');
        setStatus('error');
        setError((result && result.error) || 'Could not preview this MIDI file.');
        return false;
      }
      const started = getMidiPreviewEngine().play(result.preview, {
        loop: loopRef.current,
        onEnded: () => {
          if (requestRef.current !== request) return;
          setPlayingId(null);
          setPlayingName('');
          setStatus('idle');
        },
      });
      if (!started || started.ok === false) {
        setPlayingId(null);
        setPlayingName('');
        setStatus('error');
        setError((started && started.error) || 'Preview audio is not available.');
        return false;
      }
      setStatus('playing');
      markPlayed(id);
      return true;
    },
    [markPlayed],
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

  useEffect(() => {
    return () => {
      requestRef.current += 1;
      getMidiPreviewEngine().stop();
    };
  }, []);

  return {
    playingId,
    playingName,
    loop,
    setLoop,
    status,
    error,
    toggle,
    play,
    stop,
  };
}
