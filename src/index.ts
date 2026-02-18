#!/usr/bin/env node
import { Command } from 'commander';
import { initDb } from './db/index.js';
import { NousServer } from './server.js';
import { Indexer } from './indexer/index.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const program = new Command();

program
    .name('nous')
    .description('Persistent Semantic Memory for Multi-Tool AI Development')
    .version('0.1.0');

program
    .command('init')
    .description('Initialize Nous in the current repository')
    .action(async () => {
        const dbPath = path.join(process.cwd(), '.nous', 'context.db');
        console.log(`Initializing Nous at ${dbPath}...`);
        initDb(dbPath);
        console.log('Nous initialized successfully!');
    });

program
    .command('index')
    .description('Index the current repository to build semantic context')
    .option('-d, --db <path>', 'Path to the context database', path.join(process.cwd(), '.nous', 'context.db'))
    .action(async (options) => {
        const dbPath = path.resolve(options.db);
        const db = initDb(dbPath);
        const indexer = new Indexer(db);
        await indexer.index(process.cwd());
    });

program
    .command('serve')
    .description('Start the Nous MCP server')
    .option('-d, --db <path>', 'Path to the context database', path.join(process.cwd(), '.nous', 'context.db'))
    .action(async (options) => {
        const dbPath = path.resolve(options.db);
        const db = initDb(dbPath);
        const server = new NousServer(db);
        await server.run();
    });

program
    .command('status')
    .description('Show the current status of the Nous knowledge base')
    .option('-d, --db <path>', 'Path to the context database', path.join(process.cwd(), '.nous', 'context.db'))
    .action(async (options) => {
        const dbPath = path.resolve(options.db);
        const db = initDb(dbPath);

        const decisionCount = (db.prepare("SELECT COUNT(*) as count FROM decisions").get() as any).count;
        const moduleCount = (db.prepare("SELECT COUNT(*) as count FROM modules").get() as any).count;
        const fileCount = (db.prepare("SELECT COUNT(*) as count FROM files").get() as any).count;
        const conventionCount = (db.prepare("SELECT COUNT(*) as count FROM conventions").get() as any).count;
        const sessionCount = (db.prepare("SELECT COUNT(*) as count FROM sessions").get() as any).count;

        console.log(`\nNous Knowledge Base Status`);
        console.log(`==========================`);
        console.log(`  DB Path:      ${dbPath}`);
        console.log(`  Decisions:    ${decisionCount}`);
        console.log(`  Modules:      ${moduleCount}`);
        console.log(`  Files:        ${fileCount}`);
        console.log(`  Conventions:  ${conventionCount}`);
        console.log(`  Sessions:     ${sessionCount}`);
        console.log('');
    });

program
    .command('decisions')
    .description('List all recorded architectural decisions')
    .option('-d, --db <path>', 'Path to the context database', path.join(process.cwd(), '.nous', 'context.db'))
    .option('-m, --module <path>', 'Filter by module path')
    .action(async (options) => {
        const dbPath = path.resolve(options.db);
        const db = initDb(dbPath);

        let query = "SELECT * FROM decisions WHERE 1=1";
        const params: string[] = [];

        if (options.module) {
            query += " AND module_path = ?";
            params.push(options.module);
        }
        query += " ORDER BY created_at DESC";

        const decisions = db.prepare(query).all(...params) as any[];

        if (decisions.length === 0) {
            console.log('No decisions recorded yet. Use the `record_decision` MCP tool to add some.');
            return;
        }

        console.log(`\nArchitectural Decisions (${decisions.length})`);
        console.log(`================================`);
        for (const d of decisions) {
            console.log(`\n[${d.id}] ${d.title} (${d.status})`);
            console.log(`  Rationale: ${d.rationale}`);
            if (d.module_path) console.log(`  Module:    ${d.module_path}`);
            console.log(`  Recorded:  ${d.created_at}`);
        }
        console.log('');
    });

program
    .command('sessions')
    .description('List all recorded work sessions')
    .option('-d, --db <path>', 'Path to the context database', path.join(process.cwd(), '.nous', 'context.db'))
    .action(async (options) => {
        const dbPath = path.resolve(options.db);
        const db = initDb(dbPath);

        const sessions = db.prepare("SELECT * FROM sessions ORDER BY started_at DESC").all() as any[];

        if (sessions.length === 0) {
            console.log('No sessions recorded yet. Use the `record_session` MCP tool to add some.');
            return;
        }

        console.log(`\nWork Sessions (${sessions.length})`);
        console.log(`=======================`);
        for (const s of sessions) {
            console.log(`\n[${s.id}] ${new Date(s.started_at).toLocaleString()}`);
            console.log(`  Summary:    ${s.summary}`);
            console.log(`  Next Steps: ${s.next_steps ?? 'N/A'}`);
        }
        console.log('');
    });

program.parse();


