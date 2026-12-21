import { describe, expect, it } from 'vitest';
import { buildServiceProcessTimeline, getTimelineProgress } from './serviceProcessTimeline.js';

describe('plain-language service process timeline', () => {
  it('maps recorded preparation, submission and follow-up steps without rewriting their wording', () => {
    const timeline = buildServiceProcessTimeline({ id: 'x', name: 'X', steps: [
      { title: 'Prepare documents', description: 'Check checklist' },
      { title: 'Submit application', description: 'Use official portal' },
      { title: 'Track status', description: 'Use the acknowledgement reference' },
    ] });
    expect(timeline.stages.find((stage) => stage.id === 'prepare').items[0].title).toBe('Prepare documents');
    expect(timeline.stages.find((stage) => stage.id === 'submit').items[0].title).toBe('Submit application');
    expect(timeline.stages.find((stage) => stage.id === 'follow-up').status).toBe('documented');
  });

  it('keeps unclassified steps visible instead of dropping them', () => {
    const timeline = buildServiceProcessTimeline({ id: 'x', steps: ['Attend the local review meeting'] });
    expect(timeline.stages.find((stage) => stage.id === 'other').items).toHaveLength(1);
  });

  it('labels missing stages rather than fabricating steps', () => {
    const timeline = buildServiceProcessTimeline({ id: 'x', steps: [] });
    expect(timeline.notices.length).toBe(4);
    expect(timeline.stages.every((stage) => stage.status === 'not-recorded')).toBe(true);
  });

  it('reports coverage and handles missing service data safely', () => {
    expect(getTimelineProgress(buildServiceProcessTimeline(null)).percent).toBe(0);
    expect(buildServiceProcessTimeline(null).notices[0]).toContain('unavailable');
  });
});
