/**
 * Loader for synthetic Notice Deadline Planner scenarios (#3579).
 */
import { LEVELS } from '../../services/noticeDeadlinePlannerService.js';

const scenarioModules = import.meta.glob(['./*.js', '!./index.js', '!./*.test.js'], { eager: true });

export function loadNoticeDeadlineScenarios() {
  return Object.values(scenarioModules)
    .map((mod) => mod.default)
    .filter(Boolean)
    .sort((a, b) => {
      const rankA = LEVELS[a.level]?.rank || 99;
      const rankB = LEVELS[b.level]?.rank || 99;
      return rankA !== rankB ? rankA - rankB : a.slug.localeCompare(b.slug);
    });
}

export function findNoticeDeadlineScenario(slug, scenarios = loadNoticeDeadlineScenarios()) {
  if (!slug) return null;
  return scenarios.find((s) => s.slug === slug) || null;
}
