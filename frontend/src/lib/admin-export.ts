import { csvCell } from "./csv";
import { formatDayTime } from "./events";
import { emailState, paymentState, teamCount, type AdminRegistration, type Person } from "./registrations";

type Row = (string | number)[];

export interface Report {
  /** Used for the file name. */
  name: string;
  /** One line saying which event and filters this covers. */
  about: string;
  view: "teams" | "people";
  teams: AdminRegistration[];
  people: Person[];
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function csvTable({ view, teams, people }: Report): { head: string[]; rows: Row[] } {
  if (view === "people") {
    return {
      head: ["Registration ID", "Event ID", "Team name", "Role", "Name", "Roll number", "Branch", "Section", "Phone", "Email", "Attendance", "Payment"],
      rows: people.map((person) => [
        person.registration.registrationId, person.registration.eventId, person.registration.teamName ?? "", person.isLead ? "Lead" : "Member",
        person.name, person.rollNumber, person.branch, person.section, person.phone, person.email,
        person.present ? "Present" : "Absent", paymentState(person.registration).label,
      ]),
    };
  }
  return {
    head: ["Registration ID", "Event ID", "Team name", "People", "Lead", "Roll number", "Year", "Branch", "Section", "Phone", "Email", "Other members", "Present", "Payment", "Transaction ID", "Confirmation email", "Comments", "Registered"],
    rows: teams.map((team) => [
      team.registrationId, team.eventId, team.teamName ?? "", teamCount(team), team.name, team.rollNumber, team.year, team.branch, team.section, team.phone, team.email,
      (team.teamMembers ?? []).map((mate) => `${mate.name} (${mate.rollNumber})`).join("; "),
      team.attendedMembers.join("; "), paymentState(team).label, team.transactionId ?? "", emailState(team).label, team.otherComments ?? "", formatDayTime(team.registeredAt),
    ]),
  };
}

export function exportCsv(report: Report) {
  const { head, rows } = csvTable(report);
  const text = [head, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
  // The mark at the start tells Excel the file is UTF-8.
  download(new Blob(["\uFEFF", text], { type: "text/csv;charset=utf-8" }), `${report.name}.csv`);
}

/** The PDF library is large, so it is only downloaded when someone asks for a PDF. */
export async function exportPdf(report: Report) {
  const [{ default: JsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const people = report.view === "people";
  const doc = new JsPDF({ orientation: "landscape" });
  doc.setFont("helvetica", "bold").setFontSize(15).setTextColor(36, 16, 47);
  doc.text(people ? "Cybersecurity Club: attendance" : "Cybersecurity Club: registrations", 14, 16);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(90, 80, 96);
  doc.text(report.about, 14, 23);
  doc.text(`${people ? `${report.people.length} people` : `${report.teams.length} registrations`}, printed ${formatDayTime(new Date().toISOString())}`, 14, 28);

  autoTable(doc, {
    startY: 33,
    head: [people
      ? ["Roll number", "Name", "Branch", "Section", "Phone", "Team", "Payment", "Attendance"]
      : ["Team", "Lead", "Roll number", "Year", "Branch", "Phone", "Members", "Present", "Payment"]],
    body: people
      ? report.people.map((person) => [person.rollNumber, person.name, person.branch, person.section, person.phone, person.registration.teamName ?? "", paymentState(person.registration).label, person.present ? "Present" : "Absent"])
      : report.teams.map((team) => [
          team.teamName ?? "", team.name, team.rollNumber, team.year, `${team.branch} ${team.section}`, team.phone,
          (team.teamMembers ?? []).map((mate) => `${mate.name} (${mate.rollNumber})`).join("\n"), `${team.attendedMembers.length} of ${teamCount(team)}`, paymentState(team).label,
        ]),
    theme: "grid",
    headStyles: { fillColor: [84, 39, 106], textColor: [255, 255, 255], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [247, 241, 250] },
    styles: { font: "helvetica", fontSize: 8.5 },
    rowPageBreak: "avoid",
  });
  doc.save(`${report.name}.pdf`);
}
