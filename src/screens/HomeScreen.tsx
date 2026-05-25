import {StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {CaptionPanel} from '../components/CaptionPanel';
import {SessionControls} from '../components/SessionControls';
import {StatusBanner} from '../components/StatusBanner';
import {useCaptionSession} from '../hooks/useCaptionSession';

type Props = {
  onOpenSettings: () => void;
};

export function HomeScreen({onOpenSettings}: Props) {
  const insets = useSafeAreaInsets();
  const session = useCaptionSession();

  const toggle = () => {
    if (session.listening) {
      session.stop();
    } else {
      session.start();
    }
  };

  return (
    <View style={[styles.root, {paddingTop: insets.top + 12}]}>
      <Text style={styles.title}>WaCap</Text>
      <Text style={styles.subtitle}>Live captions for WhatsApp (Android)</Text>

      <StatusBanner
        status={session.status}
        detail={session.statusDetail}
        onOpenSettings={onOpenSettings}
      />

      <CaptionPanel
        lines={session.lines}
        partial={session.partial}
        playbackCapture={session.speechMode === 'playback'}
      />

      <SessionControls
        listening={session.listening}
        onToggle={toggle}
        onClear={session.clearCaptions}
        onOpenSettings={onOpenSettings}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#010409',
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  title: {
    color: '#f0f6fc',
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: '#8b949e',
    fontSize: 14,
    marginBottom: 16,
    marginTop: 4,
  },
});
