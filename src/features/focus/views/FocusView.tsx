import { Button, StyleSheet, Text, View } from 'react-native';
import { useFocusViewModel } from '@/features/focus/viewModels/useFocusViewModel';

function formatMs(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${String(sec).padStart(2, '0')}`;
}

export function FocusView() {
  const vm = useFocusViewModel();

  if (vm.activeSession) {
    return (
      <View style={styles.container}>
        <Text style={styles.timer}>{formatMs(vm.remainingMs)}</Text>
        <Button title="Stop" onPress={vm.stop} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {vm.justFinished && <Text>Session complete. Nice work.</Text>}
      {vm.presetsSec.map((sec) => (
        <Button key={sec} title={`${sec / 60} min`} onPress={() => vm.start(sec)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  timer: { fontSize: 64, fontVariant: ['tabular-nums'] },
});
