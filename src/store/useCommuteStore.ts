import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  ActiveTrip,
  AppTab,
  CustomAlarmSound,
  DestinationTarget,
  GpsStatus,
  LocationFix,
  RadiusOption,
  SavedCommute,
  SoundMode,
  TripConfig,
} from '../types/transit';

export type DismissResult = 'next-stage' | 'finished';
export type GpsPromptReason = 'startup' | 'select-location';

interface CommuteState {
  // ── Persisted ─────────────────────────────────────
  savedCommutes: SavedCommute[];
  activeTrip: ActiveTrip | null;
  /** Indeks tahap yang sedang membunyikan alarm, null jika tidak berbunyi. */
  ringingStage: number | null;
  lastFix: LocationFix | null;
  disclosureAccepted: boolean;
  nickname: string;
  defaultRadius: RadiusOption;
  defaultSoundMode: SoundMode;
  selectedSoundId: string;
  customSounds: CustomAlarmSound[];
  mascotEnabled: boolean;
  mascotVoiceEnabled: boolean;

  /** Draft rute perencana agar tidak hilang saat beralih tab */
  plannerOriginId: string | null;
  plannerDestinations: DestinationTarget[];

  // ── Runtime only ──────────────────────────────────
  activeTab: AppTab;
  gpsStatus: GpsStatus;
  trackingMode: 'background' | 'foreground' | null;
  /** Konfigurasi yang menunggu persetujuan Prominent Disclosure. */
  pendingConfig: TripConfig | null;
  /** Status popup wajib nyalakan GPS/Lokasi perangkat. */
  gpsPromptVisible: boolean;
  gpsPromptReason: GpsPromptReason;
  openGpsPrompt: (reason?: GpsPromptReason) => void;
  closeGpsPrompt: () => void;

  /** Status Global Snackbar untuk notifikasi CRUD */
  snackbar: {
    visible: boolean;
    message: string;
    type: 'success' | 'error' | 'info';
  };
  showSnackbar: (message: string, type?: 'success' | 'error' | 'info') => void;
  hideSnackbar: () => void;

  setActiveTab: (tab: AppTab) => void;
  setNickname: (name: string) => void;
  setDefaultRadius: (r: RadiusOption) => void;
  setDefaultSoundMode: (m: SoundMode) => void;
  setSelectedSoundId: (id: string) => void;
  addCustomSound: (sound: { name: string; uri: string }) => string;
  removeCustomSound: (id: string) => void;
  setMascotEnabled: (enabled: boolean) => void;
  setMascotVoiceEnabled: (enabled: boolean) => void;

  setPlannerOriginId: (id: string | null) => void;
  setPlannerDestinations: (d: DestinationTarget[] | ((prev: DestinationTarget[]) => DestinationTarget[])) => void;
  resetPlanner: () => void;

  saveCommute: (c: Omit<SavedCommute, 'id'>) => void;
  updateCommute: (id: string, patch: Partial<SavedCommute>) => void;
  removeCommute: (id: string) => void;
  setFix: (fix: LocationFix) => void;
  setGpsStatus: (s: GpsStatus) => void;
  setTrackingMode: (m: CommuteState['trackingMode']) => void;
  setPendingConfig: (c: TripConfig | null) => void;
  acceptDisclosure: () => void;
  beginTrip: (trip: ActiveTrip) => void;
  patchTrip: (patch: Partial<ActiveTrip>) => void;
  ring: (stageIndex: number) => void;
  dismissRing: () => DismissResult;
  endTrip: () => void;
}

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
let snackbarTimeout: ReturnType<typeof setTimeout> | null = null;

const LEGACY_SEED_IDS = new Set(['seed-berangkat', 'seed-pulang', 'seed-hi']);

