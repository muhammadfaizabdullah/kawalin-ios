import { LINES, STATIONS, findStation, getStation, stationLabel } from '../data/stations';
import type {
  AlarmStage,
  AlarmTriggerMode,
  DestinationTarget,
  LineId,
  PlannedRoute,
  RouteLeg,
  Station,
  StationOffsetOption,
  TransferPoint,
  TripConfig,
} from '../types/transit';
import { haversineDistance, type LatLng } from './haversine';

/**
 * Smart Transit Detection.
 *
 * Graf dibangun dari state (stasiun, lintas). Dijkstra memilih rute dengan biaya:
 *  - naik kereta/bus antarstasiun berurutan  = jarak (m) + 200 (biaya berhenti)
 *  - ganti lintas di stasiun yang sama       = 3.000 (setara ±3 km, menekan jumlah transit)
 *  - pindah moda jalan kaki dalam satu hub   = 3.000 + 3 × jarak jalan kaki
 * Hasilnya: rute dengan transit sesedikit mungkin, lalu jarak terpendek.
 */

const STOP_COST = 200;
const TRANSFER_PENALTY = 3000;
const WALK_FACTOR = 3;

type NodeKey = string; // `${stationId}|${lineId}`
interface Edge {
  to: NodeKey;
  cost: number;
}

const key = (stationId: string, lineId: LineId): NodeKey => `${stationId}|${lineId}`;
const parseKey = (k: NodeKey) => {
  const [stationId, lineId] = k.split('|') as [string, LineId];
  return { stationId, lineId };
};

function buildGraph(): Map<NodeKey, Edge[]> {
  const graph = new Map<NodeKey, Edge[]>();
  const add = (from: NodeKey, to: NodeKey, cost: number) => {
    const list = graph.get(from) ?? [];
    list.push({ to, cost });
    graph.set(from, list);
  };

  // 1. Tepi naik kendaraan sepanjang lintas (dua arah).
  for (const line of Object.values(LINES)) {
    for (let i = 0; i < line.stationIds.length - 1; i++) {
      const a = getStation(line.stationIds[i]);
      const b = getStation(line.stationIds[i + 1]);
      const cost = haversineDistance(a, b) + STOP_COST;
      add(key(a.id, line.id), key(b.id, line.id), cost);
      add(key(b.id, line.id), key(a.id, line.id), cost);
    }
  }

  // 2. Ganti lintas di stasiun yang sama (mis. Manggarai: Lin Bogor ⇄ Lin Cikarang).
  for (const s of STATIONS) {
    for (const l1 of s.lineIds) {
      for (const l2 of s.lineIds) {
        if (l1 !== l2) add(key(s.id, l1), key(s.id, l2), TRANSFER_PENALTY);
      }
    }
  }

  // 3. Pindah moda jalan kaki di dalam hub (mis. KRL Sudirman → MRT Dukuh Atas).
  const hubs = new Map<string, Station[]>();
  for (const s of STATIONS) {
    if (!s.hubGroup) continue;
    hubs.set(s.hubGroup, [...(hubs.get(s.hubGroup) ?? []), s]);
  }
  for (const members of hubs.values()) {
    for (const a of members) {
      for (const b of members) {
        if (a.id === b.id) continue;
        const walk = haversineDistance(a, b);
        for (const la of a.lineIds) {
          for (const lb of b.lineIds) {
            add(key(a.id, la), key(b.id, lb), TRANSFER_PENALTY + walk * WALK_FACTOR);
          }
        }
      }
    }
  }
  return graph;
}

const GRAPH = buildGraph();

/** Dijkstra sederhana (graf < 200 node, tidak perlu priority queue). */
function shortestPath(originId: string, destinationId: string): NodeKey[] | null {
  const origin = getStation(originId);
  const dest = getStation(destinationId);
  const dist = new Map<NodeKey, number>();
  const prev = new Map<NodeKey, NodeKey>();
  const visited = new Set<NodeKey>();

  for (const l of origin.lineIds) dist.set(key(origin.id, l), 0);
  const targets = new Set(dest.lineIds.map((l) => key(dest.id, l)));

  while (true) {
    let current: NodeKey | null = null;
    let best = Infinity;
    for (const [k, d] of dist) {
      if (!visited.has(k) && d < best) {
        best = d;
        current = k;
      }
    }
    if (current == null) return null;
    if (targets.has(current)) {
      const path: NodeKey[] = [current];
      let p = prev.get(current);
      while (p) {
        path.unshift(p);
        p = prev.get(p);
      }
      return path;
    }
    visited.add(current);
    for (const e of GRAPH.get(current) ?? []) {
      if (visited.has(e.to)) continue;
      const nd = best + e.cost;
      if (nd < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, nd);
        prev.set(e.to, current);
      }
    }
  }
}

