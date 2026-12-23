export const fields = {
  service: { reimbursement: 'Fee reimbursement', waiver: 'Fee waiver', scholarship: 'Scholarship' },
  region: {
    unspecified: 'Prefer not to say', north: 'North', south: 'South', east: 'East',
    west: 'West', central: 'Central', northeast: 'North East'
  },
  stage: { prepare: 'Preparation', apply: 'Submission', follow: 'Follow-up' },
  event: {
    checklist: 'Viewed checklist', source: 'Opened an official source', help: 'Completed a help step',
    difficulty: 'Found the guide confusing', stopped: 'Stopped using the guide',
    waiting: 'Waiting for an office response'
  }
};

export const signals = {
  difficulty: 'Possible usability issue',
  stopped: 'Possible guide drop-off',
  waiting: 'Reported office wait'
};

export function validReport(value) {
  return value?.consent === true && Object.keys(value).length === 5 &&
    Object.entries(fields).every(([key, choices]) =>
      Object.hasOwn(value, key) && typeof value[key] === 'string' && Object.hasOwn(choices, value[key])
    ) && (value.event !== 'waiting' || value.stage === 'follow');
}

export const weekMs = 7 * 86400000;
export function weekStart(now) {
  const offset = 3 * 86400000;
  return Math.floor((now + offset) / weekMs) * weekMs - offset;
}

export function publicRows(counts, week) {
  const rows = [];
  for (const [key, count] of Object.entries(counts)) {
    const parts = key.split('|');
    if (parts.length !== 4 || !Number.isSafeInteger(count) || count < 10) continue;
    const [service, region, stage, event] = parts;
    const report = { service, region, stage, event };
    if (validReport({ ...report, consent: true })) {
      rows.push({ ...report, week: new Date(week).toISOString().slice(0, 10), count: count - count % 5 });
    }
  }
  return rows;
}
