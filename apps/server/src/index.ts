import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { z } from 'zod';
import { database } from './db.js';
import { createSecret, hashSecret } from './security.js';

const app = Fastify({ logger: true });
const sessionCookieName = 'organizer_session';
const sessionDays = Number(process.env.SESSION_TTL_DAYS ?? 30);
const sessionTtlMs = sessionDays * 24 * 60 * 60 * 1000;
const isProduction = process.env.NODE_ENV === 'production';
const guestThemePresets = {
  classic: { background: '#ffffff', surface: '#fcfbf9', text: '#242321', mutedText: '#716d68', accent: '#783d50', ornamental: '#b69a68' },
  botanical: { background: '#ffffff', surface: '#f6f8f3', text: '#28342c', mutedText: '#68756b', accent: '#42634c', ornamental: '#a5a979' },
  navy: { background: '#ffffff', surface: '#f5f7fa', text: '#263144', mutedText: '#687487', accent: '#344c70', ornamental: '#b89e72' },
  terracotta: { background: '#ffffff', surface: '#fbf6f2', text: '#362a25', mutedText: '#786a62', accent: '#a24f3d', ornamental: '#c19b72' }
} as const;
const defaultGuestTheme = guestThemePresets.classic;
const cardStyleIds = ['rose-wreath', 'poppy-heart', 'floral-outline', 'gold-hearts', 'gold-confetti-heart', 'red-ribbon-heart', 'red-heart-collage', 'embroidered-roses', 'gold-rim-red-heart', 'fine-line-heart', 'simple-red-heart'] as const;

await app.register(cookie);
await app.register(rateLimit, { global: false });
app.addHook('onRequest', async (_request, reply) => {
  reply.header('Referrer-Policy', 'no-referrer');
  reply.header('X-Content-Type-Options', 'nosniff');
});

const createEventSchema = z.object({
  coupleNames: z.string().trim().min(2).max(120),
  groomName: z.string().trim().max(120).default(''),
  brideName: z.string().trim().max(120).default(''),
  familyNames: z.string().trim().max(240).default(''),
  eventDate: z.iso.date(),
  eventTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  ceremonyType: z.string().trim().max(100).default(''),
  timeZone: z.string().trim().min(1).max(80).default('Africa/Abidjan'),
  venueName: z.string().trim().min(2).max(160),
  venueAddress: z.string().trim().min(2).max(300),
  receptionName: z.string().trim().max(160).default(''),
  receptionAddress: z.string().trim().max(300).default(''),
  receptionDate: z.union([z.literal(''), z.iso.date()]).default(''),
  receptionTime: z.union([z.literal(''), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)]).default(''),
  invitationText: z.string().trim().max(1200).default(''),
  welcomeMessage: z.string().trim().max(1200).default(''),
  bibleVerse: z.string().trim().max(400).default(''),
  additionalInfo: z.string().trim().max(800).default(''),
  coverPhotoUrl: z.string().max(2048).optional().refine((value) => !value || value.startsWith('/media/') || value.startsWith('https://'), 'Adresse de photo invalide.'),
  cardFormat: z.enum(['mobile-story', 'portrait', 'postcard']).default('mobile-story'),
  cardStyle: z.enum(['rose-wreath', 'poppy-heart', 'floral-outline', 'gold-hearts', 'gold-confetti-heart', 'red-ribbon-heart', 'red-heart-collage', 'embroidered-roses', 'gold-rim-red-heart', 'fine-line-heart', 'simple-red-heart']).default('rose-wreath'),
  themePreset: z.enum(['classic', 'botanical', 'navy', 'terracotta']).default('classic')
});
const updateEventSchema = createEventSchema.omit({ themePreset: true });

const rsvpSchema = z.object({
  guestName: z.string().trim().min(2).max(120),
  attending: z.boolean(),
  partySize: z.number().int().min(0).max(12),
  cardStyle: z.enum(cardStyleIds).optional(),
  accessToken: z.uuid()
});

