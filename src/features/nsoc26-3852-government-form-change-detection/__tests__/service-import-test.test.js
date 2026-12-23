/**
 * Test to verify service file imports work.
 */
import { describe, it, expect } from 'vitest';
import { initFormCatalogue } from '../services/formChangeDetectionService.js';

describe('Service import test', () => {
  it('can import initFormCatalogue', () => {
    expect(initFormCatalogue).toBeDefined();
  });
});