/** Rencanakan rute lintas moda, termasuk titik transit otomatis. */
export function planRoute(originId: string, destinationId: string): PlannedRoute | null {
  if (originId === destinationId) return null;
  const path = shortestPath(originId, destinationId);
  if (!path || path.length === 0) return null;

  const legs: RouteLeg[] = [];
  const transfers: TransferPoint[] = [];
  const first = parseKey(path[0]);
  let leg: RouteLeg = makeLeg(first.lineId, [first.stationId]);

  for (let i = 1; i < path.length; i++) {
    const prev = parseKey(path[i - 1]);
    const cur = parseKey(path[i]);
    if (cur.lineId === prev.lineId && cur.stationId !== prev.stationId) {
      leg.stationIds.push(cur.stationId);
      continue;
    }
    // Ganti lintas atau jalan kaki → tutup leg, catat transit.
    legs.push(leg);
    transfers.push({ fromStationId: prev.stationId, toStationId: cur.stationId, walking: prev.stationId !== cur.stationId });
    leg = makeLeg(cur.lineId, [cur.stationId]);
  }
  legs.push(leg);

  // Rapikan leg satu-stasiun di awal (asal di hub, langsung jalan kaki ke moda lain).
  if (legs.length > 1 && legs[0].stationIds.length === 1) {
    legs.shift();
    transfers.shift();
    legs[0].stationIds.unshift(originId);
  }
  // Rapikan leg satu-stasiun di akhir (tujuan dicapai jalan kaki dari hub).
  if (legs.length > 1 && legs[legs.length - 1].stationIds.length === 1) {
    legs.pop();
    transfers.pop();
    legs[legs.length - 1].stationIds.push(destinationId);
  }

  return { originId, destinationId, legs, transfers };
}

function makeLeg(lineId: LineId, stationIds: string[]): RouteLeg {
  const line = LINES[lineId];
  return { lineId, mode: line.mode, lineName: line.name, stationIds };
}

/** Radius efektif: jangan lebih dari separuh panjang leg agar alarm tidak langsung bunyi saat berangkat. */
function effectiveRadius(chosen: number, legLengthM: number): number {
  if (!Number.isFinite(legLengthM) || legLengthM <= 0) return chosen;
  return Math.round(Math.min(chosen, Math.max(300, legLengthM * 0.5)));
}

function legLength(stationIds: string[]): number {
  if (stationIds.length < 2) return Infinity;
  return haversineDistance(getStation(stationIds[0]), getStation(stationIds[stationIds.length - 1]));
}

function dedupeConsecutive(ids: string[]): string[] {
  return ids.filter((id, i) => i === 0 || ids[i - 1] !== id);
}

/**
 * Hitung jumlah stasiun antara titik awal (origin) dan tujuan (destination) pada rute.
 * Mengembalikan jumlah lompatan stasiun (misal Cikarang -> Tambun = 3).
 */
export function getStationHopDistance(
  originId: string | null | undefined,
  destinationId: string,
): number {
  if (!originId || !destinationId || originId === destinationId) return 0;
  const route = planRoute(originId, destinationId);
  if (route && route.legs.length > 0) {
    const allIds = dedupeConsecutive(route.legs.flatMap((l) => l.stationIds));
    const originIdx = allIds.indexOf(originId);
    const destIdx = allIds.indexOf(destinationId);
    if (originIdx !== -1 && destIdx !== -1) {
      return Math.abs(destIdx - originIdx);
    }
  }

  // Fallback ke urutan lintas jika planRoute tidak mengembalikan
  const destStation = findStation(destinationId);
  if (destStation) {
    for (const lId of destStation.lineIds) {
      const line = LINES[lId];
      if (!line) continue;
      const oIdx = line.stationIds.indexOf(originId);
      const dIdx = line.stationIds.indexOf(destinationId);
      if (oIdx !== -1 && dIdx !== -1) {
        return Math.abs(dIdx - oIdx);
      }
    }
  }

  return Infinity;
}

