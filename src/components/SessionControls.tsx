import {Pressable, StyleSheet, Text, View} from 'react-native';

type Props = {
  listening: boolean;
  onToggle: () => void;
  onClear: () => void;
  onOpenSettings: () => void;
};

export function SessionControls({
  listening,
  onToggle,
  onClear,
  onOpenSettings,
}: Props) {
  return (
    <View style={styles.row}>
      <Pressable
        style={[styles.primary, listening && styles.primaryActive]}
        onPress={onToggle}>
        <Text style={styles.primaryText}>
          {listening ? 'Stop captions' : 'Start captions'}
        </Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onClear}>
        <Text style={styles.secondaryText}>Clear</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onOpenSettings}>
        <Text style={styles.secondaryText}>Settings</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  primary: {
    flexGrow: 1,
    backgroundColor: '#238636',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    minWidth: 160,
  },
  primaryActive: {
    backgroundColor: '#da3633',
  },
  primaryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  secondary: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#30363d',
    backgroundColor: '#161b22',
  },
  secondaryText: {
    color: '#c9d1d9',
    fontSize: 15,
    fontWeight: '600',
  },
});
