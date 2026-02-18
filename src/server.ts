import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { Database } from "better-sqlite3";
import { z } from "zod";
import { simpleGit, SimpleGit } from "simple-git";

export class NousServer {
    private server: Server;
    private db: Database;
    private git: SimpleGit;

    constructor(db: Database) {
        this.db = db;
        this.git = simpleGit();
        this.server = new Server(
            {
                name: "nous-server",
                version: "0.1.0",
            },
            {
                capabilities: {
                    tools: {},
                },
            }
        );

        this.setupTools();
    }

    private setupTools() {
        this.server.setRequestHandler(ListToolsRequestSchema, async () => {
            return {
                tools: [
                    {
                        name: "record_decision",
                        description: "Record an architectural decision and its rationale",
                        inputSchema: {
                            type: "object",
                            properties: {
                                id: { type: "string", description: "Unique identifier for the decision (slug)" },
                                title: { type: "string" },
                                rationale: { type: "string" },
                                module_path: { type: "string", description: "Optional path to the related module" },
                            },
                            required: ["id", "title", "rationale"],
                        },
                    },
                    {
                        name: "get_project_context",
                        description: "Retrieve full project context including all decisions and modules",
                        inputSchema: {
                            type: "object",
                            properties: {
                                query: { type: "string", description: "Optional search query to filter context" },
                            },
                        },
                    },
                    {
                        name: "list_decisions",
                        description: "List architectural decisions, optionally filtered by module path or status",
                        inputSchema: {
                            type: "object",
                            properties: {
                                module_path: { type: "string", description: "Filter by related module path" },
                                status: { type: "string", description: "Filter by status (e.g. 'active', 'deprecated')" },
                            },
                        },
                    },
                    {
                        name: "get_module_overview",
                        description: "Get the overview and metadata for a specific module by its path",
                        inputSchema: {
                            type: "object",
                            properties: {
                                module_path: { type: "string", description: "Relative path to the module directory" },
                            },
                            required: ["module_path"],
                        },
                    },
                    {
                        name: "get_conventions",
                        description: "Retrieve all recorded project conventions (naming, architecture, etc.)",
                        inputSchema: {
                            type: "object",
                            properties: {},
                        },
                    },
                    {
                        name: "record_convention",
                        description: "Record a project convention (naming scheme, architectural pattern, etc.)",
                        inputSchema: {
                            type: "object",
                            properties: {
                                id: { type: "string", description: "Unique identifier for the convention (slug)" },
                                name: { type: "string", description: "Short name for the convention" },
                                pattern: { type: "string", description: "The convention pattern or rule" },
                                description: { type: "string", description: "Longer explanation of the convention" },
                                type: { type: "string", description: "Category: 'naming', 'architecture', 'testing', etc." },
                            },
                            required: ["id", "name", "pattern"],
                        },
                    },
                    {
                        name: "search_context",
                        description: "Search across decisions, modules, and conventions using a keyword query",
                        inputSchema: {
                            type: "object",
                            properties: {
                                query: { type: "string", description: "Keyword to search for in the knowledge base" },
                            },
                            required: ["query"],
                        },
                    },
                    {
                        name: "get_session_summary",
                        description: "Get a summary of the most recent recorded session, optimized for mobile agents (OpenClaw/WhatsApp)",
                        inputSchema: {
                            type: "object",
                            properties: {},
                        },
                    },
                    {
                        name: "record_session",
                        description: "Save a summary of the current work session and planned next steps",
                        inputSchema: {
                            type: "object",
                            properties: {
                                id: { type: "string", description: "Optional unique ID for the session" },
                                summary: { type: "string", description: "Detailed summary of what was accomplished" },
                                next_steps: { type: "string", description: "Concrete next steps for the next session" },
                            },
                            required: ["summary", "next_steps"],
                        },
                    },
                    {
                        name: "get_git_status",
                        description: "Get the current git status of the repository (staged, unstaged, branch)",
                        inputSchema: {
                            type: "object",
                            properties: {},
                        },
                    },
                ],
            };
        });

        this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
            const { name, arguments: args } = request.params;

            switch (name) {
                case "record_decision": {
                    const schema = z.object({
                        id: z.string(),
                        title: z.string(),
                        rationale: z.string(),
                        module_path: z.string().optional(),
                    });

                    const result = schema.safeParse(args);
                    if (!result.success) {
                        throw new Error(`Invalid arguments: ${result.error.message}`);
                    }

                    const { id, title, rationale, module_path } = result.data;

                    this.db.prepare(`
                        INSERT OR REPLACE INTO decisions (id, title, rationale, module_path, updated_at)
                        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
                    `).run(id, title, rationale, module_path ?? null);

                    return {
                        content: [{ type: "text", text: `Decision '${id}' recorded successfully.` }],
                    };
                }

                case "get_project_context": {
                    const decisions = this.db.prepare("SELECT * FROM decisions ORDER BY created_at DESC").all();
                    const modules = this.db.prepare("SELECT * FROM modules").all();
                    const conventions = this.db.prepare("SELECT * FROM conventions").all();

                    const contextText = [
                        "## Project Context",
                        "",
                        "### Architectural Decisions",
                        decisions.length === 0
                            ? "_No decisions recorded yet._"
                            : (decisions as any[]).map((d) => `- **${d.title}** (\`${d.id}\`): ${d.rationale}${d.module_path ? ` [${d.module_path}]` : ""}`).join("\n"),
                        "",
                        "### Modules",
                        modules.length === 0
                            ? "_No modules indexed yet. Run `nous index`._"
                            : (modules as any[]).map((m) => `- **${m.name}** (\`${m.path}\`): ${m.description}`).join("\n"),
                        "",
                        "### Conventions",
                        conventions.length === 0
                            ? "_No conventions recorded yet._"
                            : (conventions as any[]).map((c) => `- **${c.name}** [${c.type ?? "general"}]: ${c.pattern}`).join("\n"),
                    ].join("\n");

                    return {
                        content: [{ type: "text", text: contextText }],
                    };
                }

                case "list_decisions": {
                    const schema = z.object({
                        module_path: z.string().optional(),
                        status: z.string().optional(),
                    });

                    const result = schema.safeParse(args);
                    if (!result.success) {
                        throw new Error(`Invalid arguments: ${result.error.message}`);
                    }

                    const { module_path, status } = result.data;

                    let query = "SELECT * FROM decisions WHERE 1=1";
                    const params: string[] = [];

                    if (module_path) {
                        query += " AND module_path = ?";
                        params.push(module_path);
                    }
                    if (status) {
                        query += " AND status = ?";
                        params.push(status);
                    }
                    query += " ORDER BY created_at DESC";

                    const decisions = this.db.prepare(query).all(...params) as any[];

                    if (decisions.length === 0) {
                        return { content: [{ type: "text", text: "No decisions found matching the given filters." }] };
                    }

                    const text = decisions.map((d) =>
                        `**${d.title}** (\`${d.id}\`) [${d.status}]\n  Rationale: ${d.rationale}${d.module_path ? `\n  Module: ${d.module_path}` : ""}\n  Recorded: ${d.created_at}`
                    ).join("\n\n");

                    return { content: [{ type: "text", text }] };
                }

                case "get_module_overview": {
                    const schema = z.object({
                        module_path: z.string(),
                    });

                    const result = schema.safeParse(args);
                    if (!result.success) {
                        throw new Error(`Invalid arguments: ${result.error.message}`);
                    }

                    const module = this.db.prepare("SELECT * FROM modules WHERE path = ?").get(result.data.module_path) as any;

                    if (!module) {
                        return {
                            content: [{ type: "text", text: `Module '${result.data.module_path}' not found. Run \`nous index\` to index the repository.` }],
                        };
                    }

                    const deps = (() => {
                        try { return JSON.parse(module.dependencies ?? "[]"); } catch { return []; }
                    })();

                    const text = [
                        `## Module: ${module.name}`,
                        `**Path:** \`${module.path}\``,
                        `**Description:** ${module.description}`,
                        `**Dependencies:** ${deps.length > 0 ? deps.join(", ") : "none"}`,
                        `**Last Indexed:** ${module.last_indexed}`,
                    ].join("\n");

                    return { content: [{ type: "text", text }] };
                }

                case "get_conventions": {
                    const conventions = this.db.prepare("SELECT * FROM conventions ORDER BY type, name").all() as any[];

                    if (conventions.length === 0) {
                        return { content: [{ type: "text", text: "No conventions recorded yet. Use `record_convention` to add some." }] };
                    }

                    const text = conventions.map((c) =>
                        `**${c.name}** (\`${c.id}\`) [${c.type ?? "general"}]\n  Pattern: ${c.pattern}${c.description ? `\n  Description: ${c.description}` : ""}`
                    ).join("\n\n");

                    return { content: [{ type: "text", text }] };
                }

                case "record_convention": {
                    const schema = z.object({
                        id: z.string(),
                        name: z.string(),
                        pattern: z.string(),
                        description: z.string().optional(),
                        type: z.string().optional(),
                    });

                    const result = schema.safeParse(args);
                    if (!result.success) {
                        throw new Error(`Invalid arguments: ${result.error.message}`);
                    }

                    const { id, name, pattern, description, type } = result.data;

                    this.db.prepare(`
                        INSERT OR REPLACE INTO conventions (id, name, pattern, description, type)
                        VALUES (?, ?, ?, ?, ?)
                    `).run(id, name, pattern, description ?? null, type ?? null);

                    return {
                        content: [{ type: "text", text: `Convention '${id}' recorded successfully.` }],
                    };
                }

                case "search_context": {
                    const schema = z.object({
                        query: z.string(),
                    });

                    const result = schema.safeParse(args);
                    if (!result.success) {
                        throw new Error(`Invalid arguments: ${result.error.message}`);
                    }

                    const q = `%${result.data.query}%`;

                    const decisions = this.db.prepare(`
                        SELECT 'decision' as type, id, title as name, rationale as detail
                        FROM decisions
                        WHERE title LIKE ? OR rationale LIKE ?
                    `).all(q, q) as any[];

                    const modules = this.db.prepare(`
                        SELECT 'module' as type, path as id, name, description as detail
                        FROM modules
                        WHERE name LIKE ? OR description LIKE ?
                    `).all(q, q) as any[];

                    const conventions = this.db.prepare(`
                        SELECT 'convention' as type, id, name, pattern as detail
                        FROM conventions
                        WHERE name LIKE ? OR pattern LIKE ? OR description LIKE ?
                    `).all(q, q, q) as any[];

                    const all = [...decisions, ...modules, ...conventions];

                    if (all.length === 0) {
                        return { content: [{ type: "text", text: `No results found for query: "${result.data.query}"` }] };
                    }

                    const text = all.map((r) =>
                        `[${r.type.toUpperCase()}] **${r.name}** (\`${r.id}\`): ${r.detail}`
                    ).join("\n\n");

                    return { content: [{ type: "text", text: `Search results for "${result.data.query}":\n\n${text}` }] };
                }

                case "get_session_summary": {
                    const session = this.db.prepare("SELECT * FROM sessions ORDER BY started_at DESC LIMIT 1").get() as any;

                    if (!session) {
                        return { content: [{ type: "text", text: "No sessions recorded yet." }] };
                    }

                    const text = [
                        `*Nous Session Summary*`,
                        `📅 ${new Date(session.started_at).toLocaleDateString()}`,
                        `✅ *Done:* ${session.summary}`,
                        `⏭️ *Next:* ${session.next_steps ?? "Not defined"}`,
                    ].join("\n");

                    return { content: [{ type: "text", text }] };
                }

                case "record_session": {
                    const schema = z.object({
                        id: z.string().optional(),
                        summary: z.string(),
                        next_steps: z.string(),
                    });

                    const result = schema.safeParse(args);
                    if (!result.success) {
                        throw new Error(`Invalid arguments: ${result.error.message}`);
                    }

                    const { id, summary, next_steps } = result.data;
                    const sessionId = id ?? crypto.randomUUID();

                    this.db.prepare(`
                        INSERT OR REPLACE INTO sessions (id, summary, next_steps, started_at, ended_at)
                        VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                    `).run(sessionId, summary, next_steps);

                    return {
                        content: [{ type: "text", text: `Session '${sessionId}' recorded successfully.` }],
                    };
                }

                case "get_git_status": {
                    const status = await this.git.status();
                    const text = [
                        `## Git Status`,
                        `**Branch:** ${status.current}`,
                        `**Staged:** ${status.staged.length} files`,
                        status.staged.map(f => `  + ${f}`).join("\n"),
                        `**Modified:** ${status.modified.length} files`,
                        status.modified.map(f => `  ~ ${f}`).join("\n"),
                        `**Untracked:** ${status.not_added.length} files`,
                    ].filter(l => l !== "").join("\n");

                    return { content: [{ type: "text", text }] };
                }

                default:
                    throw new Error(`Unknown tool: ${name}`);
            }
        });
    }

    async run() {
        const transport = new StdioServerTransport();
        await this.server.connect(transport);
        console.error("Nous MCP server running on stdio");
    }
}
