export type ApiFailure = { error?: { code?: string; message?: string } };

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        ...(init?.body != null ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers
      },
      credentials: 'same-origin'
    });
  } catch {
    throw new ApiError('Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.', 0);
  }

  const payload = await response.json().catch(() => ({})) as T & ApiFailure;
  if (!response.ok) {
    throw new ApiError(payload.error?.message ?? 'Une erreur est survenue. Réessayez.', response.status);
  }
  return payload;
}

export type GuestTheme = {
  background: string;
  surface: string;
  text: string;
  mutedText: string;
  accent: string;
  ornamental: string;
};

export type WeddingEvent = {
  id?: string;
  slug?: string;
  status: 'draft' | 'published' | 'closed';
  eventType: string;
  coupleNames: string;
  groomName: string;
  brideName: string;
  familyNames: string;
  ceremonyType: string;
  eventDate: string;
  eventTime: string;
  timeZone: string;
  venueName: string;
  venueAddress: string;
  receptionName: string;
  receptionAddress: string;
  receptionDate: string;
  receptionTime: string;
  invitationText: string;
  welcomeMessage: string;
  bibleVerse: string;
  additionalInfo: string;
  coverPhotoUrl: string | null;
  cardFormat: 'mobile-story' | 'portrait' | 'postcard';
  cardStyle: string;
  guestTheme: GuestTheme;
  publishedAt?: string | null;
};

export function formatFrenchDate(date: string): string {
  if (!date) return '';
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
}
