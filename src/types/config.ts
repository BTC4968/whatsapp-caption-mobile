export type WaCapConfig = {
  /** Transcribe while listening is on (mobile: mic captures nearby playback). */
  always_listen: boolean;
  model_name: string;
  model_url: string;
  overlay_max_lines: number;
  overlay_lines_trim: number;
  groq_enabled: boolean;
  groq_model: string;
  /**
   * Android 10+: capture in-app playback (loopback-style). Works with headphones.
   * Shows a system permission dialog when starting captions.
   */
  playback_capture: boolean;
};

export type CaptionLine = {
  id: string;
  raw: string;
  display: string;
  polished: boolean;
  createdAt: number;
};
