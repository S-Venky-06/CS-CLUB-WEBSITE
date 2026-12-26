import type { Request, Response } from "express";
import { 
  findAllEvents, 
  findEventById, 
  createEvent as saveEvent, 
  updateEvent as editEvent,
  deleteEvent as removeEvent 
} from "../repositories/event.repository.js";
import {
  applyAttendanceMarks,
  findAllRegistrations,
  updateAttendance,
  updatePaymentStatus
} from "../repositories/registration.repository.js";
import { eventSchema } from "../validators/event.schema.js";
import { sendResponse, asyncHandler, ApiError } from "../utils/index.js";
import { HttpStatus } from "../constants/index.js";
import { sendRegistrationConfirmationEmail } from "../services/email.service.js";
import { getSheetsClient } from "../repositories/googleSheets.client.js";
import { env } from "../config/index.js";
import {
  findAllMembers,
  updateMemberRole,
  updateMemberDisplay,
  findMemberByEmail
} from "../repositories/member.repository.js";
import {
  findSettings,
  updateSettings,
  DEFAULT_SETTINGS
} from "../repositories/settings.repository.js";
import {
  logActivity,
  findAllActivities
} from "../repositories/activity.repository.js";
import {
  findAllAnnouncements,
  createAnnouncement,
  toggleAnnouncementActive,
  deleteAnnouncement,
  findActiveAnnouncements
} from "../repositories/announcement.repository.js";

import { purgeCache } from "../services/cache.service.js";
import { countPlacesTaken } from "../services/capacity.service.js";
import { isComplete } from "../services/registration.service.js";
import { findClubData } from "../repositories/registrationContext.repository.js";

/** Served from Vercel's edge for a minute, then refreshed behind the scenes. */
const PUBLIC_CACHE = "public, max-age=0, s-maxage=60, stale-while-revalidate=600";

function assertTeamLimits({ teamMin, teamMax }: { teamMin: number; teamMax: number }): void {
  if (teamMin > teamMax) {
    throw new ApiError(HttpStatus.BAD_REQUEST, "The smallest team size cannot be larger than the largest.");
  }
}

/** Failed emails sent again per request, to stay inside the request time and Sheets limits. */
const RESEND_BATCH = 15;

/**
 * GET /api/v1/admin/summary
 * What needs attention, from a single spreadsheet read.
 */
export const getAdminSummary = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const { events, settings, registrations } = await findClubData();
    const unpaid = (eventId?: string) =>
      registrations.filter((reg) => reg.paymentStatus === "PENDING" && (!eventId || reg.eventId === eventId)).length;

    sendResponse(res, HttpStatus.OK, "Summary retrieved successfully.", {
      registrationOpen: settings.registrationOpen,
      totalEvents: events.length,
      totalRegistrations: registrations.length,
      failedEmails: registrations.filter((reg) => isComplete(reg) && reg.emailStatus === "FAILED").length,
      activeEvents: events.filter((event) => event.status === "active").map((event) => {
        const complete = registrations.filter((reg) => reg.eventId === event.eventId && isComplete(reg));
        return {
          ...event,
          placesTaken: countPlacesTaken(registrations, event.eventId),
          registered: complete.length,
          people: complete.reduce((total, reg) => total + 1 + (reg.teamMembers?.length ?? 0), 0),
          present: complete.reduce((total, reg) => total + reg.attendedMembers.length, 0),
          unpaid: unpaid(event.eventId),
        };
      }),
    });
  },
);

/**
 * GET /api/v1/admin/events
 * Retrieves all events (including cancelled & completed) for admin overview.
 */
export const getAdminEvents = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const events = await findAllEvents();
    sendResponse(res, HttpStatus.OK, "Events retrieved successfully.", events);
  },
);

/**
 * POST /api/v1/admin/events
 * Creates a new event.
 */
export const postAdminEvent = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    // 1. Validate payload inputs
    const parsed = eventSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(
        HttpStatus.BAD_REQUEST,
        parsed.error.errors[0]?.message || "Invalid input parameters.",
      );
    }

    const { eventId } = parsed.data;

    // 2. Check duplicate Event ID
    const existing = await findEventById(eventId);
    if (existing) {
      throw new ApiError(
        HttpStatus.CONFLICT,
        `An event with ID '${eventId}' already exists.`,
      );
    }

    assertTeamLimits(parsed.data);

    // 3. Save to Google Sheets
    await saveEvent(parsed.data);

    const purgeRes = await purgeCache(["public-events"]);
    logActivity(req.session.user!.email, "CREATE_EVENT", `Created event: ${parsed.data.title} (${eventId})`);

    sendResponse(
      res,
      HttpStatus.CREATED,
      "Event created successfully.",
      { ...parsed.data, warning: purgeRes.warning }
    );
  },
);

