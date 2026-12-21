# Service category icon conventions

Service cards use one shared icon resolver so category cues stay consistent across the directory. The resolver relies on the Lucide icon package already used by the application; it does not add an icon dependency or replace the category text.

## Mapping principles

- Identity and document categories use a document-oriented symbol.
- Health, welfare, and disability categories use a health-oriented symbol.
- Finance, tax, banking, employment, and pension categories use a wallet symbol.
- Transport, vehicle, driving, and traffic categories use a vehicle symbol.
- Land, revenue, property, and housing categories use a land symbol.
- Environment, agriculture, forest, and water categories use a leaf symbol.
- Business, industry, trade, and building categories use a building symbol.
- Unknown or empty category values use a neutral folder symbol.

## Accessibility

The icon is decorative because the adjacent category text already names the category. It is hidden from assistive technology with `aria-hidden`. The visible label remains unchanged and remains the source of meaning.

## Maintenance

Add a category alias to an existing regular-expression group when it is semantically equivalent. Add a new icon family only when a category has a distinct meaning that cannot be represented by the current groups. Keep the fallback stable so new catalogue categories do not render broken icons.
