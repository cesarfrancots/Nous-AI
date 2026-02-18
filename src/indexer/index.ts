import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Database } from 'better-sqlite3';

export class Indexer {
    private db: Database;
    private ignoreDirs = new Set(['node_modules', '.git', 'dist', '.nous', 'coverage']);
    private extensions = new Set(['.ts', '.js', '.tsx', '.jsx', '.md', '.json']);

    constructor(db: Database) {
        this.db = db;
    }

    async index(rootDir: string) {
        console.log(`Indexing repository at ${rootDir}...`);

        const modules: { path: string; name: string; description: string; dependencies: string[] }[] = [];
        const files: { path: string; module_path: string | null; name: string; description: string; checksum: string }[] = [];

        const scan = (dir: string, modulePath: string | null) => {
            const items = fs.readdirSync(dir);
            let currentModulePath = modulePath;

            // We consider the root or any folder with code files a potential module
            // unless it's already inside a module. 
            // Simplified logic: every directory inside src is a module if it has code.
            const isPotentialModule = dir !== rootDir && (dir.includes(path.sep + 'src') || path.basename(dir) === 'src');

            if (isPotentialModule) {
                currentModulePath = path.relative(rootDir, dir);
            }

            for (const item of items) {
                const fullPath = path.join(dir, item);
                const relPath = path.relative(rootDir, fullPath);
                const stat = fs.statSync(fullPath);

                if (stat.isDirectory()) {
                    if (this.ignoreDirs.has(item)) continue;
                    scan(fullPath, currentModulePath);
                } else {
                    const ext = path.extname(item);
                    if (this.extensions.has(ext)) {
                        const content = fs.readFileSync(fullPath, 'utf8');
                        const checksum = crypto.createHash('md5').update(content).digest('hex');
                        const description = this.extractFileSummary(content, item);

                        files.push({
                            path: relPath,
                            module_path: currentModulePath,
                            name: item,
                            description,
                            checksum
                        });
                    }
                }
            }

            if (isPotentialModule && currentModulePath) {
                modules.push({
                    path: currentModulePath,
                    name: path.basename(dir),
                    description: `Module containing ${items.length} items.`,
                    dependencies: this.extractDependencies(dir)
                });
            }
        };

        scan(rootDir, null);

        // Save Modules
        const insertModule = this.db.prepare(`
            INSERT OR REPLACE INTO modules (path, name, description, dependencies, last_indexed)
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
        `);

        const insertFile = this.db.prepare(`
            INSERT OR REPLACE INTO files (path, module_path, name, description, checksum, last_indexed)
            VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `);

        const transaction = this.db.transaction(() => {
            for (const m of modules) {
                insertModule.run(m.path, m.name, m.description, JSON.stringify(m.dependencies));
            }
            for (const f of files) {
                insertFile.run(f.path, f.module_path, f.name, f.description, f.checksum);
            }
        });

        transaction();
        console.log(`Indexed ${modules.length} modules and ${files.length} files.`);
    }

    private extractFileSummary(content: string, filename: string): string {
        // Look for JSDoc @file or @description, or just the first paragraph of comments
        const jsdocMatch = content.match(/\/\*\*\s*([\s\S]*?)\*\//);
        if (jsdocMatch) {
            const comment = jsdocMatch[1];
            const metaMatch = comment.match(/@(file|description)\s+(.*)/i);
            if (metaMatch) return metaMatch[2].trim();

            // Clean up the comment block for a generic summary
            return comment.split('\n')
                .map(line => line.replace(/^\s*\*\s?/, '').trim())
                .filter(line => line && !line.startsWith('@'))
                .join(' ')
                .slice(0, 200) || `Metadata for ${filename}`;
        }

        // If it's a README, use the first few lines
        if (filename.toLowerCase().startsWith('readme')) {
            return content.split('\n').filter(l => l.trim() && !l.startsWith('#')).slice(0, 2).join(' ').trim().slice(0, 200);
        }

        return `Source file: ${filename}`;
    }

    private extractDependencies(dir: string): string[] {
        const deps = new Set<string>();
        const files = fs.readdirSync(dir);

        for (const file of files) {
            if (file.endsWith('.ts') || file.endsWith('.js') || file.endsWith('.tsx') || file.endsWith('.jsx')) {
                const content = fs.readFileSync(path.join(dir, file), 'utf-8');
                const matches = content.matchAll(/import\s+.*\s+from\s+['"](.*)['"]/g);
                for (const match of matches) {
                    const importPath = match[1];
                    if (!importPath.startsWith('.')) {
                        deps.add(importPath);
                    }
                }
            }
        }
        return Array.from(deps);
    }
}
