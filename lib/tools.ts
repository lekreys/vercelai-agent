// lib/tools.ts
import { tool } from "ai";
import { z } from "zod";
import { querySalesByRegion, totalSales } from "./datasets";

export const weatherTool = tool({
  description: "Get the weather in a location (in Fahrenheit)",
  inputSchema: z.object({
    location: z.string().min(1).describe("City or place name")
  }),
  outputSchema: z.object({
    location: z.string(),
    temperatureF: z.number()
  }),
  execute: async ({ location }) => {
    const temp = 72 + Math.floor(Math.random() * 21) - 10;
    return { location: location.trim(), temperatureF: temp };
  }
});

export const toCelsiusTool = tool({
  description: "Convert temperature from Fahrenheit to Celsius",
  inputSchema: z.object({
    temperatureF: z.number().describe("Temperature in Fahrenheit")
  }),
  outputSchema: z.object({
    celsius: z.number()
  }),
  execute: async ({ temperatureF }) => {
    const celsius = Math.round((temperatureF - 32) * (5 / 9));
    return { celsius };
  }
});

export const salesQueryTool = tool({
  description: "Query sample sales data by region and compute totals",
  inputSchema: z.object({
    region: z.enum(["APAC", "EMEA", "AMER"]).optional()
  }),
  outputSchema: z.object({
    region: z.enum(["APAC", "EMEA", "AMER"]).nullable(),
    rows: z.array(
      z.object({
        id: z.string(),
        region: z.enum(["APAC", "EMEA", "AMER"]),
        amount: z.number(),
        product: z.string(),
        date: z.string()
      })
    ).nullable(),
    total: z.number()
  }),
  execute: async ({ region }) => {
    if (region) {
      const rows = querySalesByRegion(region);
      const total = rows.reduce((sum, r) => sum + r.amount, 0);
      return { region, rows, total };
    } else {
      return { region: null, rows: null, total: totalSales() };
    }
  }
});

export const draftEmailTool = tool({
  description: "Create a concise professional email draft",
  inputSchema: z.object({
    to: z.string().email(),
    subject: z.string().min(1),
    context: z.string().min(1).describe("What the email should say")
  }),
  outputSchema: z.object({
    to: z.string().email(),
    subject: z.string(),
    body: z.string()
  }),
  execute: async ({ to, subject, context }) => {
    const body = `To: ${to}
Subject: ${subject}

Hi,

${context}

Best regards,
Jerel`;
    return { to, subject, body };
  }
});


// --- Helper kecil buat sanitize html -> text (simple) ---
function stripHtml(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Web Search (Tavily)
 * Docs: https://docs.tavily.com/api-reference/search
 */
export const webSearchTool = tool({
  description:
    "Search the web and return top results with title, url, and snippet. Uses Tavily Search API.",
  inputSchema: z.object({
    query: z.string().min(1).describe("Search query"),
    maxResults: z.number().int().min(1).max(10).default(5).describe("How many results to return"),
    includeAnswer: z.boolean().default(true).describe("Whether to include Tavily's concise answer")
  }),
  outputSchema: z.object({
    query: z.string(),
    answer: z.string().nullable(),
    results: z.array(
      z.object({
        title: z.string().nullable(),
        url: z.string(),
        snippet: z.string().nullable()
      })
    )
  }),
  execute: async ({ query, maxResults, includeAnswer }) => {
    const apiKey ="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";
    if (!apiKey) throw new Error("Missing TAVILY_API_KEY in environment");

    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Tavily parameter paling berguna:
      // search_depth: "basic" | "advanced"
      body: JSON.stringify({
        api_key: apiKey,
        query,
        max_results: maxResults ?? 5,
        search_depth: "basic",
        include_answer: includeAnswer ?? true
      })
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Tavily error ${res.status}: ${text}`);
    }

    const data = await res.json();
    const answer: string | null = data?.answer ?? null;
    const results =
      (data?.results || []).map((r: any) => ({
        title: r?.title ?? null,
        url: r?.url,
        snippet: r?.content ? stripHtml(r.content) : r?.snippet ?? null
      })) ?? [];

    return {
      query,
      answer,
      results
    };
  }
});
