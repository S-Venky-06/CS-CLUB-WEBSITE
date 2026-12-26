"use client";

import { useMemo, useState } from "react";
import { SelectField, TextField } from "@/components/ui/Field";
import { formatDayTime } from "@/lib/events";
import { Loading, PageHead, Stale, useFirst } from "./parts";
import { useAdminData } from "./useAdminData";

interface Entry {
  timestamp: string;
  email: string;
  action: string;
  details: string;
}

const NAMES: Record<string, string> = {
  CREATE_EVENT: "Event added",
  UPDATE_EVENT: "Event changed",
  DELETE_EVENT: "Event cancelled",
  UPDATE_ATTENDANCE: "Attendance",
  UPDATE_PAYMENT: "Payment status changed",
  RESEND_EMAIL: "Email sent again",
  UPDATE_ROLE: "Role changed",
  ADD_MEMBER: "Member added",
  UPDATE_MEMBER_DISPLAY: "Member details changed",
  UPDATE_SETTINGS: "Settings changed",
  CREATE_ANNOUNCEMENT: "Announcement published",
  TOGGLE_ANNOUNCEMENT: "Announcement shown or hidden",
  DELETE_ANNOUNCEMENT: "Announcement deleted",
};
const nameOf = (action: string) => NAMES[action] ?? action.toLowerCase().replaceAll("_", " ");

export default function Activity() {
  const { data, error, reload } = useAdminData<Entry[]>("/admin/activities");
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");

  const actions = useMemo(() => [...new Set((data ?? []).map((entry) => entry.action))].sort((a, b) => nameOf(a).localeCompare(nameOf(b))), [data]);
  const matching = useMemo(() => {
    const words = search.trim().toLowerCase();
    return (data ?? []).filter((entry) => (!action || entry.action === action) && `${entry.email} ${entry.details}`.toLowerCase().includes(words));
  }, [data, search, action]);
  const { shown, more } = useFirst(matching, 50, `${action} ${search}`);

  const head = <PageHead title="Activity">Everything admins have changed, newest first.</PageHead>;
  if (!data) return <>{head}<Loading error={error} onRetry={reload} /></>;

  return (
    <>
      {head}
      <Stale error={error} onRetry={reload} />
      <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
        <TextField id="activity-search" type="search" label="Search" placeholder="Admin, roll number, registration" value={search} onChange={(event) => setSearch(event.target.value)} />
        <SelectField id="activity-action" label="Action" value={action} onChange={(event) => setAction(event.target.value)}>
          <option value="">All actions</option>
          {actions.map((option) => <option key={option} value={option}>{nameOf(option)}</option>)}
        </SelectField>
      </div>
      {matching.length === 0 && <p className="py-8 text-haze">{data.length === 0 ? "Nothing has been recorded yet." : "Nothing matches that."}</p>}
      <ul className="mt-6 glass-card overflow-clip divide-y divide-rule empty:hidden">
        {shown.map((entry, index) => (
          <li key={`${entry.timestamp} ${index}`} className="grid gap-x-8 gap-y-1 px-4 py-3 sm:px-5 md:grid-cols-[15rem_minmax(0,1fr)]">
            <p className="text-haze">{formatDayTime(entry.timestamp)}</p>
            <div className="min-w-0">
              <p><strong>{nameOf(entry.action)}</strong> <span className="break-all text-haze">by {entry.email}</span></p>
              <p className="break-words">{entry.details}</p>
            </div>
          </li>
        ))}
      </ul>
      {more}
    </>
  );
}