/**
 * PUT /api/v1/admin/events/:eventId
 * Updates details of an existing event.
 */
export const putAdminEvent = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { eventId } = req.params as { eventId: string };
    if (!eventId) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "eventId parameter is required.");
    }

    // 1. Verify existence
    const event = await findEventById(eventId);
    if (!event) {
      throw new ApiError(HttpStatus.NOT_FOUND, "The requested event was not found.");
    }

    // 2. Validate update parameters
    const parsed = eventSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      throw new ApiError(
        HttpStatus.BAD_REQUEST,
        parsed.error.errors[0]?.message || "Invalid input parameters.",
      );
    }

    if (parsed.data.eventId !== undefined && parsed.data.eventId !== eventId) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "Event IDs cannot be changed.");
    }

    assertTeamLimits({ ...event, ...parsed.data });

    // 3. Save updates to Google Sheets
    await editEvent(eventId, parsed.data);

    const purgeRes = await purgeCache(["public-events"]);
    logActivity(req.session.user!.email, "UPDATE_EVENT", `Updated details for event: ${event.title} (${eventId})`);

    sendResponse(
      res,
      HttpStatus.OK,
      "Event updated successfully.",
      { eventId, ...parsed.data, warning: purgeRes.warning },
    );
  },
);

/**
 * DELETE /api/v1/admin/events/:eventId
 * Archives/cancels an event.
 */
export const deleteAdminEvent = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { eventId } = req.params as { eventId: string };
    if (!eventId) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "eventId parameter is required.");
    }

    // 1. Verify existence
    const event = await findEventById(eventId);
    if (!event) {
      throw new ApiError(HttpStatus.NOT_FOUND, "The requested event was not found.");
    }

    // 2. Cancel/Archive
    await removeEvent(eventId);

    const purgeRes = await purgeCache(["public-events"]);
    logActivity(req.session.user!.email, "DELETE_EVENT", `Deleted event with ID: ${eventId}`);

    sendResponse(
      res,
      HttpStatus.OK,
      "Event archived/cancelled successfully.",
      { eventId, warning: purgeRes.warning },
    );
  },
);

/**
 * GET /api/v1/admin/registrations
 * Retrieves all event registrations.
 */
export const getAdminRegistrations = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const registrations = await findAllRegistrations();
    sendResponse(res, HttpStatus.OK, "Registrations retrieved successfully.", registrations);
  },
);

/**
 * PUT /api/v1/admin/registrations/:registrationId/attendance
 * Toggles attendance for a student registration.
 */
export const putAdminAttendance = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { registrationId } = req.params as { registrationId: string };
    const { attendedMembers } = req.body;

    if (!registrationId || !Array.isArray(attendedMembers)) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "registrationId and attendedMembers array are required.");
    }

    const registration = (await findAllRegistrations()).find(item => item.registrationId === registrationId);
    if (!registration) throw new ApiError(HttpStatus.NOT_FOUND, "Registration not found.");
    const memberRolls = new Set([registration.rollNumber, ...(registration.teamMembers || []).map(member => member.rollNumber)]);
    if (attendedMembers.some(roll => !memberRolls.has(roll))) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "Attendance must only include registered team members.");
    }

    await updateAttendance(registrationId, attendedMembers);

    logActivity(req.session.user!.email, "UPDATE_ATTENDANCE", `Updated attendance members (${attendedMembers.length} present) for registration ${registrationId}`);

    sendResponse(res, HttpStatus.OK, "Attendance updated successfully.", {
      registrationId,
      attendedMembers,
    });
  },
);

/**
 * POST /api/v1/admin/attendance
 * Marks individual people present or absent. Sending the same marks again is harmless.
 */
export const postAdminAttendanceMarks = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { saved, unknown } = await applyAttendanceMarks(req.body.marks);
    if (saved.length > 0) {
      const list = saved.map((mark) => `${mark.rollNumber} ${mark.present ? "present" : "absent"}`).join(", ");
      logActivity(req.session.user!.email, "UPDATE_ATTENDANCE", `Check-in: ${list}`);
    }
    sendResponse(res, HttpStatus.OK, "Attendance updated successfully.", { saved, unknown });
  },
);

