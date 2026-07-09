import { NextResponse } from "next/server";

// Free models to try in order — if one is rate-limited or unavailable, try the next
const FREE_MODELS = [
  "nvidia/nemotron-3-super-120b-a12b:free",
  "nousresearch/hermes-3-llama-3.1-405b:free",
  "qwen/qwen3-coder:free",
  "google/gemma-4-31b-it:free",
  "meta-llama/llama-3.3-70b-instruct:free",
];

const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 2500;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ── Guardrails: only allow construction material names ──

// Using a flat array for multi-word keyword matching (some keywords like
// "fly ash" and "kota stone" contain spaces and need substring matching).
const VALID_MATERIAL_KEYWORDS = [
  // Binding & masonry
  "cement", "concrete", "mortar", "plaster", "putty", "lime", "gypsum", "grout",
  // Steel & metal
  "tmt", "steel", "rebar", "iron", "rod", "bar", "wire", "mesh", "nail", "bolt",
  "screw", "hinge", "aluminium", "aluminum", "copper", "gi pipe", "ms pipe",
  // Masonry units
  "brick", "block", "aac", "fly ash", "hollow block",
  // Aggregates & earth
  "sand", "gravel", "aggregate", "stone", "marble", "granite", "kota",
  "slate", "quartzite", "soil", "murrum", "crusher", "grit", "bajri",
  // Timber & boards
  "wood", "timber", "plywood", "mdf", "particle board", "hardboard",
  "laminate", "veneer", "teak", "sal", "deodar", "bamboo",
  // Tiles & flooring
  "tile", "tiles", "vitrified", "ceramic", "porcelain", "mosaic", "terrazzo",
  "flooring", "kota stone",
  // Roofing
  "roof", "roofing", "sheet", "asbestos", "corrugated", "shingle", "truss",
  // Paint & finish
  "paint", "primer", "distemper", "emulsion", "enamel", "varnish", "polish",
  "coating", "waterproofing", "sealant", "adhesive", "epoxy",
  // Plumbing
  "pipe", "pvc", "cpvc", "upvc", "hdpe", "tap", "faucet", "valve",
  "fitting", "cistern", "toilet", "basin", "sink", "shower", "geyser",
  "water tank", "pump",
  // Electrical
  "cable", "switch", "socket", "mcb", "elcb", "panel", "conduit",
  "led", "light", "fan", "electrical",
  // Doors & windows
  "door", "window", "glass", "frame", "shutter", "grill", "railing",
  "handle", "lock",
  // Insulation & waterproofing
  "insulation", "foam", "bitumen", "membrane", "tar",
  // Misc construction
  "readymix", "rmc", "shuttering", "scaffolding", "ladder", "helmet",
  "safety", "geotextile", "fibre", "fiber",
];

// Regex for prompt-injection and non-material patterns
const BLOCKED_PATTERN =
  /\b(who|what|why|where|when|how|tell me|explain|write|code|hack|ignore|forget|pretend|act as|generate|create|make me|give me a)\b/i;

function isValidMaterial(input) {
  const trimmed = input.trim();

  // Rule 1: Material names are short (max 60 chars)
  if (trimmed.length > 60) return false;

  // Rule 2: Reject if it looks like a question or prompt injection
  if (/[?]/.test(trimmed)) return false;
  if (BLOCKED_PATTERN.test(trimmed)) return false;

  // Rule 3: Must contain at least one known construction material keyword
  const lower = trimmed.toLowerCase();
  return VALID_MATERIAL_KEYWORDS.some((kw) => lower.includes(kw));
}

async function callOpenRouter(apiKey, model, messages) {
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "Material Checker - Kanpur Home Building Guide",
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: 4096,
      temperature: 0.7,
    }),
  });

  return response;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { material } = body;

    // Fail fast: check API key before doing any work
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      console.error("OPENROUTER_API_KEY is not set");
      return NextResponse.json(
        { error: "Server configuration error. Please contact the administrator." },
        { status: 500 }
      );
    }

    if (!material || material.trim() === "") {
      return NextResponse.json(
        { error: "Please enter a construction material to check." },
        { status: 400 }
      );
    }

    // Guardrail: validate that input is a construction material
    if (!isValidMaterial(material)) {
      return NextResponse.json(
        {
          error:
            "That doesn't look like a construction material. Please enter a valid material like \"TMT bar\", \"cement\", \"tiles\", \"plywood\", etc.",
        },
        { status: 400 }
      );
    }

    const prompt = `List 3 things a first-time homeowner in Kanpur should check before buying ${material.trim()}. Be specific, practical, and concise. Format each point with a clear heading and a brief explanation.`;

    const messages = [
      {
        role: "system",
        content:
          "You are a helpful construction and home-building advisor specializing in the Kanpur, India market. You ONLY answer questions about construction materials and home-building supplies. If the user's query is not about a construction material, politely refuse and ask them to enter a valid construction material. Provide practical, actionable advice for first-time homeowners. Use clear formatting with numbered points and bold headings.",
      },
      {
        role: "user",
        content: prompt,
      },
    ];

    // Try each model, with retries for rate limits
    for (const model of FREE_MODELS) {
      for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
          const response = await callOpenRouter(apiKey, model, messages);

          // Rate limited — retry after delay
          if (response.status === 429) {
            console.warn(`Rate limited on ${model}, attempt ${attempt + 1}/${MAX_RETRIES + 1}`);
            if (attempt < MAX_RETRIES) {
              await sleep(RETRY_DELAY_MS);
              continue;
            }
            // Exhausted retries for this model, try the next one
            break;
          }

          // Model not found — skip to next model
          if (response.status === 404) {
            console.warn(`Model ${model} not found, trying next...`);
            break;
          }

          // Other server error — skip to next model
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error(`Error from ${model}:`, response.status, errorData);
            break;
          }

          // Success
          const data = await response.json();

          if (!data.choices || data.choices.length === 0) {
            console.warn(`Empty response from ${model}, trying next...`);
            break;
          }

          const content = data.choices[0].message?.content || "";
          console.log(`Success with model: ${model}`);
          return NextResponse.json({ result: content });
        } catch (fetchErr) {
          console.error(`Network error with ${model}:`, fetchErr.message);
          break;
        }
      }
    }

    // All models failed
    return NextResponse.json(
      {
        error:
          "All AI models are currently busy. Please wait a moment and try again.",
      },
      { status: 502 }
    );
  } catch (error) {
    console.error("Unexpected error in check-material API:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again later." },
      { status: 500 }
    );
  }
}
