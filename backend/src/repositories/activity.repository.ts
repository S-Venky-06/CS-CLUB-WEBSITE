import { getSheetsClient } from "./googleSheets.client.js";
import { isMissingTab } from "./sheetErrors.js";
import { env } from "../config/index.js";
import { runInBackground } from "../utils/runInBackground.js";

export interface ActivityLogEntry {
  timestamp: string;
  email: string;
  action: string;
  details: string;
}

async function createActivityTab(): Promise<void> {
  const sheets = getSheetsClient();
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
    requestBody: { requests: [{ addSheet: { properties: { title: "ActivityLog" } } }] },
  });
  await sheets.spreadsheets.values.update({
    spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
    range: "ActivityLog!A1:D1",
    valueInputOption: "RAW",
    requestBody: { values: [["timestamp", "email", "action", "details"]] },
  });
}

/** Records an admin action without making the admin wait for the write. */
export function logActivity(email: string, action: string, details: string): void {
  const append = () => getSheetsClient().spreadsheets.values.append({
    spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
    range: "ActivityLog!A2:D2",
    valueInputOption: "RAW",
    requestBody: { values: [[timestamp, email, action, details]] },
  });
  const timestamp = new Date().toISOString();

  runInBackground((async () => {
    try {
      await append();
    } catch (error) {
      if (!isMissingTab(error)) throw error;
      await createActivityTab();
      await append();
    }
  })());
}

export async function findAllActivities(): Promise<ActivityLogEntry[]> {
  const sheets = getSheetsClient();
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
      range: "ActivityLog!A2:D10000",
    });

    const rows = response.data.values;
    if (!rows || rows.length === 0) {
      return [];
    }

    const logs: ActivityLogEntry[] = rows.map((row: any) => ({
      timestamp: row[0] || "",
      email: row[1] || "",
      action: row[2] || "",
      details: row[3] || "",
    }));

    // Sort newest first
    return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch (error: any) {
    console.warn("Failed to retrieve activity logs (tab probably missing):", error.message || error);
    return [];
  }
}
