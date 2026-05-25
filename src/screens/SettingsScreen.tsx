import {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {DEFAULT_CONFIG, MODEL_CATALOG} from '../config/defaults';
import type {WaCapConfig} from '../types/config';
import {
  loadConfig,
  loadGroqApiKey,
  saveConfig,
  saveGroqApiKey,
} from '../services/configStore';
import {
  downloadModel,
  isModelInstalled,
  resolveModelUrl,
  type DownloadProgress,
} from '../services/modelService';
import {isPlaybackCaptureSupported} from '../services/playbackCapture';
import {clearTranscripts} from '../services/transcriptStore';

type Props = {
  onBack: () => void;
};

export function SettingsScreen({onBack}: Props) {
  const insets = useSafeAreaInsets();
  const [config, setConfig] = useState<WaCapConfig>(DEFAULT_CONFIG);
  const [groqKey, setGroqKey] = useState('');
  const [modelReady, setModelReady] = useState(false);
  const [download, setDownload] = useState<DownloadProgress | null>(null);

  const refresh = useCallback(async () => {
    const c = await loadConfig();
    setConfig(c);
    setModelReady(await isModelInstalled(c.model_name));
    setGroqKey((await loadGroqApiKey()) ?? '');
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const persist = async (next: WaCapConfig) => {
    setConfig(next);
    await saveConfig(next);
    setModelReady(await isModelInstalled(next.model_name));
  };

  const pickModel = async (name: string) => {
    const meta = MODEL_CATALOG[name];
    const next: WaCapConfig = {
      ...config,
      model_name: name,
      model_url: meta?.url ?? config.model_url,
    };
    await persist(next);
  };

  const runDownload = async () => {
    const url = resolveModelUrl(config.model_name, config.model_url);
    setDownload({phase: 'downloading', percent: 0, message: 'Starting…'});
    try {
      await downloadModel(config.model_name, url, setDownload);
      setModelReady(true);
    } catch {
      /* progress already shows error */
    }
  };

  const saveKey = async () => {
    await saveGroqApiKey(groqKey);
  };

  return (
    <View style={[styles.root, {paddingTop: insets.top + 8}]}>
      <Pressable onPress={onBack} style={styles.back}>
        <Text style={styles.backText}>← Back</Text>
      </Pressable>
      <Text style={styles.title}>Settings</Text>

      <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.section}>Speech model (offline Vosk)</Text>
        {Object.keys(MODEL_CATALOG).map(name => (
          <Pressable
            key={name}
            style={[
              styles.option,
              config.model_name === name && styles.optionActive,
            ]}
            onPress={() => pickModel(name)}>
            <Text style={styles.optionText}>{MODEL_CATALOG[name].label}</Text>
          </Pressable>
        ))}

        <View style={styles.modelStatus}>
          <Text style={styles.hint}>
            {modelReady
              ? `Installed: ${config.model_name}`
              : 'Model not downloaded yet'}
          </Text>
          <Pressable
            style={styles.downloadBtn}
            onPress={runDownload}
            disabled={download?.phase === 'downloading'}>
            {download?.phase === 'downloading' ||
            download?.phase === 'unzipping' ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.downloadText}>Download / reinstall model</Text>
            )}
          </Pressable>
          {download ? (
            <Text style={styles.hint}>{download.message}</Text>
          ) : null}
        </View>

        <Text style={styles.section}>Audio capture (Android)</Text>
        <View style={styles.row}>
          <Text style={styles.label}>App audio (loopback)</Text>
          <Switch
            value={config.playback_capture}
            disabled={!isPlaybackCaptureSupported()}
            onValueChange={v => persist({...config, playback_capture: v})}
          />
        </View>
        <Text style={styles.hint}>
          {isPlaybackCaptureSupported()
            ? 'Like Windows: captures sound playing on the phone (WhatsApp, etc.). Works with headphones. Android will ask for capture permission when you start captions.'
            : `Requires Android 10+. This device is API ${Platform.Version}.`}
        </Text>
        <Text style={styles.hint}>
          When off, WaCap uses the microphone (speaker / split-screen; headphones
          usually do not work).
        </Text>

        <Text style={styles.section}>Caption display</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Max lines</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={String(config.overlay_max_lines)}
            onChangeText={v =>
              persist({
                ...config,
                overlay_max_lines: Math.max(2, parseInt(v, 10) || 5),
              })
            }
          />
        </View>

        <Text style={styles.section}>Groq polish (optional)</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Enable Groq</Text>
          <Switch
            value={config.groq_enabled}
            onValueChange={v => persist({...config, groq_enabled: v})}
          />
        </View>
        <TextInput
          style={styles.inputWide}
          placeholder="Groq API key (stored on device only)"
          placeholderTextColor="#6e7681"
          secureTextEntry
          autoCapitalize="none"
          value={groqKey}
          onChangeText={setGroqKey}
          onBlur={saveKey}
        />
        <Text style={styles.hint}>
          Same flow as desktop: raw caption first, then polished text. Never
          commit keys to Git.
        </Text>

        <Pressable
          style={styles.danger}
          onPress={async () => {
            await clearTranscripts();
          }}>
          <Text style={styles.dangerText}>Clear local transcript history</Text>
        </Pressable>

        <Text style={styles.footer}>
          {config.playback_capture
            ? 'Loopback mode: some apps may block audio capture. If captions are empty, try microphone mode or speaker playback.'
            : 'Microphone mode: use speaker or split-screen. For headphones, enable App audio (loopback) above.'}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#010409',
    paddingHorizontal: 16,
  },
  back: {
    paddingVertical: 8,
  },
  backText: {
    color: '#58a6ff',
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    color: '#f0f6fc',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 12,
  },
  scroll: {
    flex: 1,
  },
  section: {
    color: '#8b949e',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 20,
    marginBottom: 8,
  },
  option: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#30363d',
    marginBottom: 8,
  },
  optionActive: {
    borderColor: '#238636',
    backgroundColor: '#161b22',
  },
  optionText: {
    color: '#c9d1d9',
    fontSize: 15,
  },
  modelStatus: {
    marginTop: 8,
    gap: 8,
  },
  downloadBtn: {
    backgroundColor: '#238636',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  downloadText: {
    color: '#fff',
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  label: {
    color: '#c9d1d9',
    fontSize: 15,
  },
  input: {
    backgroundColor: '#161b22',
    color: '#f0f6fc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 56,
    textAlign: 'center',
    borderWidth: 1,
    borderColor: '#30363d',
  },
  inputWide: {
    backgroundColor: '#161b22',
    color: '#f0f6fc',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#30363d',
    marginBottom: 8,
  },
  hint: {
    color: '#6e7681',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 8,
  },
  danger: {
    marginTop: 24,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#f85149',
  },
  dangerText: {
    color: '#f85149',
    textAlign: 'center',
    fontWeight: '600',
  },
  footer: {
    color: '#6e7681',
    fontSize: 13,
    lineHeight: 20,
    marginVertical: 32,
  },
});
