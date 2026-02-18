# NOUS: Persistent Semantic Memory for Multi-Tool AI Development

> **Product Requirements Document** • v1.0 • February 2026  
> **Status:** Draft / Ready for Implementation  
> **MVP Horizon:** 8 weeks  
> **Stack:** TS + MCP + Supabase  
> **Model:** Open-core SaaS  

---

## 1. Executive Summary

**Nous** is an open-source MCP (Model Context Protocol) server that acts as a persistent semantic memory layer for software projects.

It allows Claude Code, Cursor, OpenClaw (Claw Bot), Google Antigravity, and any MCP-compatible tool to share the same project context in real time: architectural decisions, code conventions, active modules, and the reasoning behind every important choice.

Nous is particularly optimized for **Autonomous Mobile Agents** (like OpenClaw) that operate via messaging channels (WhatsApp, Telegram) where context windows are expensive and project continuity is critical.

The name comes from Greek philosophy: *nous* refers to the highest form of intellect — understanding the **why**, not just the **what**. That is exactly what current AI coding tools lack: deep project understanding that persists across sessions and tools.

### The Vision
To bridge the gap between "coding" and "engineering" by providing AI agents with the long-term memory and context they need to maintain complex codebases indefinitely.

---

## 2. Market Context & Opportunity

### 2.1 Landscape (Feb 2026)
While code generation is commoditized, the persistent context & understanding layer remains underserved.

| Tool | Status vs Nous |
| :--- | :--- |
| **OpenClaw (Claw Bot)** | Fast-growing mobile gateway. Needs persistent project memory for "pocket engineering". |
| **Claude Code** | Native MCP, but no cross-tool context. |
| **Google Antigravity** | Built-in knowledge base but siloed. |
| **Cursor** | Massive valuation, but lacks cross-tool context portability. |
| **Cline** | MCP-compatible OSS community. |
| **Context7 MCP** | 3.8M downloads — demand for context is proven. |

### 2.2 The Antigravity Insight
Antigravity validates the need for a knowledge base, but its siloed nature creates friction for developers using multiple tools. **Nous's primary moat is cross-tool context portability.**

### 2.3 Market Evidence
- **41%** of new code is AI-generated (GitHub Octoverse 2025).
- **59%** of devs use AI code they don’t fully understand.
- The **“3-month wall”** is a common failure point in "vibe-coded" projects.

---

## 3. Problem Statement

### 3.1 Failure Patterns
- **The 3-Month Wall:** Codebases eventually exceed the AI's context window, leading to hallucinations and regressions.
- **Constant Re-onboarding:** Developers spend 15–30 min per session re-explaining architecture to the AI.
- **Cross-tool Drift:** Different AI tools make inconsistent architectural decisions.
- **Invisible Duplication:** AI recreates existing logic because it doesn't "know" it exists elsewhere.

### 3.2 Why Current Solutions Fail
- **Static Files** (`.cursorrules`, `CLAUDE.md`): Go stale quickly and require manual maintenance.
- **Flat Structure:** No relationships between decisions and code modules.
- **Tool-local KB:** Knowledge trapped in one IDE doesn't help when switching to a CLI tool or a mobile agent via OpenClaw.
- **Context Fragmentation in Autonomous Agents:** Mobile agents (OpenClaw) often start fresh sessions; without Nous, they lose the "thread" of why a feature was built a certain way.

---

## 4. The Solution: How Nous Works

### 4.1 Architecture
A local-first MCP server that:
1. **Initializes:** `npx nous init` creates a local context store.
2. **Indexes:** Auto-indexes the repo via git hooks to build a semantic knowledge graph.
3. **Exposes Tools:** Provides standardized MCP tools for AI agents (Claude, Cursor, OpenClaw) to query and update context.
4. **Persists:** Records decisions and rationale via `record_decision()`.
5. **Universal Portability:** A developer can start a task in Cursor and finish it via WhatsApp using OpenClaw + Nous, with zero context loss.

