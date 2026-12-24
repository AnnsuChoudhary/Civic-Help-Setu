# DDRS project directory · #3729

Open /office-directory#ddrs. The directory is separate from the government office results. It loads a local catalogue on request and makes no live availability query. Selecting a state limits district choices. The category filter applies to projects, so the same organisation can appear more than once.

## Evidence and maintenance

The accessibility directory maintainers should review sources every 90 days and whenever DEPwD publishes a revision. Initial verification was on 23 December 2026.

- [DEPwD DDRS index](https://depwd.gov.in/en/ddrs/) lists the guidelines effective 1 October 2024, scheme purpose, project categories and grant releases. The twelve examples cover only five service categories in three states.
- [Grant register for 2023–24](https://cdnbbsr.s3waas.gov.in/s3e58aea67b01fa747687f038dfde066f6/uploads/2024/06/202406261784178579.pdf) was published on 26 June 2024. Check both the register year and the instalment year. Use the printed serial number and PDF page. Multiple instalments for the same project are not separate providers. Do not infer current recognition, vacancies or beneficiary eligibility.
- [Ministry of Personnel, Public Grievances and Pensions](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2117813) describes CPGRAMS for public service grievances. Private provider issues may require another route.

In catalog.js add one project per distinct service with row, page, state, district, organisation and category. Preserve official spellings and verify the actual project type. The factory supplies the reporting period, source, jurisdiction and unverified current service status. Before adding another register, scope row identifiers to the register year and keep the original version in Git. Each source needs an issuing authority, official HTTPS URL, dated publication or effective date, jurisdiction, verification day and reference state. Active means a reviewed reference. Paused, expired, unavailable and unverified records suppress grant details. Never infer operational status from a source check. Review any new official host before allowing it.

Labels use LanguageContext with English fallback. Translate the full narrative and category labels before enabling another locale. Keep original organisation names. Correction previews use fixed public fields only. No personal notes, analytics, filters in URLs or automatic submission. Closing clears the in-memory request. Downloaded text remains on the user's device until deleted. Users choose whether to send feedback. Compare corrections against the official register before editing.

## QA

Run npm test -- ddrs AccessibleOfficeDirectoryPage facilityDirectoryService. Check that existing office filters still work. Use Tab and Enter to open the directory. Select Odisha and Subarnapur to see two distinct projects. Choose halfway home to see the empty state. Clear filters and check focus. Review a correction and discard it. Check the English fallback, offline retry and source links. Test forced colours with 200% text at 360, 768 and 1280 pixels. With a screen reader verify the result count, select labels, article names, correction controls and reset focus.
