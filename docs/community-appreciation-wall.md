# Community Appreciation Wall & Contributor Thank-You Notes (#6561)

## Overview
Adds a calm, accessible appreciation space on the Open Source Community page (`/open-source#appreciation-wall`) and a companion recipient privacy control on the user Profile page (`/profile`). Maintainers and verified contributors can recognize specific helpful work linked to real repository contributions without popularity contests, leaderboards, likes, or noisy social feeds.

## Files Added
- `src/services/communityAppreciationService.js` — Categories, role/permission checks, contribution URL/ref validation, anti-spam and rolling rate limits, moderation lifecycle, reporting, recipient visibility controls, and immutable audit log.
- `src/services/communityAppreciationService.test.js` — Unit tests covering permissions, validation, rate limits, privacy settings, moderation, auditing, and chronological ordering.
- `src/components/community/CommunityAppreciationWall.jsx` — Accessible UI with Wall, Send a Note, My Privacy, and Moderation tabs, category filtering, search, report dialog, empty/loading/error states, keyboard navigation, and optional reduced-motion celebration effect.
- `src/components/community/CommunityAppreciationWall.css` — Mobile-first responsive, accessible, reduced-motion-safe styles.
- `src/components/community/CommunityAppreciationWall.test.jsx` — DOM and interaction tests covering filtering, states, keyboard navigation, permissions, privacy, reporting, moderation, and celebration toggle.
- `src/components/community/AppreciationProfileSection.jsx` — Compact recipient visibility control and received notes preview for `Profile.jsx`.

## Files Updated
- `src/pages/OpenSource.jsx` — Renders `<CommunityAppreciationWall />` in the community contributors section.
- `src/pages/Profile.jsx` — Renders `<AppreciationProfileSection user={user} />` so recipients can manage public/private note visibility directly from their profile.

## Categories
Mentorship, Documentation, Accessibility, Testing, Civic Research, Design, and Problem Solving.

## Persistence & Security Note
Client-side records are stored via a pluggable storage adapter (defaulting to `localStorage`) with illustrative sample notes clearly marked as samples. All permission checks use `accessControl.js` role resolution (`admin` for maintainers; verified contributor flag or allowlist for note senders). For shared multi-user production enforcement, mirror the same authorization, rate-limit, and append-only audit rules in a server API or Firestore security rules.
