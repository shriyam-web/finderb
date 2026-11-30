import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fonts } from '../../constants/typography';
import { useConsoleColors } from '../../constants/consoleColors';
import type { ConsoleOverview } from '../../lib/merchantConsoleApi';
import { Panel, Tag, createConsoleStyles } from './kit';

export function BusinessKybCard({ o }: { o: ConsoleOverview }) {
  void o;
  const styles = useStyles();
  const c = useConsoleColors();

  return (
    <Panel style={styles.kyc}>
      <View style={styles.kycHead}>
        <Ionicons name="shield-outline" size={20} color={c.muted} />
        <Text style={styles.kycTitle}>Business verification</Text>
        <Tag label="Next update" tone="neutral" />
      </View>
      <Text style={styles.kycBody}>This is turned off for now. It will be in the next update.</Text>
    </Panel>
  );
}

const useStyles = createConsoleStyles((c) => ({
  kyc: { gap: 10, opacity: 0.72 },
  kycHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  kycTitle: { flex: 1, fontFamily: fonts.semiBold, fontSize: 15, color: c.ink },
  kycBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: c.muted },
}));
