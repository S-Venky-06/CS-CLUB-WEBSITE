import type { Request, Response } from "express";
import { registerForEvent, getUserRegistrations } from "../services/index.js";
import { sendResponse, asyncHandler } from "../utils/index.js";
import { HttpStatus } from "../constants/index.js";
import type { EventRegistrationInput } from "../validators/registration.schema.js";

/**
 * POST /api/v1/registrations
 * Registers the current authenticated session user for a specific event.
 */
export const postRegistration = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const registration = await registerForEvent(req.body as EventRegistrationInput, req.session!.user!);

    sendResponse(
      res,
      HttpStatus.CREATED,
      "Registration successful.",
      registration,
    );
  },
);

/**
 * GET /api/v1/registrations/me
 * Retrieves all event registrations for the logged-in session user.
 */
export const getMeRegistrations = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { email } = req.session!.user!; // Ensured by requireAuth middleware

    const registrations = await getUserRegistrations(email);

    sendResponse(
      res,
      HttpStatus.OK,
      "Registrations retrieved successfully.",
      registrations,
    );
  },
);
