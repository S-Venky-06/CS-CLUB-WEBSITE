import { useMemo, useSyncExternalStore } from "react";
import { markKey, readUnsaved, readUnsavedOnServer, subscribeUnsaved } from "@/lib/attendance";
import { peopleIn, type AdminRegistration, type Person } from "@/lib/registrations";
import { useAdminData } from "./useAdminData";

const EMPTY: AdminRegistration[] = [];

/** Everyone registered, with marks that are still on their way to the server already applied. */
export function usePeople(options?: { every?: number }) {
  const { data, error, reload } = useAdminData<AdminRegistration[]>("/admin/registrations", options);
  const { marks } = useSyncExternalStore(subscribeUnsaved, readUnsaved, readUnsavedOnServer);

  const saved = useMemo(() => peopleIn(data ?? EMPTY), [data]);
  const people = useMemo<Person[]>(
    () =>
      marks.size === 0
        ? saved
        : saved.map((person) => {
            const mark = marks.get(markKey(person.registration.registrationId, person.rollNumber));
            return mark ? { ...person, present: mark.present } : person;
          }),
    [saved, marks],
  );
  return { registrations: data, people, error, reload };
}
