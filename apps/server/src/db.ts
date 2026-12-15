import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const databasePath = resolve(process.cwd(), process.env.DATABASE_PATH ?? 'storage/je-me-marie.sqlite');
mkdirSync(dirname(databasePath), { recursive: true });

export const database = new Database(databasePath);
database.pragma('journal_mode = WAL');
database.pragma('foreign_keys = ON');

database.exec(`
  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE,
    status TEXT NOT NULL CHECK (status IN ('draft', 'published', 'closed')) DEFAULT 'draft',
    event_type TEXT NOT NULL DEFAULT 'mariage',
    couple_names TEXT NOT NULL,
    groom_name TEXT NOT NULL DEFAULT '',
    bride_name TEXT NOT NULL DEFAULT '',
    family_names TEXT NOT NULL DEFAULT '',
    event_date TEXT NOT NULL,
    event_time TEXT NOT NULL,
    ceremony_type TEXT NOT NULL DEFAULT '',
    time_zone TEXT NOT NULL DEFAULT 'Africa/Abidjan',
    venue_name TEXT NOT NULL,
    venue_address TEXT NOT NULL,
    reception_name TEXT NOT NULL DEFAULT '',
    reception_address TEXT NOT NULL DEFAULT '',
    reception_date TEXT NOT NULL DEFAULT '',
    reception_time TEXT NOT NULL DEFAULT '',
    invitation_text TEXT NOT NULL DEFAULT '',
    welcome_message TEXT NOT NULL DEFAULT '',
    bible_verse TEXT NOT NULL DEFAULT '',
    additional_info TEXT NOT NULL DEFAULT '',
    cover_photo_url TEXT,
    card_format TEXT NOT NULL DEFAULT 'mobile-story',
    card_style TEXT NOT NULL DEFAULT 'rose-wreath',
    guest_theme TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    published_at TEXT
  );

  CREATE TABLE IF NOT EXISTS management_tokens (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    revoked_at TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS management_sessions (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS rsvps (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    guest_name TEXT NOT NULL,
    attending INTEGER NOT NULL CHECK (attending IN (0, 1)),
    party_size INTEGER NOT NULL CHECK (party_size >= 0),
    guest_number TEXT NOT NULL,
    idempotency_key TEXT NOT NULL,
    card_style TEXT NOT NULL DEFAULT 'rose-wreath',
    access_token_hash TEXT,
    confirmed_at TEXT,
    created_at TEXT NOT NULL,
    UNIQUE (event_id, guest_number),
    UNIQUE (event_id, idempotency_key)
  );
`);

const eventColumns = database.prepare('PRAGMA table_info(events)').all() as Array<{ name: string }>;
if (!eventColumns.some((column) => column.name === 'card_style')) {
  database.exec("ALTER TABLE events ADD COLUMN card_style TEXT NOT NULL DEFAULT 'rose-wreath'");
}
if (!eventColumns.some((column) => column.name === 'event_type')) {
  database.exec("ALTER TABLE events ADD COLUMN event_type TEXT NOT NULL DEFAULT 'mariage'");
}
const eventColumnMigrations: Record<string, string> = {
  groom_name: "TEXT NOT NULL DEFAULT ''",
  bride_name: "TEXT NOT NULL DEFAULT ''",
  family_names: "TEXT NOT NULL DEFAULT ''",
  ceremony_type: "TEXT NOT NULL DEFAULT ''",
  reception_name: "TEXT NOT NULL DEFAULT ''",
  reception_address: "TEXT NOT NULL DEFAULT ''",
  reception_date: "TEXT NOT NULL DEFAULT ''",
  reception_time: "TEXT NOT NULL DEFAULT ''",
  welcome_message: "TEXT NOT NULL DEFAULT ''",
  bible_verse: "TEXT NOT NULL DEFAULT ''",
  additional_info: "TEXT NOT NULL DEFAULT ''"
};
for (const [name, definition] of Object.entries(eventColumnMigrations)) {
  if (!eventColumns.some((column) => column.name === name)) {
    database.exec(`ALTER TABLE events ADD COLUMN ${name} ${definition}`);
  }
}
database.exec("UPDATE events SET groom_name = trim(substr(couple_names, 1, instr(couple_names, '&') - 1)), bride_name = trim(substr(couple_names, instr(couple_names, '&') + 1)) WHERE groom_name = '' AND bride_name = '' AND instr(couple_names, '&') > 0");

const rsvpColumns = database.prepare('PRAGMA table_info(rsvps)').all() as Array<{ name: string }>;
if (!rsvpColumns.some((column) => column.name === 'card_style')) {
  database.exec("ALTER TABLE rsvps ADD COLUMN card_style TEXT NOT NULL DEFAULT 'rose-wreath'");
  database.exec("UPDATE rsvps SET card_style = COALESCE((SELECT card_style FROM events WHERE events.id = rsvps.event_id), 'rose-wreath')");
}
if (!rsvpColumns.some((column) => column.name === 'access_token_hash')) {
  database.exec('ALTER TABLE rsvps ADD COLUMN access_token_hash TEXT');
}
if (!rsvpColumns.some((column) => column.name === 'confirmed_at')) {
  database.exec('ALTER TABLE rsvps ADD COLUMN confirmed_at TEXT');
}
database.exec('CREATE UNIQUE INDEX IF NOT EXISTS rsvps_access_token_hash ON rsvps(access_token_hash) WHERE access_token_hash IS NOT NULL');

const eventsWithLegacyGuestNumbers = database.prepare(`
  SELECT DISTINCT event_id FROM rsvps WHERE guest_number GLOB '*[^0-9]*'
`).all() as Array<{ event_id: string }>;

if (eventsWithLegacyGuestNumbers.length > 0) {
  const migrateGuestNumbers = database.transaction(() => {
    const moveToTemporaryNumbers = database.prepare("UPDATE rsvps SET guest_number = 'legacy-' || id WHERE event_id = ?");
    const updateGuestNumber = database.prepare('UPDATE rsvps SET guest_number = ? WHERE id = ?');
    const listGuests = database.prepare('SELECT id FROM rsvps WHERE event_id = ? ORDER BY created_at, id');

    for (const { event_id: eventId } of eventsWithLegacyGuestNumbers) {
      moveToTemporaryNumbers.run(eventId);
      const guests = listGuests.all(eventId) as Array<{ id: string }>;
      guests.forEach(({ id }, index) => updateGuestNumber.run(String(index + 1).padStart(3, '0'), id));
    }
  });
  migrateGuestNumbers.immediate();
}
