import { describe, it, expect } from 'vitest';
import {
  AUTHORITY_LEVEL,
  NATIONAL_AUTHORITIES,
  STATE_AUTHORITIES,
  SPECIAL_JJPU,
  ALL_AUTHORITIES,
  getAuthorityById,
  getAuthoritiesByState,
  getAuthoritiesByLevel,
} from '../data/juvenileJusticeAuthorityData.js';

describe('juvenileJusticeAuthorityData', () => {
  describe('AUTHORITY_LEVEL constants', () => {
    it('exports expected level values', () => {
      expect(AUTHORITY_LEVEL.NATIONAL).toBe('national');
      expect(AUTHORITY_LEVEL.STATE).toBe('state');
      expect(AUTHORITY_LEVEL.DISTRICT).toBe('district');
      expect(AUTHORITY_LEVEL.LOCAL).toBe('local');
      expect(AUTHORITY_LEVEL.JUVENILE_WELFARE_BOARD).toBe('juvenileWelfareBoard');
      expect(AUTHORITY_LEVEL.CHILD_WELFARE_COMMITTEE).toBe('childWelfareCommittee');
      expect(AUTHORITY_LEVEL.SPECIAL_JUVENILE_POLICE_UNIT).toBe('specialJuvenilePoliceUnit');
    });
  });

  describe('NATIONAL_AUTHORITIES', () => {
    it('has Ministry of WCD entry', () => {
      const wcd = NATIONAL_AUTHORITIES.MINISTRY_OF_WCD;
      expect(wcd.id).toBe('ministry-of-wcd');
      expect(wcd.name).toContain('Women and Child Development');
      expect(wcd.level).toBe(AUTHORITY_LEVEL.NATIONAL);
      // The statutory role contains 'Juvenile Justice' - check for that
      expect(wcd.statutoryRole).toContain('Juvenile Justice');
      expect(wcd.portalUrl).toMatch(/^https?:\/\//);
    });

    it('has National JJ Board entry', () => {
      const njb = NATIONAL_AUTHORITIES.NATIONAL_JJ_BOARD;
      expect(njb.id).toBe('national-jj-board');
      expect(njb.level).toBe(AUTHORITY_LEVEL.NATIONAL);
      expect(njb.statutoryRole).toContain('implementation');
    });
  });

  describe('STATE_AUTHORITIES', () => {
    it('has Delhi entry', () => {
      const delhi = STATE_AUTHORITIES.DELHI;
      expect(delhi.id).toBe('delhi-jjb');
      expect(delhi.state).toBe('delhi');
      expect(delhi.level).toBe(AUTHORITY_LEVEL.STATE);
      // Delhi phone format is 011-XXXXXXXX (3-digit prefix + 8 digits)
      expect(delhi.contactPhone).toMatch(/^\d{3}-\d{8}$/);
    });

    it('has Maharashtra entry', () => {
      const maha = STATE_AUTHORITIES.MAHARASHTRA;
      expect(maha.id).toBe('maharashtra-jjb');
      expect(maha.state).toBe('maharashtra');
    });

    it('has Karnataka entry', () => {
      const ka = STATE_AUTHORITIES.KARNATAKA;
      expect(ka.id).toBe('karnataka-jjb');
      expect(ka.state).toBe('karnataka');
    });
  });

  describe('SPECIAL_JJPU', () => {
    it('has national SJPU entry', () => {
      const sjpu = SPECIAL_JJPU.national;
      expect(sjpu.id).toBe('sjpu-national');
      expect(sjpu.level).toBe(AUTHORITY_LEVEL.NATIONAL);
      // Phone starts with 1800- and has the toll-free format
      expect(sjpu.contactPhone).toMatch(/^1800-/);
      expect(sjpu.portalUrl).toMatch(/^https?:\/\//);
    });
  });

  describe('ALL_AUTHORITIES', () => {
    it('is an array', () => {
      expect(Array.isArray(ALL_AUTHORITIES)).toBe(true);
    });

    it('contains national authorities', () => {
      expect(ALL_AUTHORITIES.some((a) => a.id === 'ministry-of-wcd')).toBe(true);
      expect(ALL_AUTHORITIES.some((a) => a.id === 'national-jj-board')).toBe(true);
    });

    it('contains state authorities', () => {
      expect(ALL_AUTHORITIES.some((a) => a.id === 'delhi-jjb')).toBe(true);
      expect(ALL_AUTHORITIES.some((a) => a.id === 'maharashtra-jjb')).toBe(true);
    });

    it('contains SJPU authority', () => {
      expect(ALL_AUTHORITIES.some((a) => a.id === 'sjpu-national')).toBe(true);
    });
  });

  describe('getAuthorityById', () => {
    it('finds authority by ID', () => {
      const authority = getAuthorityById('ministry-of-wcd');
      expect(authority).not.toBeNull();
      expect(authority.id).toBe('ministry-of-wcd');
    });

    it('returns null for unknown ID', () => {
      const authority = getAuthorityById('non-existent-id');
      expect(authority).toBeNull();
    });
  });

  describe('getAuthoritiesByState', () => {
    it('gets authorities for Delhi', () => {
      const authorities = getAuthoritiesByState('delhi');
      expect(authorities).toBeInstanceOf(Array);
      expect(authorities.some((a) => a.id === 'delhi-jjb')).toBe(true);
    });

    it('gets all-authorities for "all" state', () => {
      const authorities = getAuthoritiesByState('all');
      expect(authorities.length).toBeGreaterThan(0);
      // Should include authorities with state 'all' (national ones)
      expect(authorities.some((a) => a.state === 'all')).toBe(true);
    });
  });

  describe('getAuthoritiesByLevel', () => {
    it('gets national-level authorities', () => {
      const national = getAuthoritiesByLevel(AUTHORITY_LEVEL.NATIONAL);
      expect(national).toBeInstanceOf(Array);
      expect(national.every((a) => a.level === AUTHORITY_LEVEL.NATIONAL)).toBe(true);
    });

    it('gets state-level authorities', () => {
      const state = getAuthoritiesByLevel(AUTHORITY_LEVEL.STATE);
      expect(state).toBeInstanceOf(Array);
      expect(state.every((a) => a.level === AUTHORITY_LEVEL.STATE)).toBe(true);
    });

    it('returns authorities matching the given level from ALL_AUTHORITIES', () => {
      // Just verify the function returns a subset of ALL_AUTHORITIES
      const level = AUTHORITY_LEVEL.NATIONAL;
      const result = getAuthoritiesByLevel(level);
      expect(result).toBeInstanceOf(Array);
      // Each result should have the matching level
      result.forEach((a) => {
        expect(a.level).toBe(level);
      });
    });
  });
});