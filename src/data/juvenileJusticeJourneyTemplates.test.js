import { describe, it, expect } from 'vitest';
import {
  SUPPORTED_REGIONS,
  JJ_CATEGORY,
  JUVENILE_JUSTICE_REHABILITATION_AFTERCARE,
  REGIONAL_JOURNEYS,
} from '../data/juvenileJusticeJourneyTemplates.js';

describe('juvenileJusticeJourneyTemplates', () => {
  describe('SUPPORTED_REGIONS', () => {
    it('has all-India baseline', () => {
      const allRegion = SUPPORTED_REGIONS.find((r) => r.code === 'all');
      expect(allRegion).not.toBeNull();
      expect(allRegion.isVerified).toBe(true);
    });

    it('has verified and unverified regions', () => {
      const verifiedRegions = SUPPORTED_REGIONS.filter((r) => r.isVerified === true);
      const unverifiedRegions = SUPPORTED_REGIONS.filter((r) => r.isVerified === false);
      expect(verifiedRegions.length).toBeGreaterThan(0);
      expect(unverifiedRegions.length).toBeGreaterThan(0);
      // Unverified regions should have an unverifiedReason
      unverifiedRegions.forEach((r) => {
        expect(r.unverifiedReason).toBeDefined();
      });
    });
  });

  describe('JJ_CATEGORY constants', () => {
    it('has all expected categories', () => {
      expect(JJ_CATEGORY.REHABILITATION).toBe('rehabilitation');
      expect(JJ_CATEGORY.AFTERCARE).toBe('aftercare');
      expect(JJ_CATEGORY.EDUCATION).toBe('education');
      expect(JJ_CATEGORY.LIVELIHOOD).toBe('livelihood');
      expect(JJ_CATEGORY.HOUSING).toBe('housing');
    });
  });

  describe('JUVENILE_JUSTICE_REHABILITATION_AFTERCARE', () => {
    it('has correct id', () => {
      expect(JUVENILE_JUSTICE_REHABILITATION_AFTERCARE.id).toBe(
        'juvenile-justice-rehabilitation-aftercare'
      );
    });

    it('has correct title', () => {
      expect(JUVENILE_JUSTICE_REHABILITATION_AFTERCARE.title).toBe(
        'Juvenile Justice Rehabilitation and Aftercare Entitlement Pathway'
      );
    });

    it('has category', () => {
      expect(JUVENILE_JUSTICE_REHABILITATION_AFTERCARE.category).toBe('Youth & Social Welfare');
    });

    it('has icon', () => {
      expect(JUVENILE_JUSTICE_REHABILITATION_AFTERCARE.icon).toBe('👶');
    });

    it('has totalEstimatedDays', () => {
      expect(JUVENILE_JUSTICE_REHABILITATION_AFTERCARE.totalEstimatedDays).toBe(180);
    });

    it('has scopeNotice', () => {
      expect(JUVENILE_JUSTICE_REHABILITATION_AFTERCARE.scopeNotice).toBeDefined();
      expect(typeof JUVENILE_JUSTICE_REHABILITATION_AFTERCARE.scopeNotice).toBe('string');
    });

    it('tasks is a non-empty array', () => {
      expect(Array.isArray(JUVENILE_JUSTICE_REHABILITATION_AFTERCARE.tasks)).toBe(true);
      expect(JUVENILE_JUSTICE_REHABILITATION_AFTERCARE.tasks.length).toBeGreaterThan(0);
    });

    it('each task has required fields', () => {
      JUVENILE_JUSTICE_REHABILITATION_AFTERCARE.tasks.forEach((task, i) => {
        expect(task.id).toBeDefined();
        expect(task.title).toBeDefined();
        expect(task.serviceId).toBeDefined();
        expect(task.stage).toBeDefined();
        expect(task.timeframe).toBeDefined();
        expect(task.rationale).toBeDefined();
        expect(task.officialSource).toBeDefined();
        expect(task.applicableRegions).toBeDefined();
        expect(task.category).toBeDefined();
      });
    });

    it('tasks have applicableRegions covering all', () => {
      const allRegionTask = JUVENILE_JUSTICE_REHABILITATION_AFTERCARE.tasks.find(
        (t) => t.applicableRegions.includes('all')
      );
      expect(allRegionTask).toBeDefined();
    });
  });

  describe('REGIONAL_JOURNEYS', () => {
    it('has DELHI regional journey', () => {
      expect(REGIONAL_JOURNEYS.DELHI).toBeDefined();
      expect(REGIONAL_JOURNEYS.DELHI.id).toBe('delhi-jj-rehabilitation');
      expect(REGIONAL_JOURNEYS.DELHI.applicableRegions).toContain('delhi');
    });

    it('has MAHARASHTRA regional journey', () => {
      expect(REGIONAL_JOURNEYS.MAHARASHTRA).toBeDefined();
      expect(REGIONAL_JOURNEYS.MAHARASHTRA.id).toBe('maharashtra-jj-rehabilitation');
      expect(REGIONAL_JOURNEYS.MAHARASHTRA.applicableRegions).toContain('maharashtra');
    });

    it('regional journeys have tasks', () => {
      Object.values(REGIONAL_JOURNEYS).forEach((regionalJourney) => {
        expect(Array.isArray(regionalJourney.tasks)).toBe(true);
        expect(regionalJourney.tasks.length).toBeGreaterThan(0);
      });
    });
  });
});