import { LINES, STATIONS } from '../../data/stations';
import type { TransitMode } from '../../types/transit';

export interface MapMarker {
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  mode?: TransitMode;
  stopNumber?: number;
  radius?: number;
  isOrigin?: boolean;
  isTransfer?: boolean;
  stationId?: string;
}

export interface MapHtmlOptions {
  userLocation?: { lat: number; lng: number } | null;
  markers: MapMarker[];
  routePolyline?: { lat: number; lng: number }[];
  routeColor?: string;
  showAllStations?: boolean;
  allowedMode?: TransitMode | null;
  showNetworkLines?: boolean;
  /** Sembunyikan tombol zoom HTML bawaan Leaflet jika sudah memakai tombol native. */
  hideHtmlZoom?: boolean;
}

const MODE_COLORS: Record<TransitMode, string> = {
  KRL: '#E1251B',
  MRT: '#005596',
  LRT: '#F37021',
  TJ: '#0099D8',
};

// Polylines untuk jalur transit utama Jabodetabek
function getNetworkPolylines() {
  const result: { mode: TransitMode; name: string; color: string; coords: [number, number][] }[] = [];
  for (const line of Object.values(LINES)) {
    const coords: [number, number][] = [];
    for (const sid of line.stationIds) {
      const s = STATIONS.find((st) => st.id === sid);
      if (s) coords.push([s.lat, s.lng]);
    }
    if (coords.length > 1) {
      result.push({
        mode: line.mode,
        name: line.name,
        color: MODE_COLORS[line.mode],
        coords,
      });
    }
  }
  return result;
}

const NETWORK_LINES = getNetworkPolylines();
const ALL_STATIONS_DATA = STATIONS.map((s) => ({
  id: s.id,
  name: s.name,
  mode: s.mode,
  line: s.line,
  lat: s.lat,
  lng: s.lng,
  isHub: s.isTransitHub,
}));

