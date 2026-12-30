import { describe, expect, it } from 'vitest';
import {
  analyzeCorridorContinuity,
  haversineMeters,
  isValidCoordinate,
  projectGeometryToSvg,
  protectReporterLocationForMap,
  validateSegmentGeometry,
} from './geometry.js';
import { GEOMETRY_EDGE_CASE_RECORDS } from './fixtures.js';

describe('5232 Geometry Edge Cases & Reporter Location Protection', () => {
  it('validates WGS-84 coordinates and rejects NaN, Infinity, and out-of-range values', () => {
    expect(isValidCoordinate({ lat: 12.97, lng: 77.64 })).toBe(true);
    expect(isValidCoordinate({ lat: 95, lng: 77 })).toBe(false);
    expect(isValidCoordinate({ lat: 12, lng: -181 })).toBe(false);
    expect(isValidCoordinate({ lat: NaN, lng: 77 })).toBe(false);
    expect(isValidCoordinate({ lat: 12, lng: Infinity })).toBe(false);
    expect(isValidCoordinate(null)).toBe(false);
  });

  it('detects zero-length / same-endpoint degenerate segments and invalid lengths', () => {
    const res = validateSegmentGeometry(GEOMETRY_EDGE_CASE_RECORDS.zeroLength);
    expect(res.valid).toBe(false);
    expect(res.isDegenerate).toBe(true);
    expect(res.edgeCaseCodes).toContain('ZERO_LENGTH_SEGMENT');
    expect(res.edgeCaseCodes).toContain('NON_POSITIVE_DECLARED_LENGTH');
  });

  it('detects invalid/out-of-bounds coordinates and bad polylines', () => {
    const invalidRes = validateSegmentGeometry(GEOMETRY_EDGE_CASE_RECORDS.invalidCoords);
    expect(invalidRes.valid).toBe(false);
    expect(invalidRes.edgeCaseCodes).toContain('INVALID_COORDINATES');

    const polyRes = validateSegmentGeometry({
      geometry: {
        start: { lat: 12.97, lng: 77.64 },
        end: { lat: 12.971, lng: 77.641 },
        polyline: [{ lat: 12.97, lng: 77.64 }],
      },
    });
    expect(polyRes.valid).toBe(false);
    expect(polyRes.edgeCaseCodes).toContain('INSUFFICIENT_POLYLINE_VERTICES');
  });

  it('flags sub-wheelchair clear widths and declared-length mismatches', () => {
    const res = validateSegmentGeometry({
      geometry: {
        startNodeId: 'A',
        endNodeId: 'B',
        start: { lat: 12.97, lng: 77.64 },
        end: { lat: 12.971, lng: 77.641 },
        lengthMeters: 950,
        clearWidthMeters: 0.75,
      },
    });
    expect(res.valid).toBe(true);
    expect(res.edgeCaseCodes).toContain('LENGTH_COORDINATE_MISMATCH');
    expect(res.edgeCaseCodes).toContain('SUB_WHEELCHAIR_WIDTH');
  });

  it('detects disconnected nodes, spatial gaps, reversed links, overlapping spans, cycles, and orphaned crossings', () => {
    const disconnected = analyzeCorridorContinuity([
      GEOMETRY_EDGE_CASE_RECORDS.disconnectedA,
      GEOMETRY_EDGE_CASE_RECORDS.disconnectedB,
    ]);
    expect(disconnected.isContinuous).toBe(false);
    expect(disconnected.gapCount).toBe(1);
    expect(disconnected.edgeCasesDetected).toContain('DISCONNECTED_NODE_GAP');

    const cycleAndOverlap = analyzeCorridorContinuity([
      {
        stableId: 'SEG-1',
        sequenceOrder: 1,
        recordType: 'footpath_segment',
        geometry: {
          startNodeId: 'N-1',
          endNodeId: 'N-2',
          start: { lat: 12.97, lng: 77.64 },
          end: { lat: 12.971, lng: 77.64 },
        },
      },
      {
        stableId: 'SEG-2',
        sequenceOrder: 2,
        recordType: 'footpath_segment',
        geometry: {
          startNodeId: 'N-2',
          endNodeId: 'N-1',
          start: { lat: 12.971, lng: 77.64 },
          end: { lat: 12.97, lng: 77.64 },
        },
      },
      GEOMETRY_EDGE_CASE_RECORDS.orphanedCrossing,
    ]);
    expect(cycleAndOverlap.edgeCasesDetected).toContain('OVERLAPPING_SEGMENT_SPAN');
    expect(cycleAndOverlap.edgeCasesDetected).toContain('CORRIDOR_CYCLE_DETECTED');
    expect(cycleAndOverlap.edgeCasesDetected).toContain('ORPHANED_CROSSING');
  });

  it('projects empty, single-point, and collinear segments to finite SVG coordinates without NaN', () => {
    const emptyProj = projectGeometryToSvg([]);
    expect(emptyProj.isEmpty).toBe(true);
    expect(emptyProj.segments).toEqual([]);

    const collinearProj = projectGeometryToSvg(GEOMETRY_EDGE_CASE_RECORDS.collinearPair);
    expect(collinearProj.isDegenerateBounds).toBe(true);
    expect(Number.isFinite(collinearProj.segments[0].p1.x)).toBe(true);
    expect(Number.isFinite(collinearProj.segments[0].p1.y)).toBe(true);
    expect(Number.isFinite(collinearProj.segments[0].p2.x)).toBe(true);
    expect(Number.isFinite(collinearProj.segments[0].p2.y)).toBe(true);

    const zeroSpanProj = projectGeometryToSvg([
      {
        ...GEOMETRY_EDGE_CASE_RECORDS.zeroLength,
        continuityState: 'unassessed',
        status: 'draft',
      },
    ]);
    expect(zeroSpanProj.isDegenerateBounds).toBe(true);
    expect(Number.isNaN(zeroSpanProj.segments[0].mid.x)).toBe(false);
    expect(Number.isNaN(zeroSpanProj.segments[0].mid.y)).toBe(false);
  });

  it('coarsens reporter coordinates to protect exact location on the public map', () => {
    const exactReporterCoord = { lat: 12.9784329, lng: 77.6387918 };
    const protectedLoc = protectReporterLocationForMap({
      reporterCoords: exactReporterCoord,
      publicAnchorZone: 'Indiranagar Junction (~250m grid)',
    });
    expect(protectedLoc.reporterLocationProtected).toBe(true);
    expect(protectedLoc.rawLocationStripped).toBe(true);
    expect(protectedLoc.precisionMeters).toBe(250);
    expect(protectedLoc.publicDisplayCoords.lat).not.toBe(exactReporterCoord.lat);
    expect(protectedLoc.publicDisplayCoords.lng).not.toBe(exactReporterCoord.lng);
    expect(haversineMeters(exactReporterCoord, exactReporterCoord)).toBe(0);
  });
});
