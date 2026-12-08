import type { LineId, Station, TransitLine, TransitMode } from '../types/transit';

/**
 * Offline transit database — Jabodetabek.
 * Koordinat peron/halte (WGS84, presisi ±30 m).
 */
export const STATIONS: Station[] = [
  // ── KRL Commuter Line: Line Cikarang ─────────────────────────────────────────
  { id: 'krl-cikarang', name: 'Cikarang', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.255320, lng: 107.145200, isTransitHub: false },
  { id: 'krl-metland-telaga-murni', name: 'Metland Telaga Murni', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.262500, lng: 107.108100, isTransitHub: false },
  { id: 'krl-cibitung', name: 'Cibitung', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.260800, lng: 107.087200, isTransitHub: false },
  { id: 'krl-tambun', name: 'Tambun', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.258600, lng: 107.056000, isTransitHub: false },
  { id: 'krl-bekasi-timur', name: 'Bekasi Timur', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.245500, lng: 107.018100, isTransitHub: false },
  { id: 'krl-bekasi', name: 'Bekasi', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.236108, lng: 106.999327, isTransitHub: false },
  { id: 'krl-kranji', name: 'Kranji', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.224500, lng: 106.979800, isTransitHub: false },
  { id: 'krl-cakung', name: 'Cakung', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.219100, lng: 106.952400, isTransitHub: false },
  { id: 'krl-klender-baru', name: 'Klender Baru', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.217300, lng: 106.938500, isTransitHub: false },
  { id: 'krl-buaran', name: 'Buaran', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.215600, lng: 106.923200, isTransitHub: false },
  { id: 'krl-klender', name: 'Klender', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.213300, lng: 106.899700, isTransitHub: false },
  { id: 'krl-jatinegara', name: 'Jatinegara', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.215110, lng: 106.870300, isTransitHub: false },
  { id: 'krl-matraman', name: 'Matraman', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.212600, lng: 106.859800, isTransitHub: false },
  { id: 'krl-manggarai', name: 'Manggarai', mode: 'KRL', line: 'Line Bogor · Line Cikarang', lineIds: ['KRL_BOGOR', 'KRL_CIKARANG'], lat: -6.209986, lng: 106.850328, isTransitHub: true, hubGroup: 'MANGGARAI' },
  { id: 'krl-sudirman', name: 'Sudirman', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.202445, lng: 106.823290, isTransitHub: true, hubGroup: 'DUKUH_ATAS' },
  { id: 'krl-sudirman-baru', name: 'Sudirman Baru (BNI City)', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.201700, lng: 106.819800, isTransitHub: true, hubGroup: 'DUKUH_ATAS' },
  { id: 'krl-karet', name: 'Karet', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.200300, lng: 106.816600, isTransitHub: false },
  { id: 'krl-tanah-abang', name: 'Tanah Abang', mode: 'KRL', line: 'Line Cikarang · Line Rangkasbitung', lineIds: ['KRL_CIKARANG', 'KRL_RANGKASBITUNG'], lat: -6.185707, lng: 106.810760, isTransitHub: true, hubGroup: 'TANAH_ABANG' },
  { id: 'krl-duri', name: 'Duri', mode: 'KRL', line: 'Line Cikarang · Line Tangerang', lineIds: ['KRL_CIKARANG', 'KRL_TANGERANG'], lat: -6.156320, lng: 106.801970, isTransitHub: true, hubGroup: 'DURI' },
  { id: 'krl-angke', name: 'Angke', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.144400, lng: 106.799700, isTransitHub: false },
  { id: 'krl-kampung-bandan', name: 'Kampung Bandan', mode: 'KRL', line: 'Line Cikarang', lineIds: ['KRL_CIKARANG'], lat: -6.132500, lng: 106.826700, isTransitHub: false },

  // ── KRL Commuter Line: Line Bogor ────────────────────────────────────────────
  { id: 'krl-jakarta-kota', name: 'Jakarta Kota', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.137645, lng: 106.814653, isTransitHub: true, hubGroup: 'KOTA' },
  { id: 'krl-jayakarta', name: 'Jayakarta', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.143700, lng: 106.823600, isTransitHub: false },
  { id: 'krl-mangga-besar', name: 'Mangga Besar', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.149800, lng: 106.824700, isTransitHub: false },
  { id: 'krl-sawah-besar', name: 'Sawah Besar', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.160400, lng: 106.827700, isTransitHub: false },
  { id: 'krl-juanda', name: 'Juanda', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.166721, lng: 106.830411, isTransitHub: true, hubGroup: 'JUANDA' },
  { id: 'krl-gondangdia', name: 'Gondangdia', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.185560, lng: 106.832220, isTransitHub: false },
  { id: 'krl-cikini', name: 'Cikini', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.198500, lng: 106.841300, isTransitHub: false },
  { id: 'krl-tebet', name: 'Tebet', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.226080, lng: 106.858291, isTransitHub: false },
  { id: 'krl-cawang', name: 'Cawang', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.242680, lng: 106.858780, isTransitHub: true, hubGroup: 'CAWANG' },
  { id: 'krl-duren-kalibata', name: 'Duren Kalibata', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.253610, lng: 106.853060, isTransitHub: false },
  { id: 'krl-pasar-minggu-baru', name: 'Pasar Minggu Baru', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.262500, lng: 106.852400, isTransitHub: false },
  { id: 'krl-pasar-minggu', name: 'Pasar Minggu', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.284262, lng: 106.844559, isTransitHub: false },
  { id: 'krl-tanjung-barat', name: 'Tanjung Barat', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.308300, lng: 106.838900, isTransitHub: false },
  { id: 'krl-lenteng-agung', name: 'Lenteng Agung', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.331400, lng: 106.833800, isTransitHub: false },
  { id: 'krl-universitas-pancasila', name: 'Universitas Pancasila', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.340200, lng: 106.834000, isTransitHub: false },
  { id: 'krl-universitas-indonesia', name: 'Universitas Indonesia (UI)', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.360754, lng: 106.831748, isTransitHub: false },
  { id: 'krl-pondok-cina', name: 'Pondok Cina', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.369722, lng: 106.831667, isTransitHub: false },
  { id: 'krl-depok-baru', name: 'Depok Baru', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.391045, lng: 106.821678, isTransitHub: false },
  { id: 'krl-depok', name: 'Depok', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.404862, lng: 106.817226, isTransitHub: false },
  { id: 'krl-citayam', name: 'Citayam', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.448833, lng: 106.802528, isTransitHub: false },
  { id: 'krl-bojong-gede', name: 'Bojong Gede', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.493340, lng: 106.794938, isTransitHub: false },
  { id: 'krl-cilebut', name: 'Cilebut', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.530528, lng: 106.800583, isTransitHub: false },
  { id: 'krl-bogor', name: 'Bogor', mode: 'KRL', line: 'Line Bogor', lineIds: ['KRL_BOGOR'], lat: -6.595500, lng: 106.790520, isTransitHub: false },

  // ── KRL Commuter Line: Line Rangkasbitung ─────────────────────────────────────
  { id: 'krl-palmerah', name: 'Palmerah', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.207500, lng: 106.797500, isTransitHub: false },
  { id: 'krl-kebayoran', name: 'Kebayoran', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.237300, lng: 106.782600, isTransitHub: false },
  { id: 'krl-pondok-ranji', name: 'Pondok Ranji', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.276417, lng: 106.744639, isTransitHub: false },
  { id: 'krl-jurangmangu', name: 'Jurangmangu', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.288612, lng: 106.729154, isTransitHub: false },
  { id: 'krl-sudimara', name: 'Sudimara', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.299170, lng: 106.716940, isTransitHub: false },
  { id: 'krl-rawa-buntu', name: 'Rawa Buntu', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.315037, lng: 106.676157, isTransitHub: false },
  { id: 'krl-serpong', name: 'Serpong', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.320300, lng: 106.665600, isTransitHub: false },
  { id: 'krl-cisauk', name: 'Cisauk', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.324200, lng: 106.641600, isTransitHub: false },
  { id: 'krl-cicayur', name: 'Cicayur', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.331200, lng: 106.619000, isTransitHub: false },
  { id: 'krl-parung-panjang', name: 'Parung Panjang', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.344400, lng: 106.568300, isTransitHub: false },
  { id: 'krl-cilejit', name: 'Cilejit', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.337100, lng: 106.505700, isTransitHub: false },
  { id: 'krl-daru', name: 'Daru', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.327400, lng: 106.471900, isTransitHub: false },
  { id: 'krl-tenjo', name: 'Tenjo', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.329800, lng: 106.452600, isTransitHub: false },
  { id: 'krl-tigaraksa', name: 'Tigaraksa', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.327800, lng: 106.417200, isTransitHub: false },
  { id: 'krl-cikoya', name: 'Cikoya', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.328300, lng: 106.398600, isTransitHub: false },
  { id: 'krl-maja', name: 'Maja', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.332300, lng: 106.395800, isTransitHub: false },
  { id: 'krl-citeras', name: 'Citeras', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.347500, lng: 106.321800, isTransitHub: false },
  { id: 'krl-rangkasbitung', name: 'Rangkasbitung', mode: 'KRL', line: 'Line Rangkasbitung', lineIds: ['KRL_RANGKASBITUNG'], lat: -6.360800, lng: 106.248300, isTransitHub: false },

  // ── KRL Commuter Line: Line Tangerang ─────────────────────────────────────────
  { id: 'krl-grogol', name: 'Grogol', mode: 'KRL', line: 'Line Tangerang', lineIds: ['KRL_TANGERANG'], lat: -6.162027, lng: 106.789372, isTransitHub: false },
  { id: 'krl-pesing', name: 'Pesing', mode: 'KRL', line: 'Line Tangerang', lineIds: ['KRL_TANGERANG'], lat: -6.161266, lng: 106.771467, isTransitHub: false },
  { id: 'krl-taman-kota', name: 'Taman Kota', mode: 'KRL', line: 'Line Tangerang', lineIds: ['KRL_TANGERANG'], lat: -6.158500, lng: 106.750300, isTransitHub: false },
  { id: 'krl-bojong-indah', name: 'Bojong Indah', mode: 'KRL', line: 'Line Tangerang', lineIds: ['KRL_TANGERANG'], lat: -6.155700, lng: 106.737100, isTransitHub: false },
  { id: 'krl-rawa-buaya', name: 'Rawa Buaya', mode: 'KRL', line: 'Line Tangerang', lineIds: ['KRL_TANGERANG'], lat: -6.162690, lng: 106.723159, isTransitHub: false },
  { id: 'krl-kalideres', name: 'Kalideres', mode: 'KRL', line: 'Line Tangerang', lineIds: ['KRL_TANGERANG'], lat: -6.162220, lng: 106.708330, isTransitHub: false },
  { id: 'krl-poris', name: 'Poris', mode: 'KRL', line: 'Line Tangerang', lineIds: ['KRL_TANGERANG'], lat: -6.169939, lng: 106.680006, isTransitHub: false },
  { id: 'krl-batu-ceper', name: 'Batu Ceper', mode: 'KRL', line: 'Line Tangerang', lineIds: ['KRL_TANGERANG'], lat: -6.172494, lng: 106.664172, isTransitHub: false },
  { id: 'krl-tanah-tinggi', name: 'Tanah Tinggi', mode: 'KRL', line: 'Line Tangerang', lineIds: ['KRL_TANGERANG'], lat: -6.175100, lng: 106.649200, isTransitHub: false },
  { id: 'krl-tangerang', name: 'Tangerang', mode: 'KRL', line: 'Line Tangerang', lineIds: ['KRL_TANGERANG'], lat: -6.176700, lng: 106.632700, isTransitHub: false },

  // ── MRT Jakarta: Line Utara–Selatan (Metadata Jalur Layang & Bawah Tanah) ───
  { id: 'mrt-lebak-bulus', name: 'Lebak Bulus Grab', mode: 'MRT', line: 'North-South Line', lineIds: ['MRT_NS'], lat: -6.289380, lng: 106.774330, isTransitHub: false, trackType: 'elevated' },
  { id: 'mrt-fatmawati', name: 'Fatmawati Indomaret', mode: 'MRT', line: 'North-South Line', lineIds: ['MRT_NS'], lat: -6.292500, lng: 106.792500, isTransitHub: false, trackType: 'elevated' },
  { id: 'mrt-cipete-raya', name: 'Cipete Raya', mode: 'MRT', line: 'North-South Line', lineIds: ['MRT_NS'], lat: -6.277400, lng: 106.797500, isTransitHub: false, trackType: 'elevated' },
  { id: 'mrt-haji-nawi', name: 'Haji Nawi', mode: 'MRT', line: 'North-South Line', lineIds: ['MRT_NS'], lat: -6.266798, lng: 106.797316, isTransitHub: false, trackType: 'elevated' },
  { id: 'mrt-blok-a', name: 'Blok A', mode: 'MRT', line: 'North-South Line', lineIds: ['MRT_NS'], lat: -6.255584, lng: 106.797134, isTransitHub: false, trackType: 'elevated' },
  { id: 'mrt-blok-m', name: 'Blok M BCA', mode: 'MRT', line: 'North-South Line', lineIds: ['MRT_NS'], lat: -6.244300, lng: 106.798300, isTransitHub: true, hubGroup: 'BLOK_M', trackType: 'elevated' },
  { id: 'mrt-asean', name: 'ASEAN (Sisingamangaraja)', mode: 'MRT', line: 'North-South Line', lineIds: ['MRT_NS'], lat: -6.239085, lng: 106.798595, isTransitHub: true, hubGroup: 'CSW', trackType: 'elevated' },
  // Transisi Terowongan Bawah Tanah (Senayan s.d. Bundaran HI):
  { id: 'mrt-senayan', name: 'Senayan Mastercard', mode: 'MRT', line: 'North-South Line', lineIds: ['MRT_NS'], lat: -6.226900, lng: 106.802300, isTransitHub: false, trackType: 'underground' },
  { id: 'mrt-istora', name: 'Istora Mandiri', mode: 'MRT', line: 'North-South Line', lineIds: ['MRT_NS'], lat: -6.222300, lng: 106.808600, isTransitHub: false, trackType: 'underground' },
  { id: 'mrt-bendungan-hilir', name: 'Bendungan Hilir', mode: 'MRT', line: 'North-South Line', lineIds: ['MRT_NS'], lat: -6.215200, lng: 106.818000, isTransitHub: false, trackType: 'underground' },
  { id: 'mrt-setiabudi', name: 'Setiabudi Astra', mode: 'MRT', line: 'North-South Line', lineIds: ['MRT_NS'], lat: -6.208700, lng: 106.821500, isTransitHub: false, trackType: 'underground' },
  { id: 'mrt-dukuh-atas', name: 'Dukuh Atas BNI', mode: 'MRT', line: 'North-South Line', lineIds: ['MRT_NS'], lat: -6.200600, lng: 106.822700, isTransitHub: true, hubGroup: 'DUKUH_ATAS', trackType: 'underground' },
  { id: 'mrt-bundaran-hi', name: 'Bundaran HI Bank DKI', mode: 'MRT', line: 'North-South Line', lineIds: ['MRT_NS'], lat: -6.191800, lng: 106.823000, isTransitHub: true, hubGroup: 'BUNDARAN_HI', trackType: 'underground' },

  // ── LRT Jabodebek (Lengkap 18 Stasiun) ───────────────────────────────────────
  { id: 'lrt-dukuh-atas', name: 'Dukuh Atas', mode: 'LRT', line: 'Line Bekasi · Line Cibubur', lineIds: ['LRT_BEKASI', 'LRT_CIBUBUR'], lat: -6.204500, lng: 106.823600, isTransitHub: true, hubGroup: 'DUKUH_ATAS' },
  { id: 'lrt-setiabudi', name: 'Setiabudi', mode: 'LRT', line: 'Line Bekasi · Line Cibubur', lineIds: ['LRT_BEKASI', 'LRT_CIBUBUR'], lat: -6.209000, lng: 106.830000, isTransitHub: false },
  { id: 'lrt-rasuna-said', name: 'Rasuna Said', mode: 'LRT', line: 'Line Bekasi · Line Cibubur', lineIds: ['LRT_BEKASI', 'LRT_CIBUBUR'], lat: -6.221753, lng: 106.832261, isTransitHub: false },
  { id: 'lrt-kuningan', name: 'Kuningan', mode: 'LRT', line: 'Line Bekasi · Line Cibubur', lineIds: ['LRT_BEKASI', 'LRT_CIBUBUR'], lat: -6.229000, lng: 106.830000, isTransitHub: false },
  { id: 'lrt-pancoran', name: 'Pancoran', mode: 'LRT', line: 'Line Bekasi · Line Cibubur', lineIds: ['LRT_BEKASI', 'LRT_CIBUBUR'], lat: -6.242127, lng: 106.838469, isTransitHub: false },
  { id: 'lrt-cikoko', name: 'Cikoko', mode: 'LRT', line: 'Line Bekasi · Line Cibubur', lineIds: ['LRT_BEKASI', 'LRT_CIBUBUR'], lat: -6.243476, lng: 106.857102, isTransitHub: true, hubGroup: 'CAWANG' },
  { id: 'lrt-ciliwung', name: 'Ciliwung', mode: 'LRT', line: 'Line Bekasi · Line Cibubur', lineIds: ['LRT_BEKASI', 'LRT_CIBUBUR'], lat: -6.243900, lng: 106.859000, isTransitHub: false },
  { id: 'lrt-cawang', name: 'Cawang', mode: 'LRT', line: 'Line Bekasi · Line Cibubur', lineIds: ['LRT_BEKASI', 'LRT_CIBUBUR'], lat: -6.244600, lng: 106.860500, isTransitHub: true, hubGroup: 'CAWANG' },
  // Line Bekasi Cabang:
  { id: 'lrt-halim', name: 'Halim', mode: 'LRT', line: 'Line Bekasi', lineIds: ['LRT_BEKASI'], lat: -6.246471, lng: 106.885241, isTransitHub: true, hubGroup: 'HALIM' },
  { id: 'lrt-jati-bening', name: 'Jatibening Baru', mode: 'LRT', line: 'Line Bekasi', lineIds: ['LRT_BEKASI'], lat: -6.257500, lng: 106.928300, isTransitHub: false },
  { id: 'lrt-cikunir-1', name: 'Cikunir 1', mode: 'LRT', line: 'Line Bekasi', lineIds: ['LRT_BEKASI'], lat: -6.256240, lng: 106.950998, isTransitHub: false },
  { id: 'lrt-cikunir-2', name: 'Cikunir 2', mode: 'LRT', line: 'Line Bekasi', lineIds: ['LRT_BEKASI'], lat: -6.254512, lng: 106.963378, isTransitHub: false },
  { id: 'lrt-bekasi-barat', name: 'Bekasi Barat', mode: 'LRT', line: 'Line Bekasi', lineIds: ['LRT_BEKASI'], lat: -6.252926, lng: 106.990076, isTransitHub: false },
  { id: 'lrt-jatimulya', name: 'Jatimulya', mode: 'LRT', line: 'Line Bekasi', lineIds: ['LRT_BEKASI'], lat: -6.265400, lng: 107.019000, isTransitHub: false },
  // Line Cibubur Cabang:
  { id: 'lrt-tmii', name: 'TMII', mode: 'LRT', line: 'Line Cibubur', lineIds: ['LRT_CIBUBUR'], lat: -6.292500, lng: 106.880000, isTransitHub: false },
  { id: 'lrt-kampung-rambutan', name: 'Kampung Rambutan', mode: 'LRT', line: 'Line Cibubur', lineIds: ['LRT_CIBUBUR'], lat: -6.309541, lng: 106.884325, isTransitHub: false },
  { id: 'lrt-ciracas', name: 'Ciracas', mode: 'LRT', line: 'Line Cibubur', lineIds: ['LRT_CIBUBUR'], lat: -6.323700, lng: 106.886700, isTransitHub: false },
  { id: 'lrt-harjamukti', name: 'Harjamukti', mode: 'LRT', line: 'Line Cibubur', lineIds: ['LRT_CIBUBUR'], lat: -6.376200, lng: 106.896200, isTransitHub: false },

  // ── LRT Jakarta: Line Kelapa Gading (Lengkap 6 Stasiun) ───────────────────────
  { id: 'lrtj-pegangsaan-dua', name: 'Pegangsaan Dua', mode: 'LRT', line: 'Line Kelapa Gading', lineIds: ['LRT_JAKARTA'], lat: -6.155790, lng: 106.914240, isTransitHub: false },
  { id: 'lrtj-boulevard-utara', name: 'Boulevard Utara', mode: 'LRT', line: 'Line Kelapa Gading', lineIds: ['LRT_JAKARTA'], lat: -6.159400, lng: 106.906000, isTransitHub: false },
  { id: 'lrtj-boulevard-selatan', name: 'Boulevard Selatan', mode: 'LRT', line: 'Line Kelapa Gading', lineIds: ['LRT_JAKARTA'], lat: -6.168900, lng: 106.900000, isTransitHub: false },
  { id: 'lrtj-pulomas', name: 'Pulomas', mode: 'LRT', line: 'Line Kelapa Gading', lineIds: ['LRT_JAKARTA'], lat: -6.177500, lng: 106.894200, isTransitHub: false },
  { id: 'lrtj-equestrian', name: 'Equestrian', mode: 'LRT', line: 'Line Kelapa Gading', lineIds: ['LRT_JAKARTA'], lat: -6.184100, lng: 106.891300, isTransitHub: false },
  { id: 'lrtj-velodrome', name: 'Velodrome', mode: 'LRT', line: 'Line Kelapa Gading', lineIds: ['LRT_JAKARTA'], lat: -6.192580, lng: 106.891210, isTransitHub: false },

  // ── Transjakarta: Koridor 1 & Simpul Utama ─────────────────────────────────
  { id: 'tj-blok-m', name: 'Blok M', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.243700, lng: 106.800700, isTransitHub: true, hubGroup: 'BLOK_M' },
  { id: 'tj-kejaksaan-agung', name: 'Kejaksaan Agung (CSW)', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.240106, lng: 106.798374, isTransitHub: true, hubGroup: 'CSW' },
  { id: 'tj-masjid-agung', name: 'Masjid Agung', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.234800, lng: 106.799400, isTransitHub: false },
  { id: 'tj-bundaran-senayan', name: 'Bundaran Senayan', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.227500, lng: 106.801500, isTransitHub: false },
  { id: 'tj-senayan-bank-dki', name: 'Senayan (GBK)', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.224200, lng: 106.804200, isTransitHub: false },
  { id: 'tj-polda-metro-jaya', name: 'Polda Metro Jaya', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.221389, lng: 106.809722, isTransitHub: false },
  { id: 'tj-bendungan-hilir', name: 'Bendungan Hilir', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.216944, lng: 106.815278, isTransitHub: false },
  { id: 'tj-karet', name: 'Karet Sudirman', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.214731, lng: 106.818265, isTransitHub: false },
  { id: 'tj-dukuh-atas', name: 'Dukuh Atas', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.204000, lng: 106.822100, isTransitHub: true, hubGroup: 'DUKUH_ATAS' },
  { id: 'tj-tosari', name: 'Tosari', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.198600, lng: 106.823000, isTransitHub: false },
  { id: 'tj-bundaran-hi', name: 'Bundaran HI Astra', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.192500, lng: 106.822800, isTransitHub: true, hubGroup: 'BUNDARAN_HI' },
  { id: 'tj-mh-thamrin', name: 'M.H. Thamrin', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.187970, lng: 106.822970, isTransitHub: false },
  { id: 'tj-kebon-sirih', name: 'Kebon Sirih', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.182700, lng: 106.823000, isTransitHub: false },
  { id: 'tj-monas', name: 'Monumen Nasional (Monas)', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.175700, lng: 106.822700, isTransitHub: false },
  { id: 'tj-harmoni', name: 'Harmoni', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.165800, lng: 106.820500, isTransitHub: true, hubGroup: 'HARMONI' },
  { id: 'tj-sawah-besar', name: 'Sawah Besar', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.160300, lng: 106.819200, isTransitHub: false },
  { id: 'tj-mangga-besar', name: 'Mangga Besar', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.152100, lng: 106.817300, isTransitHub: false },
  { id: 'tj-taman-sari', name: 'Taman Sari (Olimpimo)', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.148100, lng: 106.816300, isTransitHub: false },
  { id: 'tj-glodok', name: 'Glodok', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.144100, lng: 106.815300, isTransitHub: false },
  { id: 'tj-kota', name: 'Kota', mode: 'TJ', line: 'Koridor 1', lineIds: ['TJ_K1'], lat: -6.137500, lng: 106.813300, isTransitHub: true, hubGroup: 'KOTA' },

  // Halte Transit & Terminus Penting Transjakarta:
  { id: 'tj-petojo', name: 'Petojo', mode: 'TJ', line: 'Koridor 8', lineIds: ['TJ_K1'], lat: -6.169976, lng: 106.816967, isTransitHub: false },
  { id: 'tj-semanggi', name: 'Semanggi', mode: 'TJ', line: 'Koridor 9', lineIds: ['TJ_K1'], lat: -6.220833, lng: 106.813056, isTransitHub: false },
  { id: 'tj-senayan-jcc', name: 'Gerbang Pemuda (JCC)', mode: 'TJ', line: 'Koridor 9', lineIds: ['TJ_K1'], lat: -6.213700, lng: 106.808100, isTransitHub: false },
  { id: 'tj-slipi-petamburan', name: 'Petamburan (Slipi)', mode: 'TJ', line: 'Koridor 9', lineIds: ['TJ_K1'], lat: -6.201900, lng: 106.800000, isTransitHub: false },
  { id: 'tj-slipi-kemanggisan', name: 'Kemanggisan', mode: 'TJ', line: 'Koridor 9', lineIds: ['TJ_K1'], lat: -6.190000, lng: 106.796900, isTransitHub: false },
  { id: 'tj-tomang-raya', name: 'Tomang Raya', mode: 'TJ', line: 'Koridor 8', lineIds: ['TJ_K1'], lat: -6.177000, lng: 106.800100, isTransitHub: false },
  { id: 'tj-pulo-gadung', name: 'Pulo Gadung', mode: 'TJ', line: 'Koridor 2', lineIds: ['TJ_K1'], lat: -6.183291, lng: 106.909009, isTransitHub: false },
  { id: 'tj-ragunan', name: 'Ragunan', mode: 'TJ', line: 'Koridor 6', lineIds: ['TJ_K1'], lat: -6.304990, lng: 106.820500, isTransitHub: false },
  { id: 'tj-pinang-ranti', name: 'Pinang Ranti', mode: 'TJ', line: 'Koridor 9', lineIds: ['TJ_K1'], lat: -6.291208, lng: 106.886471, isTransitHub: false },
  { id: 'tj-pgc', name: 'PGC (Cililitan)', mode: 'TJ', line: 'Koridor 10', lineIds: ['TJ_K1'], lat: -6.262500, lng: 106.866300, isTransitHub: false },
];

