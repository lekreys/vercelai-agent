// app/api/agent/route.ts
import { generateText, stepCountIs } from "ai";
import { openai } from "@ai-sdk/openai";
import {
  weatherTool,
  toCelsiusTool,
  salesQueryTool,
  draftEmailTool,
  webSearchTool, // << tambah ini
} from "@/lib/tools";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { messages, system } = await req.json();

  const result = await generateText({
    model: openai("gpt-4o-mini"),
    messages,
    system:
      system ??
      "You are a helpful business & data assistant. Use tools when needed. Always explain steps briefly.",
    tools: {
      weather: weatherTool,
      convertFahrenheitToCelsius: toCelsiusTool,
      salesQuery: salesQueryTool,
      draftEmail: draftEmailTool,
      webSearch: webSearchTool,
    },
    stopWhen: stepCountIs(10),
  });

  return Response.json({
    text: result.text,
    toolResults: result.toolResults,
    messages: result.response.messages,
  });
}
