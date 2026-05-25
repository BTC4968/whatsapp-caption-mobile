import AsyncStorage from '@react-native-async-storage/async-storage';

import {CONFIG_STORAGE_KEY, DEFAULT_CONFIG} from '../config/defaults';
import type {WaCapConfig} from '../types/config';

const GROQ_KEY_STORAGE = '@wacap/groq_api_key';

export async function loadConfig(): Promise<WaCapConfig> {
  const raw = await AsyncStorage.getItem(CONFIG_STORAGE_KEY);
  if (!raw) {
    return {...DEFAULT_CONFIG};
  }
  try {
    return {...DEFAULT_CONFIG, ...JSON.parse(raw)} as WaCapConfig;
  } catch {
    return {...DEFAULT_CONFIG};
  }
}

export async function saveConfig(config: WaCapConfig): Promise<void> {
  await AsyncStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
}

export async function loadGroqApiKey(): Promise<string | null> {
  return AsyncStorage.getItem(GROQ_KEY_STORAGE);
}

export async function saveGroqApiKey(key: string): Promise<void> {
  const trimmed = key.trim();
  if (!trimmed) {
    await AsyncStorage.removeItem(GROQ_KEY_STORAGE);
    return;
  }
  await AsyncStorage.setItem(GROQ_KEY_STORAGE, trimmed);
}
