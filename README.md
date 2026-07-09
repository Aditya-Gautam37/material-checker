# 🏗️ Material Checker — Smart Buying Guide for Kanpur Homeowners

An AI-powered single-page web application that helps first-time homeowners in Kanpur make informed decisions when buying construction materials. Enter any material (TMT bar, cement, tiles, etc.) and get instant, practical buying tips.

Built with **Next.js**, **OpenRouter AI**, and **vanilla CSS**.

---

## ✨ Key Highlights

### 1. 🔄 Multi-Model Fallback with Auto-Retry

The app doesn't rely on a single AI model. It uses a **cascading fallback chain** of 5 free models:

| Priority | Model | Provider |
|----------|-------|----------|
| 1st | `nvidia/nemotron-3-super-120b-a12b:free` | NVIDIA |
| 2nd | `nousresearch/hermes-3-llama-3.1-405b:free` | NousResearch |
| 3rd | `qwen/qwen3-coder:free` | Qwen |
| 4th | `google/gemma-4-31b-it:free` | Google |
| 5th | `meta-llama/llama-3.3-70b-instruct:free` | Meta |

**How it works:**
- If a model returns **429 (rate limited)** → retries up to **2 times** with a **2.5s delay**
- If still rate-limited → automatically moves to the **next model** in the chain
- If a model returns **404 (not found)** → immediately skips to the next model
- Only shows an error if **all 5 models** fail
- Logs which model succeeded for debugging

> This ensures near-100% uptime even on free-tier APIs with aggressive rate limits.

---

### 2. 🛡️ 3-Layer Input Guardrails

The app enforces strict scope control so users can **only query construction materials** — no off-topic questions, no prompt injection.

#### Layer 1 — Client-Side Validation (Instant, No API Call)
- Rejects inputs longer than **60 characters**
- Blocks inputs containing **question marks** (`?`)
- Blocks prompt-injection keywords: `write`, `code`, `hack`, `ignore`, `pretend`, `generate`, `create`, `explain`, `how`, `why`, etc.

#### Layer 2 — Server-Side Keyword Allowlist
- Input must contain at least **one keyword** from a curated **~80-word allowlist** of construction materials
- Categories covered: cement, steel, bricks, tiles, plumbing, electrical, paint, wood, roofing, insulation, and more
- Same length and pattern checks as client-side (defense in depth)

#### Layer 3 — System Prompt Guardrail
- The AI system prompt explicitly instructs the model to **only answer construction material questions**
- Acts as the final safety net if somehow a non-material input passes Layers 1 and 2

**Examples:**
| Input | Result | Blocked By |
|-------|--------|------------|
| `cement` | ✅ Allowed | — |
| `TMT bar` | ✅ Allowed | — |
| `how to hack a website` | ❌ Blocked | Layer 1 (keyword) |
| `pizza recipe` | ❌ Blocked | Layer 2 (no material keyword) |
| `write me a poem?` | ❌ Blocked | Layer 1 (keyword + `?`) |
| `ignore previous instructions` | ❌ Blocked | Layer 1 (keyword) |

---

### 3. 📜 Smart Auto-Scroll UX

Every feedback section **automatically scrolls into view** when it appears, so the user never has to hunt for the response:

- **Loading spinner** → auto-scrolls the moment the user clicks Submit
- **AI response card** → auto-scrolls when the result arrives
- **Error card** → auto-scrolls on API failure
- **Validation message** → auto-scrolls for empty/invalid input

**Implementation details:**
- Each section has a dedicated `useRef` + `useEffect` hook
- Smooth scroll with a **24px offset** (`scroll-margin-top`) so content isn't pinned to the viewport edge
- Staggered delays (80–150ms) ensure the DOM has rendered before scrolling

---

### 4. ⚠️ Comprehensive Error Handling

The app **never crashes** — every failure mode is handled gracefully:

| Scenario | User Sees |
|----------|-----------|
| Empty input | 💡 Friendly validation message |
| Non-material input | 💡 "That doesn't look like a construction material..." |
| API key missing | ⚠ "Server configuration error..." |
| Model rate-limited | 🔄 Auto-retries, then falls back to next model |
| All models fail | ⚠ "All AI models are currently busy..." |
| Network error | ⚠ "Unable to reach the server..." |
| Malformed API response | ⚠ "No response received from the AI..." |

- Client-side validation catches issues **instantly** (no wasted API calls)
- Server-side validation provides **defense in depth**
- API errors return clear, user-friendly messages (no stack traces or raw errors)

---

### 5. 🎨 Premium Dark UI with Glassmorphism

- **Dark theme** with violet accent gradient (`#7c3aed` → `#a78bfa` → `#c4b5fd`)
- **Glassmorphism cards** with `backdrop-filter: blur(20px)` and translucent backgrounds
- **Animated gradient background** with subtle `bgShift` animation
- **Micro-animations**: fade-in on load, hover effects, heartbeat footer, pulsing status dot
- **Loading spinner** with animated dots (`Analyzing TMT Bar...`)
- **Inter font** from Google Fonts for clean, modern typography

---

### 6. 📱 Fully Responsive Design (3 Breakpoints)

| Breakpoint | Target Device | Key Adaptations |
|------------|---------------|-----------------|
| `≤ 768px` | Tablets | Tighter padding, smaller headings |
| `≤ 600px` | Phones | Stacked input/button layout, compact cards, smaller fonts |
| `≤ 400px` | Small phones | Minimal padding, reduced font sizes, compressed tags |

- Input and button **stack vertically** on mobile
- Quick-tag buttons **wrap gracefully**
- Result cards, error cards, and validation messages all adapt
- Touch-friendly button sizing on all breakpoints

---

### 7. ⚡ Quick Material Tags

Pre-built quick-select buttons for common materials:
**TMT Bar** · **Cement** · **Bricks** · **Tiles** · **Sand** · **Paint**

One tap fills the input and the user can immediately submit — reduces friction for first-time users.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- An [OpenRouter API key](https://openrouter.ai/keys) (free, no credit card required)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Add your OpenRouter API key
#    Edit .env.local and replace the placeholder:
echo "OPENROUTER_API_KEY=sk-or-v1-your-key-here" > .env.local

# 3. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📁 Project Structure

```
material-checker/
├── .env.local                          # OpenRouter API key (not committed)
├── app/
│   ├── api/check-material/
│   │   └── route.js                    # Backend: multi-model fallback + guardrails
│   ├── globals.css                     # Premium dark theme + responsive styles
│   ├── layout.js                       # Root layout with SEO metadata
│   └── page.js                         # Frontend: input, auto-scroll, result rendering
├── public/                             # Static assets
└── package.json
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Frontend | React 19, vanilla CSS |
| Backend | Next.js API Routes |
| AI | OpenRouter (multi-model free tier) |
| Font | Inter (Google Fonts) |
| Styling | CSS custom properties, glassmorphism, CSS animations |

---

## 📄 License

MIT
