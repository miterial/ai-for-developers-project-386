# Research: @mantine/schedule 9.9.1 for the 14-day guest Slot picker

Ticket: [#7](https://github.com/miterial/ai-for-developers-project-386/issues/7)

## Question

What do the installed `@mantine/schedule` 9.9.1 and `@mantine/dates` 9.9.1 offer for a guest booking UI:
a 14-day calendar or date strip showing days with free **Slots**, selecting a **Slot** on a day, with
local-timezone labels, disabled/selected/empty states, and keyboard/screen-reader accessibility?

## Short answer

Neither package ships a 14-day guest Slot picker. What exists:

- `@mantine/dates` has **no 14-day strip component**, but `MiniCalendar` accepts `numberOfDays={14}` and is the
  only built-in horizontal multi-day strip. It handles dates only (no Slots, no empty state, no arrow-key grid).
- `@mantine/schedule` calendar views (`MonthView`, `MobileMonthView`, `WeekView`, `DayView`, `AgendaView`,
  `Schedule`) are event-scheduling views, not a rolling 14-day picker. `MobileMonthView` is the closest integrated
  pattern: a month grid with a built-in selected day and an events list for that day, including an empty message.
- Month/time-grid primitives with good disabled/selected/keyboard support exist (`DatePicker`, `Month`, `Day`,
  `TimeGrid`, `DayView`/`WeekView` time slots), but none combines a 14-day horizon with per-day Slot lists.

**Recommendation:** build a small custom 14-day strip + selected-day Slot list from Mantine core buttons and
`dayjs` (or use `Day` from `@mantine/dates`/`MiniCalendar` for the strip and a custom Slot list). Reuse
`MobileMonthView` or `MonthView` only if a full-month grid is acceptable. See [Recommendations](#recommendations).

## Versions and method

- Installed versions: `@mantine/schedule` 9.9.1 and `@mantine/dates` 9.9.1 (`frontend/package.json`, each
  package's `package.json`). Schedule peer dependencies are `@mantine/core`, `@mantine/dates`,
  `@mantine/hooks` at 9.9.1, `dayjs >=1.0.0`, React/React DOM ^19.2.0; runtime dependency `rrule`.
- Inspected primary sources: installed type declarations and ESM implementations under
  `frontend/node_modules/@mantine/schedule/{lib,esm}` and `frontend/node_modules/@mantine/dates/{lib,esm}`,
  plus their shipped `styles.css`. Official Mantine documentation was read at v9.9.1 (links in [Sources](#sources)).
- Repo conventions: terms follow [GLOSSARY.md](../../GLOSSARY.md): **Slot**, **Meeting type**, **Guest**,
  **Booking**, **Calendar owner**.

## Component and prop capabilities

### 1. `@mantine/dates` calendar and day components

#### `MiniCalendar` (the only built-in N-day strip)

Source: `components/MiniCalendar/MiniCalendar.d.ts`, `MiniCalendar.mjs`, `MiniCalendar.module.css`;
docs: <https://mantine.dev/dates/mini-calendar/> [S12].

- `numberOfDays?: number` (default `7`) renders a horizontal row of consecutive day buttons. Passing `14` gives
  a 14-day strip.
- Window navigation: `date` / `defaultDate` control the start date of the visible interval, `onDateChange` fires
  when the window changes, `onNext` / `onPrevious` fire on arrow-button clicks, and arrows move the window by
  `numberOfDays`. If no start date or `value` is given, the window starts at today.
- Selection: controlled `value` + `onChange(dateString)` (single day, `YYYY-MM-DD`) or uncontrolled via
  `onChange`. Clicking a day calls `onChange` only; it does **not** move the displayed window or call
  `onDateChange` (source `MiniCalendar.mjs`).
- States:
  - Selected: `data-selected` is set on the day whose date matches `value`; styled by `styles.css`
    (`--mantine-primary-color-filled`).
  - Disabled: `minDate` / `maxDate` set native `disabled` and `data-disabled`; previous/next buttons are also
    disabled at the bounds. `getDayProps(date)` receives `YYYY-MM-DD` and its returned props are spread onto the
    day button, so callers can add `disabled`, `aria-*`, `data-*`, `style`, `className`, `onClick`, `tabIndex`.
  - Empty: no Slots/events concept and no empty-state UI.
- Content: each button renders fixed spans (`monthLabelFormat` default `"MMM"` + day number). `getDayProps` cannot
  replace the button children (children are fixed after the spread), so Slot counts/badges require CSS
  pseudo-content/attributes, an overlay, or a custom strip. `monthLabelFormat` accepts a `dayjs` format string or
  a callback returning a label (`DateLabelFormat` in dates returns `React.ReactNode`).
- Localization: `locale` or `DatesProvider` (`dates/getting-started`); `monthLabelFormat` can be a callback, for
  example using `Intl.DateTimeFormat` without importing `dayjs/locale/*`.
- Accessibility:
  - Day buttons have `aria-label` equal to `YYYY-MM-DD` (not localized/human-readable); `getDayProps` is spread
    after the default and can override it.
  - Previous/next controls have no default `aria-label`; docs recommend passing `nextControlProps` /
    `previousControlProps` with `aria-label`.
  - No arrow-key navigation/roving tabindex: every day is a normal tab stop. Native buttons provide Enter/Space.
  - Selected state is visual (`data-selected`); no `aria-pressed`/`aria-selected` is added automatically.

#### `Calendar`, `DatePicker`, `Month`, `Day`

Sources: `components/Calendar/Calendar.d.ts`, `Calendar.mjs`; `components/DatePicker/DatePicker.d.ts`,
`DatePicker.mjs`; `components/Month/Month.d.ts`, `Month.mjs`; `components/Day/Day.d.ts`, `Day.mjs`; `styles.css`;
docs: <https://mantine.dev/dates/date-picker/>, <https://mantine.dev/dates/calendar/>,
<https://mantine.dev/dates/getting-started/> [S13]-[S15].

- `Calendar` / `DatePicker` are full **month grids** (`numberOfColumns` can show several adjacent months), not a
  14-day strip. `DatePicker` is the value selector: `type` is `"default" | "multiple" | "range"`, with `value`,
  `defaultValue`, `onChange`, `allowDeselect`, `allowSingleDateInRange`, `presets`. `Calendar` is the display/
  navigation layer with `date`/`onDateChange` and `getDayProps`; it has no `value` selection prop.
- Date restrictions: `minDate`, `maxDate`, `excludeDate`, and `getDayProps(date) => { disabled, ... }`.
  `Month`/`Calendar` pick the tab stop with `getDateInTabOrder` (selected day first, then today, then first
  enabled day).
- States on `Day` (used by `Month`):
  - `selected`, `inRange`, `firstInRange`, `lastInRange` produce `data-selected`, `data-in-range`,
    `data-first-in-range`, `data-last-in-range`; CSS gives filled primary selected and light range styling.
  - `disabled` sets native `disabled` and `data-disabled` (dimmed, `cursor: not-allowed`); `outside`, `weekend`,
    `hidden`, `static` have data attributes and CSS. `static` renders a `div` instead of a `button`.
  - `renderDay(date)` replaces the button content; `getDayAriaLabel(date)` or `getDayProps` can override the
    default `aria-label` (`D MMMM YYYY` localized via `dayjs`).
  - `Day` itself does not add `aria-selected`/`aria-pressed`; selection is only a `data-selected` attribute,
    so assistive technology needs an explicit `aria-pressed`/`aria-selected` through `getDayProps` if required.
- Keyboard and screen readers:
  - `Month`/`DatePicker` supports ArrowLeft/Right/Up/Down grid navigation with `useDaysNavigation`, skipping
    disabled/hidden days, crossing into the previous/next month when needed, and RTL-aware direction.
  - `DatePicker` docs also document roving focus for presets and focus movement after keyboard level changes.
    `ariaLabels` covers next/previous month/year/decade controls and level controls; `getDayAriaLabel` or
    `getDayProps` customizes day labels.
  - `DatePicker`/`Calendar` use real `<button>` elements for days; `Month` renders a `<table>` with weekday row.
- Limitation for this ticket: no 14-day strip, no events/Slots per day, no "day with free Slots" summary, and
  range selection is a contiguous date range, not a day + Slot picker.

#### `TimeGrid`

Sources: `components/TimeGrid/TimeGrid.d.ts`, `TimeGrid.mjs`, `TimeGridControl.mjs`;
docs: <https://mantine.dev/dates/time-grid/> [S16].

- Renders a `SimpleGrid` of time buttons from `data: string[]` (24-hour strings, unique), with controlled
  `value` / `defaultValue` + `onChange`, `allowDeselect`, `format` (`"24h"`/`"12h"`), `withSeconds`,
  `amPmLabels`, `minTime`, `maxTime`, `disableTime` (array or predicate), `disabled`, and `getControlProps(time)`
  for per-button props.
- Built-in disabled and active states (`data-disabled` on disabled controls, `mod.active` on the active one).
- Limits: day-agnostic; no date/timezone labels, no empty-state message, no variable-duration Slot metadata, and
  the installed source adds no roving tabindex or arrow-key handler (each time is a native button tab stop).
- Useful only as a small fixed-slot time button grid under a custom day picker; a custom Slot list with full
  accessible labels is usually clearer for guests.

### 2. `@mantine/schedule` views

All schedule event objects share `ScheduleEventData` (`lib/types.d.ts`): required `id` (string | number),
`title`, `start` and `end` (`Date` or `"YYYY-MM-DD HH:mm:ss"`), `color`; optional `variant`
(`"filled" | "light"`), `display` (`"default" | "background"`), `payload`, `resourceId`, and recurrence fields.
Docs: <https://mantine.dev/schedule/events-data/> [S2], [S11].

#### `MonthView`

Sources: `lib/components/MonthView/MonthView.d.ts`, `esm/.../MonthView.mjs`,
`handle-month-view-key-down.mjs`, `styles.css`; docs: <https://mantine.dev/schedule/month-view/> [S4].

- Full-month grid with optional week numbers, weekday row, outside days (default `true`), consistent 6 weeks
  (default `true`), hidden weekend columns (`withWeekendDays={false}`), `maxEventsPerDay` clamped 1-10, and a
  `"+N more"` popover/button (text via `labels.moreLabel`). `date` is the displayed month; `onDateChange` fires
  from header navigation; `withHeader={false}` allows a custom `ScheduleHeader`.
- Day cells: real `<button>` (`UnstyledButton`) with localized `aria-label` formatted `"MMMM D, YYYY"` via
  `dayjs` locale; `getDayProps(date)` returns arbitrary props spread onto the day button (can override
  `aria-label`, set `disabled`, `aria-*`, `data-*`, `mod`, handlers). Built-in modifiers/CSS states are
  `outside`, `weekend`, `today`, `drop-target`, `drag-selected`, `static`; there is **no built-in `selected` day
  state**, `selectedDate` prop, `aria-selected`, or selection styling. Selection must be added through
  `getDayProps` plus CSS/Styles API.
- Events: every event is a `ScheduleEvent` button positioned in its day cell; `onEventClick(event, mouseEvent)`
  receives the full event (so a Slot id/start/end can live in `payload`). `onDayClick(date, mouseEvent)` fires
  on day buttons. `renderEventBody(event)` customizes event content; `renderEvent(event, props)` replaces the
  root element while receiving default button props. `mode="static"` disables interactions; events remain
  rendered.
- No Slot/availability model: each Slot or per-day summary must be encoded as events (title, start, end, color,
  payload). `maxEventsPerDay` defaults to 2, so more than two Slot badges per day collapse into `+N more`.
- Limitations for this ticket:
  - Not a 14-day strip; always a calendar month (outside days can be shown but cannot be limited to 14 days).
  - No `minDate`, `maxDate`, or `excludeDate` props; disable days only through `getDayProps`.
  - Disabling a day button does **not** disable event buttons inside that day (they are separate absolutely
    positioned buttons); filter the events list yourself to hide/booked-out days.
  - No per-day empty state/message for days with no events.
- Keyboard/a11y: only the first visible day has `tabIndex=0`, all other days `-1`; ArrowLeft/Right/Up/Down move
  focus between days, RTL-aware, and the handler skips `disabled`, `data-hidden`, and `data-day-placeholder`
  targets. Because the tab stop is computed from the grid position, a disabled first day can leave a disabled
  tab stop (source `tabIndex: isFirstDay ? 0 : -1`); docs do not mention this caveat. Events are independent tab
  stops (`tabIndex=0`) with `title` attribute; no arrow navigation between events or days/events.

#### `MobileMonthView`

Sources: `lib/components/MobileMonthView/MobileMonthView.d.ts`, `esm/.../MobileMonthView.mjs`, `styles.css`;
docs: <https://mantine.dev/schedule/mobile-month-view/> [S5].

- Mobile-oriented month grid with colored event indicator dots (up to 3 per day) and a list of events for the
  selected day underneath, similar to iOS Calendar. Docs explicitly say it is optimized for touch and does not
  support drag and drop.
- Built-in day selection: `selectedDate` (controlled), `defaultSelectedDate`, `onSelectedDateChange`; clicking a
  day updates selection (unless `mode="static"`), sets `aria-selected` on the day button and `data-selected`
  styling, calls `onDayClick(date, event)`. Default selected date is **today** when not controlled, even if
  today has no events; control it to avoid landing on an empty day.
- Events list: events for the selected day are sorted and rendered as buttons with title, a color dot, and a
  formatted time range (`eventTimeFormat`, default `"HH:mm"`; multi-day/all-day shows `labels.allDay`).
  `onEventClick(event, mouseEvent)` receives the full event. `renderEvent(event, props)` can customize the event
  root. When the selected day has no events, the list shows `labels.noEvents` (default `"No events"`), which can
  be overridden for an empty state such as "No free Slots".
- Month grid options match `MonthView` where applicable: `getDayProps`, `withOutsideDays` (default `false`),
  `consistentWeeks` (default `true`), `withWeekendDays` (default `true`), `firstDayOfWeek`, `weekendDays`,
  `weekdayFormat`, `withWeekdays`, `withWeekNumbers`, `highlightToday`, `locale`, `labels`, `renderHeader`,
  `onYearClick`.
- Limitations for this ticket:
  - Full-month grid, not a rolling 14-day strip; events are scoped to the displayed month or visible days when
    `withOutsideDays` is on.
  - The installed `MobileMonthView.mjs` destructures `onDateChange` but never calls it; there are no
    previous/next month buttons in its default header (only the year back button via `onYearClick` and month
    label). The parent must change `date` externally or supply `renderHeader`.
  - Days without Slots are not disabled automatically; all days remain selectable unless `getDayProps` adds
    disabled/data attributes (and event buttons in the events list are separate; filter events yourself).
  - No built-in selected state for an individual Slot/event. Clicking an event only calls `onEventClick`.
  - Event list buttons each have `tabIndex=0`; only the month grid implements arrow-key navigation.
- Keyboard/a11y: day buttons have localized `aria-label` (`"MMMM D, YYYY"`), `aria-selected` for the selected
  day, and ArrowLeft/Right/Up/Down navigation using the shared month key handler (skips disabled targets;
  RTL-aware). Docs say the arrow-focused day becomes the new tab stop, but the installed source keeps a fixed
  `tabIndex` (`isFirstDay ? 0 : -1`) and does not update it on focus; verify in tests before relying on that
  claim. Days are buttons; there is no grid/listbox role, table headers, or arrow navigation in the events list.

#### `WeekView` and `DayView`

Sources: `lib/components/WeekView/WeekView.d.ts`, `esm/.../WeekView.mjs`, `WeekViewDay.mjs`,
`handle-week-view-key-down.mjs`; `lib/components/DayView/DayView.d.ts`, `esm/.../DayView.mjs`;
docs: <https://mantine.dev/schedule/week-view/>, <https://mantine.dev/schedule/day-view/> [S3], [S6].

- `WeekView` displays 7 days (hide weekends optionally) as a time grid with `startTime`/`endTime` (`HH:mm:ss`),
  `intervalMinutes`, `slotLabelFormat`/`slotLabelInterval`, `headerFormat`/`weekdayFormat`, all-day slots,
  business-hours highlighting, and events. `DayView` is the same time grid for one day (`headerFormat`,
  `slotLabelFormat`, `startTime`, `endTime`, `intervalMinutes`, `withAllDaySlot`, etc.).
- Slot interaction callbacks:
  - `onTimeSlotClick({ slotStart, slotEnd, nativeEvent })` fires when a time-slot button is clicked.
  - `getTimeSlotProps({ start, end })` receives `YYYY-MM-DD HH:mm:ss` strings and returns props spread onto the
    slot button (WeekView composes returned `onClick` with the internal handler; returned props can add
    `disabled`, `aria-label`, `data-*`, `style`, `tabIndex`).
  - `onAllDaySlotClick`/`getTimeSlotProps` do not cover arbitrary-duration Slots; a Slot of the Meeting type's
    duration is better modeled as a `ScheduleEventData` with `onEventClick`/`renderEvent`.
  - `withDragSlotSelect`/`onSlotDragEnd` support pointer drag selection of a time range, not click-to-select a
    Slot, and `withEventsDragAndDrop`/`onEventDrop` are owner-style editing features not needed by a Guest.
- Slot labels: time axis labels use `slotLabelFormat` (string or function; docs show `"h A"`), `locale`;
  time-slot buttons have `aria-label` `"Time slot YYYY-MM-DD HH:mm:ss - HH:mm:ss"` in WeekView
  (`"Time slot HH:mm:ss - HH:mm:ss"` in DayView), built from the `labels.timeSlot` key and raw date/time strings;
  all-day slots use `"All day YYYY-MM-DD"`. `getTimeSlotProps` can replace the `aria-label` if a friendlier
  localized label (with timezone) is needed.
- Accessibility: each row (weekday row, all-day row, time-slot grid) has one tab stop (its first element); Arrow
  keys move focus:
  - WeekView weekdays: Left/Right; all-day slots: Left/Right, Down to first time slot; time slots: Up/Down
    within a day, Left/Right to same slot in adjacent day; disabled slots are skipped by the time-grid handler.
  - DayView time slots: Up/Down. Weekday buttons have no `aria-label` (accessible name is visible text);
    all-day and time-slot buttons are native buttons.
- Limitations: neither view shows 14 days at once (`WeekView` is always 7; `DayView` 1). There is no built-in
  selected-slot state, Slot metadata/list model, empty message for a day with no Slots, or availability summary.
  A DayView with `withHeader={false}` or a custom header is suitable only for the "pick a Slot on the chosen
  day" half of the flow, and only if Slots align to the time grid or are rendered as events.

#### `AgendaView`

Sources: `components/AgendaView/AgendaView.d.ts`, `AgendaView.mjs`, `get-agenda-view-events.mjs`;
docs: <https://mantine.dev/schedule/agenda-view/> [S7].

- Takes `rangeStart`, `rangeEnd`, `events`, and renders events grouped by date with date headers and time labels
  (`dateHeaderFormat`, `headerFormat`, `eventTimeFormat`, `locale`, `labels`, `onEventClick`, `renderEvent`).
  Empty range shows `labels.noEvents`.
- It only creates date groups for dates that have at least one event (`getAgendaViewEvents` groups by event
  start date); days without events are omitted entirely. It is a list, not a date strip or calendar grid, and
  docs/published typings do not expose keyboard navigation for events (event roots are buttons with visible
  text). Not suitable as the primary 14-day day picker unless empty days are synthesized as events.

#### `Schedule` umbrella and `ScheduleHeader`

Sources: `components/Schedule/Schedule.d.ts`, `Schedule.mjs`; `components/ScheduleHeader/...`,
`labels.mjs`; docs: <https://mantine.dev/schedule/schedule/> [S8], [S9], [S10].

- `Schedule` switches among fixed `ScheduleViewLevel` values: `"day" | "week" | "month" | "year"`; `defaultView`
  is `"week"`. It forwards common props and view-specific props (`dayViewProps`, `weekViewProps`,
  `monthViewProps`, `yearViewProps`, `mobileMonthViewProps`). `layout="responsive"` renders the desktop view plus
  a mobile view that is `YearView` for year or `MobileMonthView` for day/week/month on small screens.
- There is no custom view/range slot, no 14-day view, and no Slot/availability model; the responsive mobile view
  also drops drag and resize. Use standalone views if you only need one schedule view.
- `Schedule`/views share `labels: Partial<ScheduleLabels>` for i18n: keys include `today`, `previous`, `next`,
  `more`, `day`, `week`, `month`, `year`, `allDay`, `timeSlot`, `selectMonth`, `selectYear`, `switchTo*View`,
  `viewSelectLabel`, `noEvents`, `moreLabel(hiddenEventsCount)`, `agenda`. Defaults are English
  (`DEFAULT_SCHEDULE_LABELS` in `labels.mjs`).
- `ScheduleHeader` compound components (`Previous`, `Next`, `Today`, `MonthYearSelect`, `ViewSelect`,
  `Control`) allow a custom header with `withHeader={false}` on a view. Previous/Next/Today have `aria-label`
  from labels; `ViewSelect` is a `role="tablist"` with arrow/Home/End keys and `aria-selected`; the compact
  header view selector is a labelled native `<select>`. `MonthYearSelect` is a popover with `trapFocus` and
  `selectMonth`/`selectYear` labels.

### 3. Event rendering and selection semantics

- `ScheduleEvent` renders an `UnstyledButton` (native `<button>` unless `renderEvent` replaces it) with
  `title={event.title}` and `tabIndex=0` in default mode (`-1` in `static`), or a custom element from
  `renderEvent(event, rootProps)`. `event.color` is required; `variant`/`display` adjust styling. Docs show using
  `renderEvent` for tooltips/HoverCard, timed-vs-all-day layouts, and custom bodies via `renderEventBody`.
- No schedule view has built-in selection state for events/Slots (`aria-pressed`/`aria-selected`, selected CSS).
  Selection can be encoded with `payload` + event `color`/`variant`, custom props in `renderEvent`, or per-day
  `getDayProps`/`getTimeSlotProps`, and styled via Styles API/CSS. `mode="static"` disables interactions and
  removes events from the tab order.
- Schedule event ids must be unique (AgendaView throws on duplicate ids); recurring expansion is built in via
  `recurrence: { rrule, exdate?, dtstart? }` and helpers such as `expandRecurringEvents`. For a simple Slot list,
  set `start`/`end` per Slot and identify the Slot via `id`/`payload`; color is still required.

### 4. Local-timezone labels and localization

- `dayjs` is required by both packages ([schedule getting started](https://mantine.dev/schedule/getting-started/),
  [dates getting started](https://mantine.dev/dates/getting-started/)). Date strings are timezone-less:
  `DateStringValue` is `YYYY-MM-DD`, `DateTimeStringValue` is `YYYY-MM-DD HH:mm:ss`; `@mantine/dates` docs state
  these strings "do not include any timezone-specific information".
- `@mantine/schedule` does **not** perform timezone conversions; its docs state the current-time indicator is
  positioned by the user's local time by default and `getCurrentTime` exists to display the indicator in a
  different timezone (useful with the `dayjs` UTC/timezone plugins). `getCurrentTime` affects the indicator only;
  events and labels are still formatted in the browser's local `dayjs` timezone [S3], [S14].
- There is no `timeZone` prop on schedule/calendar components. Formatting props (`slotLabelFormat`,
  `weekdayFormat`, `headerFormat`, `eventTimeFormat`, `dateHeaderFormat`, `monthLabelFormat`, etc.) accept a
  `dayjs` format string or a callback (`DateLabelFormat` in schedule returns `string`; in dates it returns
  `React.ReactNode`). Schedule's `formatDate` passes the callback a `"YYYY-MM-DD HH:mm:ss"` string; dates
  callbacks receive date strings (`YYYY-MM-DD`, or with time where applicable). Callbacks can use
  `Intl.DateTimeFormat` with an explicit `timeZone` and locale (docs:
  [formatting without dayjs](https://mantine.dev/dates/getting-started/#formatting-without-dayjs)).
- `locale` (component prop or `DatesProvider settings={{ locale, firstDayOfWeek, weekendDays, consistentWeeks }}`)
  controls dayjs language formatting, not timezone; import the needed `dayjs/locale/*` module (docs example:
  `import 'dayjs/locale/ru'`). Schedule `labels` overrides its UI strings, including Russian translations; day
  `aria-label`s come from dayjs locale (`"MMMM D, YYYY"`) or custom `getDayProps`/`getDayAriaLabel`, while
  schedule time-slot `aria-label`s interpolate raw ISO-like date/time strings.
- A "guest local timezone" or "calendar timezone" caption is therefore application UI, not a Mantine feature.
  Decide whether backend Slot strings represent local wall-clock times in the Calendar owner's/display timezone
  or UTC instants, convert to the display timezone before formatting, and render the timezone label yourself
  (for example `Intl.DateTimeFormat().resolvedOptions().timeZone` or the Calendar owner's declared timezone).

### 5. State coverage summary

| Need | MiniCalendar | DatePicker/Month | MonthView | MobileMonthView | Week/DayView | TimeGrid |
| --- | --- | --- | --- | --- | --- | --- |
| 14-day strip | Yes (`numberOfDays=14`) | No (month grid) | No (month grid) | No (month grid) | No (7 / 1 day) | No |
| Per-day Slot list | No | No | Events only | Selected-day list | Time slots/events | Time only |
| Disabled day | bounds + props | bounds/`excludeDate` | `getDayProps` | `getDayProps` | No (props) | `disableTime` |
| Selected day | `data-selected` | `data-selected` | `getDayProps` | `data-selected` + ARIA | No | No |
| Empty state | No | No | No | `labels.noEvents` | No | No |
| Arrow-key grid | No | Yes (days) | Yes (days) | Yes (days) | Yes (slots) | No |
| i18n | `locale` | `locale`, aria label | `locale`, `labels` | `locale`, `labels` | `locale`, `labels` | `amPmLabels` |

## Recommendations

1. **Preferred for the exact 14-day Guest picker: a small custom component.**
   - Build the 14-day strip from Mantine core buttons (`UnstyledButton`/`Button`, `Group` or `SimpleGrid`,
     `Text`) and `dayjs`/`Intl.DateTimeFormat`, or wrap `@mantine/dates` `Day` buttons for consistent styling.
     `MiniCalendar numberOfDays={14}` is a useful reference/fallback if its fixed month+number content and
     all-tabbable days are acceptable; if used, supply `date`/`defaultDate` for the window start, `value`/
     `onChange` for the selected day, `minDate`/`maxDate` for horizon bounds, `getDayProps` for localized
     `aria-label`, `aria-pressed`, `disabled`/`aria-disabled`, `data-slot-count`, and CSS for badges; pass
     `aria-label` via `nextControlProps`/`previousControlProps`. It still cannot render Slot counts inside its
     fixed button children, so a custom strip is cleaner for "days with free Slots" plus empty/disabled states.
   - Render the selected day's Slots as a list/grid of native Mantine buttons labeled with localized start/end
     time (for example `HH:mm–HH:mm` plus duration/timezone caption). Use `aria-pressed` on the selected Slot,
     native `disabled` (or `aria-disabled` if unavailable Slots must stay discoverable) for unavailable Slots,
     and a visible empty-state message ("No free Slots on this day") that is announced via a status/live
     region. `TimeGrid` can render a fixed set of time buttons with built-in active/disabled styling if Slots
     are uniform fixed-time strings, but it lacks day/Slot metadata and arrow navigation, so wrapping it in a
     labelled section and adding `getControlProps` aria labels/disabled handling is still required.
   - Accessibility checklist for the custom picker: roving tabindex on the 14-day strip (one tab stop; arrow
     keys move focus, RTL-aware; skip or keep disabled days focusable as designed), full localized accessible
     names ("Monday, 21 December, 5 free Slots"), `aria-pressed`/`aria-current` for selected day, native
     disabled semantics, focus management when the day changes (move focus to the Slot list heading/first
     enabled Slot), and `role="group"`/`aria-labelledby` around the Slot list. This matches the roving-day model
     documented by Mantine month views while filling the gaps found in `MiniCalendar`.
2. **If a full-month grid with a selected-day Slot list is acceptable: use `MobileMonthView` as the closest
   built-in pattern.**
   - Map each free Slot to a `ScheduleEventData` (`id`, `title` e.g. "10:00–10:30", `start`/`end` as
     `YYYY-MM-DD HH:mm:ss`, required `color`, optional `payload` with Slot id); use `selectedDate`/
     `onSelectedDateChange` controlled to avoid defaulting to today when today has no Slots; use `onEventClick`
     to select the Slot, `eventTimeFormat`, `renderEvent` for custom Slot styling, and `labels.noEvents` for
     the empty state. Use `getDayProps` to add `disabled`/`data-empty`, localized `aria-label`, and slot-count
     attributes; filter events for days that should not be bookable.
   - Be aware: full-month layout, no working `onDateChange` callback or month prev/next controls in 9.9.1 (drive
     `date`/`renderHeader` yourself), fixed tab stop caveat, no selected-Slot state, no drag/drop, and
     date/month keyboard behavior may differ from docs; write component tests.
3. **If a calendar-month overview is wanted on desktop: `MonthView` + per-day summary events, or `DatePicker`
   for date-only selection.**
   - `MonthView` can show one event per day (for example "3 free Slots") or per Slot with
     `renderEvent`/`renderEventBody`, `onEventClick`/`onDayClick`, `maxEventsPerDay` (1-10). Add selected/disabled
     states via `getDayProps`, hide/ignore unavailable events yourself, and keep custom header (`withHeader={false}`)
     if the built-in month navigation/view switch is unwanted. It is not a 14-day strip and has no
     `minDate`/`maxDate`/`excludeDate`/empty state.
   - `DatePicker` gives the strongest built-in accessibility for a single date in a month (roving tab stop,
     arrow navigation crossing months, `minDate`/`maxDate`/`excludeDate`, localized day labels, `ariaLabels`),
     but has no Slot summary or per-day Slot list; add `aria-pressed` via `getDayProps` if selection state must
     be spoken.
4. **For Slot selection on a chosen day:** either custom Slot buttons (simplest, supports variable Meeting type
   duration and Slot metadata) or `DayView` with `onTimeSlotClick`/`getTimeSlotProps` (fixed intervals) or Slot
   events with `onEventClick`/`renderEvent` (variable durations). If using `DayView`/`WeekView` time slots,
   override `aria-label` via `getTimeSlotProps` with a localized label and timezone, and add selected styling
   through returned `data-*`/`aria-pressed` props and CSS; don't use `WeekView` as the 14-day view.
5. **Avoid `Schedule` umbrella for this flow.** Its view levels (`day/week/month/year`), default week view, and
   responsive swap to `MobileMonthView` do not provide a 14-day range or Slot model; standalone pieces plus a
   custom strip are simpler and testable.
6. **Local timezone and i18n:** agree with the backend on how Slot instants/timezone are represented; format
   labels in the guest's local timezone with `dayjs` (global `locale`/`DatesProvider` + `labels` overrides for
   Russian UI) or formatter callbacks using `Intl.DateTimeFormat(locale, { timeZone })`; render the timezone
   caption yourself. Do not assume Mantine converts timezones (`getCurrentTime` only moves the current-time
   indicator). Keep date/time strings and timezone handling covered by frontend tests.

## Limitations and verification gaps

- Documentation vs installed source discrepancies found in 9.9.1:
  - `MonthView`/`MobileMonthView` docs describe disabled days skipped and (for `MobileMonthView`) the focused day
    becoming the new tab stop; installed source uses a fixed `tabIndex` based on the first day and does not
    update it on focus. Disabled-target skipping is implemented in the shared key handler.
  - `MobileMonthView` type/docs list `onDateChange`, but the installed implementation never invokes it and has no
    month prev/next controls in the default header.
  - `MiniCalendar` docs recommend `aria-label` props because navigation button labels are not provided by default.
- No component in either package provides: a rolling 14-day availability strip with per-day Slot counts, Slot
  selection state, disabled/empty day state tied to availability, timezone conversion/label, or combined
  day-keyboard + Slot-list accessibility. These must be built in application code and tested.

## Sources

Primary installed sources (read-only from `frontend/node_modules`):

- `@mantine/schedule` 9.9.1: `lib/types.d.ts`, `lib/labels.d.ts`, `lib/index.d.ts`,
  `esm/labels.mjs`, `esm/utils/format-date/format-date.mjs`;
  `lib/components/Schedule/Schedule.d.ts`, `esm/components/Schedule/Schedule.mjs`;
  `lib/components/MonthView/MonthView.d.ts`, `esm/components/MonthView/MonthView.mjs`,
  `esm/components/MonthView/handle-month-view-key-down.mjs`, `styles.css`;
  `lib/components/MobileMonthView/MobileMonthView.d.ts`,
  `esm/components/MobileMonthView/MobileMonthView.mjs`;
  `lib/components/WeekView/WeekView.d.ts`, `esm/components/WeekView/WeekView.mjs`,
  `esm/components/WeekView/WeekViewDay.mjs`, `esm/components/WeekView/handle-week-view-key-down.mjs`;
  `lib/components/DayView/DayView.d.ts`, `esm/components/DayView/DayView.mjs`;
  `lib/components/AgendaView/AgendaView.d.ts`, `esm/components/AgendaView/AgendaView.mjs`,
  `esm/components/AgendaView/get-agenda-view-events.mjs`;
  `lib/components/ScheduleEvent/ScheduleEvent.d.ts`, `esm/components/ScheduleEvent/ScheduleEvent.mjs`;
  `esm/components/ScheduleHeader/ScheduleHeaderBase.mjs`, `HeaderControl/HeaderControl.mjs`,
  `ViewSelect/ViewSelect.mjs`, `MonthYearSelect/MonthYearSelect.mjs`;
  `esm/components/MoreEvents/MoreEvents.mjs`.
- `@mantine/dates` 9.9.1: `lib/index.d.ts`, `package.json`;
  `lib/components/MiniCalendar/MiniCalendar.d.ts`, `esm/components/MiniCalendar/MiniCalendar.mjs`,
  `styles.css`;
  `lib/components/Calendar/Calendar.d.ts`, `esm/components/Calendar/Calendar.mjs`;
  `lib/components/DatePicker/DatePicker.d.ts`, `esm/components/DatePicker/DatePicker.mjs`;
  `esm/hooks/use-dates-state/use-dates-state.mjs`;
  `lib/components/Month/Month.d.ts`, `esm/components/Month/Month.mjs`,
  `esm/components/Month/get-date-in-tab-order/get-date-in-tab-order.mjs`;
  `lib/components/Day/Day.d.ts`, `esm/components/Day/Day.mjs`;
  `lib/components/TimeGrid/TimeGrid.d.ts`, `esm/components/TimeGrid/TimeGrid.mjs`,
  `esm/components/TimeGrid/TimeGridControl.mjs`;
  `esm/components/MonthLevelGroup/MonthLevelGroup.mjs`,
  `esm/components/MonthLevelGroup/use-days-navigation/use-days-navigation.mjs`;
  `esm/components/CalendarHeader/CalendarHeader.mjs`;
  `esm/components/DatesProvider/DatesProvider.mjs`, `esm/components/DatesProvider/use-dates-context.mjs`;
  `esm/components/Month/Month.mjs` and `styles.css`.

Official Mantine v9.9.1 documentation and source mdx read during this research:

- Schedule getting started: <https://mantine.dev/schedule/getting-started/>
- Schedule component: <https://mantine.dev/schedule/schedule/>
- MonthView: <https://mantine.dev/schedule/month-view/>
- WeekView: <https://mantine.dev/schedule/week-view/>
- DayView: <https://mantine.dev/schedule/day-view/>
- MobileMonthView: <https://mantine.dev/schedule/mobile-month-view/>
- AgendaView: <https://mantine.dev/schedule/agenda-view/>
- Events data: <https://mantine.dev/schedule/events-data/>
- Dates getting started / DatesProvider / localization: <https://mantine.dev/dates/getting-started/>
- MiniCalendar: <https://mantine.dev/dates/mini-calendar/>
- DatePicker: <https://mantine.dev/dates/date-picker/>
- Calendar: <https://mantine.dev/dates/calendar/>
- TimeGrid: <https://mantine.dev/dates/time-grid/>
- Keyboard interaction tables and accessibility sections in Mantine docs source mdx on `master`
  (`apps/mantine.dev/src/pages/{schedule,dates}/...`) were checked where rendered docs omitted table text.

Reference tags:

- [S1]: installed `package.json` files for both packages and repo `frontend/package.json`.
- [S2]: `@mantine/schedule` `lib/types.d.ts`.
- [S3]: WeekView/DayView docs and installed sources.
- [S4]: MonthView docs and installed sources.
- [S5]: MobileMonthView docs and installed sources.
- [S6]: WeekView/DayView slot sources.
- [S7]: AgendaView source and docs.
- [S8]: Schedule source and docs.
- [S9]: ScheduleHeader and labels sources.
- [S10]: MoreEvents/ScheduleEvent sources.
- [S11]: Events data docs.
- [S12]: MiniCalendar docs and source.
- [S13]: DatePicker/Calendar docs and sources.
- [S14]: Schedule timezone docs and source.
- [S15]: Month/Day/useDaysNavigation sources and DatePicker docs.
- [S16]: TimeGrid docs and source.
