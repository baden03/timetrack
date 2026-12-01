# TimeTrack — Feedback Log (real-use month, from 3 November 2026)

Feedback collected while Baden, Doug and Steffen use version 0.0.3. During the month only bugs and blockers are fixed in numbered builds ([plan.md](plan.md), section 9). Everything else waits for the next dev session.

**Status values:** New, Planned, Done, Declined.

| # | Date | From | Feedback | Kind | Status |
|---|---|---|---|---|---|
| 1 | 9 Nov 2026 | Baden | How far into the future an entry may end should be a setting on the Settings page. It is hard-coded to 15 minutes today. | Enhancement | Done (branch `feedback-0-0-4`) |
| 2 | 23 Nov 2026 | Baden | After moving from Costa Rica to Florida the app still uses Costa Rica time. A manual entry 30 minutes in the past is refused as "more than 15 minutes in the future", and a timer start shows the old zone. | Bug | Done (branch `feedback-0-0-4`) |
| 3 | 26 Nov 2026 | Baden | When the app stays open overnight, the entry form still defaults to yesterday's date the next morning. Going back to the dashboard and reopening the project fixes it. The screen should move to the new day at midnight. | Bug | Done (branch `feedback-0-0-4`) |

## Notes

**1. Future-time allowance as a setting.**
- Today: `FUTURE_TOLERANCE_MINUTES = 15` in `crates/core/src/time.rs`, checked when an entry is validated (`TimeError::InFuture`).
- To decide in the dev session: the default (keep 15), the allowed range (for example 0 to 120 minutes, with 0 meaning no future time), and where the value is stored (a preference like the date format, so it stays on this device).
- The core check must take the value as an argument and no longer read the constant, so the fixtures and tests still run with an explicit value. The Settings page gets a field with the same shorthand checks used elsewhere. Add the label to both the English and German catalogs.

**2. App keeps the old time zone after the computer's zone changes.**
- Cause: the computer's zone is read at launch (`iana_time_zone` in `apps/desktop/src-tauri/src/main.rs`) but only used to fill the settings the first time (`bootstrap` in `crates/app/src/service.rs`). After that the stored `settings.timezone` is used for new entries, the timer and the future check. Costa Rica is one hour behind Florida in November, so a Florida clock time typed into a Costa Rica zone lands about 30 minutes ahead and fails the check.
- Workaround now: Settings, Time zone, choose the new zone (for example America/New_York). Entries already recorded keep the zone they were made in.
- Proposed fix: compare the computer's zone with the stored one at launch and when the window regains focus (the app may stay open while travelling). If they differ, show a prompt: "Your computer is now in X. Switch from Y?", with Switch and Keep. Do not change it silently, because each entry records its zone. A timer already running keeps the zone it started in.
- Tests: a launch with a different system zone raises the prompt; Keep stops it asking again until the zone changes again.

**3. Date shown stays on yesterday when the app is open overnight.**
- Cause: pages work out today once when they draw (`todayIn` in `apps/desktop/src/time.ts`), and the entry form keeps its date from when it opened (`useState` in `apps/desktop/src/components/EntryForm.tsx`). Nothing tells the screen the day has changed, so the date updates only when the page is opened again.
- Agreed fix (26 Nov 2026): the entry form's date field shows **Today** as a placeholder and holds no fixed date. The actual date is worked out when the entry is submitted, in the settings zone. Picking a date in the date picker (for a past day) replaces the placeholder with that fixed date. After a submit the field goes back to Today.
- Watch: an entry typed just after midnight for the evening before (for example 22:00 to 23:30, submitted at 00:10) would land on the new day; the person picks yesterday in the date picker, and the existing "in the future" check catches most mistakes. Lists and the week view still need to move to the new day when the window regains focus, so they do not show yesterday as "today".
- Relates to item 2: "midnight" is worked out in the stored zone, so Today is resolved in the stored zone and the zone check belongs in the same place.
- Tests: with a fake clock, an entry left on Today and submitted after midnight gets the new date; a picked date is kept; the field returns to Today after a submit.

## Built on 1 December 2026 (branch `feedback-0-0-4`, not yet released)

- **1.** New setting `future_allowance_minutes` (0 to 120, default 15, older settings load with 15). `validate_interval` takes it as an argument. The error text no longer names 15 minutes. Settings page field in English and German. Tests in `crates/core/src/time.rs` and `crates/app/tests/entries.rs`.
- **2.** `ZoneChange` banner (`apps/desktop/src/components/ZoneChange.tsx`): compares the zone the web view reports with the stored one when the window opens and on focus; Switch updates the setting, Keep is remembered for that zone in the browser storage of the web view. Not yet seen on a real Mac after a real zone change; no automated test (no component test setup).
- **3.** The entry form's date is empty with a **Today** / **Heute** placeholder and resolves to today in the settings zone when saved; a typed date replaces it; the field returns to Today after a save. The "date picker" is the existing typed date field; there is no calendar widget. The week view and lists moving to the new day on focus are not done.
- Checks: `scripts/check.sh` passes (format, clippy, Rust tests, type check, front-end tests, no-network guard).
