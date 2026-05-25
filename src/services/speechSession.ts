import {
  isPlaybackCaptureAvailable,
  releasePlaybackCapture,
  requestPlaybackProjection,
  startPlaybackListening,
  stopPlaybackListening,
} from './playbackCapture';
import type {VoskListeners} from './voskSession';
import {
  isModelLoaded,
  loadVoskModel,
  startListening,
  stopListening,
  unloadModel,
} from './voskSession';

export type SpeechMode = 'microphone' | 'playback';

export function resolveSpeechMode(
  playbackCaptureEnabled: boolean,
): SpeechMode {
  return playbackCaptureEnabled ? 'playback' : 'microphone';
}

export async function prepareSpeechEngine(
  modelPath: string,
  mode: SpeechMode,
): Promise<void> {
  if (mode === 'playback') {
    const ok = await isPlaybackCaptureAvailable();
    if (!ok) {
      throw new Error('Playback capture requires Android 10 or newer');
    }
    if (isModelLoaded()) {
      await unloadModel();
    }
    return;
  }
  await loadVoskModel(modelPath);
}

export async function startSpeech(
  modelPath: string,
  mode: SpeechMode,
  listeners: VoskListeners,
): Promise<void> {
  if (mode === 'playback') {
    await requestPlaybackProjection();
    await startPlaybackListening(modelPath, listeners);
    return;
  }
  await startListening(listeners);
}

export async function stopSpeech(mode: SpeechMode): Promise<void> {
  if (mode === 'playback') {
    await stopPlaybackListening();
    return;
  }
  stopListening();
}

export async function teardownSpeech(mode: SpeechMode): Promise<void> {
  if (mode === 'playback') {
    await releasePlaybackCapture();
    return;
  }
  await unloadModel();
}

export function listeningHint(mode: SpeechMode): string {
  if (mode === 'playback') {
    return 'Capturing app audio (loopback) — headphones OK. Play WhatsApp voice notes.';
  }
  return 'Listening via microphone — use speaker or split-screen (headphones usually won’t work).';
}
