import DatabaseConstructor, { Database } from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

export function initDb(dbPath: string): Database {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }

    const db = new DatabaseConstructor(dbPath);
    db.pragma('journal_mode = WAL');

    // Create tables
    db.exec(`
        CREATE TABLE IF NOT EXISTS decisions (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            rationale TEXT NOT NULL,
            status TEXT DEFAULT 'active',
            module_path TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS modules (
            path TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT,
            dependencies TEXT, -- JSON array
            last_indexed DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS conventions (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            pattern TEXT NOT NULL,
            description TEXT,
            type TEXT -- 'naming', 'architecture', etc.
        );

        CREATE TABLE IF NOT EXISTS files (
            path TEXT PRIMARY KEY,
            module_path TEXT,
            name TEXT NOT NULL,
            description TEXT,
            checksum TEXT,
            last_indexed DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(module_path) REFERENCES modules(path)
        );

        CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            summary TEXT,
            next_steps TEXT,
            started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            ended_at DATETIME
        );
    `);

    return db;
}
