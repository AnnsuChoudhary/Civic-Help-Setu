import { createRateLimiter } from '../abuseGuard.js';
import { createChecklistHandler } from './municipal-checklists.js';
import {
  SOURCE_DIRECTORY,
  validateSourceDirectory,
} from '../../../src/features/schoolTransportSafetyMap/catalog.js';
import { validCommand, validReview } from '../../../src/services/sourceReviewContract.js';

const records = SOURCE_DIRECTORY.map((source) => ({
  id: source.id,
  version: source.version,
  state: source.state,
  jurisdiction: source.jurisdiction,
  availability: source.availability,
  source: source.source,
}));

const policy = {
  collection: 'schoolTransportSourceReviews',
  reviewAppeals: true,
  validCommand,
  validReview,
  canPublish: (record, review) =>
    validateSourceDirectory([record]).length === 0 &&
    record.availability === 'available' &&
    typeof review.checked === 'string' &&
    review.checked >= record.source.checked,
};

export function createSchoolTransportSourceReviewHandler(options = {}) {
  return createChecklistHandler({
    records,
    policy,
    rate: createRateLimiter({ limit: 12, windowMs: 60000 }),
    readLimit: createRateLimiter({ limit: 60, windowMs: 60000 }),
    ...options,
  });
}

export default createSchoolTransportSourceReviewHandler();
