import fs from "fs/promises";
import path from "path";
import type { StudentProfile, Semester } from "../types/index.js";

// Tiny JSON-file store. Concurrent writers are serialized through writeQueue
// so we never tear the file. Easy to swap for a real DB later — only the
// exported functions below are imported by the rest of the server.

interface UserRecord {
  profile?: StudentProfile;
  roadmap?: Semester[];
  updatedAt: string;
}

interface DbShape {
  users: Record<string, UserRecord>;
}

const DATA_DIR = path.resolve(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "users.json");

let cache: DbShape | null = null;
let writeQueue: Promise<void> = Promise.resolve();

async function ensureLoaded(): Promise<DbShape> {
  if (cache) return cache;
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    cache = JSON.parse(raw) as DbShape;
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      cache = { users: {} };
      await fs.writeFile(DB_PATH, JSON.stringify(cache, null, 2));
    } else {
      throw err;
    }
  }
  return cache!;
}

function persist(): Promise<void> {
  // Chain writes so we never have two writers racing on the same file.
  writeQueue = writeQueue.then(async () => {
    if (!cache) return;
    const tmp = `${DB_PATH}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(cache, null, 2));
    await fs.rename(tmp, DB_PATH);
  });
  return writeQueue;
}

function touchUser(db: DbShape, userId: string): UserRecord {
  if (!db.users[userId]) {
    db.users[userId] = { updatedAt: new Date().toISOString() };
  }
  return db.users[userId];
}

export async function getProfile(userId: string): Promise<StudentProfile | undefined> {
  const db = await ensureLoaded();
  return db.users[userId]?.profile;
}

export async function setProfile(userId: string, profile: StudentProfile): Promise<void> {
  const db = await ensureLoaded();
  const user = touchUser(db, userId);
  user.profile = profile;
  user.updatedAt = new Date().toISOString();
  await persist();
}

export async function getRoadmap(userId: string): Promise<Semester[]> {
  const db = await ensureLoaded();
  return db.users[userId]?.roadmap ?? [];
}

export async function setRoadmap(userId: string, roadmap: Semester[]): Promise<string> {
  const db = await ensureLoaded();
  const user = touchUser(db, userId);
  user.roadmap = roadmap;
  user.updatedAt = new Date().toISOString();
  await persist();
  return user.updatedAt;
}
