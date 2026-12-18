import type { VercelRequest, VercelResponse } from "@vercel/node";
import me from "./_me.js";
import progress from "./_progress.js";
import sessions from "./_sessions.js";
import signin from "./_signin-route.js";
import status from "./_status.js";

type Route = (req: VercelRequest, res: VercelResponse) => unknown;

const ROUTES: Record<string, Route> = { me, progress, sessions, signin, status };

/**
 * The five student routes share one serverless function, because a Hobby
 * deployment holds twelve. The URL is unchanged: /api/student/status and the
 * rest still answer from here.
 */
export default function handler(req: VercelRequest, res: VercelResponse) {
  const raw = req.query.action;
  const action = Array.isArray(raw) ? raw[0] : raw;
  const route = action ? ROUTES[action] : undefined;

  res.setHeader("Cache-Control", "no-store");
  if (!route) return res.status(404).json({ error: "not found" });
  return route(req, res);
}
