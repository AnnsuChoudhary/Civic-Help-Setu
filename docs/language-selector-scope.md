# Language selector scope hint

The language control changes the interface language using the languages already listed by the application. The new helper hint is visible even when the dropdown is closed, so visitors do not need to open the menu to understand the scope of the setting.

## What the control changes

- Interface labels and translated UI strings use the selected language where translations are available.
- The menu continues to show translation coverage for each supported option.
- The live announcement after a selection continues to describe the selected language and its available interface coverage.

## What the control does not change

The selector does not translate catalogue records, service names, eligibility requirements, uploaded documents, or official instructions. Those remain in the language supplied by their source. The helper copy deliberately avoids claiming full-site translation.

## Accessibility and layout

The helper is a short note associated visually with the control. It uses existing theme text tokens, wraps long words, and has a constrained width so it does not push the navbar beyond the viewport. The button retains its existing accessible name, expanded state, Escape handling, and keyboard behaviour.

## Regression checks

The LanguageSwitcher test suite verifies that the note appears with the menu closed and open, and that selecting a non-English interface language does not change the helper's statement about source content. The supported-language list remains owned by `LanguageContext`; no extra language choices are introduced by this enhancement.
