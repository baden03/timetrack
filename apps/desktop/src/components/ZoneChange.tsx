import { useEffect, useState } from "react";
import { call } from "../api";
import type { Data } from "../App";
import { t } from "../i18n";
import { ErrorLine, errorText } from "./Errors";

const KEPT = "timetrack.zone-kept";

/** The zone the computer is in right now, as the web view reports it. */
export function systemZone(): string {
  return new Intl.DateTimeFormat().resolvedOptions().timeZone;
}

function keptZone(): string | null {
  try {
    return localStorage.getItem(KEPT);
  } catch {
    return null;
  }
}

/**
 * Asks, rather than assumes, when the computer's time zone is no longer the one
 * stored in the settings (after travelling, for example). New entries, the
 * timer and the "in the future" check all use the stored zone, and each entry
 * records its own zone, so the zone is never switched silently. Checked when
 * the window opens and whenever it regains focus. "Keep" is remembered for that
 * zone and asks again only when the computer moves to another one.
 */
export function ZoneChange({ data, reload }: { data: Data; reload: () => Promise<void> }) {
  const settings = data.state.settings.payload;
  const [zone, setZone] = useState(systemZone());
  const [kept, setKept] = useState(keptZone());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const check = () => setZone(systemZone());
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, []);

  if (zone === settings.timezone || zone === kept) return null;
  return (
    <div className="banner" role="status">
      <span>{t("ui.zone.changed", { now: zone, stored: settings.timezone })}</span>
      <button
        onClick={async () => {
          try {
            await call("update_settings", { settings: { ...settings, timezone: zone } });
            setError(null);
            await reload();
          } catch (e) {
            setError(errorText(e));
          }
        }}
      >
        {t("ui.zone.switch")}
      </button>
      <button
        onClick={() => {
          try {
            localStorage.setItem(KEPT, zone);
          } catch {
            // Not remembered; it is asked again next time.
          }
          setKept(zone);
        }}
      >
        {t("ui.zone.keep", { stored: settings.timezone })}
      </button>
      <ErrorLine message={error} />
    </div>
  );
}
