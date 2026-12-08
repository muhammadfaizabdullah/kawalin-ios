import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCommuteStore } from '../store/useCommuteStore';
import { colors } from '../theme/tokens';
import type { AppTab } from '../types/transit';

interface TabItem {
  key: AppTab;
  label: string;
  icon: keyof typeof Feather.glyphMap;
}

const TABS: TabItem[] = [
  { key: 'home', label: 'Beranda', icon: 'home' },
  { key: 'tracking', label: 'Pantau', icon: 'activity' },
  { key: 'settings', label: 'Pengaturan', icon: 'settings' },
];

export function BottomTabBar() {
  const activeTab = useCommuteStore((s) => s.activeTab);
  const setActiveTab = useCommuteStore((s) => s.setActiveTab);
  const activeTrip = useCommuteStore((s) => s.activeTrip);
  const liveDotColor = colors.brand;

  return (
    <SafeAreaView edges={['bottom']} style={styles.safeWrap}>
      <View style={styles.container}>
        {TABS.map((t) => {
          const isActive = activeTab === t.key;
          const hasLiveTrip = t.key === 'tracking' && !!activeTrip;

          return (
            <Pressable
              key={t.key}
              onPress={() => setActiveTab(t.key)}
              style={styles.tabBtn}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`Menu ${t.label}`}
            >
              <View style={styles.iconWrap}>
                <Feather
                  name={t.icon}
                  size={20}
                  color={isActive ? colors.brand : '#8E8E93'}
                />
                {hasLiveTrip && (
                  <View style={[styles.liveIndicator, { backgroundColor: liveDotColor }]}>
                    <View style={[styles.liveDot, { backgroundColor: liveDotColor }]} />
                  </View>
                )}
              </View>
              <Text style={[styles.label, isActive && styles.labelActive]}>
                {t.label}
              </Text>
              {isActive && <View style={styles.activeBar} />}
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeWrap: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  container: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingTop: 8,
    paddingBottom: 8,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    position: 'relative',
    paddingVertical: 2,
  },
  iconWrap: {
    position: 'relative',
  },
  liveIndicator: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#16A34A',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  liveDot: {
    width: '100%',
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#16A34A',
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
    color: '#8E8E93',
  },
  labelActive: {
    fontWeight: '800',
    color: colors.brand,
  },
  activeBar: {
    position: 'absolute',
    top: -8,
    left: '25%',
    right: '25%',
    height: 2.5,
    backgroundColor: colors.brand,
    borderRadius: 1,
  },
});
