# Contributor mentorship recognition (#6567)

Open /open-source → Mentorship and knowledge sharing. The showcase links to maintained public guides. It never republishes submitted evidence. This recognition is separate from technical credentials and does not affect contribution rankings.

## How to participate

1. Sign in with Clerk and create a private mentor code. Share that code only with recipients. The generated mentor alias can be used to establish attribution on a public contribution. Keep the code, private conversations and personal data out of repository threads.
2. The recipient chooses one outcome, links a public project pull request or discussion by number, supplies all one to five mentor codes together and confirms usefulness. No comment body, attachments or conversation history are collected.
3. A separate maintainer with the server-verified admin role opens the evidence link. Check that the resource exists, matches the selected outcome and credits every alias. Reject unsupported attribution, vague praise, duplicated work, trivial activity, coordinated exchanges or claims that require access to private messages. Reject the whole submission if attribution needs correction. The recipient can then resubmit with corrected evidence.
4. Approved badges appear privately. Enable the listing checkbox to publish only the alias and badge titles. Uncheck to remove the listing on the next directory fetch. This does not remove badges or independently public GitHub content.

## Badge criteria

| Badge | One confirmed and independently approved outcome |
| --- | --- |
| Review partner | The recipient applied specific review guidance in a change. |
| Onboarding guide | Guidance unblocked initial setup or a first contribution. |
| Tutorial author | The recipient used published instructions to complete a task. |
| Mentor | Coaching helped the recipient reach a concrete learning goal. |

Every named helper receives equal credit. Sustained support additionally requires approved events for three distinct recipients spanning at least 30 × 24 hours between server confirmation timestamps. Categories and thresholds are project policy choices. Review changes in src/features/mentorship/criteria.js and api/_lib/mentorship.js with tests. Awards are derived on read, so changes can affect previous awards.

Comment counts never qualify. Pending and approved records block another submission on the same resource involving the same recipient or any of the same helpers, regardless of category. Self-credit, repeated codes, direct exchanges and longer cycles are rejected. Reviewers cannot decide their own interactions. Rejected events do not earn badges or block corrections. Moderation remains necessary for multiple accounts and fabricated evidence.

## Operations

The existing API dispatcher exposes GET and POST /api/mentorship. Configure CLERK_SECRET_KEY, frontend Clerk authentication and FIREBASE_SERVICE_ACCOUNT. Only the server should access the mentorshipRecognition Firestore collection. Keep client rules deny-by-default. Profiles store account IDs, codes and consent. Events store participant IDs, category, repository reference, confirmation time, decision, reviewer and review time. Treat these as private moderation records. No automatic retention purge is configured.

Transactions serialize writes on the revision document. This initial implementation reads the collection per request and is intended for a small community. Monitor Firestore cost and contention before expanding. The per-instance request limiter is supplemental. No migration or new package is required. To roll back, revert the feature and retain the private collection for administrator review.

## Verification

Run Vitest on src/features/mentorship, src/services/contributorBadgeService.test.js and src/components/community/ContributorRecognitionDirectory.test.jsx. For staging, use separate helper, recipient and admin accounts. Confirm that the guest directory excludes pending and private awards, that a helper cannot approve their own event and that toggling visibility changes the public response after refresh. Test rejected evidence, retries, two simultaneous submissions and blocked storage access. Check keyboard focus and narrow layout. Never use real private conversations as test material.
