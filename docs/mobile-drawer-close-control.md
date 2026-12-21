# Mobile drawer close control

The mobile navigation drawer provides an explicit close action inside the panel. It complements the existing menu toggle in the navbar and the backdrop button.

## Touch and keyboard

The control is a native button with a minimum 44px by 44px hit area. It can be activated by keyboard using the browser's standard button behaviour. A visible title and accessible name both identify the action.

## Focus management

The close callback is supplied by Navbar. When activated, Navbar closes the drawer and returns focus to the menu toggle, which remains the logical point from which the panel was opened.

## Existing behaviour retained

- Escape closes the drawer.
- Clicking the backdrop closes the drawer.
- Route changes close the drawer.
- The background scroll lock is released when the drawer closes or unmounts.

The close component does not own navigation state; it stays presentational and delegates state changes to its parent.
