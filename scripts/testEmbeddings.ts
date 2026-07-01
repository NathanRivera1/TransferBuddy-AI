import { GoogleGenAI } from "@google/genai";
import * as dotenv from "dotenv";
dotenv.config();

async function testEmbedding() {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

  const testText = "De Anza College MATH 1A is equivalent to UCLA MATH 31A";

  console.log("Embedding text:", testText);

  const result = await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: testText,
    config: {
      taskType: "RETRIEVAL_DOCUMENT",
      outputDimensionality: 768,
    },
  });

  const vector = result.embeddings?.[0]?.values ?? [];

  console.log("Vector dimensions:", vector.length);
  console.log("First 5 values:", vector.slice(0, 5));

  if (vector.length === 768) {
    console.log("SUCCESS — embeddings are working correctly");
  } else {
    console.log("ERROR — expected 768 dimensions, got", vector.length);
  }
}

testEmbedding().catch(console.error);