/**
 * Cari stasiun pemicu (N stasiun sebelum tujuan) berdasarkan urutan stasiun pada rute/lintas.
 * Contoh: Jika tujuan Sudirman dan offset = 1 stasiun sebelum Sudirman dari arah Bekasi,
 * stasiun pemicunya adalah Manggarai.
 * Jika offset mencapai atau melewati titik awal (originId), kembalikan null untuk mencegah
 * alarm berbunyi tepat di titik keberangkatan!
 */
export function getOffsetStation(
  destinationId: string,
  legStationIds: string[] | null | undefined,
  offset: StationOffsetOption = 1,
  originId?: string | null,
): Station | null {
  if (!destinationId) return null;

  // 1. Jika ada legStationIds dari rute terencana
  if (legStationIds && legStationIds.length > 1) {
    const destIdx = legStationIds.indexOf(destinationId);
    if (destIdx > 0) {
      const targetIdx = destIdx - offset;
      // Jangan izinkan jika targetIdx <= 0 (artinya stasiun awal atau sebelum stasiun awal!)
      if (targetIdx > 0) {
        const found = getStation(legStationIds[targetIdx]);
        if (originId && found.id === originId) return null;
        return found;
      } else {
        return null;
      }
    }
  }

  // Jika ada originId, gunakan planRoute untuk mendapatkan rute pasti dari arah keberangkatan
  if (originId && originId !== destinationId) {
    const route = planRoute(originId, destinationId);
    if (route && route.legs.length > 0) {
      const allIds = dedupeConsecutive(route.legs.flatMap((l) => l.stationIds));
      const destIdx = allIds.indexOf(destinationId);
      if (destIdx > 0) {
        const targetIdx = destIdx - offset;
        if (targetIdx > 0) {
          const found = getStation(allIds[targetIdx]);
          if (found.id === originId) return null;
          return found;
        } else {
          return null;
        }
      }
    }
  }

  // 2. Fallback: Cari di semua lintas yang dilewati stasiun tujuan
  const destStation = findStation(destinationId);
  if (!destStation) return null;

  for (const lineId of destStation.lineIds) {
    const line = LINES[lineId];
    if (!line) continue;
    const idx = line.stationIds.indexOf(destinationId);
    if (idx !== -1) {
      if (idx >= offset) {
        const candidate = getStation(line.stationIds[idx - offset]);
        if (!originId || candidate.id !== originId) {
          return candidate;
        }
      }
    }
  }

  return null;
}

/**
 * Format label keterangan pengingat untuk ditampilkan di UI (misal "1 stasiun sebelum Sudirman (di Manggarai)")
 */
export function formatTriggerSummary(
  targetStationId: string,
  triggerMode: AlarmTriggerMode = 'distance',
  radius: number = 1000,
  stationOffset: StationOffsetOption = 1,
  legStationIds?: string[],
  originId?: string | null,
): string {
  if (triggerMode === 'station') {
    const offsetSt = getOffsetStation(targetStationId, legStationIds, stationOffset, originId);
    const destSt = findStation(targetStationId);
    const destName = destSt ? destSt.name : '';
    if (offsetSt) {
      return `${stationOffset} stasiun sblm ${destName} (di ${offsetSt.name})`;
    }
    return `${stationOffset} stasiun sebelum ${destName}`;
  }
  return radius >= 1000 ? `${radius / 1000} km` : `${radius} m`;
}

/**
 * Ubah rute menjadi tahapan alarm.
 * Mendukung tujuan tunggal maupun multiple tujuan (multi-stop),
 * serta alarm berdasarkan radius jarak (m) atau jumlah stasiun sebelumnya (offset).
 */
