import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, type WeddingEvent } from '../../api';
import couplePortrait from '../../assets/figma/couple.png';
import { cardStyles, type CardStyleId } from '../guest/cardStyles';
import OfficialInvitationCard from '../guest/OfficialInvitationCard';
import { createOfficialCardFile } from '../guest/renderOfficialCard';

type EventResponse = { event: WeddingEvent };
type PublishResponse = { slug: string; status: 'published' };
type Rsvp = { id: string; guestName: string; attending: number | boolean; partySize: number; guestNumber: string; createdAt: string };
type RsvpsResponse = { responses: Rsvp[] };
type EventDraft = Omit<WeddingEvent, 'status' | 'id' | 'slug' | 'publishedAt' | 'guestTheme' | 'eventType' | 'timeZone'>;

function toDraft(event: WeddingEvent): EventDraft {
  const parts = event.coupleNames.split(/[&+]/).map((part) => part.trim());
  return {
    coupleNames: event.coupleNames, groomName: event.groomName || parts[0] || '', brideName: event.brideName || parts[1] || '',
    familyNames: event.familyNames, ceremonyType: event.ceremonyType, eventDate: event.eventDate, eventTime: event.eventTime,
    venueName: event.venueName, venueAddress: event.venueAddress, receptionName: event.receptionName,
    receptionAddress: event.receptionAddress, receptionDate: event.receptionDate, receptionTime: event.receptionTime,
    invitationText: event.invitationText, welcomeMessage: event.welcomeMessage, bibleVerse: event.bibleVerse,
    additionalInfo: event.additionalInfo, coverPhotoUrl: event.coverPhotoUrl, cardFormat: event.cardFormat, cardStyle: event.cardStyle
  };
}

