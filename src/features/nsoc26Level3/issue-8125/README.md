# Issue #8125 — Emergency public works contractor failure and urgent repair escalation tracker

## User workflow
The tracker records public asset type, observed defect, district/locality, responsible department, optional public work-order reference, observation date, official source and non-identifying summary. It includes checklist progress, field validation, duplicate warnings, source freshness, local search/status filters and CSV export.

## Evidence boundary
A resident observation is not an engineering inspection. Do not enter unsafe worksites, operate equipment or claim that a contractor breached a contract without an official finding.
A resident observation is not a contractor performance finding, inspection report or proof of contractual breach. Do not enter unsafe worksites or approach machinery to gather evidence.

## Source governance
No public procurement or work-order API is connected. Contractor performance and repair status are not independently verified; show only source-backed public work-order details.
Work-order references and repair status must be checked against the official procurement, municipal or public works publication for the relevant jurisdiction.

## Production integration
A production system requires a verified public asset register, work-order API, contract milestone source, agency ownership map, confidential complaint handling and official status history. The local draft queue is not connected to these sources.

## Tests
Tests cover privacy patterns, strict dates, safe source URLs, duplicate checks, freshness classification, CSV injection and the workspace's primary interactions.
