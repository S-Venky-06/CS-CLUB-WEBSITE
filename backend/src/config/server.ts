import type { CorsOptions } from "cors";
import { env, isProduction } from "./environment.js";
import { ApiError } from "../utils/ApiError.js";
import { HttpStatus } from "../constants/index.js";

/** Parse allowed origins from FRONTEND_URL */
const getAllowedOrigins = (): string[] => {
  const list = (env.FRONTEND_URL || "")
    .split(",")
    .map((u) => u.trim().replace(/\/$/, ""))
    .filter(Boolean);

  if (!isProduction) {
    if (!list.includes("http://localhost:3000")) list.push("http://localhost:3000");
    if (!list.includes("http://127.0.0.1:3000")) list.push("http://127.0.0.1:3000");
  }
  return list;
};

/** CORS configuration */
export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser or same-origin requests
    if (!origin) return callback(null, true);

    const cleanOrigin = origin.replace(/\/$/, "");
    const allowed = getAllowedOrigins();

    const isMatch =
      allowed.includes(cleanOrigin) ||
      (!isProduction && /^http:\/\/localhost:\d+$/.test(cleanOrigin));

    if (isMatch) {
      callback(null, true);
    } else {
      callback(new ApiError(HttpStatus.FORBIDDEN, "Origin is not allowed."));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  // Without this, browsers repeat the permission check before almost every signed-in request.
  maxAge: 7200,
};

/** Morgan logging format */
export const morganFormat = isProduction ? "combined" : "dev";

