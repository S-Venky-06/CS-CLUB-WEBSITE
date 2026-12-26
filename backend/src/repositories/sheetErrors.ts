/** Google Sheets reports a missing tab as an unparseable range. */
export function isMissingTab(error: unknown): boolean {
  return /Unable to parse range/i.test((error as Error)?.message ?? "");
}