export const LINES: Record<LineId, TransitLine> = {
  KRL_CIKARANG: {
    id: 'KRL_CIKARANG',
    mode: 'KRL',
    name: 'Line Cikarang',
    stationIds: [
      'krl-cikarang',
      'krl-metland-telaga-murni',
      'krl-cibitung',
      'krl-tambun',
      'krl-bekasi-timur',
      'krl-bekasi',
      'krl-kranji',
      'krl-cakung',
      'krl-klender-baru',
      'krl-buaran',
      'krl-klender',
      'krl-jatinegara',
      'krl-matraman',
      'krl-manggarai',
      'krl-sudirman',
      'krl-sudirman-baru',
      'krl-karet',
      'krl-tanah-abang',
      'krl-duri',
      'krl-angke',
      'krl-kampung-bandan',
    ],
  },
  KRL_BOGOR: {
    id: 'KRL_BOGOR',
    mode: 'KRL',
    name: 'Line Bogor',
    stationIds: [
      'krl-jakarta-kota',
      'krl-jayakarta',
      'krl-mangga-besar',
      'krl-sawah-besar',
      'krl-juanda',
      'krl-gondangdia',
      'krl-cikini',
      'krl-manggarai',
      'krl-tebet',
      'krl-cawang',
      'krl-duren-kalibata',
      'krl-pasar-minggu-baru',
      'krl-pasar-minggu',
      'krl-tanjung-barat',
      'krl-lenteng-agung',
      'krl-universitas-pancasila',
      'krl-universitas-indonesia',
      'krl-pondok-cina',
      'krl-depok-baru',
      'krl-depok',
      'krl-citayam',
      'krl-bojong-gede',
      'krl-cilebut',
      'krl-bogor',
    ],
  },
  KRL_RANGKASBITUNG: {
    id: 'KRL_RANGKASBITUNG',
    mode: 'KRL',
    name: 'Line Rangkasbitung',
    stationIds: [
      'krl-tanah-abang',
      'krl-palmerah',
      'krl-kebayoran',
      'krl-pondok-ranji',
      'krl-jurangmangu',
      'krl-sudimara',
      'krl-rawa-buntu',
      'krl-serpong',
      'krl-cisauk',
      'krl-cicayur',
      'krl-parung-panjang',
      'krl-cilejit',
      'krl-daru',
      'krl-tenjo',
      'krl-tigaraksa',
      'krl-cikoya',
      'krl-maja',
      'krl-citeras',
      'krl-rangkasbitung',
    ],
  },
  KRL_TANGERANG: {
    id: 'KRL_TANGERANG',
    mode: 'KRL',
    name: 'Line Tangerang',
    stationIds: [
      'krl-duri',
      'krl-grogol',
      'krl-pesing',
      'krl-taman-kota',
      'krl-bojong-indah',
      'krl-rawa-buaya',
      'krl-kalideres',
      'krl-poris',
      'krl-batu-ceper',
      'krl-tanah-tinggi',
      'krl-tangerang',
    ],
  },
  MRT_NS: {
    id: 'MRT_NS',
    mode: 'MRT',
    name: 'North-South Line',
    stationIds: [
      'mrt-lebak-bulus',
      'mrt-fatmawati',
      'mrt-cipete-raya',
      'mrt-haji-nawi',
      'mrt-blok-a',
      'mrt-blok-m',
      'mrt-asean',
      'mrt-senayan',
      'mrt-istora',
      'mrt-bendungan-hilir',
      'mrt-setiabudi',
      'mrt-dukuh-atas',
      'mrt-bundaran-hi',
    ],
  },
  LRT_BEKASI: {
    id: 'LRT_BEKASI',
    mode: 'LRT',
    name: 'Line Bekasi',
    stationIds: [
      'lrt-dukuh-atas',
      'lrt-setiabudi',
      'lrt-rasuna-said',
      'lrt-kuningan',
      'lrt-pancoran',
      'lrt-cikoko',
      'lrt-ciliwung',
      'lrt-cawang',
      'lrt-halim',
      'lrt-jati-bening',
      'lrt-cikunir-1',
      'lrt-cikunir-2',
      'lrt-bekasi-barat',
      'lrt-jatimulya',
    ],
  },
  LRT_CIBUBUR: {
    id: 'LRT_CIBUBUR',
    mode: 'LRT',
    name: 'Line Cibubur',
    stationIds: [
      'lrt-dukuh-atas',
      'lrt-setiabudi',
      'lrt-rasuna-said',
      'lrt-kuningan',
      'lrt-pancoran',
      'lrt-cikoko',
      'lrt-ciliwung',
      'lrt-cawang',
      'lrt-tmii',
      'lrt-kampung-rambutan',
      'lrt-ciracas',
      'lrt-harjamukti',
    ],
  },
  LRT_JAKARTA: {
    id: 'LRT_JAKARTA',
    mode: 'LRT',
    name: 'Line Kelapa Gading',
    stationIds: [
      'lrtj-pegangsaan-dua',
      'lrtj-boulevard-utara',
      'lrtj-boulevard-selatan',
      'lrtj-pulomas',
      'lrtj-equestrian',
      'lrtj-velodrome',
    ],
  },
  TJ_K1: {
    id: 'TJ_K1',
    mode: 'TJ',
    name: 'Koridor 1 (Blok M - Kota)',
    stationIds: [
      'tj-blok-m',
      'tj-kejaksaan-agung',
      'tj-masjid-agung',
      'tj-bundaran-senayan',
      'tj-senayan-bank-dki',
      'tj-polda-metro-jaya',
      'tj-bendungan-hilir',
      'tj-karet',
      'tj-dukuh-atas',
      'tj-tosari',
      'tj-bundaran-hi',
      'tj-mh-thamrin',
      'tj-kebon-sirih',
      'tj-monas',
      'tj-harmoni',
      'tj-sawah-besar',
      'tj-mangga-besar',
      'tj-taman-sari',
      'tj-glodok',
      'tj-kota',
    ],
  },
};

