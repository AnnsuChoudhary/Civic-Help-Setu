/**
 * @file captionQuestEngine.js
 * @description Deterministic game engine, automated notice accessibility checker,
 * human-review tracker, and provenance/staleness evaluator for Civic Accessibility Caption Quest (#3551).
 */

import {
  CAPTION_QUEST_SCHEMA_VERSION,
  NOTICE_SKILL_DOMAINS,
  PRACTICE_MODES,
} from '../data/captionQuestSchema.js';

export const PRACTICE_MODE = 'untimed';
export const DEFAULT_STALE_DAYS = 180;

function cloneNoticeArtifact(artifact) {
  if (!artifact) return null;
  return JSON.parse(JSON.stringify(artifact));
}

function getLevelInitialArtifact(level) {
  const entry = level?.nodes?.find((n) => n.id === level.entryNodeId) || level?.nodes?.[0];
  return cloneNoticeArtifact(entry?.noticeArtifact || null);
}

/**
 * Deterministically applies a structural repair patch to a synthetic notice artifact.
 */
export function applyNoticePatch(artifact, patch = {}) {
  if (!artifact || !patch || typeof patch !== 'object') return artifact;
  const next = cloneNoticeArtifact(artifact);

  if (patch.fixHeadings) {
    next.blocks = next.blocks.map((blk) => {
      if (blk.id === 'blk-bold-1' || blk.visualBoldOnly) {
        return {
          ...blk,
          role: 'heading',
          level: 2,
          isSemanticHeading: true,
          visualBoldOnly: false,
          text: 'Affected Lanes, Dates & Water Tanker Timings',
        };
      }
      return blk;
    });
  }

  if (patch.fixBoldOnlyKeepSkip) {
    next.blocks = next.blocks.map((blk) => {
      if (blk.id === 'blk-bold-1' || blk.visualBoldOnly) {
        return {
          ...blk,
          role: 'heading',
          level: 4,
          isSemanticHeading: true,
          visualBoldOnly: false,
        };
      }
      return blk;
    });
  }

  if (patch.fixReadingOrder) {
    next.blocks = next.blocks
      .map((blk) => {
        if (blk.id === 'blk-body-left') {
          return { ...blk, orderIndex: 3, visualColumn: 'left-main-first-in-dom' };
        }
        if (blk.id === 'blk-body-right') {
          return { ...blk, orderIndex: 4, visualColumn: 'right-sidebar-after-main-in-dom' };
        }
        return blk;
      })
      .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
  }

  if (patch.fixMapAltText) {
    next.blocks = next.blocks.map((blk) =>
      blk.id === 'blk-l2-map'
        ? {
            ...blk,
            altText: 'Map of Ward 9 step-free route from Main Bus Stand to Model School East Lane ramp gate',
          }
        : blk
    );
  }

  if (patch.fixMapAltTextGenericOnly) {
    next.blocks = next.blocks.map((blk) =>
      blk.id === 'blk-l2-map' ? { ...blk, altText: 'Flood shelter map' } : blk
    );
  }

  if (patch.addMapLongDescription) {
    next.blocks = next.blocks.map((blk) =>
      blk.id === 'blk-l2-map'
        ? {
            ...blk,
            longDescription:
              'Step-free directions: Start at Main Bus Stand Gate 2, move 250 m east along Station Road, turn left onto East Lane; the Model School Shelter ramp entrance is 80 m ahead on the left.',
          }
        : blk
    );
  }

  if (patch.fixDecorativeSeal) {
    next.blocks = next.blocks.map((blk) =>
      blk.id === 'blk-l2-seal' ? { ...blk, altText: '', ariaHidden: true } : blk
    );
  }

  if (patch.fixCaptionsAndSpeakers) {
    next.blocks = next.blocks.map((blk) =>
      blk.id === 'blk-l3-video'
        ? {
            ...blk,
            hasCaptions: true,
            captionsHumanReviewed: true,
            hasSpeakerLabels: true,
            hasVisualCardDescription: true,
            captionSample:
              '[Ward Officer]: Evacuation buses depart at 18:30 IST. Call 112 or 1070 for shelter transport. [On-screen card: Shelter gate open 24x7].',
          }
        : blk
    );
  }

  if (patch.fixTranscript) {
    next.blocks = next.blocks.map((blk) =>
      blk.id === 'blk-l3-video'
        ? {
            ...blk,
            hasTranscript: true,
            transcriptText:
              '[Ward Officer]: Evacuation buses depart from Ward Hall at 18:30 IST. Call 112 or 1070 for accessible transport. [Sign Language Interpreter & Visual Card]: Shelter Gate open 24x7; no Aadhaar or fee required.',
          }
        : blk
    );
  }

  if (patch.fixPlainLanguage) {
    next.blocks = next.blocks.map((blk) =>
      blk.id === 'blk-l4-body'
        ? {
            ...blk,
            hasUndefinedAcronyms: false,
            plainLanguageApplied: true,
            text:
              'Under Urban Local Body (ULB) Government Order 412, eligible senior citizens and persons with disabilities may apply for an Annual Rental Value (ARV) property tax discount by 30 Dec 2026. Applying is optional and requires no Aadhaar or bank password in this practice scenario.',
          }
        : blk
    );
  }

  if (patch.fixMultilingualParity) {
    next.multilingualParityVerified = true;
    next.multilingualEquivalents = {
      en: 'Submit your optional discount request online or at the ward counter by 30 Dec 2026. No Aadhaar or bank password is required for this practice example.',
      hi: 'वैकल्पिक छूट आवेदन 30 दिसम्बर 2026 तक ऑनलाइन या वार्ड काउंटर पर जमा करें। इस अभ्यास उदाहरण में आधार या बैंक पासवर्ड की आवश्यकता नहीं है।',
      bn: 'ঐচ্ছিক ছাড়ের আবেদন ৩০ ডিসেম্বর ২০২৬-এর মধ্যে অনলাইনে বা ওয়ার্ড কাউন্টারে জমা দিন। এই অনুশীলনে আধার বা ব্যাংক পাসওয়ার্ড প্রয়োজন নেই।',
      ta: 'விருப்பத் தள்ளுபடி விண்ணப்பத்தை 30 டிசம்பர் 2026-க்குள் ஆன்லைனில் அல்லது வார்டு கவுண்டரில் சமர்ப்பிக்கவும். இந்தப் பயிற்சியில் ஆதார் அல்லது வங்கி கடவுச்சொல் தேவையில்லை.',
    };
  }

  return next;
}