type EventRecord = {
  id: string;
  slug: string | null;
  status: 'draft' | 'published' | 'closed';
  event_type: string;
  couple_names: string;
  groom_name: string;
  bride_name: string;
  family_names: string;
  event_date: string;
  event_time: string;
  ceremony_type: string;
  time_zone: string;
  venue_name: string;
  venue_address: string;
  reception_name: string;
  reception_address: string;
  reception_date: string;
  reception_time: string;
  invitation_text: string;
  welcome_message: string;
  bible_verse: string;
  additional_info: string;
  cover_photo_url: string | null;
  card_format: string;
  card_style: string;
  guest_theme: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
};

function nowIso(): string {
  return new Date().toISOString();
}

function publicEvent(event: EventRecord) {
  return {
    slug: event.slug,
    status: event.status,
    eventType: event.event_type,
    coupleNames: event.couple_names,
    groomName: event.groom_name,
    brideName: event.bride_name,
    familyNames: event.family_names,
    eventDate: event.event_date,
    eventTime: event.event_time,
    ceremonyType: event.ceremony_type,
    timeZone: event.time_zone,
    venueName: event.venue_name,
    venueAddress: event.venue_address,
    receptionName: event.reception_name,
    receptionAddress: event.reception_address,
    receptionDate: event.reception_date,
    receptionTime: event.reception_time,
    invitationText: event.invitation_text,
    welcomeMessage: event.welcome_message,
    bibleVerse: event.bible_verse,
    additionalInfo: event.additional_info,
    coverPhotoUrl: event.cover_photo_url,
    cardFormat: event.card_format,
    cardStyle: event.card_style,
    guestTheme: JSON.parse(event.guest_theme) as typeof defaultGuestTheme
  };
}

function managementEvent(event: EventRecord) {
  return {
    id: event.id,
    slug: event.slug,
    status: event.status,
    coupleNames: event.couple_names,
    groomName: event.groom_name,
    brideName: event.bride_name,
    familyNames: event.family_names,
    eventDate: event.event_date,
    eventTime: event.event_time,
    ceremonyType: event.ceremony_type,
    timeZone: event.time_zone,
    venueName: event.venue_name,
    venueAddress: event.venue_address,
    receptionName: event.reception_name,
    receptionAddress: event.reception_address,
    receptionDate: event.reception_date,
    receptionTime: event.reception_time,
    invitationText: event.invitation_text,
    welcomeMessage: event.welcome_message,
    bibleVerse: event.bible_verse,
    additionalInfo: event.additional_info,
    coverPhotoUrl: event.cover_photo_url,
    cardFormat: event.card_format,
    cardStyle: event.card_style,
    guestTheme: JSON.parse(event.guest_theme) as typeof defaultGuestTheme,
    publishedAt: event.published_at
  };
}

function getSession(request: FastifyRequest) {
  const token = request.cookies[sessionCookieName];
  if (!token) return null;
  const session = database.prepare(`
    SELECT event_id, expires_at FROM management_sessions
    WHERE token_hash = ? AND expires_at > ?
  `).get(hashSecret(token), nowIso()) as { event_id: string; expires_at: string } | undefined;
  return session ?? null;
}

function requireEventSession(eventId: string, request: FastifyRequest, reply: FastifyReply) {
  const session = getSession(request);
  if (!session || session.event_id !== eventId) {
    reply.code(401).send({ error: { code: 'SESSION_REQUIRED', message: 'Accès de gestion requis.' } });
    return false;
  }
  return true;
}

function makeSlug(coupleNames: string): string {
  const base = coupleNames.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'mariage';
  return `${base}-${randomUUID().slice(0, 8)}`;
}

app.addContentTypeParser(['image/jpeg', 'image/png', 'image/webp'], { parseAs: 'buffer', bodyLimit: 8 * 1024 * 1024 }, (_request, body, done) => done(null, body));

