# Briefly — Project Planning

## What It Does
Briefly is an AI research agent. A user pastes a URL or raw text, and the app:
1. Ingests and chunks the content
2. Generates embeddings and stores them in a vector database
3. Runs an agent that retrieves relevant chunks and generates a structured briefing
4. Streams the briefing to the UI in real time, section by section

The output briefing has four sections: Summary, Tech Stack Breakdown, Key Concepts,
and Interview/Review Questions.

---

## Tech Stack

| Layer               | Tool                              |
|---------------------|-----------------------------------|
| Framework           | Next.js 14 (App Router)           |
| Language            | TypeScript (strict)               |
| Styling             | Tailwind CSS                      |
| AI / Streaming      | Vercel AI SDK (`ai` package)      |
| LLM                 | OpenAI `gpt-4o`                   |
| Embeddings          | OpenAI `text-embedding-3-small`   |
| Vector DB           | Pinecone (free tier)              |
| URL Scraping        | `cheerio` + `node-fetch`          |
| Deployment          | Vercel                            |

---

## App Structure

```
briefly/
├── app/
│   ├── page.tsx                  # Input screen
│   ├── processing/page.tsx       # Processing/streaming screen
│   ├── api/
│   │   └── research/
│   │       └── route.ts          # Main agent API route (streaming)
├── components/
│   ├── InputForm.tsx             # URL / text input + submit button
│   ├── ProcessingStatus.tsx      # Streaming step-by-step status updates
│   └── BriefingOutput.tsx        # Renders the 4-section structured output
├── lib/
│   ├── ingest.ts                 # Fetch URL → chunk → embed → upsert to Pinecone
│   ├── retrieve.ts               # Query string → embed → Pinecone query → chunks
│   ├── pinecone.ts               # Pinecone client singleton
│   └── tools.ts                  # Vercel AI SDK tool definitions for the agent
├── types/
│   └── index.ts                  # Shared TypeScript types
├── .env.local                    # API keys (never commit)
├── .cursorrules                  # Cursor AI rules
└── PLANNING.md                   # This file
```

---

## The 3 Screens

### Screen 1 — Input
- Text area: accepts a URL or pasted raw text
- "Research This" button
- No auth, no history — session only for MVP
- On submit: POST to `/api/research`, navigate to processing view

### Screen 2 — Processing
- Displays streaming status messages as the agent works:
  - "Fetching content..."
  - "Chunking and embedding document..."
  - "Retrieving relevant sections..."
  - "Generating summary..."
  - "Generating tech stack breakdown..."
  - "Generating key concepts..."
  - "Generating questions..."
- Each step appears as it happens via streamed response
- This makes the agent feel alive — important for demos

### Screen 3 — Briefing Output
- Four clearly labeled sections rendered as they stream in:
  1. **Summary** — 3–5 sentence overview
  2. **Tech Stack Breakdown** — languages, frameworks, services identified
  3. **Key Concepts** — 5 important ideas from the content
  4. **Interview / Review Questions** — 5 questions generated from the content
- "Copy to Clipboard" button
- "Research Something Else" button → back to Screen 1

---

## Data Flow

```
User Input (URL or text)
        |
        v
POST /api/research
        |
        v
lib/ingest.ts
  → fetch URL content (cheerio) OR accept raw text
  → split into chunks (~500 tokens each, 50 token overlap)
  → embed each chunk (text-embedding-3-small)
  → upsert vectors to Pinecone with session ID as namespace
        |
        v
Agent Loop (Vercel AI SDK + gpt-4o)
  → receives goal: "generate a 4-section briefing"
  → calls retrieve_chunks tool for each section topic
  → calls generate_section tool with retrieved context
  → streams each section back to client as it completes
        |
        v
Frontend (useChat hook)
  → receives streamed tokens
  → renders sections progressively as they arrive
```

---

## Agent Tools

### `ingest_document`
- Input: `{ url?: string, text?: string, sessionId: string }`
- Fetches content if URL, then chunks, embeds, and upserts to Pinecone
- Returns: `{ success: boolean, chunkCount: number }`

### `retrieve_chunks`
- Input: `{ query: string, sessionId: string, topK?: number }`
- Embeds query, searches Pinecone namespace for session, returns top chunks
- Returns: `{ chunks: string[] }`

### `generate_section`
- Input: `{ sectionName: string, context: string[] }`
- Calls gpt-4o with retrieved chunks as context to generate one briefing section
- Returns: `{ content: string }`

---

## Environment Variables

```
OPENAI_API_KEY=
PINECONE_API_KEY=
PINECONE_INDEX=
```

---

## MVP Constraints (what's intentionally out of scope)
- No user authentication
- No saved history or past briefings
- No file upload (URL or pasted text only)
- No mobile-optimized layout (desktop first)
- No rate limiting (add in v2)

---

## Build Order
1. Set up Next.js + TypeScript + Tailwind + Vercel AI SDK
2. Build and test `lib/pinecone.ts` and `lib/ingest.ts` in isolation
3. Build and test `lib/retrieve.ts` in isolation
4. Define agent tools in `lib/tools.ts`
5. Build `/api/research/route.ts` agent loop with streaming
6. Build frontend components and wire up streaming
7. Deploy to Vercel and smoke test end-to-end
8. Record demo video
