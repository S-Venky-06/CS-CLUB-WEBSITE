"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { editAdmin } from "@/lib/admin-store";
import { Loading, PageHead, Stale } from "./parts";
import { send } from "./send";
import { useToast } from "./Toast";
import { useAdminData } from "./useAdminData";

interface ClubSettings {
  clubName: string;
  clubDiscord: string;
  clubGithub: string;
  clubLinkedIn: string;
  registrationOpen: boolean;
}
interface Data {
  settings: ClubSettings;
  system: { spreadsheetId: string; adminEmails: string[]; superAdminEmails: string[]; connectionStatus: "healthy" | "unreachable" };
}

const PATH = "/admin/settings";
const keep = (settings: ClubSettings) => editAdmin<Data>(PATH, (data) => ({ ...data, settings }));

export default function Settings() {
  const { data, error, reload } = useAdminData<Data>(PATH);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  if (!data) return <><PageHead title="Settings" /><Loading error={error} onRetry={reload} /></>;
  const { settings, system } = data;
  const reachable = system.connectionStatus === "healthy";
  const open = settings.registrationOpen;

  async function toggle() {
    setBusy(true);
    const reply = await send<ClubSettings>("PATCH", PATH, { registrationOpen: !open });
    setBusy(false);
    if (reply.error !== undefined) return toast(reply.error, "problem");
    keep(reply.data);
    toast(open ? "Registration is off. The website updates in a few seconds." : "Registration is on. The website updates in a few seconds.");
  }

  return (
    <>
      <PageHead title="Settings" />
      <Stale error={error} onRetry={reload} />
      {!reachable && (
        <p role="alert" className="mb-6 max-w-3xl rounded-xl border border-bad bg-bad/10 px-4 py-3">
          The club&apos;s spreadsheet can&apos;t be reached, so nothing can be saved or registered. Check that it still exists and is shared with the website&apos;s service account.
        </p>
      )}

      <div className="max-w-3xl space-y-5">
        <section aria-labelledby="registration" className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 glass-prominent glass-line p-5 sm:p-7">
          <div className="max-w-md">
            <h2 id="registration" className="text-xl">Registration is {open ? "on" : "off"}</h2>
            <p className="mt-1 text-haze">{open ? "People can sign up for the active event until it is full or you mark it finished." : "Nobody can sign up or pay, even if an event is active."}</p>
          </div>
          <Button variant={open ? "danger" : "main"} busy={busy} disabled={!reachable} onClick={() => void toggle()}>
            {open ? "Turn registration off" : "Turn registration on"}
          </Button>
        </section>

        <section aria-labelledby="sheet" className="glass-card p-5 sm:p-7">
          <h2 id="sheet" className="text-xl">Spreadsheet</h2>
          <p className="mt-1 text-haze">Everything on this site is stored here. Changing rows by hand works, but don&apos;t move or rename columns.</p>
          <a href={`https://docs.google.com/spreadsheets/d/${encodeURIComponent(system.spreadsheetId)}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            Open the spreadsheet
          </a>
        </section>

        <section aria-labelledby="fixed-admins" className="glass-card p-5 sm:p-7">
          <h2 id="fixed-admins" className="text-xl">Permanent admins</h2>
          <p className="mt-1 text-haze">Set in the server&apos;s configuration on Vercel, so they can&apos;t be changed from the Members page.</p>
          <dl className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-[auto_1fr]">
            <dt className="text-haze">Super admins</dt>
            <dd className="break-all">{system.superAdminEmails.join(", ") || "None"}</dd>
            <dt className="text-haze">Admins</dt>
            <dd className="break-all">{system.adminEmails.join(", ") || "None"}</dd>
          </dl>
        </section>

        <details className="glass-card px-5 py-3 sm:px-7">
          <summary className="min-h-11 cursor-pointer content-center font-semibold">Saved club details</summary>
          <p className="mt-1 text-haze">These are stored in the spreadsheet, but the website doesn&apos;t show them. Its links are kept in the code.</p>
          <Details settings={settings} disabled={!reachable} />
        </details>
      </div>
    </>
  );
}

function Details({ settings, disabled }: { settings: ClubSettings; disabled: boolean }) {
  const [values, setValues] = useState({ clubName: settings.clubName, clubDiscord: settings.clubDiscord, clubGithub: settings.clubGithub, clubLinkedIn: settings.clubLinkedIn });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const toast = useToast();

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setProblem("");
    if (!values.clubName.trim()) return setProblem("Enter the club's name.");
    setBusy(true);
    const reply = await send<ClubSettings>("PATCH", PATH, values);
    setBusy(false);
    if (reply.error !== undefined) return setProblem(reply.error);
    keep(reply.data);
    toast("Club details saved.");
  }

  const field = (key: keyof typeof values, label: string) => (
    <TextField id={key} label={label} value={values[key]} onChange={(event) => setValues({ ...values, [key]: event.target.value })} />
  );
  return (
    <form noValidate onSubmit={(event) => void save(event)} className="mb-4 mt-5 grid gap-5 sm:grid-cols-2">
      {field("clubName", "Club name")}
      {field("clubDiscord", "Discord link")}
      {field("clubGithub", "GitHub link")}
      {field("clubLinkedIn", "LinkedIn link")}
      <div className="sm:col-span-2">
        {problem && <p role="alert" className="mb-3 font-medium text-bad">{problem}</p>}
        <Button type="submit" variant="quiet" busy={busy} disabled={disabled}>Save club details</Button>
      </div>
    </form>
  );
}
