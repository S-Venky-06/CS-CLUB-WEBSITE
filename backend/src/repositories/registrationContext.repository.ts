import { getSheetsClient } from "./googleSheets.client.js";
import { EVENTS_RANGE, parseEventRow } from "./event.repository.js";
import { DEFAULT_SETTINGS, SETTINGS_RANGE, parseSettingsRows, type ClubSettings } from "./settings.repository.js";
import { parseRegistrationRow } from "./registrationRow.js";
import { isMissingTab } from "./sheetErrors.js";
import { env } from "../config/index.js";
import type { Event, Registration } from "../types/index.js";

const REGISTRATIONS_RANGE = "Registrations!A2:R10000";

async function readRanges(ranges: string[]): Promise<unknown[][][]> {
  const response = await getSheetsClient().spreadsheets.values.batchGet({
    spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
    ranges,
  });
  return ranges.map((_, index) => response.data.valueRanges?.[index]?.values ?? []);
}

/** Reads events, settings and registrations in one request instead of three. */
export async function findClubData(): Promise<{
  events: Event[];
  settings: ClubSettings;
  registrations: Registration[];
}> {
  let events: unknown[][];
  let registrations: unknown[][];
  let settings = DEFAULT_SETTINGS;
  try {
    const [eventRows, registrationRows, settingRows] = await readRanges([EVENTS_RANGE, REGISTRATIONS_RANGE, SETTINGS_RANGE]);
    [events, registrations] = [eventRows, registrationRows];
    settings = parseSettingsRows(settingRows);
  } catch (error) {
    // Only the Settings tab is optional; if another tab is missing this read fails as well.
    if (!isMissingTab(error)) throw error;
    [events, registrations] = await readRanges([EVENTS_RANGE, REGISTRATIONS_RANGE]);
  }
  return {
    events: events.filter((row) => row[0]).map(parseEventRow),
    settings,
    registrations: registrations.filter((row) => row[0]).map(parseRegistrationRow),
  };
}

export async function findRegistrationContext(eventId: string): Promise<{
  event: Event | null;
  settings: ClubSettings;
  registrations: Registration[];
}> {
  const { events, settings, registrations } = await findClubData();
  return { event: events.find((event) => event.eventId === eventId) ?? null, settings, registrations };
}
