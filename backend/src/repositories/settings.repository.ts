import { getSheetsClient } from "./googleSheets.client.js";
import { isMissingTab } from "./sheetErrors.js";
import { env } from "../config/index.js";

export interface ClubSettings {
  clubName: string;
  clubDiscord: string;
  clubGithub: string;
  clubLinkedIn: string;
  registrationOpen: boolean;
}

export const SETTINGS_RANGE = "Settings!A2:B100";

export const DEFAULT_SETTINGS: ClubSettings = {
  clubName: "Cyber Security Club",
  clubDiscord: "",
  clubGithub: "",
  clubLinkedIn: "",
  registrationOpen: true,
};

export function parseSettingsRows(rows: unknown[][]): ClubSettings {
  const values = new Map(rows.filter((row) => row[0]).map((row) => [String(row[0]).trim(), String(row[1] ?? "").trim()]));
  return {
    clubName: values.get("clubName") || DEFAULT_SETTINGS.clubName,
    clubDiscord: values.get("clubDiscord") || "",
    clubGithub: values.get("clubGithub") || "",
    clubLinkedIn: values.get("clubLinkedIn") || "",
    registrationOpen: values.get("registrationOpen")?.toUpperCase() !== "FALSE",
  };
}

/**
 * Uses the defaults only when the Settings tab does not exist yet. Any other failure is
 * thrown: treating an outage as "registration open" would reopen a closed event.
 */
export async function findSettings(): Promise<ClubSettings> {
  try {
    const response = await getSheetsClient().spreadsheets.values.get({
      spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
      range: SETTINGS_RANGE,
    });
    return parseSettingsRows(response.data.values ?? []);
  } catch (error) {
    if (isMissingTab(error)) return DEFAULT_SETTINGS;
    throw error;
  }
}

async function createSettingsTab(): Promise<void> {
  const sheets = getSheetsClient();
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
    requestBody: { requests: [{ addSheet: { properties: { title: "Settings" } } }] },
  });
  await sheets.spreadsheets.values.update({
    spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
    range: "Settings!A1:B1",
    valueInputOption: "RAW",
    requestBody: { values: [["key", "value"]] },
  });
}

/** Saves several settings with one read and at most one write to existing rows plus one append. */
export async function updateSettings(updates: Partial<ClubSettings>): Promise<void> {
  const sheets = getSheetsClient();
  const entries = Object.entries(updates)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => [key, typeof value === "boolean" ? String(value).toUpperCase() : String(value)]);
  if (entries.length === 0) return;

  let rows: unknown[][] = [];
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
      range: SETTINGS_RANGE,
    });
    rows = response.data.values ?? [];
  } catch (error) {
    if (!isMissingTab(error)) throw error;
    await createSettingsTab();
  }

  const rowOf = (key: string) => rows.findIndex((row) => String(row[0] ?? "").trim() === key);
  const changed = entries.filter(([key]) => rowOf(key) !== -1);
  const added = entries.filter(([key]) => rowOf(key) === -1);

  if (changed.length > 0) {
    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
      requestBody: {
        valueInputOption: "RAW",
        data: changed.map(([key, value]) => ({ range: `Settings!B${rowOf(key) + 2}`, values: [[value]] })),
      },
    });
  }
  if (added.length > 0) {
    await sheets.spreadsheets.values.append({
      spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
      range: "Settings!A2:B2",
      valueInputOption: "RAW",
      requestBody: { values: added },
    });
  }
}