/**
 * PUT /api/v1/admin/registrations/:registrationId/payment-status
 * Updates the payment status for a specific registration.
 */
export const putAdminPaymentStatus = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { registrationId } = req.params as { registrationId: string };
    const { status } = req.body;

    if (!registrationId || !status) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "registrationId and status are required.");
    }

    await updatePaymentStatus(registrationId, status);

    logActivity(req.session.user!.email, "UPDATE_PAYMENT", `Updated payment status to ${status} for registration ${registrationId}`);

    sendResponse(res, HttpStatus.OK, "Payment status updated successfully.", {
      registrationId,
      status,
    });
  },
);

/**
 * POST /api/v1/admin/registrations/:registrationId/resend-email
 * Resends the registration confirmation email.
 */
export const postAdminResendEmail = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { registrationId } = req.params as { registrationId: string };

    if (!registrationId) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "registrationId is required.");
    }

    const allRegs = await findAllRegistrations();
    const registration = allRegs.find(r => r.registrationId === registrationId);
    
    if (!registration) {
      throw new ApiError(HttpStatus.NOT_FOUND, "Registration not found.");
    }

    const event = await findEventById(registration.eventId);
    const eventTitle = event ? event.title : "Featured Event";

    // Waits for the result, so the admin is told whether the email really went out.
    const emailStatus = await sendRegistrationConfirmationEmail(registration, eventTitle);
    logActivity(req.session.user!.email, "RESEND_EMAIL", `Resent confirmation email for registration ${registrationId}: ${emailStatus}`);
    if (emailStatus !== "SENT") {
      throw new ApiError(HttpStatus.BAD_GATEWAY, "The email could not be sent. Try again later.");
    }

    sendResponse(res, HttpStatus.OK, "Email sent.", { registrationId, emailStatus });
  }
);

/**
 * POST /api/v1/admin/registrations/resend-failed-emails
 * Sends confirmations that failed earlier, a few at a time. `remaining` says how many are left.
 */
export const postAdminResendFailedEmails = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { events, registrations } = await findClubData();
    const failed = registrations.filter((reg) => isComplete(reg) && reg.emailStatus === "FAILED");
    const titles = new Map(events.map((event) => [event.eventId, event.title]));

    const sentIds: string[] = [];
    for (const registration of failed.slice(0, RESEND_BATCH)) {
      const title = titles.get(registration.eventId) ?? "Cybersecurity Club event";
      const status = await sendRegistrationConfirmationEmail(registration, title);
      // If one fails now, the rest almost certainly will too (for example, a daily sending limit).
      if (status !== "SENT") break;
      sentIds.push(registration.registrationId);
    }

    if (sentIds.length > 0) {
      logActivity(req.session.user!.email, "RESEND_EMAIL", `Resent ${sentIds.length} failed confirmation email(s)`);
    }
    sendResponse(res, HttpStatus.OK, `${sentIds.length} email(s) sent.`, {
      sentIds,
      remaining: failed.length - sentIds.length,
      stopped: sentIds.length < Math.min(failed.length, RESEND_BATCH),
    });
  },
);

/**
 * GET /api/v1/admin/members
 * Retrieves all club members and roles.
 */
export const getAdminMembers = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const members = await findAllMembers();
    sendResponse(res, HttpStatus.OK, "Members retrieved successfully.", members);
  },
);

/**
 * PATCH /api/v1/admin/members/:email/role
 * Assigns new role to a member. Super Admin only.
 */
export const patchAdminMemberRole = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { email } = req.params as { email: string };
    const { role } = req.body;

    if (!email || !role) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "email and role parameters are required.");
    }

    if (role !== "member" && role !== "admin" && role !== "super_admin") {
      throw new ApiError(HttpStatus.BAD_REQUEST, "Invalid role parameter specified.");
    }

    const callerEmail = req.session.user?.email?.toLowerCase().trim();
    const targetEmail = email.toLowerCase().trim();

    // 1. Self-action guard
    if (callerEmail === targetEmail) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "You cannot modify your own administrative role.");
    }

    // 2. Environment seed protection guard
    if (env.SUPER_ADMIN_EMAILS.includes(targetEmail) || env.ADMIN_EMAILS.includes(targetEmail)) {
      throw new ApiError(
        HttpStatus.FORBIDDEN,
        "Cannot modify roles for seed administrators defined in environment variables.",
      );
    }

    await updateMemberRole(targetEmail, role);

    logActivity(callerEmail!, "UPDATE_ROLE", `Promoted/demoted member ${targetEmail} to role ${role}`);

    sendResponse(res, HttpStatus.OK, `Member role updated to ${role} successfully.`, {
      email: targetEmail,
      role,
    });
  },
);

