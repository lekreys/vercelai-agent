import { NextRequest } from "next/server";
import { openai } from "@ai-sdk/openai";
import { generateText } from "ai";

export const runtime = "edge";

export async function POST(req: NextRequest) {
  
  const { messages } = await req.json();

  // Ambil pesan terakhir user
  const userMessage = messages[messages.length - 1]?.content || "";

  const result = await generateText({
    model: openai("gpt-4o-mini"),
    prompt: userMessage,
  });

  return new Response(
    JSON.stringify({ reply: result.text }),
    { headers: { "Content-Type": "application/json" } }
  );
}
