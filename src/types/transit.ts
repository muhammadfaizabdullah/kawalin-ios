export type TransitMode = 'KRL' | 'MRT' | 'LRT' | 'TJ';

export type LineId =
  | 'KRL_BOGOR'
  | 'KRL_CIKARANG'
  | 'KRL_RANGKASBITUNG'
  | 'KRL_TANGERANG'
  | 'MRT_NS'
  | 'LRT_BEKASI'
  | 'LRT_CIBUBUR'
  | 'LRT_JAKARTA'
  | 'TJ_K1';

/** Kompleks interchange: stasiun/halte dalam grup yang sama bisa dijangkau jalan kaki. */
export type HubGroup =
  | 'MANGGARAI'
  | 'TANAH_ABANG'
  | 'DUKUH_ATAS'
  | 'CAWANG'
  | 'BUNDARAN_HI'
  | 'HARMONI'
  | 'BLOK_M'
  | 'KOTA'
  | 'DURI'
  | 'CSW'
  | 'HALIM'
  | 'JUANDA';

export type TrackingStateUI = 'GPS_ACTIVE' | 'TUNNEL_ESTIMATION' | 'GPS_WEAK';

export interface Station {
  id: string;
  name: string;
  mode: TransitMode;
  /** Label koridor utama untuk ditampilkan, mis. "Lin Bogor", "North-South Line", "Koridor 1". */
  line: string;
  /** Semua lintas yang melewati stasiun ini (untuk routing). */
  lineIds: LineId[];
  lat: number;
  lng: number;
  isTransitHub: boolean;
  hubGroup?: HubGroup;
  /** Tipe jalur khusus MRT atau lainnya: 'underground' (bawah tanah) atau 'elevated' (layang/permukaan) */
  trackType?: 'elevated' | 'underground';
}

export interface TransitLine {
  id: LineId;
  mode: TransitMode;
  name: string;
  /** Urutan stasiun dari ujung ke ujung (subset ikonik, urutan sesuai lintas nyata). */
  stationIds: string[];
}

export type RadiusOption = 500 | 1000 | 2000;
export type StationOffsetOption = 1 | 2 | 3;
export type AlarmTriggerMode = 'distance' | 'station';
export type SoundMode = 'sound' | 'vibrate' | 'earphone' | 'speaker';

export interface CustomAlarmSound {
  id: string;
  name: string;
  uri: string;
  createdAt: number;
}

export interface BuiltinAlarmSound {
  id: string;
  name: string;
  description: string;
}

export interface RouteLeg {
  lineId: LineId;
  mode: TransitMode;
  lineName: string;
  /** Stasiun berurutan dari naik sampai turun pada leg ini. */
  stationIds: string[];
}

export interface TransferPoint {
  /** Stasiun tempat turun (akhir leg sebelumnya). */
  fromStationId: string;
  /** Stasiun tempat naik berikutnya (sama jika hanya ganti kereta di peron yang sama). */
  toStationId: string;
  walking: boolean;
}

export interface PlannedRoute {
  originId: string;
  destinationId: string;
  legs: RouteLeg[];
  transfers: TransferPoint[];
}

export interface DestinationTarget {
  stationId: string;
  radius: RadiusOption;
  triggerMode?: AlarmTriggerMode;
  stationOffset?: StationOffsetOption;
}

export interface AlarmStage {
  kind: 'transit' | 'stop' | 'final';
  stopNumber?: number;
  totalStops?: number;
  stationId: string;
  /** Stasiun yang dilewati di tahap ini (untuk garis progres). Bisa kosong jika rute tidak diketahui. */
  legStationIds: string[];
  mode: TransitMode;
  lineName: string;
  /** Radius efektif (m) — bisa lebih kecil dari pilihan pengguna jika jarak antarstasiun pendek. */
  radius: number;
  /** Stasiun pemicu alarm spesifik jika menggunakan mode alarm per stasiun (mis. 1, 2, atau 3 stasiun sebelum tujuan). */
  triggerStationId?: string;
  stationOffset?: StationOffsetOption;
  triggerMode?: AlarmTriggerMode;
  /** Petunjuk lanjutan setelah alarm transit, mis. "Jalan ke MRT Dukuh Atas BNI". */
  nextHint?: string;
}

export interface TripConfig {
  originId: string | null;
  destinationId: string;
  destinations?: DestinationTarget[];
  radius: RadiusOption;
  triggerMode?: AlarmTriggerMode;
  stationOffset?: StationOffsetOption;
  soundMode: SoundMode;
  soundId?: string;
  customSoundUri?: string | null;
  autoTransit: boolean;
}

export interface LocationFix {
  lat: number;
  lng: number;
  accuracy: number | null;
  timestamp: number;
}

export interface ActiveTrip {
  id: string;
  config: TripConfig;
  stages: AlarmStage[];
  stageIndex: number;
  startedAt: number;
  /** Jarak saat tahap dimulai — untuk persentase progres. */
  stageStartDistance: number | null;
  lastDistance: number | null;
  pollIntervalMs: number;
  /** State pelacakan untuk UI: GPS_ACTIVE, TUNNEL_ESTIMATION, atau GPS_WEAK */
  trackingStatusUI?: TrackingStateUI;
  /** Sisa detik ETA saat berada dalam mode terowongan / estimasi */
  tunnelRemainingSeconds?: number | null;
  /** Stasiun MRT terakhir yang terkonfirmasi valid */
  lastKnownStationId?: string | null;
}

export interface SavedCommute {
  id: string;
  label: string;
  originId: string | null;
  destinationId: string;
  destinations?: DestinationTarget[];
  radius: RadiusOption;
  triggerMode?: AlarmTriggerMode;
  stationOffset?: StationOffsetOption;
  soundMode: SoundMode;
  soundId?: string;
  customSoundUri?: string | null;
  autoTransit: boolean;
  createdAt?: number;
}

export type AppTab = 'home' | 'tracking' | 'settings';

export type GpsStatus = 'off' | 'searching' | 'ok' | 'weak';
