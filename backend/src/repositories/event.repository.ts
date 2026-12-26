import { getSheetsClient } from "./googleSheets.client.js";
import { env } from "../config/index.js";
import type { Event } from "../types/index.js";

/** Columns A to K. J and K (team size limits) are blank on older rows. */
export const EVENTS_RANGE = "Events!A2:K500";
export const MAX_TEAM_SIZE = 4;

export function parseEventRow(row: unknown[]): Event {
  const cell = (index: number) => String(row[index] ?? "");
  const teamSize = (index: number, fallback: number) => {
    const size = parseInt(cell(index), 10);
    return size >= 1 && size <= MAX_TEAM_SIZE ? size : fallback;
  };
  const teamMin = teamSize(9, 1);
  return {
    eventId: cell(0),
    title: cell(1),
    description: cell(2),
    date: cell(3),
    capacity: parseInt(cell(4) || "0", 10),
    deadline: cell(5),
    status: (cell(6) || "active") as Event["status"],
    location: cell(7),
    price: parseInt(cell(8) || "0", 10),
    teamMin,
    teamMax: Math.max(teamMin, teamSize(10, MAX_TEAM_SIZE)),
  };
}

function toEventRow(event: Event): string[] {
  return [
    event.eventId,
    event.title,
    event.description,
    event.date,
    String(event.capacity),
    event.deadline,
    event.status,
    event.location || "",
    String(event.price || 0),
    String(event.teamMin),
    String(event.teamMax),
  ];
}

async function readEventRows(): Promise<unknown[][]> {
  const response = await getSheetsClient().spreadsheets.values.get({
    spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
    range: EVENTS_RANGE,
  });
  return response.data.values ?? [];
}

/** Finds an event by its unique ID, or null if there is none. */
export async function findEventById(eventId: string): Promise<Event | null> {
  const row = (await readEventRows()).find((candidate) => candidate[0] === eventId);
  return row ? parseEventRow(row) : null;
}

/** Retrieves all events defined in the worksheet. */
export async function findAllEvents(): Promise<Event[]> {
  return (await readEventRows()).filter((row) => row[0]).map(parseEventRow);
}

/** Creates a new event row in the Events worksheet. */
export async function createEvent(event: Event): Promise<void> {
  await getSheetsClient().spreadsheets.values.append({
    spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
    range: "Events!A2:K2",
    valueInputOption: "RAW",
    requestBody: { values: [toEventRow(event)] },
  });
}

/** Updates columns for an existing event row in the worksheet. */
export async function updateEvent(eventId: string, updates: Partial<Event>): Promise<void> {
  const rows = await readEventRows();
  const index = rows.findIndex((row) => row[0] === eventId);
  if (index === -1) throw new Error("Event not found.");

  const changed = Object.fromEntries(Object.entries(updates).filter(([, value]) => value !== undefined));
  const rowNumber = index + 2; // The range starts at row 2.
  await getSheetsClient().spreadsheets.values.update({
    spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
    range: `Events!A${rowNumber}:K${rowNumber}`,
    valueInputOption: "RAW",
    requestBody: { values: [toEventRow({ ...parseEventRow(rows[index]), ...changed, eventId })] },
  });
}

/** Archives an event by changing its status to cancelled. */
export async function deleteEvent(eventId: string): Promise<void> {
  await updateEvent(eventId, { status: "cancelled" });
}
