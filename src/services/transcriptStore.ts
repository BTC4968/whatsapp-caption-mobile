import AsyncStorage from '@react-native-async-storage/async-storage';

const HISTORY_KEY = '@wacap/transcripts/v1';
const MAX_ENTRIES = 200;

export type TranscriptEntry = {
  id: string;
  text: string;
  polished: boolean;
  at: number;
};

export async function appendTranscript(
  text: string,
  polished: boolean,
): Promise<void> {
  const raw = await AsyncStorage.getItem(HISTORY_KEY);
  const list: TranscriptEntry[] = raw ? JSON.parse(raw) : [];
  list.push({
    id: `${Date.now()}`,
    text,
    polished,
    at: Date.now(),
  });
  const trimmed = list.slice(-MAX_ENTRIES);
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
}

export async function loadTranscripts(): Promise<TranscriptEntry[]> {
  const raw = await AsyncStorage.getItem(HISTORY_KEY);
  if (!raw) {
    return [];
  }
  try {
    return JSON.parse(raw) as TranscriptEntry[];
  } catch {
    return [];
  }
}

export async function clearTranscripts(): Promise<void> {
  await AsyncStorage.removeItem(HISTORY_KEY);
}
