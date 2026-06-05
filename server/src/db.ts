import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import type { User } from './types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '..', '..', 'data');

if (!existsSync(dataDir)) {
  mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'users.json');

interface DbSchema {
  users: User[];
  nextId: number;
}

function generateSecretCode(): string {
  return 'sc_' + crypto.randomBytes(16).toString('hex');
}

function loadDb(): DbSchema {
  if (!existsSync(dbPath)) {
    const initial: DbSchema = { users: [], nextId: 1 };
    writeFileSync(dbPath, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = readFileSync(dbPath, 'utf-8');
    const db = JSON.parse(raw) as DbSchema;
    
    // Retroactively add secret_code to existing users if they don't have it
    let updated = false;
    db.users.forEach((u) => {
      if (!u.secret_code) {
        u.secret_code = generateSecretCode();
        updated = true;
      }
    });
    if (updated) {
      writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
    }
    
    return db;
  } catch {
    const initial: DbSchema = { users: [], nextId: 1 };
    writeFileSync(dbPath, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
}

function saveDb(db: DbSchema): void {
  writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
}

export function createUser(username: string, passwordHash: string): User {
  const db = loadDb();
  const user: User = {
    id: db.nextId,
    username,
    password_hash: passwordHash,
    secret_code: generateSecretCode(),
    created_at: new Date().toISOString(),
  };
  db.users.push(user);
  db.nextId++;
  saveDb(db);
  return user;
}

export function findUserByUsername(username: string): User | undefined {
  const db = loadDb();
  return db.users.find((u) => u.username === username);
}

export function findUserById(id: number): User | undefined {
  const db = loadDb();
  return db.users.find((u) => u.id === id);
}

export function getAllUsers(): User[] {
  const db = loadDb();
  return db.users;
}

export function deleteUser(id: number): boolean {
  const db = loadDb();
  const initialLength = db.users.length;
  db.users = db.users.filter((u) => u.id !== id);
  if (db.users.length !== initialLength) {
    saveDb(db);
    return true;
  }
  return false;
}

export function regenerateSecretCode(id: number): string | null {
  const db = loadDb();
  const user = db.users.find((u) => u.id === id);
  if (user) {
    const newSecret = generateSecretCode();
    user.secret_code = newSecret;
    saveDb(db);
    return newSecret;
  }
  return null;
}
