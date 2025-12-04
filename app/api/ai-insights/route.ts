import { NextRequest, NextResponse } from "next/server";

type Insights = {
  summary: string[];
  questions: string[];
};

// --- Groq API ----
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.1-8b-instant"; // ⭐ USE THIS MODEL ⭐

function fallbackInsights(input: {
  title: string;
  tags?: string[];
  courseName?: string;
}): Insights {
  const { title, tags, courseName } = input;

  const topic =
    tags && tags.length > 0
      ? tags.slice(0, 2).join(", ")
      : title || "the main concept";

  const course = courseName || "this micro-course";

  return {
    summary: [
      `This reel introduces ${topic} in a concise, focused way.`,
      `It is part of ${course} and is designed to be learned quickly.`,
    ],
    questions: [
      `What is one idea you learned from this reel on ${topic}?`,
      `How would you apply ${topic} in a real-world example?`,
    ],
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const { title, tags, courseName } = body as {
      title: string;
      tags?: string[];
      courseName?: string;
    };

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      console.error("GROQ_API_KEY missing — using fallback insights.");
      return NextResponse.json(
        fallbackInsights({ title, tags, courseName })
      );
    }

    const prompt = `
You generate JSON ONLY.

Return:
{
  "summary": [2 short bullet points],
  "questions": [2 short practice questions]
}

DO NOT return anything except valid JSON.

Use this info:
- Title: ${title}
- Tags: ${(tags || []).join(", ") || "N/A"}
- Course: ${courseName || "N/A"}
`.trim();

    const groqRes = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        temperature: 0.4,
        max_tokens: 300,
        messages: [
          {
            role: "system",
            content:
              "Respond ONLY with valid JSON containing keys 'summary' and 'questions'. No explanations."
          },
          {
            role: "user",
            content: prompt
          }
        ]
      })
    });

    const data = await groqRes.json();

    if (!groqRes.ok) {
      console.error("Groq error:", data);
      return NextResponse.json(
        fallbackInsights({ title, tags, courseName })
      );
    }

    const raw = data?.choices?.[0]?.message?.content?.trim() || "";
    let parsed: Insights | null = null;

    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      console.error("Failed to parse Groq JSON. Using fallback.");
    }

    return NextResponse.json(
      parsed ?? fallbackInsights({ title, tags, courseName })
    );
  } catch (err) {
    console.error("API Error:", err);
    return NextResponse.json(
      { error: "Failed to generate insights" },
      { status: 500 }
    );
  }
}
