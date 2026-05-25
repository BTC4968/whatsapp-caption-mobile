import type {WaCapConfig} from '../types/config';

export const CONFIG_STORAGE_KEY = '@wacap/config/v1';

/** Mirrors desktop `data/config.example.json` defaults where applicable. */
export const DEFAULT_CONFIG: WaCapConfig = {
  always_listen: true,
  model_name: 'vosk-model-small-en-us-0.15',
  model_url:
    'https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip',
  overlay_max_lines: 5,
  overlay_lines_trim: 2,
  groq_enabled: false,
  groq_model: 'llama-3.1-8b-instant',
  playback_capture: false,
};

export const MODEL_CATALOG: Record<
  string,
  {label: string; sizeMb: number; url: string}
> = {
  'vosk-model-small-en-us-0.15': {
    label: 'English small (~40 MB)',
    sizeMb: 40,
    url: 'https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip',
  },
  'vosk-model-en-us-0.22-lgraph': {
    label: 'English better (~128 MB)',
    sizeMb: 128,
    url: 'https://alphacephei.com/vosk/models/vosk-model-en-us-0.22-lgraph.zip',
  },
};
