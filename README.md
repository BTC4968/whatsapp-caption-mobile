# WaCap (Android)

React Native app for **live, offline speech captions** — a mobile companion to the desktop **WaCap** workflow. Use it while listening to WhatsApp voice notes (or other audio): speech is transcribed on-device with [Vosk](https://alphacephei.com/vosk/), shown as rolling captions, and optionally polished via [Groq](https://groq.com/) when you add an API key.

## Features

- **On-device recognition** — download a Vosk model in Settings; no cloud required for transcription
- **Microphone mode** (default) — captions from ambient / speaker audio near the mic
- **App audio (loopback)** (Android) — optional `MediaProjection` capture of in-app playback (works with headphones on many devices; some apps block capture)
- **Optional Groq polish** — short LLM pass on finalized lines
- **Local history** — recent transcript lines stored on the device

## Requirements

- Node.js 20+
- JDK 17+
- Android SDK (API 24+, compile SDK 36)
- **NDK 27.1.12297006** (Android Studio → SDK Manager → NDK)
- USB debugging or an emulator with microphone support

## Quick start

```bash
npm install
npx react-native start          # terminal 1
npx react-native run-android    # terminal 2
```

If native build fails after an NDK or Gradle change:

```bash
cd android && ./gradlew.bat clean
# delete android/app/.cxx if CMake errors persist
```

## Usage

1. Open **Settings** → download a **Vosk model** (required before first session).
2. On the home screen, tap **Start captions** and grant **microphone** permission (mic mode).
3. Optional: enable **App audio (loopback)** in Settings, then approve the system **screen capture** prompt when starting a session.
4. Play a voice message; captions appear on the home screen. Open Settings again for Groq, model choice, and capture mode.

## Configuration

Defaults match `config.example.json`. Settings are persisted in app storage (`@wacap/config/v1`). Main options:

| Key | Description |
|-----|-------------|
| `model_name` / `model_url` | Vosk model to download and load |
| `playback_capture` | `false` = mic (`react-native-vosk`); `true` = Android playback capture service |
| `groq_enabled` / `groq_model` | Optional cloud polish |
| `overlay_max_lines` / `overlay_lines_trim` | Caption panel scroll behavior |

## Project layout

```
src/
  screens/       Home, Settings
  services/      Vosk, model download, Groq, playback capture bridge
  hooks/         useCaptionSession
android/.../     PlaybackCaptureModule + foreground service (loopback)
```

## Android vs desktop WaCap

| | Desktop (WaCap) | This app |
|--|-----------------|----------|
| Audio source | System loopback | Mic by default, or Android playback capture |
| Stack | Python + native | React Native 0.85 + Kotlin service for loopback |

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run android` | Build and run on device/emulator |
| `npm test` | Jest unit tests |
| `npm run lint` | ESLint |

## License

Private project (`package.json` → `"private": true`). Add a license file if you plan to distribute.