const mediaDirectory = resolve(process.cwd(), 'storage/media');
mkdirSync(mediaDirectory, { recursive: true });
const acceptedImages = {
  'image/jpeg': { extension: 'jpg', valid: (data: Buffer) => data.length > 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff },
  'image/png': { extension: 'png', valid: (data: Buffer) => data.length > 8 && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  'image/webp': { extension: 'webp', valid: (data: Buffer) => data.length > 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP' }
} as const;

app.post('/api/v1/media', { config: { rateLimit: { max: 12, timeWindow: '1 hour' } } }, async (request, reply) => {
  const mimeType = request.headers['content-type'];
  const rule = mimeType && mimeType in acceptedImages ? acceptedImages[mimeType as keyof typeof acceptedImages] : undefined;
  const image = request.body;
  if (!rule || !Buffer.isBuffer(image) || image.length === 0 || !rule.valid(image)) {
    return reply.code(400).send({ error: { code: 'INVALID_IMAGE', message: 'Choisissez une image JPEG, PNG ou WebP valide.' } });
  }
  const fileName = `${randomUUID()}.${rule.extension}`;
  writeFileSync(join(mediaDirectory, fileName), image, { flag: 'wx' });
  reply.code(201).header('Cache-Control', 'public, max-age=31536000, immutable');
  return { url: `/media/${fileName}` };
});

app.get<{ Params: { fileName: string } }>('/media/:fileName', async (request, reply) => {
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(request.params.fileName)) {
    return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Image introuvable.' } });
  }
  const filePath = join(mediaDirectory, request.params.fileName);
  if (!existsSync(filePath)) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Image introuvable.' } });
  const extension = request.params.fileName.split('.').at(-1);
  const mime = extension === 'jpg' ? 'image/jpeg' : `image/${extension}`;
  return reply.type(mime).header('Cache-Control', 'public, max-age=31536000, immutable').send(readFileSync(filePath));
});

app.get('/api/health', async () => ({ status: 'ok', service: 'je-me-marie-api' }));

app.post<{ Body: unknown }>('/api/v1/events', {
  config: { rateLimit: { max: 8, timeWindow: '1 hour' } }
}, async (request, reply) => {
  const parsed = createEventSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.code(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Vérifiez les informations du mariage.', details: parsed.error.issues } });
  }

  const id = randomUUID();
  const token = createSecret();
  const createdAt = nowIso();
  const expiresAt = new Date(Date.now() + sessionTtlMs).toISOString();
  const event = parsed.data;
  const coupleParts = event.coupleNames.split(/[&+]/).map((part) => part.trim());
  const groomName = event.groomName || coupleParts[0] || '';
  const brideName = event.brideName || coupleParts[1] || '';
  const transaction = database.transaction(() => {
    database.prepare(`
      INSERT INTO events (
        id, status, event_type, couple_names, groom_name, bride_name, family_names,
        event_date, event_time, ceremony_type, time_zone, venue_name, venue_address,
        reception_name, reception_address, reception_date, reception_time,
        invitation_text, welcome_message, bible_verse, additional_info,
        cover_photo_url, card_format, card_style,
        guest_theme, created_at, updated_at
      ) VALUES (?, 'draft', 'mariage', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, event.coupleNames, groomName, brideName, event.familyNames,
      event.eventDate, event.eventTime, event.ceremonyType, event.timeZone,
      event.venueName, event.venueAddress, event.receptionName, event.receptionAddress,
      event.receptionDate, event.receptionTime, event.invitationText, event.welcomeMessage,
      event.bibleVerse, event.additionalInfo, event.coverPhotoUrl || null, event.cardFormat,
      event.cardStyle, JSON.stringify(guestThemePresets[event.themePreset]), createdAt, createdAt
    );
    database.prepare(`
      INSERT INTO management_tokens (id, event_id, token_hash, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(randomUUID(), id, hashSecret(token), expiresAt, createdAt);
  });
  transaction();

  reply.header('Cache-Control', 'no-store');
  return reply.code(201).send({ eventId: id, managementToken: token });
});

app.post<{ Body: { token?: string } }>('/api/v1/access/exchange', async (request, reply) => {
  const token = request.body?.token;
  if (typeof token !== 'string' || token.length < 32 || token.length > 256) {
    return reply.code(400).send({ error: { code: 'INVALID_LINK', message: 'Ce lien de gestion est invalide ou expiré.' } });
  }
  const tokenHash = hashSecret(token);
  const managementToken = database.prepare(`
    SELECT id, event_id FROM management_tokens
    WHERE token_hash = ? AND expires_at > ? AND used_at IS NULL AND revoked_at IS NULL
  `).get(tokenHash, nowIso()) as { id: string; event_id: string } | undefined;
  if (!managementToken) {
    return reply.code(410).send({ error: { code: 'INVALID_LINK', message: 'Ce lien de gestion est invalide ou expiré.' } });
  }

  const sessionToken = createSecret();
  const expiresAt = new Date(Date.now() + sessionTtlMs).toISOString();
  const consumedAt = nowIso();
  const transaction = database.transaction(() => {
    const update = database.prepare(`
      UPDATE management_tokens SET used_at = ? WHERE id = ? AND used_at IS NULL AND revoked_at IS NULL
    `).run(consumedAt, managementToken.id);
    if (update.changes !== 1) return false;
    database.prepare(`
      INSERT INTO management_sessions (id, event_id, token_hash, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(randomUUID(), managementToken.event_id, hashSecret(sessionToken), expiresAt, consumedAt);
    return true;
  });
  if (!transaction()) {
    return reply.code(410).send({ error: { code: 'INVALID_LINK', message: 'Ce lien de gestion a déjà été utilisé.' } });
  }

  reply.header('Cache-Control', 'no-store');
  reply.setCookie(sessionCookieName, sessionToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    path: '/',
    expires: new Date(expiresAt)
  });
  return { eventId: managementToken.event_id };
});

app.post('/api/v1/access/logout', async (_request, reply) => {
  const token = _request.cookies[sessionCookieName];
  if (token) database.prepare('DELETE FROM management_sessions WHERE token_hash = ?').run(hashSecret(token));
  reply.clearCookie(sessionCookieName, { path: '/' });
  return { ok: true };
});

app.get<{ Params: { eventId: string } }>('/api/v1/management/events/:eventId', async (request, reply) => {
  if (!requireEventSession(request.params.eventId, request, reply)) return;
  const event = database.prepare('SELECT * FROM events WHERE id = ?').get(request.params.eventId) as EventRecord | undefined;
  if (!event) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Mariage introuvable.' } });
  return { event: managementEvent(event) };
});

app.patch<{ Params: { eventId: string }; Body: unknown }>('/api/v1/management/events/:eventId', async (request, reply) => {
  if (!requireEventSession(request.params.eventId, request, reply)) return;
  const parsed = updateEventSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.code(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Vérifiez les informations de la carte.', details: parsed.error.issues } });
  }
  const current = database.prepare('SELECT status FROM events WHERE id = ?').get(request.params.eventId) as { status: EventRecord['status'] } | undefined;
  if (!current) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Mariage introuvable.' } });
  if (current.status === 'closed') return reply.code(409).send({ error: { code: 'EVENT_CLOSED', message: 'Ce mariage est fermé.' } });
  const event = parsed.data;
  const parts = event.coupleNames.split(/[&+]/).map((part) => part.trim());
  database.prepare(`
    UPDATE events SET couple_names = ?, groom_name = ?, bride_name = ?, family_names = ?,
      event_date = ?, event_time = ?, ceremony_type = ?, time_zone = ?, venue_name = ?, venue_address = ?,
      reception_name = ?, reception_address = ?, reception_date = ?, reception_time = ?,
      invitation_text = ?, welcome_message = ?, bible_verse = ?, additional_info = ?,
      cover_photo_url = ?, card_format = ?, card_style = ?, updated_at = ? WHERE id = ?
  `).run(
    event.coupleNames, event.groomName || parts[0] || '', event.brideName || parts[1] || '', event.familyNames,
    event.eventDate, event.eventTime, event.ceremonyType, event.timeZone, event.venueName, event.venueAddress,
    event.receptionName, event.receptionAddress, event.receptionDate, event.receptionTime,
    event.invitationText, event.welcomeMessage, event.bibleVerse, event.additionalInfo,
    event.coverPhotoUrl || null, event.cardFormat, event.cardStyle, nowIso(), request.params.eventId
  );
  reply.header('Cache-Control', 'no-store');
  return { event: managementEvent(database.prepare('SELECT * FROM events WHERE id = ?').get(request.params.eventId) as EventRecord) };
});

app.post<{ Params: { eventId: string }; Body: { layoutValid?: boolean } }>('/api/v1/management/events/:eventId/publish', async (request, reply) => {
  if (!requireEventSession(request.params.eventId, request, reply)) return;
  const event = database.prepare('SELECT * FROM events WHERE id = ?').get(request.params.eventId) as EventRecord | undefined;
  if (!event) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Mariage introuvable.' } });
  if (event.status === 'closed') return reply.code(409).send({ error: { code: 'EVENT_CLOSED', message: 'Ce mariage est fermé.' } });
  if (!request.body?.layoutValid || !event.groom_name.trim() || !event.bride_name.trim() || !event.event_date || !event.event_time || !event.venue_name.trim() || !event.venue_address.trim() || !event.cover_photo_url) {
    return reply.code(422).send({ error: { code: 'INVITATION_LAYOUT_INVALID', message: 'La carte doit être vérifiée et toutes les informations requises doivent être renseignées avant publication.' } });
  }

  const slug = event.slug ?? makeSlug(event.couple_names);
  database.prepare(`
    UPDATE events SET slug = ?, status = 'published', published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?
  `).run(slug, nowIso(), nowIso(), event.id);
  return { slug, status: 'published' };
});

app.get<{ Params: { slug: string } }>('/api/v1/public/events/:slug', async (request, reply) => {
  const event = database.prepare("SELECT * FROM events WHERE slug = ? AND status = 'published'")
    .get(request.params.slug) as EventRecord | undefined;
  if (!event) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Cette invitation n’est pas disponible.' } });
  reply.header('Cache-Control', 'no-store');
  return { event: publicEvent(event) };
});

app.post<{ Params: { slug: string }; Body: unknown }>('/api/v1/public/events/:slug/rsvps', {
  config: { rateLimit: { max: 12, timeWindow: '1 hour' } }
}, async (request, reply) => {
  const parsed = rsvpSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.code(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Vérifiez votre réponse.', details: parsed.error.issues } });
  }
  const event = database.prepare("SELECT id, card_style FROM events WHERE slug = ? AND status = 'published'")
    .get(request.params.slug) as { id: string; card_style: string } | undefined;
  if (!event) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Cette invitation n’est pas disponible.' } });
  // The wedding owns the sole official template; a guest cannot override it in an RSVP payload.
  const cardStyle = event.card_style;

  const idempotencyKey = randomUUID();
  const accessTokenHash = hashSecret(parsed.data.accessToken);
  const confirmedAt = nowIso();
  const saveResponse = database.transaction(() => {
    const previous = database.prepare('SELECT id, guest_number FROM rsvps WHERE event_id = ? AND access_token_hash = ?')
      .get(event.id, accessTokenHash) as { id: string; guest_number: string } | undefined;
    if (previous) {
      database.prepare('UPDATE rsvps SET guest_name = ?, attending = ?, party_size = ?, card_style = ?, confirmed_at = ? WHERE id = ?')
        .run(parsed.data.guestName, Number(parsed.data.attending), parsed.data.attending ? Math.max(1, parsed.data.partySize) : 0, cardStyle, confirmedAt, previous.id);
      return { guestNumber: previous.guest_number, created: false };
    }

    const lastNumber = database.prepare(`
      SELECT MAX(CAST(guest_number AS INTEGER)) AS last_number
      FROM rsvps
      WHERE event_id = ? AND guest_number NOT GLOB '*[^0-9]*'
    `).get(event.id) as { last_number: number | null };
    const guestNumber = String((lastNumber.last_number ?? 0) + 1).padStart(3, '0');
    database.prepare(`
      INSERT INTO rsvps (id, event_id, guest_name, attending, party_size, guest_number, idempotency_key, card_style, access_token_hash, confirmed_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      randomUUID(), event.id, parsed.data.guestName, Number(parsed.data.attending),
      parsed.data.attending ? Math.max(1, parsed.data.partySize) : 0,
      guestNumber, idempotencyKey, cardStyle, accessTokenHash, confirmedAt, confirmedAt
    );
    return { guestNumber, created: true };
  }).immediate();

  reply.header('Cache-Control', 'no-store');
  return reply.code(saveResponse.created ? 201 : 200).send({
    confirmed: true,
    guestName: parsed.data.guestName,
    attending: parsed.data.attending,
    partySize: parsed.data.attending ? Math.max(1, parsed.data.partySize) : 0,
    guestNumber: saveResponse.guestNumber,
    cardStyle,
    confirmedAt
  });
});

app.get<{ Params: { slug: string; accessToken: string } }>('/api/v1/public/events/:slug/rsvps/:accessToken', async (request, reply) => {
  if (!z.uuid().safeParse(request.params.accessToken).success) {
    return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Cette réponse est introuvable.' } });
  }
  const event = database.prepare("SELECT e.* FROM events e JOIN rsvps r ON r.event_id = e.id WHERE e.slug = ? AND e.status = 'published' AND r.access_token_hash = ?")
    .get(request.params.slug, hashSecret(request.params.accessToken)) as EventRecord | undefined;
  if (!event) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Cette réponse est introuvable.' } });
  const rsvp = database.prepare('SELECT guest_name AS guestName, attending, party_size AS partySize, guest_number AS guestNumber, card_style AS cardStyle, confirmed_at AS confirmedAt FROM rsvps WHERE event_id = ? AND access_token_hash = ?')
    .get(event.id, hashSecret(request.params.accessToken)) as { guestName: string; attending: number; partySize: number; guestNumber: string; cardStyle: string; confirmedAt: string | null } | undefined;
  if (!rsvp) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Cette réponse est introuvable.' } });
  reply.header('Cache-Control', 'no-store');
  return { event: publicEvent(event), rsvp };
});

app.get<{ Params: { eventId: string } }>('/api/v1/management/events/:eventId/rsvps', async (request, reply) => {
  if (!requireEventSession(request.params.eventId, request, reply)) return;
  const rows = database.prepare(`
    SELECT id, guest_name AS guestName, attending, party_size AS partySize, guest_number AS guestNumber, created_at AS createdAt
    FROM rsvps WHERE event_id = ? ORDER BY created_at DESC
  `).all(request.params.eventId);
  return { responses: rows };
});

const webBuild = resolve(process.cwd(), 'apps/web/dist');
if (existsSync(webBuild)) {
  await app.register(fastifyStatic, { root: webBuild, prefix: '/' });
  app.setNotFoundHandler(async (request, reply) => {
    if (request.method === 'GET' && !request.url.startsWith('/api/')) {
      return reply.type('text/html').send(readFileSync(resolve(webBuild, 'index.html')));
    }
    return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Ressource introuvable.' } });
  });
}

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';
await app.listen({ port, host });

process.on('SIGINT', async () => {
  database.close();
  await app.close();
  process.exit(0);
});
