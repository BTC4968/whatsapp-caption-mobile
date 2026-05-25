import {useCallback, useEffect, useRef, useState} from 'react';
import {PermissionsAndroid, Platform} from 'react-native';

import type {WaCapConfig} from '../types/config';
import type {CaptionLine} from '../types/config';
import {loadConfig} from '../services/configStore';
import {polishPhrase} from '../services/groqService';
import {isModelInstalled, modelDir} from '../services/modelService';
import {
  listeningHint,
  prepareSpeechEngine,
  resolveSpeechMode,
  startSpeech,
  stopSpeech,
  teardownSpeech,
  type SpeechMode,
} from '../services/speechSession';
import {appendTranscript} from '../services/transcriptStore';

function newLineId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function rollLines(
  lines: CaptionLine[],
  next: CaptionLine,
  max: number,
  trim: number,
): CaptionLine[] {
  const merged = [...lines, next];
  if (merged.length <= max) {
    return merged;
  }
  return merged.slice(trim);
}

export type SessionStatus =
  | 'idle'
  | 'loading_model'
  | 'listening'
  | 'polishing'
  | 'error';

async function ensureNotificationPermission(): Promise<void> {
  if (Platform.OS !== 'android' || Platform.Version < 33) {
    return;
  }
  await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS!,
  );
}

export function useCaptionSession() {
  const [config, setConfig] = useState<WaCapConfig | null>(null);
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState<SessionStatus>('idle');
  const [statusDetail, setStatusDetail] = useState('');
  const [lines, setLines] = useState<CaptionLine[]>([]);
  const [partial, setPartial] = useState('');
  const configRef = useRef<WaCapConfig | null>(null);
  const modeRef = useRef<SpeechMode>('microphone');

  useEffect(() => {
    loadConfig().then(c => {
      setConfig(c);
      configRef.current = c;
      modeRef.current = resolveSpeechMode(c.playback_capture);
    });
  }, []);

  const refreshConfig = useCallback(async () => {
    const c = await loadConfig();
    setConfig(c);
    configRef.current = c;
    modeRef.current = resolveSpeechMode(c.playback_capture);
    return c;
  }, []);

  const ensureModelReady = useCallback(async (c: WaCapConfig) => {
    const ready = await isModelInstalled(c.model_name);
    if (!ready) {
      throw new Error(
        'Speech model not installed. Open Settings → Download / reinstall model.',
      );
    }
    const mode = resolveSpeechMode(c.playback_capture);
    modeRef.current = mode;
    setStatus('loading_model');
    setStatusDetail(
      mode === 'playback' ? 'Preparing playback capture…' : 'Loading Vosk model…',
    );
    await prepareSpeechEngine(modelDir(c.model_name), mode);
  }, []);

  const finalizePhrase = useCallback(async (raw: string) => {
    const c = configRef.current;
    if (!c || !raw.trim()) {
      return;
    }

    const line: CaptionLine = {
      id: newLineId(),
      raw: raw.trim(),
      display: raw.trim(),
      polished: false,
      createdAt: Date.now(),
    };

    setLines(prev =>
      rollLines(prev, line, c.overlay_max_lines, c.overlay_lines_trim),
    );
    setPartial('');
    await appendTranscript(line.raw, false);

    if (!c.groq_enabled) {
      setStatusDetail('Listening for next speech…');
      return;
    }

    setStatus('polishing');
    setStatusDetail('Polishing with Groq…');
    try {
      const polished = await polishPhrase(line.raw, c);
      setLines(prev =>
        prev.map(l =>
          l.id === line.id
            ? {...l, display: polished, polished: true}
            : l,
        ),
      );
      await appendTranscript(polished, true);
    } catch {
      setStatusDetail('Groq polish failed — showing raw text');
    } finally {
      if (configRef.current) {
        setStatus('listening');
        setStatusDetail('Listening for next speech…');
      }
    }
  }, []);

  const start = useCallback(async () => {
    try {
      const c = await refreshConfig();
      await ensureModelReady(c);
      const mode = modeRef.current;
      const path = modelDir(c.model_name);

      if (mode === 'playback') {
        await ensureNotificationPermission();
      }

      setListening(true);
      setStatus('listening');
      setStatusDetail(listeningHint(mode));

      await startSpeech(path, mode, {
        onPartial: text => setPartial(text),
        onResult: text => finalizePhrase(text),
        onError: err => {
          setStatus('error');
          setStatusDetail(err);
          setListening(false);
        },
      });
    } catch (e) {
      setListening(false);
      setStatus('error');
      setStatusDetail(e instanceof Error ? e.message : 'Could not start');
    }
  }, [ensureModelReady, finalizePhrase, refreshConfig]);

  const stop = useCallback(() => {
    void stopSpeech(modeRef.current);
    setListening(false);
    setPartial('');
    setStatus('idle');
    setStatusDetail('');
  }, []);

  const clearCaptions = useCallback(() => {
    setLines([]);
    setPartial('');
  }, []);

  useEffect(() => {
    const mode = modeRef.current;
    return () => {
      void stopSpeech(mode);
      void teardownSpeech(mode);
    };
  }, []);

  return {
    config,
    setConfig,
    refreshConfig,
    listening,
    status,
    statusDetail,
    lines,
    partial,
    start,
    stop,
    clearCaptions,
    speechMode: config
      ? resolveSpeechMode(config.playback_capture)
      : ('microphone' as SpeechMode),
  };
}