/**
 * Runs deterministic automated accessibility checks against the current notice artifact.
 * Explicit distinction: automated checks detect structural & pattern issues, while semantic
 * meaning still requires human review.
 */
export function runAutomatedNoticeChecks(noticeArtifact, rules = []) {
  if (!noticeArtifact || !Array.isArray(rules) || rules.length === 0) {
    return { passedCount: 0, totalCount: 0, scoreRatio: 0, findings: [] };
  }

  const blocks = Array.isArray(noticeArtifact.blocks) ? noticeArtifact.blocks : [];

  const findings = rules.map((rule) => {
    let status = 'pass';
    let detail = 'Automated check passed.';

    switch (rule.type) {
      case 'heading_hierarchy': {
        const semanticHeadings = blocks.filter((b) => b.role === 'heading' && b.isSemanticHeading);
        const hasBoldPseudo = blocks.some((b) => b.role === 'heading' && !b.isSemanticHeading);
        let hasSkip = false;
        for (let i = 1; i < semanticHeadings.length; i += 1) {
          if ((semanticHeadings[i].level || 1) - (semanticHeadings[i - 1].level || 1) > 1) {
            hasSkip = true;
          }
        }
        if (hasBoldPseudo || hasSkip || semanticHeadings.length < 2) {
          status = 'fail';
          detail = hasSkip
            ? 'Heading level skipped (for example H1 → H4).'
            : 'Section heading is missing semantic heading structure.';
        } else {
          detail = 'Headings follow sequential outline (H1 → H2).';
        }
        break;
      }

      case 'visual_pseudo_headings': {
        const pseudo = blocks.some((b) => b.visualBoldOnly);
        if (pseudo) {
          status = 'fail';
          detail = 'Detected uppercase bold paragraph pretending to be a heading.';
        } else {
          detail = 'All visible section titles use semantic heading tags.';
        }
        break;
      }

      case 'reading_order_sequence': {
        const indices = blocks.map((b) => b.orderIndex ?? 0);
        const hasOutOfOrder = indices.some((val, idx) => idx > 0 && val < indices[idx - 1]);
        const hasFloatedMismatch = blocks.some(
          (b) => typeof b.visualColumn === 'string' && b.visualColumn.includes('floated-first')
        );
        if (hasOutOfOrder || hasFloatedMismatch) {
          status = 'fail';
          detail = 'DOM reading order places secondary sidebar before the main schedule.';
        } else {
          detail = 'DOM reading order aligns with logical visual flow.';
        }
        break;
      }

      case 'alt_text_filename_check': {
        const badFilename = blocks.some(
          (b) => b.role === 'image' && /\.(png|jpe?g|webp|gif|svg)$/i.test(b.altText || '')
        );
        if (badFilename) {
          status = 'fail';
          detail = 'Image alt text contains raw camera/export filename (e.g. .png).';
        } else {
          detail = 'No raw filenames detected in image alt attributes.';
        }
        break;
      }

      case 'alt_text_presence': {
        const informativeMissingLong = blocks.some(
          (b) =>
            b.role === 'image' &&
            !b.decorative &&
            (!b.altText?.trim() || (b.isComplexChart && !b.longDescription?.trim()))
        );
        const decorativeNotEmpty = blocks.some(
          (b) => b.role === 'image' && b.decorative && b.altText !== ''
        );
        if (informativeMissingLong) {
          status = 'fail';
          detail = 'Informative map/chart lacks descriptive alt text or adjacent text directions.';
        } else if (decorativeNotEmpty) {
          status = 'warning';
          detail = 'Decorative graphic still has non-empty alt text; human check recommended.';
        } else {
          detail = 'Informative visuals have descriptions and decorative graphics use alt="".';
        }
        break;
      }

      case 'captions_and_speakers': {
        const media = blocks.find((b) => b.role === 'media');
        if (!media || !media.hasCaptions || !media.hasSpeakerLabels || !media.captionsHumanReviewed) {
          status = media?.hasCaptions ? 'warning' : 'fail';
          detail = 'Auto-captions lack speaker labels or human verification of numerals.';
        } else {
          detail = 'Captions include speaker labels and verified emergency numerals.';
        }
        break;
      }

      case 'transcript_presence': {
        const media = blocks.find((b) => b.role === 'media');
        if (!media || !media.hasTranscript || !media.hasVisualCardDescription) {
          status = 'fail';
          detail = 'Missing descriptive HTML/text transcript or silent card description.';
        } else {
          detail = 'Descriptive transcript includes dialogue, cues, and silent on-screen cards.';
        }
        break;
      }

      case 'plain_language_jargon': {
        const jargonBlock = blocks.find((b) => b.hasUndefinedAcronyms || b.plainLanguageApplied === false);
        if (jargonBlock) {
          status = 'fail';
          detail = 'Detected undefined acronyms (ULB, GO, ARV) or dense passive legalese.';
        } else {
          detail = 'Acronyms expanded on first use; active plain language applied.';
        }
        break;
      }

      case 'multilingual_parity': {
        const eq = noticeArtifact.multilingualEquivalents || {};
        const allPresent = ['en', 'hi', 'bn', 'ta'].every((code) => typeof eq[code] === 'string' && eq[code].trim().length > 0);
        if (!allPresent) {
          status = 'fail';
          detail = 'Missing one or more language equivalents.';
        } else if (noticeArtifact.multilingualParityVerified === false) {
          status = 'warning';
          detail = 'Automated string-presence check passed, but human bilingual review flagged missing deadline/meaning drift!';
        } else {
          detail = 'All language equivalents present and human-verified for semantic parity.';
        }
        break;
      }

      case 'provenance_metadata': {
        if (!noticeArtifact.jurisdiction || !noticeArtifact.effectiveDate) {
          status = 'fail';
          detail = 'Missing jurisdiction or effective date metadata.';
        } else {
          detail = `Metadata complete (${noticeArtifact.jurisdiction}, effective ${noticeArtifact.effectiveDate}).`;
        }
        break;
      }

      default:
        break;
    }

    return {
      ruleId: rule.id,
      type: rule.type,
      standardRef: rule.standardRef,
      label: rule.label,
      status,
      detail,
    };
  });

  const passedCount = findings.filter((f) => f.status === 'pass').length;
  return {
    passedCount,
    totalCount: findings.length,
    scoreRatio: findings.length > 0 ? passedCount / findings.length : 1,
    findings,
  };
}