export default function ManagementPage() {
  const { eventId = '' } = useParams();
  const [event, setEvent] = useState<WeddingEvent | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [responses, setResponses] = useState<Rsvp[]>([]);
  const [responsesError, setResponsesError] = useState('');
  const [responsesLoading, setResponsesLoading] = useState(false);
  const [guestSearch, setGuestSearch] = useState('');
  const [attendanceFilter, setAttendanceFilter] = useState('all');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<EventDraft | null>(null);
  const [cardBusy, setCardBusy] = useState(false);
  const [cardLayoutValid, setCardLayoutValid] = useState(false);

  const loadEvent = useCallback(async () => {
    try {
      const wedding = (await api<EventResponse>(`/api/v1/management/events/${eventId}`)).event;
      setEvent(wedding);
      setDraft(toDraft(wedding));
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Impossible d’ouvrir le brouillon.'); }
  }, [eventId]);

  useEffect(() => { void loadEvent(); }, [loadEvent]);

  const loadResponses = useCallback(async () => {
    setResponsesLoading(true);
    setResponsesError('');
    try {
      const result = await api<RsvpsResponse>(`/api/v1/management/events/${eventId}/rsvps`);
      setResponses(result.responses);
    } catch (cause) {
      setResponsesError(cause instanceof Error ? cause.message : 'Impossible de charger les réponses.');
    } finally {
      setResponsesLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    if (event) void loadResponses();
  }, [event?.id, loadResponses]);

  async function publish() {
    if (!cardLayoutValid) {
      setError('Corrigez les informations signalées sous l’aperçu avant de publier.');
      return;
    }
    setBusy(true); setError('');
    try { await api<PublishResponse>(`/api/v1/management/events/${eventId}/publish`, { method: 'POST', body: JSON.stringify({ layoutValid: cardLayoutValid }) }); await loadEvent(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'La publication a échoué.'); }
    finally { setBusy(false); }
  }

  async function saveInvitation() {
    if (!draft) return;
    setBusy(true); setError('');
    try {
      const updated = await api<EventResponse>(`/api/v1/management/events/${eventId}`, {
        method: 'PATCH',
        body: JSON.stringify({ ...draft, coupleNames: `${draft.groomName} & ${draft.brideName}`, coverPhotoUrl: draft.coverPhotoUrl || undefined, timeZone: event?.timeZone })
      });
      setEvent(updated.event);
      setDraft(toDraft(updated.event));
      setEditing(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'La carte n’a pas pu être enregistrée.');
    } finally { setBusy(false); }
  }

  async function chooseEditedPhoto(input: ChangeEvent<HTMLInputElement>) {
    const photo = input.currentTarget.files?.[0];
    if (!photo || !draft) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.type) || photo.size > 8 * 1024 * 1024) {
      setError('Choisissez une photo JPEG, PNG ou WebP de 8 Mo maximum.');
      input.currentTarget.value = '';
      return;
    }
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/v1/media', { method: 'POST', headers: { 'Content-Type': photo.type }, body: photo });
      const result = await response.json() as { url?: string; error?: { message?: string } };
      if (!response.ok || !result.url) throw new Error(result.error?.message ?? 'La photo n’a pas pu être envoyée.');
      setDraft((current) => current ? { ...current, coverPhotoUrl: result.url ?? null } : current);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'La photo n’a pas pu être envoyée.');
    } finally { setBusy(false); }
  }

  async function downloadOfficialCard(format: 'png' | 'pdf') {
    if (!event) return;
    setCardBusy(true); setError('');
    try {
      const blob = await createOfficialCardFile(event, format);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `invitation-${event.slug || event.id}.${format}`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Le fichier de la carte n’a pas pu être créé.');
    } finally { setCardBusy(false); }
  }

  function shareOfficialLink() {
    if (!event?.slug) return;
    const link = `${window.location.origin}/i/${event.slug}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(`Découvrez notre invitation de mariage : ${link}`)}`, '_blank', 'noopener,noreferrer');
  }

  async function copyInviteLink() {
    if (!event?.slug) return;
    await navigator.clipboard.writeText(`${window.location.origin}/i/${event.slug}`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  async function logout() {
    await api('/api/v1/access/logout', { method: 'POST' }).catch(() => undefined);
    window.location.assign('/');
  }

  function exportResponses() {
    const quote = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
    const rows = [
      ['Nom', 'Réponse', 'Groupe', 'Numéro invité', 'Date de réponse'],
      ...responses.map((rsvp) => [rsvp.guestName, Boolean(rsvp.attending) ? 'Oui' : 'Non', Boolean(rsvp.attending) ? rsvp.partySize : '', rsvp.guestNumber, new Date(rsvp.createdAt).toLocaleString('fr-FR')])
    ];
    const csv = `\uFEFF${rows.map((row) => row.map(quote).join(';')).join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `reponses-mariage-${eventId}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const filteredResponses = responses.filter((rsvp) => {
    const matchesSearch = rsvp.guestName.toLocaleLowerCase('fr').includes(guestSearch.trim().toLocaleLowerCase('fr'));
    const matchesAttendance = attendanceFilter === 'all' || (attendanceFilter === 'yes' ? Boolean(rsvp.attending) : !Boolean(rsvp.attending));
    return matchesSearch && matchesAttendance;
  });
  const confirmedGuests = responses.reduce((total, rsvp) => total + (Boolean(rsvp.attending) ? rsvp.partySize : 0), 0);

  if (error && !event) return <main className="status-page"><a href="/" className="wordmark"><span className="wordmark-mark">J</span>je me marie</a><div className="status-card"><p className="form-error">{error}</p><Link to="/" className="text-link">Retour à la planification</Link></div></main>;
  if (!event) return <main className="status-page"><div className="status-card"><p>Chargement de votre brouillon…</p></div></main>;

  return (
    <main className="management-page">
      <header className="site-header"><Link to="/" className="wordmark"><span className="wordmark-mark">J</span>je me marie</Link><button type="button" className="quiet-button" onClick={logout}>Quitter mon espace</button></header>
      <nav className="private-navigation" aria-label="Espace privé"><a href="#configuration">Configuration</a><a href="#identite">Identité</a><a href="#carte">Carte</a><a href="#publication">Publication</a><a href="#reponses">Réponses</a></nav>
      <section className="management-layout">
        <div className="management-intro"><p className="eyebrow">ESPACE PRIVÉ · CONFIGURATION</p><h1>Votre mariage</h1><p>Configurez votre invitation, partagez-la et suivez les réponses de vos invités.</p><div className={`event-status ${event.status}`}><span className="status-dot" />{event.status === 'published' ? 'Publié' : 'Brouillon'}</div></div>
        <article className="event-summary" id="configuration">
          <div className="summary-topline"><span>VOTRE MARIAGE</span><span className="summary-monogram">{event.coupleNames.split(/[&+]/).map((name) => name.trim()[0]).slice(0, 2).join('')}</span></div>
          <h2 id="identite">{event.coupleNames}</h2>
          <p className="summary-date">{new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${event.eventDate}T12:00:00Z`))} · {event.eventTime}</p>
          <p className="summary-venue">{event.venueName}<br /><span>{event.venueAddress}</span></p><div className="summary-divider" />
          <div className="official-card-cover"><img src={event.coverPhotoUrl || couplePortrait} alt={`Photo de ${event.coupleNames}`} /></div>
          <div id="carte"><OfficialInvitationCard data={event} onLayoutStatus={setCardLayoutValid}>
            <button className="button button-primary" type="button" onClick={() => void downloadOfficialCard('png')} disabled={cardBusy}>{cardBusy ? 'Création…' : 'Télécharger PNG'}</button>
            <button className="button button-secondary" type="button" onClick={() => void downloadOfficialCard('pdf')} disabled={cardBusy}>Télécharger PDF</button>
            <button className="button button-secondary" type="button" onClick={shareOfficialLink}>Partager sur WhatsApp</button>
          </OfficialInvitationCard></div>
          <button className="button button-secondary edit-official-card-toggle" type="button" onClick={() => { setEditing((value) => !value); setError(''); }}>{editing ? 'Fermer la modification' : 'Modifier le modèle et les informations'}</button>
          {editing && draft && <form className="edit-invitation-form" onSubmit={(formEvent) => { formEvent.preventDefault(); void saveInvitation(); }}>
            <OfficialInvitationCard preview data={{ ...event, ...draft, coupleNames: `${draft.groomName} & ${draft.brideName}` }} />
            <label className="field-label" htmlFor="editCouplePhoto">Photo des mariés</label><input id="editCouplePhoto" type="file" accept="image/jpeg,image/png,image/webp" onChange={(input) => void chooseEditedPhoto(input)} /><span className="field-hint">Une photo est requise pour publier la carte · JPEG, PNG ou WebP · 8 Mo maximum.</span>
            <div className="field-row"><div><label className="field-label" htmlFor="editGroom">Nom du marié</label><input id="editGroom" value={draft.groomName} onChange={(e) => setDraft({ ...draft, groomName: e.target.value, coupleNames: `${e.target.value} & ${draft.brideName}` })} required maxLength={120} /></div><div><label className="field-label" htmlFor="editBride">Nom de la mariée</label><input id="editBride" value={draft.brideName} onChange={(e) => setDraft({ ...draft, brideName: e.target.value, coupleNames: `${draft.groomName} & ${e.target.value}` })} required maxLength={120} /></div></div>
            <label className="field-label" htmlFor="editFamily">Familles / parents</label><input id="editFamily" value={draft.familyNames} onChange={(e) => setDraft({ ...draft, familyNames: e.target.value })} maxLength={240} />
            <div className="field-row"><div><label className="field-label" htmlFor="editDate">Date du mariage</label><input id="editDate" type="date" value={draft.eventDate} onChange={(e) => setDraft({ ...draft, eventDate: e.target.value })} required /></div><div><label className="field-label" htmlFor="editTime">Heure</label><input id="editTime" type="time" value={draft.eventTime} onChange={(e) => setDraft({ ...draft, eventTime: e.target.value })} required /></div></div>
            <label className="field-label" htmlFor="editCeremony">Type de cérémonie</label><input id="editCeremony" value={draft.ceremonyType} onChange={(e) => setDraft({ ...draft, ceremonyType: e.target.value })} maxLength={100} />
            <label className="field-label" htmlFor="editVenue">Lieu de la cérémonie</label><input id="editVenue" value={draft.venueName} onChange={(e) => setDraft({ ...draft, venueName: e.target.value })} required maxLength={160} />
            <label className="field-label" htmlFor="editAddress">Adresse</label><input id="editAddress" value={draft.venueAddress} onChange={(e) => setDraft({ ...draft, venueAddress: e.target.value })} required maxLength={300} />
            <div className="field-row"><div><label className="field-label" htmlFor="editReception">Lieu de réception</label><input id="editReception" value={draft.receptionName} onChange={(e) => setDraft({ ...draft, receptionName: e.target.value })} maxLength={160} /></div><div><label className="field-label" htmlFor="editReceptionAddress">Adresse réception</label><input id="editReceptionAddress" value={draft.receptionAddress} onChange={(e) => setDraft({ ...draft, receptionAddress: e.target.value })} maxLength={300} /></div></div>
            <div className="field-row"><div><label className="field-label" htmlFor="editReceptionDate">Date réception</label><input id="editReceptionDate" type="date" value={draft.receptionDate} onChange={(e) => setDraft({ ...draft, receptionDate: e.target.value })} /></div><div><label className="field-label" htmlFor="editReceptionTime">Heure réception</label><input id="editReceptionTime" type="time" value={draft.receptionTime} onChange={(e) => setDraft({ ...draft, receptionTime: e.target.value })} /></div></div>
            <label className="field-label" htmlFor="editInviteMessage">Texte d’invitation</label><textarea id="editInviteMessage" value={draft.invitationText} onChange={(e) => setDraft({ ...draft, invitationText: e.target.value })} maxLength={1200} />
            <label className="field-label" htmlFor="editWelcome">Message de bienvenue</label><textarea id="editWelcome" value={draft.welcomeMessage} onChange={(e) => setDraft({ ...draft, welcomeMessage: e.target.value })} maxLength={1200} />
            <label className="field-label" htmlFor="editVerse">Verset biblique</label><textarea id="editVerse" value={draft.bibleVerse} onChange={(e) => setDraft({ ...draft, bibleVerse: e.target.value })} maxLength={400} />
            <label className="field-label" htmlFor="editAdditional">Informations complémentaires</label><textarea id="editAdditional" value={draft.additionalInfo} onChange={(e) => setDraft({ ...draft, additionalInfo: e.target.value })} maxLength={800} />
            <fieldset className="card-style-field"><legend className="field-label">Modèle officiel</legend><div className="card-style-grid">{cardStyles.map((style) => <label key={style.id} className={`card-style-option ${draft.cardStyle === style.id ? 'selected' : ''}`}><input type="radio" name="editCardStyle" checked={draft.cardStyle === style.id} onChange={() => setDraft({ ...draft, cardStyle: style.id as CardStyleId })} /><img src={style.image} alt="" /><span>{style.name}</span></label>)}</div></fieldset>
            <div className="form-actions"><button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer les modifications'}</button><button className="button button-secondary" type="button" onClick={() => { setDraft(toDraft(event)); setEditing(false); }}>Annuler</button></div>
          </form>}
          {event.status === 'published' ? <><p className="published-note" id="publication">Votre invitation est prête à être partagée avec vos invités.</p><div className="share-link-row"><span>{window.location.origin}/i/{event.slug}</span><button className="button button-primary" onClick={copyInviteLink}>{copied ? 'Copié !' : 'Copier le lien'}</button></div><Link className="text-link" to={`/i/${event.slug}`} target="_blank">Prévisualiser l’invitation ↗</Link></> : <><p className="draft-note" id="publication">Votre lien invité sera créé lorsque vous publierez votre mariage.</p>{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-primary submit-button" onClick={publish} disabled={busy || !cardLayoutValid}>{busy ? 'Publication…' : 'Publier mon invitation'} <span aria-hidden="true">↗</span></button>{!cardLayoutValid && <p className="field-hint">La publication s’activera quand l’aperçu sera chargé et que les informations tiendront sur la carte.</p>}</>}
        </article>
        <section className="rsvp-dashboard" id="reponses" aria-labelledby="rsvp-dashboard-title">
          <div className="rsvp-dashboard-heading"><div><p className="eyebrow">SUIVI / INVITÉS</p><h2 id="rsvp-dashboard-title">Tableau des réponses</h2><p>{event.coupleNames} · {new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${event.eventDate}T12:00:00Z`))} · {event.venueName}</p></div><button type="button" className="quiet-button" onClick={() => void loadResponses()} disabled={responsesLoading}>{responsesLoading ? 'Actualisation…' : 'Actualiser'}</button></div>
          <div className="rsvp-stats">
            <div><strong>{responses.filter((rsvp) => Boolean(rsvp.attending)).length}</strong><span>réponses positives</span></div>
            <div><strong>{responses.filter((rsvp) => !Boolean(rsvp.attending)).length}</strong><span>réponses négatives</span></div>
            <div><strong>{responses.length}</strong><span>réponses reçues</span></div>
            <div><strong>{confirmedGuests}</strong><span>présences confirmées</span></div>
          </div>
          {responsesError && <p className="form-error" role="alert">{responsesError}</p>}
          {!responsesLoading && !responsesError && responses.length === 0 && <p className="rsvp-empty">Aucune réponse pour le moment. Les réponses des invités apparaîtront ici.</p>}
          {responses.length > 0 && <>
            <div className="rsvp-filters"><label>Rechercher un invité<input value={guestSearch} onChange={(eventInput) => setGuestSearch(eventInput.target.value)} placeholder="Nom ou prénom" /></label><label>Filtrer par réponse<select value={attendanceFilter} onChange={(eventInput) => setAttendanceFilter(eventInput.target.value)}><option value="all">Toutes les réponses</option><option value="yes">Oui</option><option value="no">Non</option></select></label></div>
            <div className="rsvp-table-wrap"><table className="rsvp-table"><thead><tr><th>Nom</th><th>Réponse</th><th>Groupe</th><th>Date de réponse</th><th>Numéro invité</th></tr></thead><tbody>{filteredResponses.map((rsvp) => <tr key={rsvp.id}><td>{rsvp.guestName}</td><td><span className={`rsvp-status ${Boolean(rsvp.attending) ? 'yes' : 'no'}`}>{Boolean(rsvp.attending) ? 'Oui' : 'Non'}</span></td><td>{Boolean(rsvp.attending) ? rsvp.partySize : '—'}</td><td>{new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(rsvp.createdAt))}</td><td>{rsvp.guestNumber}</td></tr>)}</tbody></table>{filteredResponses.length === 0 && <p className="rsvp-empty">Aucun invité ne correspond à ces filtres.</p>}</div>
            <div className="management-actions"><button type="button" className="button button-primary" onClick={exportResponses}>Exporter en CSV</button><button type="button" className="button button-secondary" onClick={() => void copyInviteLink()}>Copier le lien d’invitation</button><Link className="button button-secondary" to={`/i/${event.slug || ''}`} target="_blank">Voir l’invitation</Link></div>
          </>}
        </section>
      </section>
    </main>
  );
}
