/**
 * Geometry validation, corridor continuity analysis, public reporter-location
 * coarsening, and resilient SVG viewport projection for Issue #5232.
 *
 * Handles geometry edge cases deterministically:
 * - Zero-length / same-endpoint segments (start === end)
 * - Out-of-bounds, NaN, or Infinity coordinates
 * - Disconnected segment chains (endNodeId !== next.startNodeId or spatial gap)
 * - Out-of-order / reversed links
 * - Overlapping or cyclic loops (A -> B -> A)
 * - Orphaned crossings or crossings outside corridor endpoints
 * - Collinear / single-point / empty bounding boxes during SVG projection
 * - Reporter location coarsening to protect personal/home coordinates on public maps
 */

import { coarsenCoordinate } from './catalog.js';

const EARTH_RADIUS_M = 6371000;

export function isValidCoordinate(point) {
  if (!point || typeof point !== 'object') return false;
  const lat = Number(point.lat);
  const lng = Number(point.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
  return true;
}

export function haversineMeters(a, b) {
  if (!isValidCoordinate(a) || !isValidCoordinate(b)) return null;
  const lat1 = (Number(a.lat) * Math.PI) / 180;
  const lat2 = (Number(b.lat) * Math.PI) / 180;
  const dLat = ((Number(b.lat) - Number(a.lat)) * Math.PI) / 180;
  const dLng = ((Number(b.lng) - Number(a.lng)) * Math.PI) / 180;
  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLng = Math.sin(dLng / 2);
  const h = sinHalfLat * sinHalfLat + Math.cos(lat1) * Math.cos(lat2) * sinHalfLng * sinHalfLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return Math.round(EARTH_RADIUS_M * c * 100) / 100;
}

/**
 * Validates individual segment or crossing geometry and surfaces edge-case codes.
 */
export function validateSegmentGeometry(record) {
  const issues = [];
  const warnings = [];
  const geometry = record?.geometry;

  if (!geometry || typeof geometry !== 'object') {
    return {
      valid: false,
      isDegenerate: true,
      computedDistanceMeters: null,
      issues: ['Segment geometry object is missing.'],
      warnings: [],
      edgeCaseCodes: ['MISSING_GEOMETRY'],
    };
  }

  const edgeCaseCodes = [];
  const hasStart = isValidCoordinate(geometry.start);
  const hasEnd = isValidCoordinate(geometry.end);

  if (!hasStart || !hasEnd) {
    edgeCaseCodes.push('INVALID_COORDINATES');
    issues.push('Start and end coordinates must be finite WGS-84 lat (-90..90) and lng (-180..180).');
    return {
      valid: false,
      isDegenerate: true,
      computedDistanceMeters: null,
      issues,
      warnings,
      edgeCaseCodes,
    };
  }

  if (Number(geometry.start.lat) === 0 && Number(geometry.start.lng) === 0) {
    edgeCaseCodes.push('NULL_ISLAND_COORDINATE');
    warnings.push('Start coordinate is at (0, 0); verify coordinate entry.');
  }

  const computedDistanceMeters = haversineMeters(geometry.start, geometry.end);
  const sameEndpoints =
    Number(geometry.start.lat) === Number(geometry.end.lat) &&
    Number(geometry.start.lng) === Number(geometry.end.lng);
  const sameNodeIds =
    Boolean(geometry.startNodeId) &&
    Boolean(geometry.endNodeId) &&
    String(geometry.startNodeId) === String(geometry.endNodeId);

  if (sameEndpoints || sameNodeIds || computedDistanceMeters === 0) {
    edgeCaseCodes.push('ZERO_LENGTH_SEGMENT');
    issues.push('Segment start and end resolve to the same point (zero-length degenerate segment).');
  }

  if (geometry.lengthMeters !== undefined && geometry.lengthMeters !== null) {
    const declared = Number(geometry.lengthMeters);
    if (!Number.isFinite(declared) || declared <= 0) {
      edgeCaseCodes.push('NON_POSITIVE_DECLARED_LENGTH');
      issues.push('Declared segment lengthMeters must be a positive finite number.');
    } else if (computedDistanceMeters !== null && computedDistanceMeters > 0) {
      const ratio = Math.abs(declared - computedDistanceMeters) / Math.max(declared, computedDistanceMeters);
      if (ratio > 0.5 && Math.abs(declared - computedDistanceMeters) > 25) {
        edgeCaseCodes.push('LENGTH_COORDINATE_MISMATCH');
        warnings.push(
          `Declared length (${declared}m) differs significantly from endpoint geodesic distance (${computedDistanceMeters}m).`
        );
      }
    }
  }

  if (geometry.clearWidthMeters !== undefined && geometry.clearWidthMeters !== null) {
    const cw = Number(geometry.clearWidthMeters);
    if (!Number.isFinite(cw) || cw < 0 || cw > 30) {
      edgeCaseCodes.push('INVALID_CLEAR_WIDTH');
      issues.push('Clear width must be between 0 and 30 metres.');
    } else if (cw > 0 && cw < 0.9) {
      edgeCaseCodes.push('SUB_WHEELCHAIR_WIDTH');
      warnings.push(`Clear width (${cw}m) is below 0.9m minimum single-wheelchair passage width.`);
    }
  }

  if (Array.isArray(geometry.polyline)) {
    if (geometry.polyline.length < 2) {
      edgeCaseCodes.push('INSUFFICIENT_POLYLINE_VERTICES');
      issues.push('Polyline geometry must include at least two coordinate vertices.');
    } else {
      const badVertex = geometry.polyline.some((pt) => !isValidCoordinate(pt));
      if (badVertex) {
        edgeCaseCodes.push('INVALID_POLYLINE_VERTEX');
        issues.push('Polyline contains one or more invalid coordinates.');
      }
    }
  }

  return {
    valid: issues.length === 0,
    isDegenerate: edgeCaseCodes.includes('ZERO_LENGTH_SEGMENT') || edgeCaseCodes.includes('INVALID_COORDINATES'),
    computedDistanceMeters,
    issues,
    warnings,
    edgeCaseCodes,
  };
}

/**
 * Protects reporter location before public map rendering or API broadcast.
 * Strips raw reporter coordinates/home addresses and returns coarsened corridor anchor data.
 */
export function protectReporterLocationForMap(rawLocation, segmentGeometry = null) {
  const anchor =
    (segmentGeometry && isValidCoordinate(segmentGeometry.midpoint) && segmentGeometry.midpoint) ||
    (segmentGeometry && isValidCoordinate(segmentGeometry.start) && segmentGeometry.start) ||
    rawLocation?.anchorCoords ||
    rawLocation?.publicDisplayCoords ||
    rawLocation?.reporterCoords ||
    null;

  const coarsened = coarsenCoordinate(anchor);
  return {
    publicDisplayCoords: coarsened,
    publicAnchorZone:
      typeof rawLocation?.publicAnchorZone === 'string' && rawLocation.publicAnchorZone.trim()
        ? rawLocation.publicAnchorZone.trim().slice(0, 120)
        : 'Coarsened corridor anchor (~250m grid)',
    precisionMeters: 250,
    reporterLocationProtected: true,
    rawLocationStripped: true,
  };
}

/**
 * Analyses a corridor of ordered segments & crossings for continuity gaps,
 * disconnected nodes, reversed chains, cycles, overlapping duplicates, and orphaned crossings.
 */
export function analyzeCorridorContinuity(records = [], { gapToleranceMeters = 10 } = {}) {
  const active = (Array.isArray(records) ? records : []).filter((r) => r && r.status !== 'archived');
  const sorted = [...active].sort((a, b) => (a.sequenceOrder ?? 0) - (b.sequenceOrder ?? 0));

  const gaps = [];
  const geometryWarnings = [];
  const edgeCasesDetected = new Set();
  const seenSpans = new Map();
  const visitedNodes = new Set();

  let previous = null;
  for (const record of sorted) {
    const check = validateSegmentGeometry(record);
    for (const code of check.edgeCaseCodes) edgeCasesDetected.add(code);
    for (const msg of [...check.issues, ...check.warnings]) {
      geometryWarnings.push({ stableId: record.stableId, message: msg });
    }

    const startId = record.geometry?.startNodeId;
    const endId = record.geometry?.endNodeId;
    if (startId && endId) {
      const unorderedKey = [startId, endId].sort().join('::');
      if (seenSpans.has(unorderedKey)) {
        edgeCasesDetected.add('OVERLAPPING_SEGMENT_SPAN');
        geometryWarnings.push({
          stableId: record.stableId,
          message: `Overlaps segment span ${unorderedKey} already covered by ${seenSpans.get(unorderedKey)}.`,
        });
      } else {
        seenSpans.set(unorderedKey, record.stableId);
      }

      if (visitedNodes.has(endId) && previous && endId !== previous.geometry?.endNodeId) {
        edgeCasesDetected.add('CORRIDOR_CYCLE_DETECTED');
        geometryWarnings.push({
          stableId: record.stableId,
          message: `Segment reconnects back to previously visited node ${endId} (cycle detected).`,
        });
      }
      visitedNodes.add(startId);
      visitedNodes.add(endId);
    }

    if (previous) {
      const prevEnd = previous.geometry?.endNodeId;
      const currStart = record.geometry?.startNodeId;
      const prevCoord = previous.geometry?.end;
      const currCoord = record.geometry?.start;
      const spatialGap = haversineMeters(prevCoord, currCoord);

      if (prevEnd && currStart && prevEnd !== currStart) {
        if (record.geometry?.endNodeId === prevEnd) {
          edgeCasesDetected.add('REVERSED_SEGMENT_ORIENTATION');
          geometryWarnings.push({
            stableId: record.stableId,
            message: `Segment appears reversed (${currStart} -> ${endId} following ${prevEnd}).`,
          });
        } else {
          edgeCasesDetected.add('DISCONNECTED_NODE_GAP');
          gaps.push({
            fromId: previous.stableId,
            toId: record.stableId,
            fromNodeId: prevEnd,
            toNodeId: currStart,
            gapMeters: spatialGap,
            reason: `Disconnected corridor nodes (${prevEnd} to ${currStart}).`,
          });
        }
      } else if (spatialGap !== null && spatialGap > gapToleranceMeters) {
        edgeCasesDetected.add('SPATIAL_DISCONTINUITY_GAP');
        gaps.push({
          fromId: previous.stableId,
          toId: record.stableId,
          fromNodeId: prevEnd || null,
          toNodeId: currStart || null,
          gapMeters: spatialGap,
          reason: `Endpoint gap of ${spatialGap}m exceeds ${gapToleranceMeters}m continuity tolerance.`,
        });
      }
    }

    if (record.recordType === 'crossing_gap' && record.relationships?.crossingIds?.length === 0) {
      const hasLinkedSegment = sorted.some(
        (other) =>
          other.stableId !== record.stableId &&
          (other.relationships?.crossingIds?.includes(record.stableId) ||
            other.geometry?.endNodeId === record.geometry?.startNodeId ||
            other.geometry?.startNodeId === record.geometry?.endNodeId)
      );
      if (!hasLinkedSegment) {
        edgeCasesDetected.add('ORPHANED_CROSSING');
        geometryWarnings.push({
          stableId: record.stableId,
          message: 'Crossing record is not attached to any adjacent footpath segment node.',
        });
      }
    }

    previous = record;
  }

  return {
    totalSegments: sorted.length,
    isContinuous: gaps.length === 0 && !edgeCasesDetected.has('DISCONNECTED_NODE_GAP') && !edgeCasesDetected.has('SPATIAL_DISCONTINUITY_GAP'),
    gapCount: gaps.length,
    gaps,
    geometryWarnings,
    edgeCasesDetected: [...edgeCasesDetected],
  };
}

/**
 * Projects lat/lng coordinates into bounded SVG viewport coordinates.
 * Guarantees finite non-NaN output for empty sets, single points, or collinear points.
 */
export function projectGeometryToSvg(records = [], { width = 760, height = 280, padding = 40 } = {}) {
  const safeWidth = Math.max(120, Number(width) || 760);
  const safeHeight = Math.max(120, Number(height) || 280);
  const safePad = Math.max(12, Math.min(padding, Math.floor(Math.min(safeWidth, safeHeight) / 4)));

  const drawable = (Array.isArray(records) ? records : []).filter(
    (r) => r && r.geometry && isValidCoordinate(r.geometry.start) && isValidCoordinate(r.geometry.end)
  );

  if (drawable.length === 0) {
    return {
      viewBox: `0 0 ${safeWidth} ${safeHeight}`,
      width: safeWidth,
      height: safeHeight,
      segments: [],
      isEmpty: true,
      isDegenerateBounds: false,
    };
  }

  const allPoints = [];
  for (const seg of drawable) {
    allPoints.push(seg.geometry.start, seg.geometry.end);
  }

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const pt of allPoints) {
    const lat = Number(pt.lat);
    const lng = Number(pt.lng);
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }

  const rawLatSpan = maxLat - minLat;
  const rawLngSpan = maxLng - minLng;
  const isDegenerateBounds = rawLatSpan < 1e-6 || rawLngSpan < 1e-6;

  // Pad degenerate single-point or strictly collinear bounds to prevent zero-division
  const latSpan = rawLatSpan < 1e-6 ? 0.002 : rawLatSpan;
  const lngSpan = rawLngSpan < 1e-6 ? 0.002 : rawLngSpan;
  const latBase = rawLatSpan < 1e-6 ? minLat - latSpan / 2 : minLat;
  const lngBase = rawLngSpan < 1e-6 ? minLng - lngSpan / 2 : minLng;

  const usableW = safeWidth - safePad * 2;
  const usableH = safeHeight - safePad * 2;

  const toXY = (pt) => {
    const x = safePad + ((Number(pt.lng) - lngBase) / lngSpan) * usableW;
    // Flip Y so higher latitude renders upward
    const y = safeHeight - safePad - ((Number(pt.lat) - latBase) / latSpan) * usableH;
    return {
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
    };
  };

  const segments = drawable.map((seg) => {
    const p1 = toXY(seg.geometry.start);
    const p2 = toXY(seg.geometry.end);
    const mid = {
      x: Number(((p1.x + p2.x) / 2).toFixed(2)),
      y: Number(((p1.y + p2.y) / 2).toFixed(2)),
    };
    const publicZones = (seg.communityObservations || [])
      .map((obs) => {
        const coords = obs.publicDisplayCoords || coarsenCoordinate(seg.geometry.midpoint || seg.geometry.start);
        if (!isValidCoordinate(coords)) return null;
        return {
          observationId: obs.id,
          ...toXY(coords),
          publicAnchorZone: obs.publicAnchorZone || 'Corridor midpoint zone (~250m)',
          reporterLocationProtected: true,
        };
      })
      .filter(Boolean);

    return {
      stableId: seg.stableId,
      title: seg.title,
      recordType: seg.recordType,
      continuityState: seg.continuityState,
      status: seg.status,
      p1,
      p2,
      mid,
      publicZones,
    };
  });

  return {
    viewBox: `0 0 ${safeWidth} ${safeHeight}`,
    width: safeWidth,
    height: safeHeight,
    segments,
    isEmpty: false,
    isDegenerateBounds,
  };
}
