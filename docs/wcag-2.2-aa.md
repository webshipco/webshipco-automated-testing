# WCAG 2.2 AA: what the suite checks, and what a person checks

The suite holds webship.co to [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA. Some success criteria a tool decides; for others it can only find the obvious failures, and a person decides the rest. This page lists every A and AA criterion with how it is checked.

- **axe**: the axe-core rules of the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, in `accessibility-aa.feature` (one page of each template, 1366 and 390 px, the documentation light and dark) and in the full-site sweep (`scripts/a11y-sweep.js`).
- **suite**: the suite's own checks (`tests/support/wcag-aa.js`), in the three `accessibility-aa*.feature` files and the sweep.
- **manual**: a person, with the method given. Record the date and the result of each manual check in the site's accessibility report when it is done again.

| Criterion | Level | Checked by | How |
| --- | --- | --- | --- |
| 1.1.1 Non-text Content | A | axe + manual | axe: every image, image link, frame and control has a name. Manual: the alternative text says what the picture means in its post, not only that it is there. |
| 1.2.1 Audio-only and Video-only (Prerecorded) | A | manual | List every audio and video (the sweep's report lists the media of each page). A video without sound needs a text alternative or an audio track. |
| 1.2.2 Captions (Prerecorded) | A | manual | Each video with speech has captions (YouTube: closed captions, not only automatic ones). The owner decides. |
| 1.2.3 Audio Description or Media Alternative (Prerecorded) | A | manual | Each video whose pictures carry information has an audio description or a text alternative (the post's own text may be it). |
| 1.2.4 Captions (Live) | AA | manual | Live media only. |
| 1.2.5 Audio Description (Prerecorded) | AA | manual | As 1.2.3, but an audio description (or a version of the video that says what is shown). The owner decides. |
| 1.3.1 Info and Relationships | A | axe + manual | axe: lists, tables, labels, landmarks, ARIA. Manual: headings are headings, a table of data has header cells. |
| 1.3.2 Meaningful Sequence | A | manual | The reading order (keyboard order, screen reader) follows the visual order on the main templates. |
| 1.3.3 Sensory Characteristics | A | manual | No instruction relies on shape, colour, size or position alone. |
| 1.3.4 Orientation | AA | suite | The 390 px runs are portrait; no page locks the orientation (no `orientation` lock in the CSS or the manifest). |
| 1.3.5 Identify Input Purpose | AA | axe + manual | axe: `autocomplete` values are valid. Manual: the contact form's name, email and phone fields. |
| 1.4.1 Use of Color | A | axe + manual | axe `link-in-text-block`: links in text are underlined. Manual: no state shown by colour alone. |
| 1.4.2 Audio Control | A | suite | `no media should play sound by itself`. |
| 1.4.3 Contrast (Minimum) | AA | axe | `color-contrast`, light and dark documentation modes, code blocks and their syntax colours included. Text in images: manual. |
| 1.4.4 Resize Text | AA | suite | `the page should not scroll sideways at 200 % zoom`. |
| 1.4.5 Images of Text | AA | manual | No image of text where text would do. The footer's status badge is a live image of the test run: kept, with a meaningful alternative text. |
| 1.4.10 Reflow | AA | suite | `the page should not scroll sideways` at 390 px (and 320 px by hand on the templates); code blocks and wide tables scroll in their own frame. |
| 1.4.11 Non-text Contrast | AA | suite + manual | Suite: focus indicators at 3:1 or more. Manual: borders of fields and buttons, icons that carry meaning. |
| 1.4.12 Text Spacing | AA | suite | `no text should be cut off with the WCAG text spacing`. |
| 1.4.13 Content on Hover or Focus | AA | manual | Menus and tooltips that open on hover or focus can be dismissed (Escape), hovered, and stay until dismissed. |
| 2.1.1 Keyboard | A | axe + suite | axe `scrollable-region-focusable`; the keyboard scenarios (menus, docs navigation, search, copy buttons, cookie consent). |
| 2.1.2 No Keyboard Trap | A | suite | The keyboard scenarios Tab through the first 30 stops and out of each widget. |
| 2.1.4 Character Key Shortcuts | A | manual | No single-key shortcut: the docs search opens with Ctrl+K (or Cmd+K) only. |
| 2.2.1 Timing Adjustable | A | manual | No time limit on any public page (the contact form has none). |
| 2.2.2 Pause, Stop, Hide | A | suite + manual | Suite: no media plays by itself. Manual: no carousel or animation runs longer than 5 s without a pause. |
| 2.3.1 Three Flashes or Below Threshold | A | manual | Nothing flashes. |
| 2.4.1 Bypass Blocks | A | axe + suite | The skip link scenario; landmarks. |
| 2.4.2 Page Titled | A | axe | `document-title`. Manual: titles say what the page is. |
| 2.4.3 Focus Order | A | suite + manual | The first focus stops of each template; the order follows the page. |
| 2.4.4 Link Purpose (In Context) | A | axe + manual | axe `link-name`. Manual: "Read more" style links make sense in their context. |
| 2.4.5 Multiple Ways | AA | manual | Menus, search, the sitemap, the docs navigation. |
| 2.4.6 Headings and Labels | AA | manual | Headings and labels describe their topic or purpose. |
| 2.4.7 Focus Visible | AA | suite | `the first 30 focus stops should show a focus indicator that nothing hides`. |
| 2.4.11 Focus Not Obscured (Minimum) | AA | suite | The same step: the header that stays at the top never hides the focused element. |
| 2.5.1 Pointer Gestures | A | manual | Nothing needs a path or multi-point gesture. |
| 2.5.2 Pointer Cancellation | A | manual | Actions run on the up event (native links and buttons). |
| 2.5.3 Label in Name | A | axe + manual | axe `label-content-name-mismatch` (experimental) is not gated; manual: a visible label is part of the accessible name. |
| 2.5.4 Motion Actuation | A | manual | Nothing reacts to device motion. |
| 2.5.7 Dragging Movements | AA | manual | Nothing needs dragging. |
| 2.5.8 Target Size (Minimum) | AA | axe | `target-size`: 24 by 24 px or enough spacing. |
| 3.1.1 Language of Page | A | axe | `html-has-lang`, `html-lang-valid`. |
| 3.1.2 Language of Parts | AA | manual | Passages in another language carry `lang`. |
| 3.2.1 On Focus | A | manual | Focus never changes the context. |
| 3.2.2 On Input | A | manual | Changing a field (the contact form, the docs theme switch) does not submit or move the page. |
| 3.2.3 Consistent Navigation | AA | manual | The header, footer and docs navigation are the same on every page. |
| 3.2.4 Consistent Identification | AA | manual | The same function has the same name everywhere (search, copy, menu). |
| 3.2.6 Consistent Help | A | manual | The contact link sits in the same place on every page. |
| 3.3.1 Error Identification | A | manual | The contact form names the field in error, in text (check without sending: submit it empty). |
| 3.3.2 Labels or Instructions | A | axe + manual | axe `label`; manual: required fields are marked in text. |
| 3.3.3 Error Suggestion | AA | manual | The error says how to fix it (a valid email address). |
| 3.3.4 Error Prevention (Legal, Financial, Data) | AA | not applicable | No legal or financial commitment, no data deletion by a visitor. |
| 3.3.7 Redundant Entry | A | manual | No form asks for the same information twice. |
| 3.3.8 Accessible Authentication (Minimum) | AA | not applicable | No log-in for visitors (the administration is out of scope). |
| 4.1.2 Name, Role, Value | A | axe | ARIA, buttons, frames, form controls. |
| 4.1.3 Status Messages | AA | suite + manual | The copy button's "Copied" is a `role="status"`; manual: the contact form's confirmation. |

## Beyond AA

The CI also writes an AAA report of ten pages, one of each main template (`npm run a11y:aaa`, the tags `wcag2aaa`, `wcag21aaa`, `wcag22aaa` on top of AA). It never fails the run: it shows where the site stands beyond AA.
