import { Feather } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { colors, space } from '../theme/tokens';
import { generateTransitMapHtml, type MapMarker } from './map/mapHtml';

interface Props {
  userLocation?: { lat: number; lng: number } | null;
  markers: MapMarker[];
  routePolyline?: { lat: number; lng: number }[];
  routeColor?: string;
  height?: number | string;
  showAllStations?: boolean;
  showNetworkLines?: boolean;
  allowedMode?: import('../types/transit').TransitMode | null;
  onSelectStation?: (stationId: string) => void;
  onRemoveStation?: (stationId: string) => void;
  /** Dipanggil saat pengguna menyentuh/melepas peta agar ScrollView induk tidak mencuri gesture pinch/pan. */
  onTouchInteractionChange?: (active: boolean) => void;
}

export function TransitMap({
  userLocation,
  markers,
  routePolyline = [],
  routeColor = '#141413',
  height = 260,
  showAllStations = true,
  showNetworkLines = true,
  allowedMode,
  onSelectStation,
  onRemoveStation,
  onTouchInteractionChange,
}: Props) {
  const insets = useSafeAreaInsets();
  const inlineWebRef = useRef<React.ComponentRef<typeof WebView>>(null);
  const fullWebRef = useRef<React.ComponentRef<typeof WebView>>(null);
  const [fullscreen, setFullscreen] = useState(false);

  // Simpan lokasi awal saja untuk HTML agar update GPS berkala tidak me-reload seluruh peta & mereset zoom.
  const [initialUserLocation] = useState(() => userLocation);

  const html = useMemo(
    () =>
      generateTransitMapHtml({
        userLocation: initialUserLocation,
        markers,
        routePolyline,
        routeColor,
        showAllStations,
        showNetworkLines,
        allowedMode,
        hideHtmlZoom: true,
      }),
    [initialUserLocation, markers, routePolyline, routeColor, showAllStations, showNetworkLines, allowedMode],
  );

  // Perbarui titik biru lokasi GPS secara langsung di Leaflet tanpa me-reload WebView.
  useEffect(() => {
    if (!userLocation) return;
    const js = `if (window.updateUserLocation) { window.updateUserLocation(${Number(userLocation.lat)}, ${Number(userLocation.lng)}); } true;`;
    inlineWebRef.current?.injectJavaScript(js);
    fullWebRef.current?.injectJavaScript(js);
  }, [userLocation]);

  const handleZoomIn = (targetRef: React.RefObject<React.ComponentRef<typeof WebView> | null>) => {
    targetRef.current?.injectJavaScript('if (window.zoomInMap) { window.zoomInMap(); } true;');
  };

  const handleZoomOut = (targetRef: React.RefObject<React.ComponentRef<typeof WebView> | null>) => {
    targetRef.current?.injectJavaScript('if (window.zoomOutMap) { window.zoomOutMap(); } true;');
  };

  const handleMessage = (raw: string, isFullscreen: boolean) => {
    try {
      const data = JSON.parse(raw);
      if (data.type === 'MAP_TOUCH' && !isFullscreen) {
        onTouchInteractionChange?.(Boolean(data.active));
      } else if (data.type === 'SELECT_STATION' && data.stationId && onSelectStation) {
        onSelectStation(data.stationId);
      } else if (data.type === 'REMOVE_STATION' && data.stationId && onRemoveStation) {
        onRemoveStation(data.stationId);
      }
    } catch {
      // Abaikan non-json message
    }
  };

  return (
    <>
      <View
        style={[styles.container, { height }]}
        onTouchStart={() => onTouchInteractionChange?.(true)}
        onTouchEnd={() => onTouchInteractionChange?.(false)}
        onTouchCancel={() => onTouchInteractionChange?.(false)}
      >
        <WebView
          ref={inlineWebRef}
          originWhitelist={['*']}
          source={{ html }}
          style={styles.webview}
          javaScriptEnabled
          domStorageEnabled
          scrollEnabled={false}
          nestedScrollEnabled
          overScrollMode="never"
          scalesPageToFit={false}
          setBuiltInZoomControls={false}
          setDisplayZoomControls={false}
          onMessage={(event) => handleMessage(event.nativeEvent.data, false)}
        />

        {/* Tombol Native Zoom In / Out & Perbesar Layar Penuh */}
        <View style={styles.controlsWrap} pointerEvents="box-none">
          <Pressable
            onPress={() => {
              onTouchInteractionChange?.(false);
              setFullscreen(true);
            }}
            style={styles.controlSingleBtn}
            accessibilityRole="button"
            accessibilityLabel="Perbesar peta layar penuh"
          >
            <Feather name="maximize-2" size={16} color={colors.ink} />
          </Pressable>

          <View style={styles.zoomGroup}>
            <Pressable
              onPress={() => handleZoomIn(inlineWebRef)}
              style={[styles.zoomBtn, styles.zoomBtnTop]}
              accessibilityRole="button"
              accessibilityLabel="Perbesar peta"
            >
              <Feather name="plus" size={18} color={colors.ink} />
            </Pressable>
            <Pressable
              onPress={() => handleZoomOut(inlineWebRef)}
              style={styles.zoomBtn}
              accessibilityRole="button"
              accessibilityLabel="Perkecil peta"
            >
              <Feather name="minus" size={18} color={colors.ink} />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Modal Peta Layar Penuh (tanpa ScrollView sehingga cubit/geser 100% mulus) */}
      <Modal
        visible={fullscreen}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setFullscreen(false)}
      >
        <View style={[styles.modalRoot, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>Peta Rute Jabodetabek</Text>
              <Text style={styles.modalSub}>Cubit 2 jari atau gunakan tombol + / − untuk zoom</Text>
            </View>
            <Pressable
              onPress={() => setFullscreen(false)}
              style={styles.modalCloseBtn}
              accessibilityRole="button"
              accessibilityLabel="Tutup peta layar penuh"
            >
              <Feather name="x" size={20} color={colors.ink} />
            </Pressable>
          </View>

          <View style={styles.modalMapWrap}>
            <WebView
              ref={fullWebRef}
              originWhitelist={['*']}
              source={{ html }}
              style={styles.webview}
              javaScriptEnabled
              domStorageEnabled
              scrollEnabled={false}
              overScrollMode="never"
              scalesPageToFit={false}
              setBuiltInZoomControls={false}
              setDisplayZoomControls={false}
              onMessage={(event) => handleMessage(event.nativeEvent.data, true)}
            />

            <View style={[styles.controlsWrap, { bottom: 24, right: 14 }]} pointerEvents="box-none">
              <View style={styles.zoomGroup}>
                <Pressable
                  onPress={() => handleZoomIn(fullWebRef)}
                  style={[styles.zoomBtn, styles.zoomBtnLarge, styles.zoomBtnTop]}
                  accessibilityRole="button"
                  accessibilityLabel="Perbesar peta"
                >
                  <Feather name="plus" size={20} color={colors.ink} />
                </Pressable>
                <Pressable
                  onPress={() => handleZoomOut(fullWebRef)}
                  style={[styles.zoomBtn, styles.zoomBtnLarge]}
                  accessibilityRole="button"
                  accessibilityLabel="Perkecil peta"
                >
                  <Feather name="minus" size={20} color={colors.ink} />
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: colors.paper,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    position: 'relative',
  },
  webview: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  controlsWrap: {
    position: 'absolute',
    right: 10,
    bottom: 22,
    gap: 8,
    alignItems: 'center',
  },
  controlSingleBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
  },
  zoomGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
  },
  zoomBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  zoomBtnLarge: {
    width: 44,
    height: 44,
  },
  zoomBtnTop: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalRoot: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
  },
  modalSub: {
    fontSize: 12,
    color: colors.inkSecondary,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F0F0EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalMapWrap: {
    flex: 1,
    position: 'relative',
  },
});