export const useCommuteStore = create<CommuteState>()(
  persist(
    (set, get) => ({
      savedCommutes: [],
      activeTrip: null,
      ringingStage: null,
      lastFix: null,
      disclosureAccepted: false,
      nickname: 'Komuter Kawalin',
      defaultRadius: 1000,
      defaultSoundMode: 'sound',
      selectedSoundId: 'chime_soft',
      customSounds: [],
      mascotEnabled: true,
      mascotVoiceEnabled: true,

      plannerOriginId: null,
      plannerDestinations: [],

      activeTab: 'home',
      gpsStatus: 'off',
      trackingMode: null,
      pendingConfig: null,
      gpsPromptVisible: false,
      gpsPromptReason: 'startup',
      openGpsPrompt: (reason = 'startup') => set({ gpsPromptVisible: true, gpsPromptReason: reason }),
      closeGpsPrompt: () => set({ gpsPromptVisible: false }),

      snackbar: {
        visible: false,
        message: '',
        type: 'info',
      },

      showSnackbar: (message, type = 'success') => {
        set({ snackbar: { visible: true, message, type } });
        if (snackbarTimeout) clearTimeout(snackbarTimeout);
        snackbarTimeout = setTimeout(() => {
          set((s) => ({ snackbar: { ...s.snackbar, visible: false } }));
        }, 3000);
      },

      hideSnackbar: () => {
        if (snackbarTimeout) clearTimeout(snackbarTimeout);
        set((s) => ({ snackbar: { ...s.snackbar, visible: false } }));
      },

      setActiveTab: (activeTab) => set({ activeTab }),
      setNickname: (nickname) => set({ nickname: nickname.trim() || 'Komuter Kawalin' }),
      setDefaultRadius: (defaultRadius) => set({ defaultRadius }),
      setDefaultSoundMode: (defaultSoundMode) => set({ defaultSoundMode }),
      setSelectedSoundId: (selectedSoundId) => set({ selectedSoundId }),

      addCustomSound: (sound) => {
        const id = `custom-${uid()}`;
        const newSound: CustomAlarmSound = {
          id,
          name: sound.name,
          uri: sound.uri,
          createdAt: Date.now(),
        };
        set({
          customSounds: [newSound, ...get().customSounds],
          selectedSoundId: id,
        });
        return id;
      },

      removeCustomSound: (id) => {
        const currentSelected = get().selectedSoundId;
        set({
          customSounds: get().customSounds.filter((s) => s.id !== id),
          selectedSoundId: currentSelected === id ? 'chime_soft' : currentSelected,
        });
      },

      setPlannerOriginId: (plannerOriginId) => set({ plannerOriginId }),
      setPlannerDestinations: (updater) => {
        const next = typeof updater === 'function' ? updater(get().plannerDestinations) : updater;
        set({ plannerDestinations: next });
      },
      resetPlanner: () => set({ plannerOriginId: null, plannerDestinations: [] }),

      setMascotEnabled: (mascotEnabled) => set({ mascotEnabled }),
      setMascotVoiceEnabled: (mascotVoiceEnabled) => set({ mascotVoiceEnabled }),

      saveCommute: (c) => {
        const exists = get().savedCommutes.find(
          (s) => s.originId === c.originId && s.destinationId === c.destinationId && s.label === c.label,
        );
        if (exists) {
          // Update existing
          set({
            savedCommutes: get().savedCommutes.map((s) => (s.id === exists.id ? { ...s, ...c } : s)),
          });
          return;
        }
        set({ savedCommutes: [{ ...c, id: uid(), createdAt: Date.now() }, ...get().savedCommutes] });
      },

      updateCommute: (id, patch) => {
        set({
          savedCommutes: get().savedCommutes.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        });
      },

      removeCommute: (id) => set({ savedCommutes: get().savedCommutes.filter((c) => c.id !== id) }),

      setFix: (fix) => set({ lastFix: fix }),
      setGpsStatus: (gpsStatus) => set({ gpsStatus }),
      setTrackingMode: (trackingMode) => set({ trackingMode }),
      setPendingConfig: (pendingConfig) => set({ pendingConfig }),
      acceptDisclosure: () => set({ disclosureAccepted: true }),

      beginTrip: (trip) => set({ activeTrip: trip, ringingStage: null, activeTab: 'tracking' }),
      patchTrip: (patch) => {
        const trip = get().activeTrip;
        if (trip) set({ activeTrip: { ...trip, ...patch } });
      },

      ring: (stageIndex) => set({ ringingStage: stageIndex }),

      dismissRing: () => {
        const trip = get().activeTrip;
        if (!trip || trip.stageIndex >= trip.stages.length - 1) {
          set({ ringingStage: null, activeTrip: null, activeTab: 'home' });
          return 'finished';
        }
        set({
          ringingStage: null,
          activeTrip: { ...trip, stageIndex: trip.stageIndex + 1, stageStartDistance: null, lastDistance: null },
        });
        return 'next-stage';
      },

      endTrip: () => set({ activeTrip: null, ringingStage: null, trackingMode: null, activeTab: 'home' }),
    }),
    {
      name: 'kawalin-commute-v2',
      version: 3,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState: unknown, version: number) => {
        const state = persistedState as Partial<CommuteState> | null;
        if (!state) return persistedState as CommuteState;
        if (version < 3 && Array.isArray(state.savedCommutes)) {
          return {
            ...state,
            savedCommutes: state.savedCommutes.filter((c) => !LEGACY_SEED_IDS.has(c.id)),
          } as CommuteState;
        }
        return state as CommuteState;
      },
      partialize: (s) => ({
        savedCommutes: s.savedCommutes,
        activeTrip: s.activeTrip,
        ringingStage: s.ringingStage,
        lastFix: s.lastFix,
        disclosureAccepted: s.disclosureAccepted,
        nickname: s.nickname,
        defaultRadius: s.defaultRadius,
        defaultSoundMode: s.defaultSoundMode,
        selectedSoundId: s.selectedSoundId,
        customSounds: s.customSounds,
        plannerOriginId: s.plannerOriginId,
        plannerDestinations: s.plannerDestinations,
        mascotEnabled: s.mascotEnabled,
        mascotVoiceEnabled: s.mascotVoiceEnabled,
      }),
    },
  ),
);

/** Background task bisa berjalan di JS context baru (app sudah di-kill) — pastikan state terbaca dulu. */
export async function ensureStoreHydrated(): Promise<void> {
  if (useCommuteStore.persist.hasHydrated()) return;
  await useCommuteStore.persist.rehydrate();
}
