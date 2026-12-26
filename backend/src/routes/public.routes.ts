import { Router, type RequestHandler } from "express";
import { getPublicAnnouncements, getFeaturedEvent, getPastEvents } from "../controllers/admin.controller.js";

const router = Router();

/** The website keeps its own copy, so a second one here would only make changes show up late. */
const alwaysFresh: RequestHandler = (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  next();
};

/** Public Announcements list */
router.get("/announcements", alwaysFresh, getPublicAnnouncements);

/** Public Featured Event details */
router.get("/events/featured", alwaysFresh, getFeaturedEvent);

/** Public Past Events list */
router.get("/events/past", alwaysFresh, getPastEvents);

export default router;
