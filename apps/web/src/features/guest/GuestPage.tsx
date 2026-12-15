import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, formatFrenchDate, type WeddingEvent } from '../../api';
import GuestCard from './GuestCard';
import couplePortrait from '../../assets/figma/couple.png';
import OfficialInvitationCard from './OfficialInvitationCard';
import GuestInvitationDownloads from './GuestInvitationDownloads';

type EventResponse = { event: WeddingEvent };
type GuestRsvp = { guestName: string; attending: boolean | number; partySize: number; guestNumber: string; cardStyle: string; confirmedAt: string | null };
type RsvpResponse = GuestRsvp & { confirmed: boolean };
type SavedRsvpResponse = { event: WeddingEvent; rsvp: GuestRsvp };

function rsvpStorageKey(slug: string) { return `jememarie:rsvp:${slug}`; }
function readRsvpToken(slug: string) {
  const fragmentToken = window.location.hash.match(/^#invitation=([\da-f-]{36})$/i)?.[1];
  if (fragmentToken) return fragmentToken;
  try { return window.localStorage.getItem(rsvpStorageKey(slug)); } catch { return null; }
}

export default function GuestPage() {
  const { slug = '' } = useParams();
  const { pathname } = useLocation();
  const isRsvpPage = pathname.endsWith('/repondre');
  const [event, setEvent] = useState<WeddingEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(false);
  const [showEnvelope, setShowEnvelope] = useState(true);
  const [attendance, setAttendance] = useState<'yes' | 'no'>('yes');
  const [guestName, setGuestName] = useState('');
  const [partySize, setPartySize] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [savedRsvp, setSavedRsvp] = useState<GuestRsvp | null>(null);
  const [accessToken, setAccessToken] = useState('');
  const [editingRsvp, setEditingRsvp] = useState(false);

  useEffect(() => {
    let active = true;
    void api<EventResponse>(`/api/v1/public/events/${encodeURIComponent(slug)}`)
      .then(async ({ event: wedding }) => {
        if (!active) return;
        setEvent(wedding);
        const token = isRsvpPage ? readRsvpToken(slug) : null;
        if (token) {
          try {
            const saved = await api<SavedRsvpResponse>(`/api/v1/public/events/${encodeURIComponent(slug)}/rsvps/${encodeURIComponent(token)}`);
            if (!active) return;
            setEvent(saved.event);
            setSavedRsvp(saved.rsvp);
            setAccessToken(token);
            setGuestName(saved.rsvp.guestName);
            setAttendance(saved.rsvp.attending ? 'yes' : 'no');
            setPartySize(saved.rsvp.partySize || 1);
          } catch {
            try { window.localStorage.removeItem(rsvpStorageKey(slug)); } catch { /* Storage may be disabled. */ }
          }
        }
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (isRsvpPage) setShowEnvelope(false);
        else if (reduce) setShowEnvelope(false);
        else {
          setOpening(true);
          window.setTimeout(() => setShowEnvelope(false), 3600);
        }
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Cette invitation n’est pas disponible.'))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, isRsvpPage]);

  async function sendRsvp(eventForm: FormEvent<HTMLFormElement>) {
    eventForm.preventDefault();
    if (!event) return;
    setError('');
    setSubmitting(true);
    const token = accessToken || readRsvpToken(slug) || crypto.randomUUID();
    try {
      const result = await api<RsvpResponse>(`/api/v1/public/events/${encodeURIComponent(slug)}/rsvps`, {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({ guestName, attending: attendance === 'yes', partySize: attendance === 'yes' ? partySize : 0, accessToken: token })
      });
      const { confirmed: _confirmed, ...rsvp } = result;
      setSavedRsvp(rsvp);
      setAccessToken(token);
      setEditingRsvp(false);
      try { window.localStorage.setItem(rsvpStorageKey(slug), token); } catch { /* This visit can still show the saved response. */ }
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#invitation=${token}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Votre réponse n’a pas pu être envoyée. Réessayez.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <main className="guest-loading"><p>Préparation de votre invitation…</p></main>;
  if (!event) return <main className="status-page"><Link to="/" className="wordmark"><span className="wordmark-mark">J</span>je me marie</Link><div className="status-card"><p>{error || 'Cette invitation n’est pas disponible.'}</p></div></main>;

  const theme = event.guestTheme;
  return (
    <main className="guest-page" style={{ '--guest-background': theme.background, '--guest-surface': theme.surface, '--guest-text': theme.text, '--guest-muted': theme.mutedText, '--guest-accent': theme.accent, '--guest-ornamental': theme.ornamental } as CSSProperties}>
      {!isRsvpPage && showEnvelope && <div className={`envelope-stage ${opening ? 'play-opening' : ''}`} aria-label="Ouverture de l’invitation">
        <div className="envelope-scene"><div className="envelope-back" /><div className="invitation-insert"><span>{event.coupleNames}</span><small>{formatFrenchDate(event.eventDate)}</small></div><div className="envelope-pocket" /><div className="envelope-flap"><span className="envelope-monogram">{event.coupleNames.split(/[&+]/).map((part) => part.trim()[0]).slice(0, 2).join('')}</span></div><div className="wax-seal">{event.coupleNames.split(/[&+]/).map((part) => part.trim()[0]).slice(0, 2).join('')}</div></div>
        <p>Une belle nouvelle vous attend</p><button type="button" className="skip-opening" onClick={() => setShowEnvelope(false)}>Passer l’animation</button>
      </div>}

      {isRsvpPage
        ? <header className="rsvp-header"><Link className="guest-brand" to={`/i/${slug}`}>{event.coupleNames.split(/[&+]/).map((part) => part.trim()[0]).slice(0, 2).join(' & ')}<small>{formatFrenchDate(event.eventDate).toUpperCase()}</small></Link><Link className="return-invitation" to={`/i/${slug}`}>← &nbsp; Retour à l’invitation</Link></header>
        : <header className="guest-header"><Link className="guest-brand" to="/">{event.coupleNames.split(/[&+]/).map((part) => part.trim()[0]).slice(0, 2).join(' & ')}</Link><span>{formatFrenchDate(event.eventDate).toUpperCase()}</span></header>}
      {!isRsvpPage && <section className="invitation-hero" id="invitation">
        <div className="official-invitation-presentation">
          {event.coverPhotoUrl && <div className="official-card-cover"><img src={event.coverPhotoUrl} alt={`Photo des mariés ${event.coupleNames}`} /></div>}
          <OfficialInvitationCard data={event} />
          <GuestInvitationDownloads event={event} />
          <div className="official-invitation-cta">
            <p>Merci de répondre à l’invitation afin que les mariés puissent préparer votre accueil.</p>
            <Link className="button button-primary rsvp-jump" to={`/i/${slug}/repondre`}>Répondre à l’invitation</Link>
          </div>
        </div>
        <section className="event-program" aria-labelledby="program-title">
          <span className="eyebrow">LE JOUR DU MARIAGE</span><h2 id="program-title">Un jour à célébrer</h2>
          <div className="event-program-cards">
            <article className="event-program-card"><span className="eyebrow">01 / LE LIEU</span><h3>{event.venueName}</h3><p>{event.venueAddress}</p><p>{formatFrenchDate(event.eventDate)} · {event.eventTime}</p><a className="button button-secondary" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.venueName} ${event.venueAddress}`)}`} target="_blank" rel="noreferrer">Voir l’itinéraire ↗</a></article>
            <article className="event-program-card"><span className="eyebrow">02 / LE PROGRAMME</span><h3>Au fil de la journée</h3><p>Nous avons hâte de partager ce moment avec vous.</p></article>
          </div>
        </section>
      </section>}

      {isRsvpPage
        ? <div className="rsvp-page-shell">
          <div className="rsvp-page-intro"><p className="eyebrow">RÉPONSE À L’INVITATION</p><h1>Serez-vous des nôtres ?</h1><p>Merci de nous répondre. Aucun compte n’est nécessaire.</p></div>
          <OfficialInvitationCard className="rsvp-official-invitation" data={event} />
          <GuestInvitationDownloads event={event} />
          <div className="rsvp-page-grid">
          <section className="rsvp-section" id="rsvp">
        {savedRsvp && !editingRsvp ? (savedRsvp.attending ? <GuestCard event={event} guestName={savedRsvp.guestName} guestNumber={savedRsvp.guestNumber} onEdit={() => setEditingRsvp(true)} /> : <div className="rsvp-confirmation"><span className="confirmation-mark">✓</span><p className="eyebrow">VOTRE RÉPONSE A BIEN ÉTÉ ENREGISTRÉE</p><h2>Merci de nous avoir répondu.</h2><p>Votre réponse a bien été transmise aux mariés.</p><button className="button button-secondary" type="button" onClick={() => setEditingRsvp(true)}>Modifier ma réponse</button><Link className="button button-secondary" to={`/i/${slug}`}>Revoir l’invitation</Link></div>) : <>
          <p className="eyebrow"><span className="eyebrow-line" /> VOTRE RÉPONSE</p>
          <h2>Votre réponse</h2>
          <p className="rsvp-intro">Les champs sont obligatoires, sauf indication contraire.</p>
          <form className="rsvp-form" onSubmit={sendRsvp}>
            <label className="field-label" htmlFor="guestName">Votre nom</label>
            <input id="guestName" value={guestName} onChange={(eventInput) => setGuestName(eventInput.target.value)} placeholder="Prénom et nom" required minLength={2} maxLength={120} />
            <fieldset className="attendance-field"><legend className="field-label">Serez-vous présent·e ?</legend><div className="attendance-options"><label className={attendance === 'yes' ? 'attendance-choice selected' : 'attendance-choice'}><input type="radio" name="attendance" value="yes" checked={attendance === 'yes'} onChange={() => setAttendance('yes')} /><span className="radio-dot" />Oui, avec grand plaisir</label><label className={attendance === 'no' ? 'attendance-choice selected' : 'attendance-choice'}><input type="radio" name="attendance" value="no" checked={attendance === 'no'} onChange={() => setAttendance('no')} /><span className="radio-dot" />Non, à regret</label></div></fieldset>
            {attendance === 'yes' && <>
              <div className="party-size"><label className="field-label" htmlFor="partySize">Nombre de personnes, vous compris·e</label><select id="partySize" value={partySize} onChange={(eventInput) => setPartySize(Number(eventInput.target.value))}>{[1, 2, 3, 4, 5, 6].map((size) => <option value={size} key={size}>{size}</option>)}</select></div>
            </>}
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-primary" type="submit" disabled={submitting}>{submitting ? 'Envoi…' : attendance === 'yes' ? 'Confirmer ma présence' : 'Envoyer ma réponse'} <span aria-hidden="true">↗</span></button>
            {savedRsvp && <button className="button button-secondary rsvp-cancel-edit" type="button" onClick={() => { setEditingRsvp(false); setAttendance(savedRsvp.attending ? 'yes' : 'no'); setGuestName(savedRsvp.guestName); setPartySize(savedRsvp.partySize || 1); }}>Annuler la modification</button>}
          </form>
        </>}
          </section>
          <aside className="rsvp-event-card"><img src={event.coverPhotoUrl || couplePortrait} alt=""/><p className="eyebrow">LE MARIAGE</p><h2>{event.coupleNames}</h2><strong>{formatFrenchDate(event.eventDate)}</strong><p>{event.eventTime} · {event.timeZone}</p><p>{event.venueName}</p><p>{event.venueAddress}</p><div className="rsvp-note"><span className="eyebrow">À SAVOIR</span><p>Votre réponse sera transmise directement aux mariés.</p></div></aside>
          </div>
        </div>
        : <section className="rsvp-invitation-cta"><p className="eyebrow">VOTRE RÉPONSE</p><h2>Nous espérons vous voir.</h2><p>Merci de répondre pour que nous puissions préparer votre accueil.</p><Link className="button button-primary" to={`/i/${slug}/repondre`}>Répondre à l’invitation</Link></section>}
      <footer className="guest-footer"><span>{event.coupleNames}</span><span>UN FAIRE-PART JE ME MARIE.</span></footer>
    </main>
  );
}
