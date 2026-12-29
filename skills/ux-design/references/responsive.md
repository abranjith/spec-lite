# Responsive Guide

Responsive design is one product that fits each situation, not a desktop page that survives being squeezed. Width is only one input. Height, touch or pointer, text size, and where the person is standing matter too.

## Decide First

For each main screen, answer these before drawing:

1. **What is each size for?** People often do a different job on a phone (check, approve, reply) than at a desk (compare, edit, plan). Order each layout for its job.
2. **What stays, moves, or changes form?** Nothing needed for the job disappears on a small screen. It may move behind a clearly named action.
3. **Where does the layout break?** Widen and narrow the real content, and set a breakpoint where it stops working, not at a device's size. Two or three are usually enough.
4. **What does extra width buy?** A second column, a detail pane, or more context. Not longer lines, stretched cards, or an empty half.

## Patterns

| Content | Narrow | Wide |
|---|---|---|
| Navigation | Up to five main places in a bottom bar, or a labeled menu | Sidebar or top bar |
| List and detail | Two screens, with Back returning to the same place | Side by side |
| Table to look things up | Each row becomes a short block: name, key value, status | Full table |
| Table to compare | Keep the table: fix the first column, scroll inside the table, and show that there is more | Full table |
| Filters | One button that shows how many are active | Always visible |
| Form | One column, matching keyboard for each field, main action in reach | One column, or short related fields side by side |
| Dialog | Full screen or bottom sheet | Centered, or a side panel |
| Chart | Fewer labels, a taller shape, values on tap | Full labels |
| Toolbar | The two or three main actions, the rest under "More" | All actions |

## Building Blocks

- **Start narrow** and add layout as space allows.
- **Let components respond to their container** (`@container`), so that a card works in a sidebar and in a full page. Keep `@media` for the page frame and for user settings.
- **Prefer layouts that adapt by themselves**: wrapping flex rows, `grid` with `minmax()`, and `clamp()` for headings and page margins. Include `rem` in fluid type so that zoom still works.
- **Let text wrap.** No fixed heights around text. Allow shrinking with `min-width: 0`, and plan for words 40% longer in translation.
- **Use dynamic height** (`dvh`) for full-height screens, and respect `env(safe-area-inset-*)` around notches and home bars.
- **Send the right image**: `srcset` and `sizes`, with width and height set so that nothing jumps.
- **Follow the platform** in native apps: size classes on Apple, window size classes on Android. Desktop windows get resized too.

## Touch, Pointer, and Keyboard

- Choose target sizes by input (`pointer: coarse`), not by width. Tablets are wide and used by touch.
- Everything shown on hover is also reachable by tap and by keyboard.
- Gestures such as swipe are shortcuts. A visible control does the same thing.
- The on-screen keyboard covers half the screen. The active field and its error stay visible.
- Fixed bars never cover content or the focused control, including in landscape.

## Limits

| Item | Limit |
|---|---|
| Smallest supported width | 320 px, which is also a 1280 px window at 400% zoom |
| Text enlarged to 200% | Nothing is lost or overlaps |
| Touch targets on touch devices | 44 px, at every width |
| Text in inputs on phones | 16 px or more, so that iOS does not zoom in |
| Orientation | Both work, unless one is essential |
| Reading order | The same on screen, in the markup, and by keyboard, at every width |

## Habits to Avoid

- Hiding features on phones because they did not fit
- Shrinking text, or a whole table, until it fits
- Stacking everything in one endless column without deciding what comes first
- A menu icon on a wide screen that has room for the menu
- Designing 390 px and 1440 px, and leaving everything between to chance
- `overflow: hidden` that conceals a layout fault, or `100vh` for a phone screen
- Blocking zoom
- Separate markup for phone and desktop that drifts apart

## Checks

Render each main screen at **320, 390, 768, 1024, and 1440 px**, just below and above every breakpoint, and once in phone landscape (844 × 390). Some headless browsers will not go below about 500 px. Use device emulation, or load the page in an `iframe` of the target width.

At every size:

- The main job can be completed, and its first step is visible without hunting.
- The page has no sideways scrolling. **Then look inside it**: no labels touch or overlap, no text is cut off, and nothing spills out of its card. A page can pass the first test and fail these.
- Measure touch targets, including text links that act as buttons, at tablet widths too.
- Extra width is used, or left empty on purpose.
- The longest realistic name, number, and translation still fit.