/**
 * Evaluates source provenance, separating verified official sources from stale (>180 days)
 * and unverified community material.
 */
export function evaluateSourceProvenance(sourcesMap = {}, referenceDate = new Date(), maxAgeDays = DEFAULT_STALE_DAYS) {
  const refTime = referenceDate instanceof Date ? referenceDate.getTime() : new Date(referenceDate).getTime();
  const verifiedOfficial = [];
  const staleOrUnverified = [];

  for (const source of Object.values(sourcesMap || {})) {
    const reviewedTime = new Date(`${source.reviewedAt}T00:00:00Z`).getTime();
    const ageDays = Number.isFinite(reviewedTime)
      ? Math.max(0, Math.floor((refTime - reviewedTime) / (1000 * 60 * 60 * 24)))
      : Infinity;

    const isStale = ageDays > maxAgeDays || source.verificationStatus === 'stale_official';
    const isUnverified = source.verificationStatus === 'unverified_community';

    const enriched = {
      ...source,
      ageDays,
      isStale,
      isUnverified,
    };

    if (source.verificationStatus === 'verified_official' && !isStale) {
      verifiedOfficial.push(enriched);
    } else {
      staleOrUnverified.push(enriched);
    }
  }

  return {
    verifiedOfficial,
    staleOrUnverified,
    hasFlaggedSources: staleOrUnverified.length > 0,
  };
}