/**
 * PATCH /api/v1/admin/members/:email/display
 * Updates name, visibility, and order of a member.
 */
export const patchAdminMemberDisplay = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { email } = req.params as { email: string };
    const { name, visible, displayOrder } = req.body;

    if (!email) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "email parameter is required.");
    }

    const targetEmail = email.toLowerCase().trim();

    const updates: any = {};
    if (name !== undefined) updates.name = name;
    if (visible !== undefined) updates.visible = !!visible;
    if (displayOrder !== undefined) updates.displayOrder = parseInt(displayOrder, 10);

    await updateMemberDisplay(targetEmail, updates);

    logActivity(req.session.user!.email, "UPDATE_MEMBER_DISPLAY", `Updated roster display values for ${targetEmail}`);

    sendResponse(res, HttpStatus.OK, "Member display settings updated successfully.", {
      email: targetEmail,
      ...updates,
    });
  },
);

/**
 * POST /api/v1/admin/members
 * Creates a new member row in the Members worksheet.
 */
export const postAdminMember = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { email, name, role, visible, displayOrder } = req.body;

    if (!email || !name || !role) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "email, name, and role are required.");
    }

    const targetEmail = email.toLowerCase().trim();

    // 1. Verify existence
    const existing = await findMemberByEmail(targetEmail);
    if (existing) {
      throw new ApiError(HttpStatus.CONFLICT, `Member with email ${targetEmail} already exists.`);
    }

    // 2. Append new row to Google Sheets
    const sheets = getSheetsClient();
    const values = [
      [
        targetEmail,
        name,
        role,
        visible === false ? "FALSE" : "TRUE",
        String(displayOrder !== undefined ? displayOrder : 0),
      ],
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
      range: "Members!A2:E2",
      valueInputOption: "RAW",
      requestBody: {
        values,
      },
    });

    logActivity(req.session.user!.email, "ADD_MEMBER", `Manually added roster operator: ${name} (${targetEmail}) with role ${role}`);

    sendResponse(res, HttpStatus.CREATED, "Member added successfully.", {
      email: targetEmail,
      name,
      role,
      visible: visible !== false,
      displayOrder: displayOrder !== undefined ? displayOrder : 0,
    });
  },
);

/**
 * GET /api/v1/admin/settings
 * Retrieves club settings, system info, and API connection status.
 */
export const getAdminSettings = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    let connectionStatus = "healthy";
    try {
      const sheets = getSheetsClient();
      await sheets.spreadsheets.get({
        spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
      });
    } catch (err: any) {
      console.error("Connection check failed:", err.message || err);
      connectionStatus = "unreachable";
    }

    // Still show the connection status when the spreadsheet cannot be reached.
    const settings = connectionStatus === "healthy" ? await findSettings() : DEFAULT_SETTINGS;

    sendResponse(res, HttpStatus.OK, "Settings retrieved successfully.", {
      settings,
      system: {
        spreadsheetId: env.GOOGLE_SPREADSHEET_ID,
        adminEmails: env.ADMIN_EMAILS,
        superAdminEmails: env.SUPER_ADMIN_EMAILS,
        connectionStatus,
      },
    });
  },
);

/**
 * PATCH /api/v1/admin/settings
 * Updates club settings.
 */
export const patchAdminSettings = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { clubName, clubDiscord, clubGithub, clubLinkedIn, registrationOpen } = req.body;

    await updateSettings({ clubName, clubDiscord, clubGithub, clubLinkedIn, registrationOpen });
    // The public event reply says whether registration is open.
    if (registrationOpen !== undefined) await purgeCache(["public-events"]);

    logActivity(req.session.user!.email, "UPDATE_SETTINGS", "Updated global club settings & configurations");

    const updated = await findSettings();

    sendResponse(res, HttpStatus.OK, "Settings updated successfully.", updated);
  },
);

