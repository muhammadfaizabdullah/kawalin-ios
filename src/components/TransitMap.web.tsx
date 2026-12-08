import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme/tokens';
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
}: Props) {
  const html = useMemo(
    () =>
      generateTransitMapHtml({
        userLocation,
        markers,
        routePolyline,
        routeColor,
        showAllStations,
        showNetworkLines,
        allowedMode,
      }),
    [userLocation, markers, routePolyline, routeColor, showAllStations, showNetworkLines, allowedMode],
  );

  useEffect(() => {
    const handleMsg = (e: MessageEvent) => {
      if (e.data) {
        if (e.data.type === 'SELECT_STATION' && e.data.stationId && onSelectStation) {
          onSelectStation(e.data.stationId);
        } else if (e.data.type === 'REMOVE_STATION' && e.data.stationId && onRemoveStation) {
          onRemoveStation(e.data.stationId);
        }
      }
    };
    window.addEventListener('message', handleMsg);
    return () => window.removeEventListener('message', handleMsg);
  }, [onSelectStation, onRemoveStation]);

  return (
    <View style={[styles.container, { height }]}>
      <iframe
        srcDoc={html}
        scrolling="no"
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
          overflow: 'hidden',
          backgroundColor: colors.paper,
        }}
        title="Peta Rute Transit"
      />
    </View>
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
  },
});