export function createQuestSession({ pack, languagePreview = 'en', referenceDate = new Date() }) {
  const firstLevel = pack?.levels?.[0];
  if (!firstLevel) {
    throw new Error('Cannot start quest session without levels.');
  }

  const skillTotals = {};
  for (const skill of NOTICE_SKILL_DOMAINS) {
    skillTotals[skill] = { earned: 0, max: 0, decisions: 0 };
  }

  return {
    schemaVersion: pack.schemaVersion || CAPTION_QUEST_SCHEMA_VERSION,
    packId: pack.id,
    dataVersion: pack.dataVersion,
    practiceMode: PRACTICE_MODES[0],
    languagePreview,
    startedAt: referenceDate instanceof Date ? referenceDate.toISOString() : new Date(referenceDate).toISOString(),
    currentLevelId: firstLevel.id,
    currentNodeId: firstLevel.entryNodeId,
    activeNoticeArtifact: getLevelInitialArtifact(firstLevel),
    completedLevelIds: [],
    revealedHintIds: {},
    humanReviewChecksDone: {},
    decisions: [],
    totalScore: 0,
    maxPossibleScore: 0,
    skillTotals,
    lastFeedback: null,
    isQuestComplete: false,
  };
}

export function getCurrentLevel(session, pack) {
  return pack?.levels?.find((l) => l.id === session?.currentLevelId) || null;
}

