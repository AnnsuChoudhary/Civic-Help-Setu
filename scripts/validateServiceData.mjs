import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import process from 'node:process';
import { SERVICE_CATEGORIES } from '../src/data/serviceCategories.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATEGORIES = new Set(SERVICE_CATEGORIES);
const REQUIRED = ['id', 'name', 'category', 'department', 'shortDescription'];
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const validCalendarDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
};
const validHttpUrl = (value) => {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && Boolean(url.hostname); } catch { return false; }
};
export function validateServiceRecords(records, { categories = CATEGORIES, fileName = 'src/data/services.js' } = {}) {
  const issues = []; const seenIds = new Map();
  if (!Array.isArray(records)) return [{ file: fileName, field: 'default', code: 'not-array', message: 'Expected an array of service records.' }];
  records.forEach((record, index) => {
    const file = `${fileName}[${index}]`;
    if (!isRecord(record)) { issues.push({ file, field: 'record', code: 'not-object', message: 'Service record must be an object.' }); return; }
    for (const field of REQUIRED) if (typeof record[field] !== 'string' || !record[field].trim()) issues.push({ file, field, code: 'required', message: `Provide a non-empty ${field}.` });
    if (typeof record.id === 'string' && record.id.trim()) {
      if (seenIds.has(record.id)) issues.push({ file, field: 'id', code: 'duplicate-id', message: `Identifier also appears at record ${seenIds.get(record.id)}.` });
      else seenIds.set(record.id, index);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(record.id)) issues.push({ file, field: 'id', code: 'invalid-id', message: 'Use a lowercase kebab-case identifier.' });
    }
    if (record.category && !categories.has(record.category)) issues.push({ file, field: 'category', code: 'unknown-category', message: `Category "${record.category}" is not in the approved category list; verify it before adding it.` });
    if (record.officialSources !== undefined && !Array.isArray(record.officialSources)) issues.push({ file, field: 'officialSources', code: 'not-array', message: 'officialSources must be an array when provided.' });
    for (const [sourceIndex, source] of (Array.isArray(record.officialSources) ? record.officialSources : []).entries()) {
      if (!isRecord(source)) { issues.push({ file, field: `officialSources[${sourceIndex}]`, code: 'not-object', message: 'Source entry must be an object.' }); continue; }
      if (typeof source.url !== 'string' || !validHttpUrl(source.url)) issues.push({ file, field: `officialSources[${sourceIndex}].url`, code: 'invalid-url', message: 'Use a valid http(s) URL.' });
      if (source.lastVerified && !validCalendarDate(source.lastVerified)) issues.push({ file, field: `officialSources[${sourceIndex}].lastVerified`, code: 'invalid-date', message: 'Use a real YYYY-MM-DD calendar date.' });
    }
  });
  return issues;
}
export async function loadAndValidateServiceData(filePath = path.join(ROOT, 'src/data/services.js')) {
  // Import the actual ESM data module instead of extracting JavaScript with eval/Function.
  // This keeps the validator aligned with the application's real exported catalogue.
  const absolutePath = path.resolve(filePath);
  const moduleUrl = pathToFileURL(absolutePath);
  moduleUrl.searchParams.set('validation-run', String(Date.now()));
  const dataModule = await import(moduleUrl.href);
  if (!Array.isArray(dataModule.MOCK_SERVICES)) {
    throw new Error('The data module must export MOCK_SERVICES as an array.');
  }
  return validateServiceRecords(dataModule.MOCK_SERVICES, { fileName: path.relative(ROOT, absolutePath) });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const issues = await loadAndValidateServiceData();
    if (!issues.length) { process.stdout.write('Service data validation passed. No records were modified.\n'); process.exitCode = 0; }
    else { for (const issue of issues) process.stdout.write(`[ ${issue.code} ] ${issue.file} → ${issue.field}: ${issue.message}\n`); process.stdout.write(`\nFound ${issues.length} issue(s). Fix the source records and rerun; this command never writes data.\n`); process.exitCode = 1; }
  } catch (error) { process.stderr.write(`Service validation failed: ${error.message}\n`); process.exitCode = 2; }
}
