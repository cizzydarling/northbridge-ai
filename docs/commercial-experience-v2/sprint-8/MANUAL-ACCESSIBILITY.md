# Outstanding operator accessibility checks

The in-app browser runtime returned no available backend. Automated Chromium keyboard, focus, layout and axe-core checks are recorded separately. They are not manual keyboard or screen-reader acceptance. No manual screen-reader operator was available in this run.

Using a synthetic local account in EN and FR, the owner/operator should:

1. Navigate with Tab/Shift+Tab only; use Skip to content and every expanded navigation group. Confirm location and focus are announced, including deliberate hash-target assessment focus.
2. At 320px, 390px and 200% text scaling, complete onboarding/back/continue without clipping or horizontal scrolling.
3. Open/close the mobile navigation, member-removal confirmation and AI dialog with keyboard; verify Escape, focus containment and return to the invoking control.
4. Edit an unsaved draft and language-practice response; open AI assistance, send a synthetic question, close it and confirm the unsaved text remains.
5. With NVDA or another screen reader, check page heading/landmark order, field labels, validation alerts, loading/unavailable status, file chooser/removal and the AI transcript/composer. Ensure the virtual keyboard does not hide Send on an actual mobile device.
6. Record browser, operating system, assistive technology/version, actual results and any reproducible failure. Do not mark these gates complete from automated scans alone.
