import {
  loadModel,
  onError,
  onPartialResult,
  onResult,
  start,
  stop,
  unload,
} from 'react-native-vosk';

export type VoskListeners = {
  onPartial?: (text: string) => void;
  onResult?: (text: string) => void;
  onError?: (message: string) => void;
};

let loadedPath: string | null = null;
const cleanups: Array<() => void> = [];

function clearListeners(): void {
  while (cleanups.length > 0) {
    const remove = cleanups.pop();
    remove?.();
  }
}

export async function loadVoskModel(modelPath: string): Promise<void> {
  if (loadedPath === modelPath) {
    return;
  }
  if (loadedPath) {
    clearListeners();
    stop();
    await unload();
    loadedPath = null;
  }
  await loadModel(modelPath);
  loadedPath = modelPath;
}

export async function startListening(listeners: VoskListeners): Promise<void> {
  if (!loadedPath) {
    throw new Error('Speech model not loaded');
  }

  clearListeners();

  if (listeners.onPartial) {
    const sub = onPartialResult((res: string) => {
      listeners.onPartial?.(res);
    });
    cleanups.push(() => sub.remove());
  }

  if (listeners.onResult) {
    const sub = onResult((res: string) => {
      listeners.onResult?.(res);
    });
    cleanups.push(() => sub.remove());
  }

  if (listeners.onError) {
    const sub = onError((err: unknown) => {
      const message =
        typeof err === 'string'
          ? err
          : err instanceof Error
            ? err.message
            : 'Speech recognition error';
      listeners.onError?.(message);
    });
    cleanups.push(() => sub.remove());
  }

  await start();
}

export function stopListening(): void {
  clearListeners();
  if (loadedPath) {
    stop();
  }
}

export async function unloadModel(): Promise<void> {
  clearListeners();
  if (!loadedPath) {
    return;
  }
  stop();
  await unload();
  loadedPath = null;
}

export function isModelLoaded(): boolean {
  return loadedPath !== null;
}
