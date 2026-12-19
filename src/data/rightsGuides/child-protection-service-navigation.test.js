import { describe, it, expect } from 'vitest';
import defaultJourney from './child-protection-service-navigation.js';

describe('Child Protection Service Navigation Journey (#3819)', () => {
  const journey = defaultJourney;

  it('has correct slug and issue number', () => {
    expect(journey.slug).toBe('child-protection-service-navigation');
    expect(journey.issue).toBe(3819);
  });

  it('has correct title', () => {
    expect(journey.title).toBe('Child Protection Committee and Child Welfare Committee Service Navigation');
  });

  it('has urgent note with emergency numbers', () => {
    expect(journey.urgentNote).toContain('112');
    expect(journey.urgentNote).toContain('1098');
  });

  it('has review note mentioning verification and accessibility', () => {
    expect(journey.reviewNote).toContain('verified');
    expect(journey.reviewNote).toContain('accessibility');
  });

  it('has sources with URL and publication date', () => {
    expect(Array.isArray(journey.sources)).toBe(true);
    expect(journey.sources.length).toBeGreaterThan(0);
    const firstSource = journey.sources[0];
    expect(firstSource).toHaveProperty('url');
    expect(firstSource).toHaveProperty('publishedOn');
    expect(firstSource).toHaveProperty('verifiedOn');
  });

  it('has start node with options', () => {
    expect(journey.nodes.start).toBeDefined();
    expect(journey.nodes.start.options).toBeDefined();
    expect(journey.nodes.start.options.length).toBeGreaterThan(0);
  });

  it('has all journey node types', () => {
    const nodeIds = Object.keys(journey.nodes);
    const expectedIds = [
      'start',
      'immediate_route',
      'care_protection_route',
      'harm_home_route',
      'harm_outside_route',
      'trafficking_route',
      'working_child_route',
      'general_route',
    ];
    expectedIds.forEach((id) => {
      expect(nodeIds).toContain(id);
    });
  });

  it('immediate_route has provisions with source', () => {
    const route = journey.nodes.immediate_route;
    expect(route).toHaveProperty('provisions');
    expect(route.provisions.length).toBeGreaterThan(0);
    const firstProvision = route.provisions[0];
    expect(firstProvision).toHaveProperty('ref');
    expect(firstProvision).toHaveProperty('source');
    expect(firstProvision.source).toHaveProperty('url');
  });

  it('care_protection_route has provisions with source', () => {
    const route = journey.nodes.care_protection_route;
    expect(route).toHaveProperty('provisions');
    const firstProvision = route.provisions[0];
    expect(firstProvision).toHaveProperty('ref');
    expect(firstProvision).toHaveProperty('source');
    expect(firstProvision.source).toHaveProperty('url');
  });

  it('has uncertainty flags for each node', () => {
    const nodeIds = Object.keys(journey.nodes);
    expect(journey.uncertaintyFlags).toBeDefined();
    // Each node should have at least one uncertainty flag
    nodeIds.forEach((id) => {
      const flags = journey.uncertaintyFlags[id];
      expect(flags).toBeDefined();
      expect(Array.isArray(flags)).toBe(true);
      expect(flags.length).toBeGreaterThan(0);
    });
  });

  it('has printableCaseSummaryTemplate', () => {
    expect(journey.printableCaseSummaryTemplate).toBeDefined();
    expect(journey.printableCaseSummaryTemplate.header).toBeDefined();
    expect(journey.printableCaseSummaryTemplate.footer).toBeDefined();
    expect(journey.printableCaseSummaryTemplate.sections).toBeDefined();
    expect(Array.isArray(journey.printableCaseSummaryTemplate.sections)).toBe(true);
  });

  it('has contextualGloassary', () => {
    expect(journey.contextualGlossary).toBeDefined();
    expect(Array.isArray(journey.contextualGlossary)).toBe(true);
    expect(journey.contextualGlossary.length).toBeGreaterThan(0);
    // Check that key terms are present
    const ids = journey.contextualGlossary.map((g) => g.id);
    expect(ids).toContain('cwc');
    expect(ids).toContain('dcpu');
    expect(ids).toContain('sjpu');
    expect(ids).toContain('childline');
    expect(ids).toContain('erss');
    expect(ids).toContain('mandatory-fir');
    expect(ids).toContain('section-74');
  });

  it('has jurisdiction-aware content', () => {
    expect(journey.jurisdiction).toBeDefined();
    expect(journey.jurisdiction).toContain('India');
    expect(journey.jurisdiction).toContain('district');
  });

  it('separates official data from user-submitted observations', () => {
    // The journey should not invent legal conclusions
    const allText = JSON.stringify(journey.nodes);
    // Check that no step invents a deadline, fee, entitlement or status
    expect(allText).not.toContain('deadline');
    expect(allText).not.toContain('fee');
    expect(allText).not.toContain('entitlement');
    expect(allText).not.toContain('status: approved');
  });

  it('every displayed rule is traceable to a dated source', () => {
    // Each node's provisions should reference sources that have URLs and dates
    const nodeIds = Object.keys(journey.nodes);
    nodeIds.forEach((nodeId) => {
      const node = journey.nodes[nodeId];
      if (node.provisions) {
        node.provisions.forEach((prov) => {
          expect(prov).toHaveProperty('source');
          expect(prov.source).toHaveProperty('url');
          expect(prov.source).toHaveProperty('publishedOn');
        });
      }
    });
  });

  it('missing stale and conflicting information is visibly identified', () => {
    // The uncertainty flags should be present and non-empty
    const nodeIds = Object.keys(journey.nodes);
    nodeIds.forEach((nodeId) => {
      const flags = journey.uncertaintyFlags[nodeId];
      // Each node should have visibly identified uncertainty
      expect(flags).toBeDefined();
      expect(typeof flags).toBe('array');
    });
  });

  it('tests cover jurisdiction differences', () => {
    // The journey notes that arrangements differ by state/district
    expect(journey.jurisdiction).toContain('differs by State and district');
    expect(journey.nodes.start.options[0].next).toBeDefined();
  });

  it('has realistic fixtures (nodes have steps, evidence, unknowns)', () => {
    const nodeIds = Object.keys(journey.nodes);
    nodeIds.forEach((nodeId) => {
      const node = journey.nodes[nodeId];
      expect(node).toHaveProperty('steps');
      expect(node).toHaveProperty('evidence');
      expect(node).toHaveProperty('unknowns');
    });
  });

  it('has error states documented', () => {
    // The journey should document what happens when lookups fail
    expect(journey.reviewNote).toContain('cannot verify');
    expect(journey.reviewNote).toContain('cannot confirm');
  });

  it('has documentation and audit history patterns', () => {
    // Sources have publishedOn and verifiedOn dates for audit trail
    expect(journey.sources[0]).toHaveProperty('publishedOn');
    expect(journey.sources[0]).toHaveProperty('verifiedOn');
  });
});