import { Router } from "express";

// All previous admin endpoints (e.g. POST /ingest) were tied to the deprecated
// local RAG / ChromaDB pipeline (dataIngestionService). That pipeline was removed
// in favor of the live Gemini grounding route in server.ts (POST /api/ask-counselor).
//
// Add new admin endpoints here as needed.
const router = Router();

export default router;
