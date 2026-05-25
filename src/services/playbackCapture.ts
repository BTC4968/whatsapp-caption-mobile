import {
  NativeEventEmitter,
  NativeModules,
  Platform,
} from 'react-native';

import type {VoskListeners} from './voskSession';

type PlaybackCaptureNative = {
  isSupported: () => Promise<boolean>;
  requestProjection: () => Promise<boolean>;
  startCapture: (modelPath: string) => Promise<boolean>;
  stopCapture: () => Promise<boolean>;
  releaseProjection: () => Promise<boolean>;
};

const Native: PlaybackCaptureNative | undefined =
  NativeModules.PlaybackCapture as PlaybackCaptureNative | undefined;

const emitter =
  Native != null ? new NativeEventEmitter(NativeModules.PlaybackCapture) : null;

export function isPlaybackCaptureSupported(): boolean {
  return Platform.OS === 'android' && Platform.Version >= 29;
}

export async function isPlaybackCaptureAvailable(): Promise<boolean> {
  if (!isPlaybackCaptureSupported() || !Native) {
    return false;
  }
  return Native.isSupported();
}

export async function requestPlaybackProjection(): Promise<void> {
  if (!Native) {
    throw new Error('Playback capture is not available on this device');
  }
  await Native.requestProjection();
}

const cleanups: Array<() => void> = [];

function clearPlaybackListeners(): void {
  while (cleanups.length > 0) {
    cleanups.pop()?.();
  }
}

export async function startPlaybackListening(
  modelPath: string,
  listeners: VoskListeners,
): Promise<void> {
  if (!Native) {
    throw new Error('Playback capture is not available');
  }

  clearPlaybackListeners();

  if (emitter) {
    if (listeners.onPartial) {
      const sub = emitter.addListener(
        'PlaybackCapturePartial',
        (payload: {text?: string}) => {
          if (payload?.text) {
            listeners.onPartial?.(payload.text);
          }
        },
      );
      cleanups.push(() => sub.remove());
    }
    if (listeners.onResult) {
      const sub = emitter.addListener(
        'PlaybackCaptureResult',
        (payload: {text?: string}) => {
          if (payload?.text) {
            listeners.onResult?.(payload.text);
          }
        },
      );
      cleanups.push(() => sub.remove());
    }
    if (listeners.onError) {
      const sub = emitter.addListener(
        'PlaybackCaptureError',
        (payload: {text?: string}) => {
          listeners.onError?.(payload?.text ?? 'Playback capture error');
        },
      );
      cleanups.push(() => sub.remove());
    }
  }

  await Native.startCapture(modelPath);
}

export async function stopPlaybackListening(): Promise<void> {
  clearPlaybackListeners();
  if (Native) {
    await Native.stopCapture();
  }
}

export async function releasePlaybackCapture(): Promise<void> {
  clearPlaybackListeners();
  if (Native) {
    await Native.releaseProjection();
  }
}