export function buildAlarmStages(config: TripConfig, route: PlannedRoute | null): AlarmStage[] {
  const targets: DestinationTarget[] =
    config.destinations && config.destinations.length > 0
      ? config.destinations
      : [
          {
            stationId: config.destinationId,
            radius: config.radius,
            triggerMode: config.triggerMode ?? 'distance',
            stationOffset: config.stationOffset ?? 1,
          },
        ];

  // Jika multi-stop (> 1 tujuan), buat tahapan per leg tujuan
  if (targets.length > 1) {
    const allStages: AlarmStage[] = [];
    let currentOriginId = config.originId;

    targets.forEach((target, stopIdx) => {
      const isFinalStop = stopIdx === targets.length - 1;
      const destStation = getStation(target.stationId);
      const subRoute = currentOriginId ? planRoute(currentOriginId, target.stationId) : null;
      const trigMode = target.triggerMode ?? config.triggerMode ?? 'distance';
      const offset = target.stationOffset ?? config.stationOffset ?? 1;

      if (!subRoute) {
        const legIds = currentOriginId ? [currentOriginId, destStation.id] : [destStation.id];
        const offsetStation = trigMode === 'station' ? getOffsetStation(destStation.id, legIds, offset, currentOriginId) : null;

        allStages.push({
          kind: isFinalStop ? 'final' : 'stop',
          stopNumber: stopIdx + 1,
          totalStops: targets.length,
          stationId: destStation.id,
          legStationIds: legIds,
          mode: destStation.mode,
          lineName: destStation.line,
          radius: target.radius,
          triggerMode: offsetStation ? trigMode : 'distance',
          stationOffset: offset,
          triggerStationId: offsetStation?.id,
          nextHint: !isFinalStop ? `Lanjut ke tujuan berikutnya: ${getStation(targets[stopIdx + 1].stationId).name}` : undefined,
        });
      } else {
        const legStages = subRoute.legs.map((leg, i): AlarmStage => {
          const isLastLegOfStop = i === subRoute.legs.length - 1;
          const legTargetId = leg.stationIds[leg.stationIds.length - 1];
          let nextHint: string | undefined;

          if (!isLastLegOfStop) {
            const t = subRoute.transfers[i];
            const nextLeg = subRoute.legs[i + 1];
            const next = getStation(t.toStationId);
            nextHint = t.walking
              ? `Jalan kaki ke ${stationLabel(next)}, lanjut ${nextLeg.mode} ${nextLeg.lineName}`
              : `Pindah peron ke ${nextLeg.mode} ${nextLeg.lineName}`;
          } else if (!isFinalStop) {
            const nextStop = getStation(targets[stopIdx + 1].stationId);
            nextHint = `Tujuan berikutnya: ${stationLabel(nextStop)}`;
          }

          const stageTrigMode = isLastLegOfStop ? trigMode : 'distance';
          const stageOffset = isLastLegOfStop ? offset : 1;
          const legOriginId = leg.stationIds[0];
          const offsetStation = stageTrigMode === 'station' ? getOffsetStation(legTargetId, leg.stationIds, stageOffset, legOriginId) : null;

          return {
            kind: !isLastLegOfStop ? 'transit' : isFinalStop ? 'final' : 'stop',
            stopNumber: stopIdx + 1,
            totalStops: targets.length,
            stationId: legTargetId,
            legStationIds: leg.stationIds,
            mode: leg.mode,
            lineName: leg.lineName,
            radius: effectiveRadius(target.radius, legLength(leg.stationIds)),
            triggerMode: offsetStation ? stageTrigMode : 'distance',
            stationOffset: stageOffset,
            triggerStationId: offsetStation?.id,
            nextHint,
          };
        });

        if (config.autoTransit && subRoute.transfers.length > 0) {
          allStages.push(...legStages);
        } else {
          // Hanya tahap akhir dari leg ini
          const last = legStages[legStages.length - 1];
          allStages.push(last);
        }
      }

      currentOriginId = target.stationId;
    });

    return allStages;
  }

  // Tujuan tunggal (Single Stop)
  const dest = getStation(config.destinationId);
  const singleTrigMode = config.triggerMode ?? (config.destinations?.[0]?.triggerMode) ?? 'distance';
  const singleOffset = config.stationOffset ?? (config.destinations?.[0]?.stationOffset) ?? 1;

  if (!route) {
    const origin = findStation(config.originId);
    const len = origin ? haversineDistance(origin, dest) : Infinity;
    const legIds = origin ? [origin.id, dest.id] : [dest.id];
    const offsetSt = singleTrigMode === 'station' ? getOffsetStation(dest.id, legIds, singleOffset, config.originId) : null;

    return [
      {
        kind: 'final',
        stopNumber: 1,
        totalStops: 1,
        stationId: dest.id,
        legStationIds: legIds,
        mode: dest.mode,
        lineName: dest.line,
        radius: effectiveRadius(config.radius, len),
        triggerMode: offsetSt ? singleTrigMode : 'distance',
        stationOffset: singleOffset,
        triggerStationId: offsetSt?.id,
      },
    ];
  }

  if (!config.autoTransit || route.transfers.length === 0) {
    const all = dedupeConsecutive(route.legs.flatMap((l) => l.stationIds));
    const last = route.legs[route.legs.length - 1];
    const offsetSt = singleTrigMode === 'station' ? getOffsetStation(dest.id, all, singleOffset, config.originId) : null;

    return [
      {
        kind: 'final',
        stopNumber: 1,
        totalStops: 1,
        stationId: dest.id,
        legStationIds: all,
        mode: last.mode,
        lineName: last.lineName,
        radius: effectiveRadius(config.radius, legLength(all)),
        triggerMode: offsetSt ? singleTrigMode : 'distance',
        stationOffset: singleOffset,
        triggerStationId: offsetSt?.id,
      },
    ];
  }

  return route.legs.map((leg, i): AlarmStage => {
    const isLast = i === route.legs.length - 1;
    const target = leg.stationIds[leg.stationIds.length - 1];
    let nextHint: string | undefined;
    if (!isLast) {
      const t = route.transfers[i];
      const nextLeg = route.legs[i + 1];
      const next = getStation(t.toStationId);
      nextHint = t.walking
        ? `Jalan kaki ke ${stationLabel(next)}, lanjut ${nextLeg.mode} ${nextLeg.lineName}`
        : `Pindah peron ke ${nextLeg.mode} ${nextLeg.lineName}`;
    }

    const stageTrigMode = isLast ? singleTrigMode : 'distance';
    const stageOffset = isLast ? singleOffset : 1;
    const legOriginId = leg.stationIds[0];
    const offsetSt = stageTrigMode === 'station' ? getOffsetStation(target, leg.stationIds, stageOffset, legOriginId) : null;

    return {
      kind: isLast ? 'final' : 'transit',
      stopNumber: 1,
      totalStops: 1,
      stationId: target,
      legStationIds: leg.stationIds,
      mode: leg.mode,
      lineName: leg.lineName,
      radius: effectiveRadius(config.radius, legLength(leg.stationIds)),
      triggerMode: offsetSt ? stageTrigMode : 'distance',
      stationOffset: stageOffset,
      triggerStationId: offsetSt?.id,
      nextHint,
    };
  });
}