export function getCurrentNode(session, pack) {
  const level = getCurrentLevel(session, pack);
  if (!level) return null;
  return level.nodes.find((n) => n.id === session.currentNodeId) || null;
}

export function revealHint(session, nodeId, pack) {
  const level = getCurrentLevel(session, pack);
  const node = level?.nodes?.find((n) => n.id === nodeId);
  if (!node || !Array.isArray(node.hints) || node.hints.length === 0) {
    return session;
  }

  const alreadyRevealed = session.revealedHintIds?.[nodeId] || [];
  const nextHint = node.hints.find((h) => !alreadyRevealed.includes(h.id));
  if (!nextHint) return session;

  return {
    ...session,
    revealedHintIds: {
      ...(session.revealedHintIds || {}),
      [nodeId]: [...alreadyRevealed, nextHint.id],
    },
  };
}

export function toggleHumanReviewCheck(session, nodeId, checkId) {
  const currentForNode = session.humanReviewChecksDone?.[nodeId] || [];
  const exists = currentForNode.includes(checkId);
  const updated = exists
    ? currentForNode.filter((id) => id !== checkId)
    : [...currentForNode, checkId];

  return {
    ...session,
    humanReviewChecksDone: {
      ...(session.humanReviewChecksDone || {}),
      [nodeId]: updated,
    },
  };
}

export function setLanguagePreview(session, languageCode) {
  return {
    ...session,
    languagePreview: languageCode,
  };
}

export function applyDecision(session, optionId, pack) {
  const level = getCurrentLevel(session, pack);
  const node = getCurrentNode(session, pack);
  if (!level || !node || node.isTerminal) {
    throw new Error('No active decision node to answer.');
  }

  const chosen = node.options.find((opt) => opt.id === optionId);
  if (!chosen) {
    throw new Error(`Unknown option "${optionId}" for node "${node.id}".`);
  }

  const maxNodePoints = Math.max(
    pack?.scoringRubric?.maxScorePerDecision || 25,
    ...node.options.map((o) => o.points)
  );

  const updatedArtifact = applyNoticePatch(
    session.activeNoticeArtifact || getLevelInitialArtifact(level),
    chosen.appliedPatch
  );

  const nextSkillTotals = { ...session.skillTotals };
  const tags = Array.isArray(chosen.skillTags) && chosen.skillTags.length > 0
    ? chosen.skillTags
    : level.skillFocus;

  for (const tag of tags) {
    const prev = nextSkillTotals[tag] || { earned: 0, max: 0, decisions: 0 };
    nextSkillTotals[tag] = {
      earned: prev.earned + chosen.points,
      max: prev.max + maxNodePoints,
      decisions: prev.decisions + 1,
    };
  }

  const nextNode = chosen.nextNodeId
    ? level.nodes.find((n) => n.id === chosen.nextNodeId)
    : null;
  const reachedTerminal = Boolean(nextNode?.isTerminal || chosen.nextNodeId === null);

  const completedLevelIds = reachedTerminal && !session.completedLevelIds.includes(level.id)
    ? [...session.completedLevelIds, level.id]
    : session.completedLevelIds;

  const isLastLevel = level.id === pack.levels[pack.levels.length - 1]?.id;
  const isQuestComplete = reachedTerminal && isLastLevel && completedLevelIds.length === pack.levels.length;

  const decisionRecord = {
    levelId: level.id,
    nodeId: node.id,
    optionId: chosen.id,
    points: chosen.points,
    maxPoints: maxNodePoints,
    outcomeKind: chosen.outcomeKind,
    reasoning: chosen.reasoning,
    evidenceSourceIds: chosen.evidenceSourceIds,
    skillTags: tags,
    humanReviewChecksCompleted: (session.humanReviewChecksDone?.[node.id] || []).length,
  };

  return {
    ...session,
    currentNodeId: nextNode ? nextNode.id : node.id,
    activeNoticeArtifact: updatedArtifact,
    completedLevelIds,
    decisions: [...session.decisions, decisionRecord],
    totalScore: session.totalScore + chosen.points,
    maxPossibleScore: session.maxPossibleScore + maxNodePoints,
    skillTotals: nextSkillTotals,
    lastFeedback: decisionRecord,
    isQuestComplete,
  };
}