### 4.2 Standardized MCP Tools

| Tool | Input | Output |
| :--- | :--- | :--- |
| `get_project_context` | query | Modules + Decisions + Conventions |
| `record_decision` | decision + rationale | Decision ID |
| `get_module_overview` | module path | Description + Dependencies |
| `list_decisions` | filters | Decision history |
| `get_conventions` | — | Repo-specific conventions |
| `search_context` | query | Semantic/Vector search results |
| `get_session_summary` | — | Summary of current session |

### 4.3 Data Model (Knowledge Graph)
- **Modules:** File structure, responsibilities, and importance.
- **Decisions:** The "Why" behind architectural choices, linked to PRs/Commits.
- **Conventions:** Naming schemes, architectural patterns, and linting rules.
- **Sessions:** Narrative history of what was worked on and why.

---

## 5. MVP Scope (8 Weeks)

### ✅ Included
- CLI (`init`, `serve`, `status`, `decisions`)
- Local MCP server (Node.js/TS)
- Auto-indexer (Regex + Basic AST)
- Git hook updates via `simple-git`
- SQLite local storage (with `sqlite-vss` for embeddings)
- Static Export: Generate `CLAUDE.md` & `.cursorrules` from the graph.

### ❌ Out of Scope (Post-MVP)
- Cloud Dashboard & Sync.
- Multi-user Team Context.
- Native VS Code/JetBrains Extensions (Uses MCP instead).
- Advanced Monorepo support.

### Success Metrics
- **Setup Time:** < 5 minutes.
- **Adoption:** 500+ GitHub stars, 200+ weekly downloads.
- **Value:** Measurable reduction in "hallucination-driven" refactors.

---

## 6. Technical Stack

| Layer | Technology |
| :--- | :--- |
| **Language** | TypeScript |
| **MCP SDK** | `@anthropic-ai/mcp-sdk` |
| **Storage** | SQLite + `sqlite-vss` |
| **Embeddings** | Ollama (Local) or OpenAI (Optional) |
| **CLI** | `Commander.js` |
| **Git Integration** | `simple-git` |
| **Tests** | Vitest |

---

## 7. Development Roadmap

- **Weeks 1-2:** Core MCP server setup + SQLite schema & basic CRUD tools.
- **Weeks 3-4:** Auto-indexing engine + Local embedding integration.
- **Weeks 5-6:** Git hook integration + Static file export (`CLAUDE.md`).
- **Weeks 7-8:** Documentation, public beta, and bug fixes.

---

## 8. Business Model (Open-Core)

- **Free:** Local MCP server, standard indexing, local storage.
- **Pro ($19/mo):** Cloud sync, personal dashboard, cross-device persistence.
- **Teams ($39/user/mo):** Shared team knowledge base, architectural enforcement, organization-wide conventions.

---

## 9. Implementation Strategy: Vibe Coding Prompts

Use these sequential prompts to build the MVP:

1. **Project Scaffold:** "Setup a TS project for an MCP server called Nous with Commander.js and a local SQLite database."
2. **MCP Implementation:** "Implement the MCP server using @anthropic-ai/mcp-sdk with a tool `record_decision` that stores entries in SQLite."
3. **CLI & Init:** "Build a CLI `nous init` that creates a `.nous` folder and initializes the local database."
4. **Auto-Indexer:** "Create an indexing service that reads the file structure and generates a high-level module overview."
5. **Static Export:** "Add a command to export the current semantic memory into `CLAUDE.md` and `.cursorrules` formats."

---

## 10. Risk Assessment

| Risk | Mitigation |
| :--- | :--- |
| **IDE Vendor Locking** | Focus on MCP as the universal standard; remain tool-agnostic. |
| **Indexing Noise** | Implement smart filters and allow manual context tagging. |
| **Performance** | Use lightweight SQLite and optimized vector searches. |
| **API Costs** | Local-first by default (BYOK or Ollama). |

---

> **Nous AI**  
> *"Understand the why, master the what."*
