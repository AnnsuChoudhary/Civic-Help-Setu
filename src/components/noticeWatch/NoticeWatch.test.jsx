import { expect, it } from 'vitest';
import { checkLink, compareHash } from './compare';
import sources from './sources.json';

it('distinguishes official links, different pages and lookalike domains', () => {
  const { url } = sources.mea;
  expect(checkLink(url + '#section', url)).toMatch(/Listed official/);
  expect(checkLink(url + 'other', url)).toMatch(/Different page/);
  expect(checkLink('https://internship.mea.gov.in.example.org/', url)).toMatch(/Possible unofficial/);
  expect(checkLink('https://internship.mea.gov.in@example.org/', url)).toMatch(/without login/);
  expect(checkLink('javascript:void(0)', url)).toMatch(/complete web/);
});

it('distinguishes a reviewed copy from an old or changed file', () => {
  const versions = [{ hash: 'new' }, { hash: 'old' }];
  expect(compareHash('new', versions)).toMatch(/latest/);
  expect(compareHash('old', versions)).toMatch(/older/);
  expect(compareHash('different', versions)).toMatch(/No exact match/);
});