const STATION_INDEX: Record<string, Station> = Object.fromEntries(STATIONS.map((s) => [s.id, s]));

export function getStation(id: string): Station {
  const s = STATION_INDEX[id];
  if (!s) throw new Error(`Stasiun tidak dikenal: ${id}`);
  return s;
}

export function findStation(id: string | null | undefined): Station | undefined {
  return id ? STATION_INDEX[id] : undefined;
}

export function stationsByMode(mode: TransitMode | 'ALL'): Station[] {
  return mode === 'ALL' ? STATIONS : STATIONS.filter((s) => s.mode === mode);
}

/** Label pendek "KRL Sudirman" untuk notifikasi & petunjuk transit. */
export function stationLabel(s: Station): string {
  return `${s.mode} ${s.name}`;
}

/**
 * Memberikan sebutan yang tepat dan inklusif berdasarkan moda:
 * - KRL, MRT, LRT -> "Stasiun"
 * - TJ -> "Halte"
 * - null / umum -> "Stasiun / Halte"
 */
/**
 * Estimasi waktu tempuh rata-rata antarstasiun MRT (dalam detik).
 * Rata-rata 2-3 menit per segmen (150 detik).
 */
export const MRT_SEGMENT_DURATION_SECONDS: Record<string, number> = {
  'mrt-lebak-bulus|mrt-fatmawati': 180,
  'mrt-fatmawati|mrt-cipete-raya': 150,
  'mrt-cipete-raya|mrt-haji-nawi': 120,
  'mrt-haji-nawi|mrt-blok-a': 120,
  'mrt-blok-a|mrt-blok-m': 120,
  'mrt-blok-m|mrt-asean': 90,
  // Titik transisi ke bawah tanah:
  'mrt-asean|mrt-senayan': 150,
  'mrt-senayan|mrt-istora': 120,
  'mrt-istora|mrt-bendungan-hilir': 120,
  'mrt-bendungan-hilir|mrt-setiabudi': 110,
  'mrt-setiabudi|mrt-dukuh-atas': 110,
  'mrt-dukuh-atas|mrt-bundaran-hi': 150,
};

