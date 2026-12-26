"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { TextArea, TextField } from "@/components/ui/Field";
import { editAdmin } from "@/lib/admin-store";
import { formatDayTime, type Announcement } from "@/lib/events";
import { Confirm, Loading, PageHead, Stale, Status } from "./parts";
import { send } from "./send";
import { useToast } from "./Toast";
import { useAdminData } from "./useAdminData";

type AdminAnnouncement = Announcement & { active: boolean; warning?: string };
const PATH = "/admin/announcements";

export default function Announcements() {
  const { data, error, reload } = useAdminData<AdminAnnouncement[]>(PATH);
  const [deleting, setDeleting] = useState<AdminAnnouncement | null>(null);
  const [changing, setChanging] = useState<string | null>(null);
  const toast = useToast();

  async function show(item: AdminAnnouncement, active: boolean) {
    setChanging(item.announcementId);
    const reply = await send("PATCH", `${PATH}/${encodeURIComponent(item.announcementId)}/active`, { active });
    setChanging(null);
    if (reply.error) return toast(reply.error, "problem");
    editAdmin<AdminAnnouncement[]>(PATH, (all) => all.map((other) => (other.announcementId === item.announcementId ? { ...other, active } : other)));
    toast(active ? "Showing on the website within a minute." : "Hidden from the website within a minute.");
  }

  async function remove() {
    const id = deleting!.announcementId;
    const reply = await send("DELETE", `${PATH}/${encodeURIComponent(id)}`);
    if (reply.error) return reply.error;
    editAdmin<AdminAnnouncement[]>(PATH, (all) => all.filter((item) => item.announcementId !== id));
    toast("Announcement deleted.");
  }

  return (
    <>
      <PageHead title="Announcements">These appear under Updates at the top of the website.</PageHead>
      <Stale error={data ? error : null} onRetry={reload} />
      <div className="grid gap-10 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <Compose onPublished={(item) => {
          editAdmin<AdminAnnouncement[]>(PATH, (all) => [item, ...all]);
          toast(item.warning || "Published. It appears on the website within a minute.");
        }} />
        <section aria-labelledby="published">
          <h2 id="published" className="text-xl">Published</h2>
          {!data && <Loading error={error} onRetry={reload} />}
          {data?.length === 0 && <p className="mt-2 text-haze">Nothing yet. Write the first one here.</p>}
          <ul className="mt-3 glass-card overflow-clip divide-y divide-rule empty:hidden">
            {data?.map((item) => (
              <li key={item.announcementId} className="px-4 py-4 sm:px-5">
                <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg">
                  {item.title || "Announcement"}
                  {item.active ? <Status tone="ok">Showing</Status> : <Status tone="wait">Hidden</Status>}
                  {(item.type === "warning" || item.type === "urgent") && <Status tone="bad">Important</Status>}
                </h3>
                <p className="text-sm text-haze">{formatDayTime(item.createdAt)}</p>
                <p className="mt-2 max-w-2xl whitespace-pre-line break-words">{item.message}</p>
                <div className="mt-3 flex gap-2">
                  <Button variant="quiet" size="small" busy={changing === item.announcementId} disabled={changing !== null} onClick={() => void show(item, !item.active)}>
                    {item.active ? "Hide" : "Show"}
                  </Button>
                  <Button variant="danger" size="small" onClick={() => setDeleting(item)}>Delete</Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <Confirm open={deleting !== null} title="Delete this announcement?" action="Delete announcement" danger onConfirm={remove} onClose={() => setDeleting(null)}>
        <p><strong>{deleting?.title}</strong> will be removed from the website and from the club&apos;s records. To keep a record, hide it instead.</p>
      </Confirm>
    </>
  );
}

function Compose({ onPublished }: { onPublished: (item: AdminAnnouncement) => void }) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [important, setImportant] = useState(false);
  const [error, setError] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function publish(event: React.FormEvent) {
    event.preventDefault();
    if (!message.trim()) return setError("Write a message first.");
    setBusy(true);
    setProblem("");
    const reply = await send<AdminAnnouncement>("POST", PATH, { title: title.trim(), message: message.trim(), type: important ? "warning" : "info" });
    setBusy(false);
    if (reply.error !== undefined) return setProblem(reply.error);
    setTitle("");
    setMessage("");
    setImportant(false);
    onPublished(reply.data);
  }

  return (
    <form noValidate onSubmit={(event) => void publish(event)} className="space-y-5 glass-card glass-line self-start p-5">
      <h2 className="text-xl">New announcement</h2>
      <TextField id="title" label="Title" maxLength={150} value={title} onChange={(event) => setTitle(event.target.value)} />
      <TextArea id="message" label="Message" rows={5} maxLength={2000} value={message} error={error} onChange={(event) => { setMessage(event.target.value); setError(""); }} />
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
        <input type="checkbox" checked={important} onChange={(event) => setImportant(event.target.checked)} className="size-5 accent-orange" />
        Mark as important
      </label>
      {problem && <p role="alert" className="font-medium text-bad">{problem}</p>}
      <Button type="submit" busy={busy}>Publish announcement</Button>
    </form>
  );
}
