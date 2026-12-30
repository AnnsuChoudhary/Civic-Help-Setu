# Issue #8121 — Emergency public transport fare overcharging and stranded passenger grievance workflow

## Passenger workflow
The workspace captures the operator, route/service, grievance category, journey date, fare notice check date, official source URL, optional notice reference and a non-sensitive summary. It provides a readiness checklist, strict validation, duplicate warnings, source freshness, local search/status filters and export.

## Privacy and accuracy
Temporary fare changes must be checked against the operator's current published notice. Do not post ticket barcodes, full payment identifiers or passenger personal details.
Do not include passenger names, booking references, ticket barcodes, payment account identifiers or private contact details. The workspace does not decide whether an overcharge occurred.

## Official grievance routing
No ticketing, fare collection or operator API is connected. Fare comparisons require a current official tariff or temporary fare notice; the tool does not determine liability.
Use the operator's published complaint process first where required, then the appropriate regulator or consumer grievance route. Fare rules and temporary notices are jurisdiction- and date-specific.

## Production integration
A production system needs official fare/tariff feeds, operator and route mapping, authenticated complaint status, refund workflow integration, evidence redaction and jurisdiction-aware regulator routing. This local workspace does not access ticketing systems.

## Tests
Tests cover privacy safeguards, source/date validation, duplicate detection, freshness, CSV formula protection and primary user interactions.
