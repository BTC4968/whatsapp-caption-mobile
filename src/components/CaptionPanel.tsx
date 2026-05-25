import {ScrollView, StyleSheet, Text, View} from 'react-native';

import type {CaptionLine} from '../types/config';

type Props = {
  lines: CaptionLine[];
  partial: string;
  playbackCapture?: boolean;
};

export function CaptionPanel({lines, partial, playbackCapture}: Props) {
  const hasContent = lines.length > 0 || partial.length > 0;

  return (
    <View style={styles.panel}>
      <Text style={styles.label}>Live captions</Text>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}>
        {!hasContent ? (
          <Text style={styles.placeholder}>
            {playbackCapture
              ? 'Captions appear here while listening. Play voice notes in WhatsApp — app audio capture works with headphones (Android 10+).'
              : 'Captions appear here while listening. Play a voice note on speaker or use split-screen — microphone mode does not hear headphones.'}
          </Text>
        ) : (
          <>
            {lines.map(line => (
              <Text
                key={line.id}
                style={[styles.line, line.polished && styles.polished]}>
                {line.display}
              </Text>
            ))}
            {partial ? (
              <Text style={styles.partial}>{partial}</Text>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    backgroundColor: '#0f1419',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
  },
  label: {
    color: '#8b949e',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingBottom: 8,
  },
  placeholder: {
    color: '#6e7681',
    fontSize: 15,
    lineHeight: 22,
  },
  line: {
    color: '#f0f6fc',
    fontSize: 20,
    lineHeight: 28,
    marginBottom: 10,
    fontWeight: '500',
  },
  polished: {
    color: '#7ee787',
  },
  partial: {
    color: '#79c0ff',
    fontSize: 18,
    lineHeight: 26,
    fontStyle: 'italic',
    opacity: 0.9,
  },
});
