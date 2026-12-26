"use client";

import { useState } from "react";
import { useAuth, type SessionUser } from "@/components/providers/AuthProvider";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { SelectField, TextField } from "@/components/ui/Field";
import { editAdmin } from "@/lib/admin-store";
import { Loading, PageHead, Stale, Status, useFirst } from "./parts";
import { send } from "./send";
import { useToast } from "./Toast";
import { useAdminData } from "./useAdminData";

type Role = SessionUser["role"];
interface Member {
  email: string;
  name: string;
  role: Role;
}

const PATH = "/admin/members";
const ROLES: Record<Role, string> = { member: "Member", admin: "Admin", super_admin: "Super admin" };
const ORDER: Role[] = ["super_admin", "admin", "member"];

export default function Members() {
  const { user } = useAuth();
  const { data, error, reload } = useAdminData<Member[]>(PATH);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Member | "new" | null>(null);
  const toast = useToast();
  const canEdit = user?.role === "super_admin";

  const words = search.trim().toLowerCase();
  const matching = (data ?? [])
    .filter((member) => `${member.name} ${member.email}`.toLowerCase().includes(words))
    .sort((a, b) => ORDER.indexOf(a.role) - ORDER.indexOf(b.role) || a.name.localeCompare(b.name));
  const { shown, more } = useFirst(matching, 50, words);

  const head = (
    <PageHead title="Members" actions={canEdit && <Button onClick={() => setEditing("new")} disabled={!data}>Add member</Button>}>
      Who can open these admin pages. The people shown on the public Members page are kept in the website&apos;s code.
    </PageHead>
  );
  if (!data) return <>{head}<Loading error={error} onRetry={reload} /></>;

  return (
    <>
      {head}
      <Stale error={error} onRetry={reload} />
      <div className="max-w-3xl">
        <TextField id="member-search" type="search" label="Search" placeholder="Name or email" value={search} onChange={(event) => setSearch(event.target.value)} />
        {matching.length === 0 && <p className="py-6 text-haze">{data.length === 0 ? "Nobody has been added yet." : "Nobody matches that."}</p>}
        <ul className="mt-5 glass-card overflow-clip divide-y divide-rule empty:hidden">
          {shown.map((member) => {
            const you = member.email.toLowerCase() === user?.email.toLowerCase();
            return (
              <li key={member.email} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <p className="font-semibold">{member.name || "No name"}{you && <span className="font-normal text-haze"> (you)</span>}</p>
                  <p className="break-all text-haze">{member.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Status tone={member.role === "member" ? "wait" : "ok"}>{ROLES[member.role] ?? member.role}</Status>
                  {canEdit && <Button variant="quiet" size="small" onClick={() => setEditing(member)} aria-label={`Edit ${member.name || member.email}`}>Edit</Button>}
                </div>
              </li>
            );
          })}
        </ul>
        {more}
      </div>
      {editing && (
        <MemberForm
          member={editing === "new" ? null : editing}
          isYou={editing !== "new" && editing.email.toLowerCase() === user?.email.toLowerCase()}
          onClose={() => setEditing(null)}
          onSaved={(message) => { setEditing(null); toast(message); void reload(); }}
        />
      )}
    </>
  );
}

const WHAT: Record<Role, string> = {
  member: "Can't open the admin pages.",
  admin: "Can see every registration and phone number, change payments, events and announcements.",
  super_admin: "Can do everything an admin can, and choose who else is an admin.",
};

function MemberForm({ member, isYou, onClose, onSaved }: { member: Member | null; isYou: boolean; onClose: () => void; onSaved: (message: string) => void }) {
  const [email, setEmail] = useState(member?.email ?? "");
  const [name, setName] = useState(member?.name ?? "");
  const [role, setRole] = useState<Role>(member?.role ?? "member");
  const [errors, setErrors] = useState<{ email?: string; name?: string }>({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const found = {
      ...(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && { email: "Enter a valid email address." }),
      ...(!name.trim() && { name: "Enter a name." }),
    };
    setErrors(found);
    setProblem("");
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    const fail = (message: string) => { setBusy(false); setProblem(message); };
    if (!member) {
      const reply = await send("POST", PATH, { email: email.trim(), name: name.trim(), role });
      if (reply.error) return fail(reply.error);
      return onSaved(`${name.trim()} added.`);
    }

    const path = `${PATH}/${encodeURIComponent(member.email)}`;
    const change = (part: Partial<Member>) => editAdmin<Member[]>(PATH, (all) => all.map((other) => (other.email === member.email ? { ...other, ...part } : other)));
    // The role goes first: it's the part the server may refuse.
    if (role !== member.role) {
      const reply = await send("PATCH", `${path}/role`, { role });
      if (reply.error) return fail(reply.error);
      change({ role });
    }
    if (name.trim() !== member.name) {
      const reply = await send("PATCH", `${path}/display`, { name: name.trim() });
      if (reply.error) return fail(role === member.role ? reply.error : `The role was changed, but the name wasn't. ${reply.error}`);
    }
    onSaved("Changes saved.");
  }

  return (
    <Dialog
      open
      onClose={() => { if (!busy) onClose(); }}
      title={member ? "Edit member" : "Add member"}
      footer={<div className="flex flex-wrap justify-end gap-3"><Button type="submit" form="member-form" busy={busy}>{member ? "Save changes" : "Add member"}</Button></div>}
    >
      <form id="member-form" noValidate onSubmit={(event) => void save(event)} className="space-y-5">
        <TextField id="member-email" label="Google account email" type="email" autoComplete="off" readOnly={!!member} value={email} error={errors.email} onChange={(event) => setEmail(event.target.value)} />
        <TextField id="member-name" label="Name" maxLength={100} autoComplete="off" value={name} error={errors.name} onChange={(event) => setName(event.target.value)} />
        <SelectField id="member-role" label="Role" value={role} disabled={isYou} hint={isYou ? "You can't change your own role. Ask another super admin." : WHAT[role]} onChange={(event) => setRole(event.target.value as Role)}>
          {[...ORDER].reverse().map((option) => <option key={option} value={option}>{ROLES[option]}</option>)}
        </SelectField>
        {member && role !== member.role && (
          <p className="font-medium">
            {ORDER.indexOf(role) < ORDER.indexOf(member.role) ? "If they're signed in now, they need to sign out and back in to see the admin pages." : "They lose the extra access straight away."}
          </p>
        )}
        {problem && <p role="alert" className="font-medium text-bad">{problem}</p>}
      </form>
    </Dialog>
  );
}