/**
 * GET /api/v1/admin/activities
 * Retrieves reverse-chronological logs list.
 */
export const getAdminActivities = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const logs = await findAllActivities();
    sendResponse(res, HttpStatus.OK, "Activities retrieved successfully.", logs);
  },
);

/**
 * GET /api/v1/admin/announcements
 * Lists all announcements.
 */
export const getAdminAnnouncements = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const items = await findAllAnnouncements();
    sendResponse(res, HttpStatus.OK, "Announcements retrieved successfully.", items);
  },
);

/**
 * POST /api/v1/admin/announcements
 * Creates a new announcement banner.
 */
export const postAdminAnnouncement = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { title, message, type } = req.body;
    if (!message || !message.trim()) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "message is required.");
    }

    const cleanType = (type === "warning" || type === "urgent") ? type : "info";
    const item = await createAnnouncement(title || "Announcement", message.trim(), cleanType);
    const purgeRes = await purgeCache(["public-announcements"]);
    logActivity(req.session.user!.email, "CREATE_ANNOUNCEMENT", `Published announcement: "${title || message.trim()}"`);

    sendResponse(res, HttpStatus.CREATED, "Announcement published successfully.", { ...item, warning: purgeRes.warning });
  },
);

/**
 * PATCH /api/v1/admin/announcements/:id/active
 * Toggles an announcement's active status.
 */
export const patchAdminAnnouncementActive = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params as { id: string };
    const { active } = req.body;

    if (!id || active === undefined) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "announcement id and active status are required.");
    }

    await toggleAnnouncementActive(id, !!active);
    const purgeRes = await purgeCache(["public-announcements"]);
    logActivity(req.session.user!.email, "TOGGLE_ANNOUNCEMENT", `Toggled status of announcement ${id} to ${active ? "ACTIVE" : "ARCHIVED"}`);

    sendResponse(res, HttpStatus.OK, "Announcement status updated successfully.", { id, active: !!active, warning: purgeRes.warning });
  },
);

/**
 * DELETE /api/v1/admin/announcements/:id
 * Deletes an announcement.
 */
export const deleteAdminAnnouncement = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params as { id: string };
    if (!id) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "announcement id is required.");
    }

    await deleteAnnouncement(id);
    const purgeRes = await purgeCache(["public-announcements"]);
    logActivity(req.session.user!.email, "DELETE_ANNOUNCEMENT", `Deleted announcement with ID: ${id}`);

    sendResponse(res, HttpStatus.OK, "Announcement deleted successfully.", { id, warning: purgeRes.warning });
  },
);

/**
 * GET /api/v1/announcements (Public)
 * Lists all active public announcements.
 */
export const getPublicAnnouncements = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const items = await findActiveAnnouncements();
    res.setHeader("Cache-Control", PUBLIC_CACHE);
    res.setHeader("Vercel-Cache-Tag", "public-announcements");
    sendResponse(res, HttpStatus.OK, "Active announcements retrieved successfully.", items);
  },
);

/**
 * GET /api/v1/events/featured (Public)
 * The event people can register for now, or null when there is none.
 */
export const getFeaturedEvent = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const { events, settings, registrations } = await findClubData();
    const active = events.filter((event) => event.status === "active");
    const event = active.find((item) => Date.parse(item.deadline) > Date.now()) ?? active[0];

    res.setHeader("Cache-Control", PUBLIC_CACHE);
    res.setHeader("Vercel-Cache-Tag", "public-events");
    sendResponse(res, HttpStatus.OK, event ? "Featured event retrieved." : "No event is open right now.", event ? {
      ...event,
      registrationOpen: settings.registrationOpen,
      placesLeft: Math.max(0, event.capacity - countPlacesTaken(registrations, event.eventId)),
    } : null);
  },
);

/**
 * GET /api/v1/events/past (Public)
 * Retrieves events that are marked as completed or cancelled.
 */
export const getPastEvents = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const allEvents = await findAllEvents();
    const pastEvents = allEvents.filter(
      (e) => e.status === "completed" || e.status === "cancelled"
    );
    res.setHeader("Cache-Control", PUBLIC_CACHE);
    res.setHeader("Vercel-Cache-Tag", "public-events");
    sendResponse(res, HttpStatus.OK, "Past events retrieved successfully.", pastEvents);
  },
);