export function generateTransitMapHtml({
  userLocation,
  markers,
  routePolyline = [],
  routeColor = '#141413',
  showAllStations = true,
  allowedMode,
  showNetworkLines = true,
  hideHtmlZoom = false,
}: MapHtmlOptions): string {
  const jsonMarkers = JSON.stringify(markers);
  const jsonUser = JSON.stringify(userLocation ?? null);
  const jsonPolyline = JSON.stringify(routePolyline);
  const jsonStations = JSON.stringify(ALL_STATIONS_DATA);
  const jsonNetworkLines = JSON.stringify(NETWORK_LINES);
  const jsonAllowedMode = JSON.stringify(allowedMode ?? null);
  const jsonShowNetwork = JSON.stringify(showNetworkLines);

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #F6F6F4;
      touch-action: none;
      -webkit-user-select: none;
      user-select: none;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    
    /* Titik Lokasi Pengguna (Pulsing Dot) */
    .user-pulse-outer {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
    }
    .user-pulse {
      width: 16px;
      height: 16px;
      background: #007AFF;
      border: 3px solid #FFFFFF;
      border-radius: 50%;
      box-shadow: 0 0 10px rgba(0, 122, 255, 0.6);
      animation: pulse 2s infinite;
    }
    @keyframes pulse {
      0% { box-shadow: 0 0 0 0 rgba(0, 122, 255, 0.7); }
      70% { box-shadow: 0 0 0 14px rgba(0, 122, 255, 0); }
      100% { box-shadow: 0 0 0 0 rgba(0, 122, 255, 0); }
    }

    /* Pin Asal (Titik Berangkat) */
    .origin-badge-wrap {
      display: inline-flex;
      align-items: center;
      background: #141413;
      color: #FFFFFF;
      height: 26px;
      padding: 0 8px 0 5px;
      border-radius: 13px;
      border: 2px solid #FFFFFF;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.4);
      white-space: nowrap;
      font-size: 11px;
      font-weight: 800;
      gap: 5px;
      box-sizing: border-box;
    }
    .origin-circle {
      width: 16px;
      height: 16px;
      min-width: 16px;
      min-height: 16px;
      border-radius: 50%;
      background: #FFFFFF;
      color: #141413;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 900;
      line-height: 1;
      flex-shrink: 0;
      box-sizing: border-box;
    }

    /* Pin Tujuan */
    .dest-badge-wrap {
      display: inline-flex;
      align-items: center;
      color: #FFFFFF;
      height: 26px;
      padding: 0 4px 0 5px;
      border-radius: 13px;
      border: 2px solid #FFFFFF;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.4);
      white-space: nowrap;
      font-size: 11px;
      font-weight: 800;
      gap: 5px;
      box-sizing: border-box;
      pointer-events: auto;
    }
    .dest-delete-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: rgba(0, 0, 0, 0.35);
      color: #FFFFFF;
      font-size: 11px;
      font-weight: bold;
      line-height: 1;
      cursor: pointer;
      margin-left: 2px;
      transition: background 0.15s ease;
      user-select: none;
    }
    .dest-delete-btn:hover {
      background: rgba(0, 0, 0, 0.65);
    }
    .dest-delete-btn:active {
      transform: scale(0.9);
    }
    .dest-circle {
      width: 16px;
      height: 16px;
      min-width: 16px;
      min-height: 16px;
      border-radius: 50%;
      background: #FFFFFF;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 900;
      line-height: 1;
      flex-shrink: 0;
      box-sizing: border-box;
    }

    /* Pin Stasiun Transit */
    .transfer-badge-wrap {
      display: inline-flex;
      align-items: center;
      background: #D97706;
      color: #FFFFFF;
      height: 26px;
      padding: 0 8px 0 5px;
      border-radius: 13px;
      border: 2px solid #FFFFFF;
      box-shadow: 0 4px 10px rgba(217, 119, 6, 0.5);
      white-space: nowrap;
      font-size: 10px;
      font-weight: 800;
      gap: 5px;
      box-sizing: border-box;
    }
    .transfer-circle {
      width: 16px;
      height: 16px;
      min-width: 16px;
      min-height: 16px;
      border-radius: 50%;
      background: #FFFFFF;
      color: #D97706;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 900;
      line-height: 1;
      flex-shrink: 0;
      box-sizing: border-box;
    }

    /* Titik Stasiun Jaringan (Putih bersih dengan border warna moda) */
    .station-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #FFFFFF !important;
      border: 2.5px solid;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
      cursor: pointer;
      transition: transform 0.15s ease;
    }
    .station-dot:hover {
      transform: scale(1.6);
    }
    .station-hub-dot {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #FFFFFF !important;
      border: 3.5px solid #141413;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.5);
      cursor: pointer;
    }

    /* Popup Styling */
    .leaflet-popup-content-wrapper {
      background: #FFFFFF;
      border: 1px solid #E2E2DF;
      border-radius: 6px;
      box-shadow: 0 6px 16px rgba(20, 20, 19, 0.14);
      padding: 0;
      overflow: hidden;
    }
    .leaflet-popup-content {
      margin: 10px 12px;
      line-height: 1.35;
      font-size: 13px;
      font-weight: 700;
      color: #141413;
    }
    .popup-badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 3px;
      color: #FFFFFF;
      font-size: 10px;
      font-weight: 800;
      margin-bottom: 4px;
    }
    .popup-sub {
      font-size: 11px;
      font-weight: 500;
      color: #686863;
      margin-top: 3px;
    }
    .popup-btn {
      margin-top: 8px;
      display: block;
      width: 100%;
      padding: 6px 8px;
      background: #141413;
      color: #FFFFFF;
      border: none;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 800;
      cursor: pointer;
      text-align: center;
    }
    .leaflet-control-zoom {
      border: 1px solid #E2E2DF !important;
      border-radius: 10px !important;
      overflow: hidden;
      box-shadow: 0 4px 12px rgba(0,0,0,0.16) !important;
      margin-bottom: 10px !important;
      margin-right: 10px !important;
    }
    .leaflet-control-zoom a {
      background-color: #FFFFFF !important;
      color: #141413 !important;
      width: 38px !important;
      height: 38px !important;
      line-height: 36px !important;
      font-size: 20px !important;
      font-weight: 700 !important;
    }
    .leaflet-control-zoom a:active {
      background-color: #F0F0EE !important;
    }
    .leaflet-control-attribution {
      font-size: 9px !important;
      background: rgba(255, 255, 255, 0.85) !important;
      color: #686863 !important;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const user = ${jsonUser};
    const markers = ${jsonMarkers};
    const polylineCoords = ${jsonPolyline};
    const allStations = ${jsonStations};
    const networkLines = ${jsonNetworkLines};
    const showStations = ${showAllStations};
    const allowedMode = ${jsonAllowedMode};

    const isWithinJabodetabek = (lat, lng) => lat >= -6.9 && lat <= -5.8 && lng >= 106.3 && lng <= 107.4;

    const userInJkt = user && user.lat && isWithinJabodetabek(user.lat, user.lng);
    const defaultCenter = userInJkt ? [user.lat, user.lng] : [-6.2088, 106.8456];

    const map = L.map('map', {
      zoomControl: false,
      attributionControl: true,
      minZoom: 10,
      maxZoom: 18,
      zoomSnap: 0.25,
      zoomDelta: 0.75,
      wheelDebounceTime: 40,
      wheelPxPerZoomLevel: 60,
      touchZoom: true,
      doubleClickZoom: true,
      dragging: true,
      inertia: true,
      inertiaDeceleration: 2400,
      bounceAtZoomLimits: false,
      tapTolerance: 15
    }).setView(defaultCenter, 13);

    ${hideHtmlZoom ? '' : "L.control.zoom({ position: 'bottomright' }).addTo(map);"}

    window.zoomInMap = function() {
      map.zoomIn(1, { animate: true });
    };
    window.zoomOutMap = function() {
      map.zoomOut(1, { animate: true });
    };

    // Beritahu React Native saat jari menyentuh peta agar ScrollView induk tidak mencuri gesture pinch/pan
    function notifyTouch(active) {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_TOUCH', active: active }));
      }
    }
    const mapEl = document.getElementById('map');
    if (mapEl) {
      mapEl.addEventListener('touchstart', function() { notifyTouch(true); }, { passive: true });
      mapEl.addEventListener('touchend', function(e) {
        if (!e.touches || e.touches.length === 0) notifyTouch(false);
      }, { passive: true });
      mapEl.addEventListener('touchcancel', function() { notifyTouch(false); }, { passive: true });
    }

    // OpenStreetMap Standard Tiles (Bebas API Key, kaya detail jalan, gedung, sungai, & rel)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'
    }).addTo(map);

    const boundsGroup = [];

    const showNetwork = ${jsonShowNetwork};

    // 1. Gambar Koridor Jalur Transit Jabodetabek
    if (showNetwork) {
      networkLines.forEach(l => {
        // Jika mode tertentu sedang aktif (mis. KRL), sembunyikan total mode lain (MRT, LRT, TJ)
        if (allowedMode && l.mode !== allowedMode) return;

        // Semua line jaringan dasar dibuat abu-abu jelas tapi tetap tidak bold
        // Jalur berwarna bold HANYA rute aktif pilihan pengguna di bawah (point 2)
        const lineColor = allowedMode ? '#71717A' : l.color;
        const lineWeight = allowedMode ? 3.5 : 3;
        const lineOpacity = allowedMode ? 0.85 : 0.8;

        L.polyline(l.coords, {
          color: lineColor,
          weight: lineWeight,
          opacity: lineOpacity,
          lineCap: 'round',
          lineJoin: 'round'
        }).addTo(map);
      });
    }

    // 2. Gambar Rute Aktif Pilihan Pengguna (Garis Bold Tebal di Atas Peta)
    if (polylineCoords.length > 1) {
      const latlngs = polylineCoords.map(p => [p.lat, p.lng]);
      
      // Halo putih pembatas luar agar garis tebal terlihat sangat kontras
      L.polyline(latlngs, {
        color: '#FFFFFF',
        weight: 10,
        opacity: 0.9,
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map);

      // Garis rute utama yang dipilih
      L.polyline(latlngs, {
        color: '${routeColor}',
        weight: 6,
        opacity: 1.0,
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map);

      latlngs.forEach(ll => boundsGroup.push(ll));
    }

    // 3. Gambar Stasiun Jaringan (Digambar SETELAH garis rute agar titik stasiun berada di ATAS dan TIDAK KETUTUPAN)
    if (showStations) {
      allStations.forEach(s => {
        // Jika mode tertentu sedang aktif (mis. KRL), sembunyikan total stasiun moda lain
        if (allowedMode && s.mode !== allowedMode) return;

        // Cek apakah stasiun ini sedang menjadi target aktif (Asal/Tujuan/Transit)
        const isSelected = markers.some(m => m.lat === s.lat && m.lng === s.lng);
        if (isSelected) return; // akan digambar oleh marker target khusus

        const color = allowedMode ? '#71717A' : lColor(s.mode);
        const dotClass = s.isHub ? 'station-hub-dot' : 'station-dot';
        const iconSize = s.isHub ? [12, 12] : [8, 8];
        const anchor = s.isHub ? [6, 6] : [4, 4];
        const opacity = allowedMode ? 0.9 : 1.0;

        const dotIcon = L.divIcon({
          className: 'station-dot-wrap',
          html: '<div class="' + dotClass + '" style="border-color: ' + color + '; opacity: ' + opacity + ';"></div>',
          iconSize: iconSize,
          iconAnchor: anchor
        });

        // zIndexOffset tinggi agar titik stasiun selalu berada di atas polyline
        const m = L.marker([s.lat, s.lng], { icon: dotIcon, opacity: opacity, zIndexOffset: 500 }).addTo(map);

        const term = s.mode === 'TJ' ? 'Halte' : 'Stasiun';
        const actionHtml = '<button class="popup-btn" onclick="selectStation(\\'' + s.id + '\\')">+ Pilih ' + term + ' Ini</button>';

        const popupContent = 
          '<span class="popup-badge" style="background-color:' + color + ';">' + s.mode + '</span>' +
          '<div><b>' + s.name + '</b></div>' +
          '<div class="popup-sub">' + s.line + '</div>' +
          actionHtml;
        
        m.bindPopup(popupContent);
      });
    }

    // 4. Marker Asal, Tujuan, & Transit (Dengan label teks penanda)
    markers.forEach(m => {
      const color = lColor(m.mode);
      let iconHtml = '';

      if (m.isOrigin) {
        iconHtml = '<div class="origin-badge-wrap"><span class="origin-circle">A</span><span>Berangkat</span></div>';
      } else if (m.isTransfer) {
        iconHtml = '<div class="transfer-badge-wrap"><span class="transfer-circle">⇄</span><span>Transit</span></div>';
      } else {
        const num = m.stopNumber ? m.stopNumber : '✓';
        const stId = m.stationId || '';
        const deleteBtnHtml = stId 
          ? '<span class="dest-delete-btn" onclick="event.stopPropagation(); removeStation(\\'' + stId + '\\')" title="Hapus tujuan">✕</span>' 
          : '';
        iconHtml = '<div class="dest-badge-wrap" style="background-color: ' + color + ';"><span class="dest-circle" style="color: ' + color + ';">' + num + '</span><span>Tujuan</span>' + deleteBtnHtml + '</div>';
      }

      const icon = L.divIcon({
        className: 'custom-pin-wrap',
        html: iconHtml,
        iconSize: null,
        popupAnchor: [0, -13]
      });

      const marker = L.marker([m.lat, m.lng], { icon: icon }).addTo(map);
      const sub = m.subtitle ? '<div class="popup-sub">' + m.subtitle + '</div>' : '';
      marker.bindPopup('<b>' + m.title + '</b>' + sub);

      // Lingkaran Geofence Radius Alarm
      if (m.radius && m.radius > 0) {
        L.circle([m.lat, m.lng], {
          radius: m.radius,
          color: color,
          weight: 2,
          opacity: 0.8,
          fillColor: color,
          fillOpacity: 0.18
        }).addTo(map);
      }

      boundsGroup.push([m.lat, m.lng]);
    });

    // 5. Posisi GPS Pengguna (bisa diperbarui langsung tanpa reload peta)
    let userMarker = null;
    const userIcon = L.divIcon({
      className: 'user-marker-wrap',
      html: '<div class="user-pulse-outer"><div class="user-pulse"></div></div>',
      iconSize: [22, 22],
      iconAnchor: [11, 11]
    });
    if (user && user.lat && user.lng) {
      userMarker = L.marker([user.lat, user.lng], { icon: userIcon, zIndexOffset: 1000 })
        .addTo(map)
        .bindPopup('<b>Lokasi Anda Sekarang</b>');

      if (userInJkt) {
        boundsGroup.push([user.lat, user.lng]);
      }
    }

    window.updateUserLocation = function(lat, lng) {
      if (typeof lat !== 'number' || typeof lng !== 'number') return;
      if (userMarker) {
        userMarker.setLatLng([lat, lng]);
      } else {
        userMarker = L.marker([lat, lng], { icon: userIcon, zIndexOffset: 1000 })
          .addTo(map)
          .bindPopup('<b>Lokasi Anda Sekarang</b>');
      }
    };

    // 6. Atur Zoom & Bounds (Fokus Jabodetabek)
    if (boundsGroup.length > 1) {
      map.fitBounds(boundsGroup, { padding: [30, 30], maxZoom: 15 });
    } else if (boundsGroup.length === 1) {
      map.setView(boundsGroup[0], 14);
    } else {
      map.setView([-6.2088, 106.8456], 13);
    }

    function lColor(mode) {
      if (mode === 'KRL') return '#E1251B';
      if (mode === 'MRT') return '#005596';
      if (mode === 'LRT') return '#F37021';
      if (mode === 'TJ') return '#0099D8';
      return '#141413';
    }

    function selectStation(stationId) {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'SELECT_STATION', stationId: stationId }));
      } else if (window.parent) {
        window.parent.postMessage({ type: 'SELECT_STATION', stationId: stationId }, '*');
      }
    }

    function removeStation(stationId) {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'REMOVE_STATION', stationId: stationId }));
      } else if (window.parent) {
        window.parent.postMessage({ type: 'REMOVE_STATION', stationId: stationId }, '*');
      }
    }
  </script>
</body>
</html>`;
}