export function advanceToNextLevel(session, pack) {
  const idx = pack.levels.findIndex((l) => l.id === session.currentLevelId);
  if (idx < 0 || idx >= pack.levels.length - 1) {
    return {
      ...session,
      isQuestComplete: session.completedLevelIds.length === pack.levels.length,
    };
  }

  const nextLevel = pack.levels[idx + 1];
  return {
    ...session,
    currentLevelId: nextLevel.id,
    currentNodeId: nextLevel.entryNodeId,
    activeNoticeArtifact: getLevelInitialArtifact(nextLevel),
    lastFeedback: null,
  };
}

export function selectLevel(session, levelId, pack) {
  const target = pack.levels.find((l) => l.id === levelId);
  if (!target) return session;
  return {
    ...session,
    currentLevelId: target.id,
    currentNodeId: target.entryNodeId,
    activeNoticeArtifact: getLevelInitialArtifact(target),
    lastFeedback: null,
  };
}

export function restartLevel(session, pack, levelId = null) {
  const targetId = levelId || session.currentLevelId;
  const target = pack.levels.find((l) => l.id === targetId);
  if (!target) return session;

  const remainingDecisions = session.decisions.filter((d) => d.levelId !== target.id);
  const recomputedScore = remainingDecisions.reduce((sum, d) => sum + d.points, 0);
  const recomputedMax = remainingDecisions.reduce((sum, d) => sum + d.maxPoints, 0);

  const skillTotals = {};
  for (const skill of NOTICE_SKILL_DOMAINS) {
    skillTotals[skill] = { earned: 0, max: 0, decisions: 0 };
  }
  for (const d of remainingDecisions) {
    for (const tag of d.skillTags || []) {
      skillTotals[tag].earned += d.points;
      skillTotals[tag].max += d.maxPoints;
      skillTotals[tag].decisions += 1;
    }
  }

  return {
    ...session,
    currentLevelId: target.id,
    currentNodeId: target.entryNodeId,
    activeNoticeArtifact: getLevelInitialArtifact(target),
    completedLevelIds: session.completedLevelIds.filter((id) => id !== target.id),
    decisions: remainingDecisions,
    totalScore: recomputedScore,
    maxPossibleScore: recomputedMax,
    skillTotals,
    lastFeedback: null,
    isQuestComplete: false,
  };
}

export function summarizeQuestCompletion(session, pack) {
  const ratio = session.maxPossibleScore > 0 ? session.totalScore / session.maxPossibleScore : 0;
  const bands = [...(pack?.scoringRubric?.bands || [])].sort((a, b) => b.minRatio - a.minRatio);
  const matchedBand = bands.find((b) => ratio >= b.minRatio) || bands[bands.length - 1] || null;

  const skillBreakdown = NOTICE_SKILL_DOMAINS.map((skill) => {
    const stat = session.skillTotals?.[skill] || { earned: 0, max: 0, decisions: 0 };
    return {
      skill,
      earned: stat.earned,
      max: stat.max,
      decisions: stat.decisions,
      ratio: stat.max > 0 ? stat.earned / stat.max : 0,
    };
  });

  const totalHumanReviewsCompleted = session.decisions.reduce(
    (sum, d) => sum + (d.humanReviewChecksCompleted || 0),
    0
  );

  return {
    totalScore: session.totalScore,
    maxPossibleScore: session.maxPossibleScore,
    ratio,
    band: matchedBand,
    completedLevels: session.completedLevelIds.length,
    totalLevels: pack?.levels?.length || 0,
    totalDecisions: session.decisions.length,
    totalHumanReviewsCompleted,
    skillBreakdown,
    nonInferenceNotice: pack.nonInferenceNotice,
  };
}
