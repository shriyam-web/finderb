import { StyleSheet, Text, View } from 'react-native';
import { fonts } from '../constants/typography';

export function SponsoredTag() {
  return (
    <View style={styles.tag} accessibilityLabel="Sponsored">
      <Text style={styles.text}>Sponsored</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    backgroundColor: '#f59e0b',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  text: {
    color: '#fff',
    fontFamily: fonts.extraBold,
    fontSize: 9,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
});
