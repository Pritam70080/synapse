# Synapse

> A RAG-powered, multi-model AI chat workspace for grounded PDF conversations.

Synapse is a full-stack AI chat platform built with **Next.js 16**, styled with **Tailwind CSS v4** and **shadcn/ui**, powered by **OpenRouter** for free multi-model access, and backed by **PostgreSQL** with **pgvector** via **Prisma ORM 7**. It combines persistent conversation memory, chat-scoped PDF retrieval, filename and page citations, real-time streaming responses, OAuth authentication, and a fully responsive mobile-first UI.

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19-blue?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?style=flat-square&logo=tailwindcss)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?style=flat-square&logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=flat-square&logo=postgresql)

## Screenshot

![Synapse AI chat workspace](public/opengraph-image.webp)

---

## Features

- **Multi-Model Chat** — Browse and select from all free models on OpenRouter (Llama, Gemma, Mistral, Qwen, DeepSeek, and more) in a single interface.
- **Persistent Memory** — Every conversation and message is saved to PostgreSQL. Resume any chat exactly where you left off.
- **PDF Knowledge (RAG)** — Attach PDFs to a conversation, retrieve the most relevant indexed passages with pgvector, and answer with filename and page citations.
- **Chat-Scoped Documents** — Each PDF and its vector chunks belong only to the chat where they were uploaded.
- **Real-Time Streaming** — Responses stream token-by-token using the Vercel AI SDK with OpenRouter's streaming API.
- **Rich Markdown Rendering** — Assistant responses render with full Markdown, syntax-highlighted code blocks (via Shiki), LaTeX math (KaTeX), and Mermaid diagrams through the Streamdown library.
- **OAuth Authentication** — Sign in with Google or GitHub using Better Auth with Prisma adapter.
- **Dark / Light / System Theme** — Full theming support via `next-themes` with theme-aware scrollbars, selections, and UI.
- **Responsive Mobile-First UI** — Collapsible sidebar, sheet-based mobile navigation, responsive chat form, and touch-friendly interactions.
- **Chat Management** — Create, search, and delete chats. Sidebar provides date-grouped history (Today, Yesterday, Older) and paginated chat listings.
- **Model Details Inspector** — View architecture, context length, input/output modalities, tokenizer, and provider info for each model.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | [Next.js 16](https://nextjs.org) (App Router, Server Components, Server Actions) |
| **Language** | [TypeScript 5](https://www.typescriptlang.org/) |
| **UI** | [React 19](https://react.dev), [Tailwind CSS v4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) |
| **Component Library** | [Base UI (Radix)](https://base-ui.com), [Lucide Icons](https://lucide.dev) |
| **AI SDK** | [Vercel AI SDK v7](https://sdk.vercel.ai) (`ai`, `@ai-sdk/react`) |
| **LLM Provider** | [OpenRouter](https://openrouter.ai) (`@openrouter/ai-sdk-provider`) — free-tier models |
| **Markdown** | [Streamdown](https://streamdown.dev) + plugins (code, math, CJK, mermaid) |
| **Syntax Highlighting** | [Shiki](https://shiki.matsu.io/) |
| **Database** | [PostgreSQL](https://www.postgresql.org/) via [pg](https://node-postgres.com) driver |
| **Vector Search** | [pgvector](https://github.com/pgvector/pgvector) for similarity search over PDF chunks |
| **ORM** | [Prisma 7](https://www.prisma.io/) with `@prisma/adapter-pg` driver adapter |
| **Authentication** | [Better Auth](https://www.better-auth.com/) with Prisma adapter (Google + GitHub OAuth) |
| **State Management** | [TanStack React Query v5](https://tanstack.com/query) (server state), React `useState` (local) |
| **Animations** | [Motion](https://motion.dev) (Framer Motion) |
| **Package Manager** | [Bun](https://bun.sh) |

---

## Schema & Relationships

The database schema is defined in [`prisma/schema.prisma`](prisma/schema.prisma):

```mermaid
erDiagram
    USER ||--o{ SESSION : has
    USER ||--o{ ACCOUNT : has
    USER ||--o{ CHAT : owns
    CHAT ||--o{ MESSAGE : contains
    CHAT ||--o{ CHAT_DOCUMENT : has
    CHAT_DOCUMENT ||--o{ CHAT_DOCUMENT_CHUNK : contains
```

| Model | Purpose | Key Relations |
|---|---|---|
| **User** | Authenticated user record | Has many Sessions, Accounts, and Chats |
| **Session** | Active login session | Belongs to User (cascade delete) |
| **Account** | OAuth provider link (Google/GitHub) | Belongs to User (cascade delete) |
| **Verification** | Email/token verification records | Standalone, indexed by identifier |
| **Chat** | A conversation thread | Belongs to User, has many Messages |
| **Message** | A single message in a chat | Belongs to Chat (cascade delete), has role (USER/ASSISTANT/SYSTEM) and type (NORMAL/ERROR/TOOL_CALL) |
| **ChatDocument** | An indexed PDF attached to a conversation | Belongs to Chat, has many text chunks |
| **ChatDocumentChunk** | A paragraph-aware PDF text chunk and its 1536-dimensional vector | Belongs to ChatDocument (cascade delete) |

**Cascade deletes** ensure that deleting a user removes all sessions, accounts, and chats, and deleting a chat removes all its messages, documents, and vectorized text chunks.

---

## PDF Retrieval-Augmented Generation

Synapse supports Retrieval-Augmented Generation (RAG) for text-based PDFs attached to an individual chat.

### Embedding and Chunking Configuration

| Setting | Value |
|---|---|
| **Embedding provider** | OpenRouter Embeddings API |
| **Free embedding model** | `nvidia/nemotron-3.5-embed-1b:free` |
| **Embedding dimensions** | 1536 |
| **Encoding format** | `float` |
| **Embedding batch size** | 32 text chunks per provider request |
| **Chunk target size** | 700 words |
| **Chunk overlap** | 105 words |
| **Retrieved chunks** | Top 5 chunks with the closest cosine distance |
| **Maximum upload** | 2 PDF files per upload |
| **Maximum file size** | 2 MiB per PDF |

Set `OPENROUTER_EMBEDDING_MODEL` to override the default model. The configured model must return 1536-dimensional vectors because PDF chunks are stored in `vector(1536)` and chat queries use the same dimensions. OpenRouter controls free-model availability and rate limits.

### RAG Request Flow

1. The server validates the PDF MIME type, extension, size, PDF signature, and extractable text.
2. PDF pages are extracted and split into paragraph-aware chunks of approximately 700 words with a 105-word overlap.
3. Chunk text is sent to OpenRouter in batches of 32 and converted to 1536-dimensional float vectors.
4. Document metadata and vectors are stored in `ChatDocument` and `ChatDocumentChunk`.
5. A chat question is embedded using the same model and compared against vectors belonging only to that chat.
6. The five closest chunks are added to the system context for the active chat.
7. RAG responses cite the filename and PDF page used as supporting evidence.
8. Retrieved-source metadata is persisted with assistant messages, so citations survive chat reloads.

Normal responses that do not use retrieved PDF content do not show citation UI.

```text
PDF upload
  → validate and extract pages
  → 700-word chunks with 105-word overlap
  → OpenRouter embeddings (batch size 32)
  → PostgreSQL pgvector storage

Chat question
  → embed question
  → top-5 chat-scoped vector search
  → insert excerpts into system context
  → stream response
  → display filename/page citations
```

---

## Persistent Memory — How It Works

Synapse implements persistent conversation memory using a **database-backed message store** pattern:

1. **Chat Creation** — When a user sends their first message, a `Chat` record is created in PostgreSQL along with the initial `Message` (server action: `createChatWithMessage`). The user is redirected to `/chat/[chatId]?autoTrigger=true`.

2. **Message Streaming & Saving** — The `POST /api/chat` route receives all messages, streams the AI response via OpenRouter, and in the `onFinish` callback persists both the user message and assistant response as `Message` records with `prisma.message.createMany`.

3. **Conversation Restoration** — When a user navigates to `/chat/[chatId]`, the server component fetches the chat with all messages via `getChatById`, serializes them, and passes them as `initialMessages` to the AI SDK's `useChat` hook. The conversation resumes seamlessly.

4. **Auto-Trigger** — On new chat creation, the `autoTrigger` search param tells the client to immediately fire a `sendMessage()` call so the AI responds to the initial message without the user clicking Send again.

5. **Multi-Part Storage** — Messages are stored as JSON-serialized part arrays (`[{ type: "text", text: "..." }]`), preserving the full structure for faithful restoration of multi-part messages.

```
User types → createChatWithMessage (Server Action)
  → Chat + first Message saved to DB
  → Redirect to /chat/[chatId]?autoTrigger=true
  → useChat loads initialMessages from DB
  → Auto-sends to POST /api/chat
  → streamText via OpenRouter
  → onFinish saves user + assistant Messages to DB
  → Next message: same cycle (without redirect)
```

---

## Project Structure

```
synapse/
├── app/
│   ├── (auth)/              # Auth layout (sign-in, guards unauthenticated)
│   │   └── sign-in/         # OAuth sign-in page (Google + GitHub)
│   ├── (root)/              # Main app layout (sidebar, requires auth)
│   │   ├── page.tsx         # Home — welcome screen + new chat form
│   │   └── chat/[chatId]/   # Conversation view for a specific chat
│   ├── api/
│   │   ├── auth/[...all]/   # Better Auth API routes
│   │   ├── ai/get-model/    # Free OpenRouter chat model list
│   │   └── chat/            # Streaming chat + PDF upload/document routes
│   ├── globals.css          # Theme variables, scrollbar styles
│   ├── layout.tsx           # Root layout with fonts + providers
│   └── not-found.tsx        # Custom 404 page
├── components/
│   ├── ai-elements/         # AI chat UI primitives (message, conversation, etc.)
│   ├── providers/           # Theme, Query, Tooltip providers
│   └── ui/                  # shadcn/ui component library
├── hooks/                   # Shared hooks (useIsMobile, etc.)
├── lib/
│   ├── auth.ts              # Better Auth server config
│   ├── auth-client.ts       # Better Auth client
│   ├── db.ts                # Prisma client singleton with pg adapter
│   ├── prompts.ts           # System prompt for Synapse AI persona
│   └── generated/prisma/    # Prisma generated client
├── modules/
│   ├── authentication/      # Auth actions, components (UserButton, AuthToast)
│   └── chat/                # Chat feature module
│       ├── actions/         # Server actions (CRUD for chats)
│       ├── components/      # Chat UI (sidebar, form, message list, model selector)
│       ├── hooks/           # React Query and AI SDK chat/document hooks
│       ├── server/          # PDF extraction, chunking, embeddings, and retrieval
│       ├── constants/       # Welcome tab prompt suggestions
│       ├── citations.ts     # Source-label rendering helpers
│       └── types.ts         # Chat, model, and citation type definitions
├── prisma/
│   ├── schema.prisma        # Database schema
│   └── migrations/          # Migration history
└── public/                  # Static assets (logo, OAuth provider icons)
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 20+ (or [Bun](https://bun.sh) 1.4+)
- [PostgreSQL](https://www.postgresql.org/) database
- OAuth credentials for [Google](https://console.cloud.google.com/) and/or [GitHub](https://github.com/settings/developers)
- [OpenRouter](https://openrouter.ai/) API key (free tier works)

### 1. Clone & Install

```bash
git clone https://github.com/Pritam70080/synapse.git
cd synapse
bun install
```

### 2. Configure Environment

Copy the example env file and fill in your credentials:

```bash
cp .env.example .env
```

```env
DATABASE_URL=postgresql://user:password@localhost:5432/synapse

BETTER_AUTH_SECRET=your-secret-key
BETTER_AUTH_URL=http://localhost:3000

GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret

GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

OPENROUTER_API_KEY=your-openrouter-api-key
OPENROUTER_EMBEDDING_MODEL=nvidia/nemotron-3.5-embed-1b:free
```

PDF knowledge uses OpenRouter's embeddings API with the free
[NVIDIA Nemotron 3.5 Embed 1B model](https://openrouter.ai/nvidia/nemotron-3.5-embed-1b:free)
by default. Requests ask for 1536-dimensional vectors to match the database
schema. If you change `OPENROUTER_EMBEDDING_MODEL`, select a model that supports
that dimension. The RAG pipeline uses 700-word chunks with 105-word overlap,
embeds them in batches of 32, and retrieves the five closest chunks for a
chat question. Free-model availability and rate limits are controlled by
OpenRouter. PostgreSQL must have the `pgvector` extension available. The
feature accepts up to two PDFs per upload (2 MiB each); extracted text,
page numbers, and embeddings are stored, not the original PDF files.

### 3. Set Up Database

```bash
bunx prisma generate
bunx prisma migrate deploy
```

### 4. Run Development Server

```bash
bun dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Backend API Endpoints

Routes use the Next.js App Router. PDF and chat routes require authentication and verify that the requested chat belongs to the authenticated user. The model catalog route is public, and the auth catch-all handles authentication flows.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/chat` | Streams a model response. Retrieves the top five relevant PDF chunks for the chat and persists the user and assistant messages. |
| `POST` | `/api/chat/documents` | Uploads and indexes PDFs. For an existing chat, adds documents to that chat; without `chatId`, creates a new chat atomically with the initial question and documents. |
| `GET` | `/api/chat/[chatId]/documents` | Lists documents attached to a chat, including size and extracted chunk count. |
| `DELETE` | `/api/chat/[chatId]/documents/[documentId]` | Deletes a document and cascades deletion of its indexed chunks. |
| `GET` | `/api/ai/get-model` | Returns OpenRouter models whose prompt and completion prices are both zero. Results are cached by the server for one day. |
| `GET`, `POST` | `/api/auth/[...all]` | Better Auth session, sign-in, sign-out, callback, and OAuth-related handlers. |

### PDF Upload Request

`POST /api/chat/documents` accepts `multipart/form-data`:

| Field | Required | Description |
|---|---|---|
| `files` | Yes | One or two `.pdf` files, each no larger than 2 MiB. |
| `chatId` | Existing chat | Adds documents to an existing chat. |
| `model` | New chat | The selected OpenRouter chat model. |
| `content` | New chat | The initial question used for the newly created chat. |

Typical upload status responses include:

- `200` for successful indexing in an existing chat.
- `201` for successful chat creation and indexing.
- `400` for invalid multipart data or missing required fields.
- `401` for unauthenticated requests.
- `404` for an unknown or unowned chat.
- `422` for invalid or unreadable PDF input.
- `502` for embedding-provider failures.
- `500` for unexpected PDF processing failures.

---

## Key Design Decisions

- **OpenRouter Free Tier** — Rather than locking users into a single model, Synapse fetches all free models from OpenRouter and lets users switch between them per-conversation.
- **Free OpenRouter Embeddings** — PDF indexing uses `nvidia/nemotron-3.5-embed-1b:free` by default. All document and query vectors use 1536 dimensions.
- **Chat-Scoped RAG** — Vector retrieval is filtered by `chatId`, preventing a chat from seeing PDFs uploaded to another chat.
- **Source-Aware Answers** — Retrieved content is labeled by source number; the UI converts cited labels into filename and page references and persists the source metadata.
- **pgvector Storage** — PDF text chunks and embeddings are stored in PostgreSQL, allowing the application to combine relational ownership and vector similarity search.
- **Server Actions + API Routes** — CRUD operations (create/delete chat, list chats) use Next.js Server Actions for simplicity; the streaming chat endpoint uses a traditional API route for compatibility with the AI SDK's transport layer.
- **Prisma Driver Adapter** — Uses `@prisma/adapter-pg` with the `pg` driver pool for direct PostgreSQL connections, enabling advanced connection pooling.
- **Streamdown** — Renders streaming Markdown with plugins for code (Shiki highlighting), math (KaTeX), CJK typography, and Mermaid diagrams — all in real-time as tokens arrive.
- **Module-based Architecture** — Features are organized into `modules/` (authentication, chat) with co-located actions, components, hooks, and types for clean separation of concerns.
