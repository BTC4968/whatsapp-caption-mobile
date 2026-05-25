import {Pressable, StyleSheet, Text, View} from 'react-native';

import type {SessionStatus} from '../hooks/useCaptionSession';

type Props = {
  status: SessionStatus;
  detail: string;
  onOpenSettings?: () => void;
};

const STATUS_LABEL: Record<SessionStatus, string> = {
  idle: 'Ready',
  loading_model: 'Loading',
  listening: 'Listening',
  polishing: 'Polishing',
  error: 'Error',
};

export function StatusBanner({status, detail, onOpenSettings}: Props) {
  const showSettingsHint =
    status === 'error' &&
    detail.toLowerCase().includes('settings') &&
    onOpenSettings;

  return (
    <View
      style={[
        styles.banner,
        status === 'error' && styles.error,
        status === 'listening' && styles.active,
      ]}>
      <Text style={styles.title}>{STATUS_LABEL[status]}</Text>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      {showSettingsHint ? (
        <Pressable onPress={onOpenSettings} style={styles.linkWrap}>
          <Text style={styles.link}>Open Settings to download model</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#161b22',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#30363d',
  },
  active: {
    borderColor: '#238636',
  },
  error: {
    borderColor: '#f85149',
  },
  title: {
    color: '#f0f6fc',
    fontSize: 14,
    fontWeight: '700',
  },
  detail: {
    color: '#8b949e',
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  linkWrap: {
    marginTop: 8,
  },
  link: {
    color: '#58a6ff',
    fontSize: 14,
    fontWeight: '600',
  },
});