/**
 * Hitung total estimasi waktu tempuh (detik) antar 2 stasiun MRT di lin Utara-Selatan.
 */
export function getMrtTravelTimeSeconds(fromStationId: string, toStationId: string): number {
  if (fromStationId === toStationId) return 0;
  const mrtLine = LINES.MRT_NS.stationIds;
  const fromIdx = mrtLine.indexOf(fromStationId);
  const toIdx = mrtLine.indexOf(toStationId);
  if (fromIdx === -1 || toIdx === -1) return 150; // default 2.5 menit jika di luar rute

  let totalSeconds = 0;
  const step = fromIdx < toIdx ? 1 : -1;
  let curr = fromIdx;
  while (curr !== toIdx) {
    const next = curr + step;
    const a = mrtLine[curr];
    const b = mrtLine[next];
    const key1 = `${a}|${b}`;
    const key2 = `${b}|${a}`;
    const segDuration = MRT_SEGMENT_DURATION_SECONDS[key1] || MRT_SEGMENT_DURATION_SECONDS[key2] || 150;
    totalSeconds += segDuration;
    curr = next;
  }
  return totalSeconds;
}

export function stopTerm(mode?: TransitMode | null, capitalized = true): string {
  if (mode === 'TJ') return capitalized ? 'Halte' : 'halte';
  if (mode === 'KRL' || mode === 'MRT' || mode === 'LRT') return capitalized ? 'Stasiun' : 'stasiun';
  return capitalized ? 'Stasiun / Halte' : 'stasiun atau halte';
}