/**
 * Koordinat berurutan sepanjang rel / jalur untuk digambar di peta (Polyline).
 */
export function getRouteCoordinates(
  originId: string | null,
  destinationIds: string[],
  userPos?: LatLng | null,
): LatLng[] {
  const coords: LatLng[] = [];

  if (userPos) {
    coords.push({ lat: userPos.lat, lng: userPos.lng });
  }

  if (destinationIds.length === 0) {
    if (originId) {
      const o = findStation(originId);
      if (o) coords.push({ lat: o.lat, lng: o.lng });
    }
    return coords;
  }

  let currOrigin = originId;

  for (const destId of destinationIds) {
    if (!currOrigin) {
      const d = findStation(destId);
      if (d) coords.push({ lat: d.lat, lng: d.lng });
      currOrigin = destId;
      continue;
    }

    const route = planRoute(currOrigin, destId);
    if (route) {
      for (const leg of route.legs) {
        for (const sId of leg.stationIds) {
          const s = getStation(sId);
          const last = coords[coords.length - 1];
          if (!last || last.lat !== s.lat || last.lng !== s.lng) {
            coords.push({ lat: s.lat, lng: s.lng });
          }
        }
      }
    } else {
      const d = findStation(destId);
      if (d) coords.push({ lat: d.lat, lng: d.lng });
    }

    currOrigin = destId;
  }

  return coords;
}

/** Stasiun terdekat dari posisi pengguna (offline, tanpa jaringan). */
export function nearestStation(
  pos: LatLng,
  poolOrFilter?: Station[] | ((s: Station) => boolean),
): { station: Station; distance: number } | null {
  let list = STATIONS;
  if (Array.isArray(poolOrFilter)) {
    list = poolOrFilter;
  } else if (typeof poolOrFilter === 'function') {
    list = STATIONS.filter(poolOrFilter);
  }

  let best: { station: Station; distance: number } | null = null;
  for (const s of list) {
    const d = haversineDistance(pos, s);
    if (!best || d < best.distance) best = { station: s, distance: d };
  }
  return best;
}

/** Indeks stasiun terdekat pada leg — stasiun sebelum indeks ini dianggap sudah dilewati. */
export function nearestIndexOnLeg(stationIds: string[], pos: LatLng): number {
  let bestIdx = 0;
  let bestD = Infinity;
  stationIds.forEach((id, i) => {
    const d = haversineDistance(pos, getStation(id));
    if (d < bestD) {
      bestD = d;
      bestIdx = i;
    }
  });
  return bestIdx;
}
