import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { ActiveAlarmBanner } from './src/components/ActiveAlarmBanner';
import { BottomTabBar } from './src/components/BottomTabBar';
import { GlobalSnackbar } from './src/components/GlobalSnackbar';
import { GpsRequiredModal } from './src/components/GpsRequiredModal';
import { LocationDisclosure } from './src/components/LocationDisclosure';
import { PhoneFrame } from './src/components/PhoneFrame';
import { ActiveTrackingScreen } from './src/screens/ActiveTrackingScreen';
import { AlarmRingScreen } from './src/screens/AlarmRingScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { configureNotifications } from './src/services/alarmService';
import { resumeTrackingIfNeeded } from './src/services/locationTask';
import { acceptDisclosureAndStart, declineDisclosure } from './src/services/tripController';
import { useCommuteStore } from './src/store/useCommuteStore';
import { colors } from './src/theme/tokens';
import { ensureGpsOrPrompt, isGpsEnabled } from './src/utils/gpsGuard';

export default function App() {
  const [hydrated, setHydrated] = useState(() => useCommuteStore.persist.hasHydrated());
  const activeTab = useCommuteStore((s) => s.activeTab);
  const activeTrip = useCommuteStore((s) => s.activeTrip);
  const ringingStage = useCommuteStore((s) => s.ringingStage);
  const pendingConfig = useCommuteStore((s) => s.pendingConfig);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = 'Kawalin';
    }
  }, []);

  useEffect(() => {
    const unsub = useCommuteStore.persist.onFinishHydration(() => setHydrated(true));
    return unsub;
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    configureNotifications().catch(() => undefined);
    resumeTrackingIfNeeded().catch(() => undefined);
    // Cek status GPS saat aplikasi pertama kali dibuka
    ensureGpsOrPrompt('startup').catch(() => undefined);

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        resumeTrackingIfNeeded().catch(() => undefined);
        isGpsEnabled()
          .then((enabled) => {
            if (enabled) useCommuteStore.getState().closeGpsPrompt();
          })
          .catch(() => undefined);
      }
    });
    return () => sub.remove();
  }, [hydrated]);

  const ringing = !!activeTrip && ringingStage != null;

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar style={ringing ? 'light' : 'dark'} />
      <PhoneFrame>
        {!hydrated ? (
          <View style={{ flex: 1, backgroundColor: colors.paper }} />
        ) : (
          <View style={styles.appContainer}>
            <View style={styles.screenContainer}>
              {activeTab === 'home' && <HomeScreen />}
              {activeTab === 'tracking' && <ActiveTrackingScreen />}
              {activeTab === 'settings' && <SettingsScreen />}
            </View>
            <ActiveAlarmBanner />
            <BottomTabBar />
          </View>
        )}
        {hydrated && ringing && <AlarmRingScreen />}
        <GlobalSnackbar />
        <GpsRequiredModal />
        <LocationDisclosure
          visible={!!pendingConfig}
          onAccept={acceptDisclosureAndStart}
          onDecline={declineDisclosure}
        />
      </PhoneFrame>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  appContainer: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  screenContainer: {
    flex: 1,
  },
});
