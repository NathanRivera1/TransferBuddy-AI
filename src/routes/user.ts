import { Router, Request, Response } from "express";
import type { StudentProfile, Semester } from "../types/index.js";
import { getProfile, setProfile, getRoadmap, setRoadmap } from "../server/store.js";

const router = Router();

function getUserId(req: Request): string {
  // Auth0 JWT middleware attaches the decoded token to req.auth
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (req as any).auth?.payload?.sub ?? "anonymous";
}

// ─── Profile ─────────────────────────────────────────────────────────────────

// GET /api/user/profile
router.get("/profile", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const profile = await getProfile(userId);
  if (!profile) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }
  res.json(profile);
});

// POST /api/user/profile — create or update profile
router.post("/profile", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const profile: StudentProfile = req.body;
  await setProfile(userId, profile);
  res.json({ success: true, profile });
});

// ─── Roadmap ─────────────────────────────────────────────────────────────────

// GET /api/user/roadmap
router.get("/roadmap", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const roadmap = await getRoadmap(userId);
  res.json(roadmap);
});

// POST /api/user/roadmap — save/overwrite roadmap
router.post("/roadmap", async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const semesters: Semester[] = req.body;
  const updatedAt = await setRoadmap(userId, semesters);
  res.json({ success: true, updatedAt });
});

export default router;
