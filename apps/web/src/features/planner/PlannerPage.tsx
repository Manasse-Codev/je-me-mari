import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError, api } from '../../api';
import { cardStyles, defaultCardStyle, type CardStyleId } from '../guest/cardStyles';
import OfficialInvitationCard, { type InvitationData } from '../guest/OfficialInvitationCard';

type CreateResponse = { eventId: string; managementToken: string };
type UploadResponse = { url: string };

export default function PlannerPage() {
  const navigate = useNavigate();
  const photoRef = useRef<HTMLInputElement>(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [selectedCardStyle, setSelectedCardStyle] = useState<CardStyleId>(defaultCardStyle);
  const [previewData, setPreviewData] = useState<InvitationData>({ eventType: 'Mariage' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function updatePreview(form: HTMLFormElement) {
    const values = new FormData(form);
    const groomName = String(values.get('groomName') || '');
    const brideName = String(values.get('brideName') || '');
    setPreviewData({
      groomName, brideName, coupleNames: [groomName, brideName].filter(Boolean).join(' & '),
      familyNames: String(values.get('familyNames') || ''), eventDate: String(values.get('eventDate') || ''),
      eventTime: String(values.get('eventTime') || ''), ceremonyType: String(values.get('ceremonyType') || ''),
      venueName: String(values.get('venueName') || ''), venueAddress: String(values.get('venueAddress') || ''),
      receptionName: String(values.get('receptionName') || ''), receptionAddress: String(values.get('receptionAddress') || ''),
      receptionDate: String(values.get('receptionDate') || ''), receptionTime: String(values.get('receptionTime') || ''),
      invitationText: String(values.get('invitationText') || ''), welcomeMessage: String(values.get('welcomeMessage') || ''),
      bibleVerse: String(values.get('bibleVerse') || ''), additionalInfo: String(values.get('additionalInfo') || ''), eventType: 'Mariage',
      coverPhotoUrl: photoPreview || null
    });
  }

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) { setPhotoPreview(''); setPreviewData((current) => ({ ...current, coverPhotoUrl: null })); return; }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
      setError('Choisissez une image JPEG, PNG ou WebP de 8 Mo maximum.');
      event.target.value = '';
      return;
    }
    setError('');
    const previewUrl = URL.createObjectURL(file);
    setPhotoPreview(previewUrl);
    setPreviewData((current) => ({ ...current, coverPhotoUrl: previewUrl }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const photo = photoRef.current?.files?.[0];
    try {
      let coverPhotoUrl = '';
      if (photo) {
        const uploaded = await fetch('/api/v1/media', { method: 'POST', headers: { 'Content-Type': photo.type }, body: photo });
        const result = await uploaded.json() as UploadResponse & { error?: { message?: string } };
        if (!uploaded.ok) throw new ApiError(result.error?.message ?? 'La photo n’a pas pu être envoyée.', uploaded.status);
        coverPhotoUrl = result.url;
      }
      const created = await api<CreateResponse>('/api/v1/events', {
        method: 'POST',
        body: JSON.stringify({
          coupleNames: `${form.get('groomName')} & ${form.get('brideName')}`,
          groomName: form.get('groomName'), brideName: form.get('brideName'), familyNames: form.get('familyNames'),
          eventDate: form.get('eventDate'), eventTime: form.get('eventTime'), ceremonyType: form.get('ceremonyType'),
          timeZone: 'Africa/Abidjan', venueName: form.get('venueName'), venueAddress: form.get('venueAddress'),
          receptionName: form.get('receptionName'), receptionAddress: form.get('receptionAddress'),
          receptionDate: form.get('receptionDate'), receptionTime: form.get('receptionTime'),
          invitationText: form.get('invitationText'), coverPhotoUrl, cardFormat: form.get('cardFormat') || 'mobile-story',
          welcomeMessage: form.get('welcomeMessage'), bibleVerse: form.get('bibleVerse'), additionalInfo: form.get('additionalInfo'),
          cardStyle: selectedCardStyle, themePreset: form.get('themePreset')
        })
      });
      navigate(`/acces#${encodeURIComponent(created.managementToken)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Une erreur est survenue. Réessayez.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="planner-page">
      <header className="site-header">
        <a href="/" className="wordmark" aria-label="Je me marie, accueil"><span className="wordmark-mark">J</span>je me marie</a>
        <span className="header-note">Votre histoire, votre invitation</span>
      </header>
      <section className="planner-hero">
        <div className="hero-copy">
          <p className="eyebrow">CONFIGURATION / ÉTAPE 01 SUR 05</p>
          <h1>Les mariés</h1>
          <p className="hero-description">Les noms et les informations qui apparaîtront sur votre faire-part.</p>
        </div>
        <nav className="planner-steps" aria-label="Étapes de préparation"><a className="active" href="#step-couple">01 &nbsp; Les mariés</a><a href="#step-program">02 &nbsp; Le programme</a><a href="#step-photo">03 &nbsp; Photos et message</a><a href="#step-card">04 &nbsp; Format de carte</a><a href="#step-share">05 &nbsp; Partage</a></nav>
        <form className="planner-form" onSubmit={submit} onInput={(event) => updatePreview(event.currentTarget)} onChange={(event) => updatePreview(event.currentTarget)}>
          <div className="form-heading"><div><p className="eyebrow form-step">VOTRE MARIAGE</p><h2>Les informations du faire-part</h2></div><span className="form-spark" aria-hidden="true">✳</span></div>
          <div className="field-row" id="step-couple"><div><label className="field-label" htmlFor="groomName">Nom du marié</label><input id="groomName" name="groomName" placeholder="Prénom et nom" required minLength={2} maxLength={120} /></div><div><label className="field-label" htmlFor="brideName">Nom de la mariée</label><input id="brideName" name="brideName" placeholder="Prénom et nom" required minLength={2} maxLength={120} /></div></div>
          <label className="field-label" htmlFor="familyNames">Familles / parents <span className="optional">facultatif</span></label><input id="familyNames" name="familyNames" placeholder="Noms des familles à inviter" maxLength={240} />
          <div className="field-row" id="step-program">
            <div><label className="field-label" htmlFor="eventDate">Date du mariage</label><input id="eventDate" name="eventDate" type="date" required /></div>
            <div><label className="field-label" htmlFor="eventTime">Heure</label><input id="eventTime" name="eventTime" type="time" defaultValue="15:00" required /></div>
          </div>
          <label className="field-label" htmlFor="ceremonyType">Type de cérémonie</label><select id="ceremonyType" name="ceremonyType" defaultValue=""><option value="">À préciser sur la carte</option><option value="Cérémonie civile">Cérémonie civile</option><option value="Cérémonie religieuse">Cérémonie religieuse</option><option value="Cérémonie traditionnelle">Cérémonie traditionnelle</option></select>
          <label className="field-label" htmlFor="venueName">Lieu de la cérémonie</label>
          <input id="venueName" name="venueName" placeholder="Nom du lieu" required minLength={2} maxLength={160} />
          <label className="field-label" htmlFor="venueAddress">Adresse</label>
          <input id="venueAddress" name="venueAddress" placeholder="Commune, ville" required minLength={2} maxLength={300} />
          <div className="form-section-label">Réception <span className="optional">facultatif</span></div>
          <label className="field-label" htmlFor="receptionName">Lieu de réception</label><input id="receptionName" name="receptionName" placeholder="Nom de la salle ou du domaine" maxLength={160} />
          <label className="field-label" htmlFor="receptionAddress">Adresse de réception</label><input id="receptionAddress" name="receptionAddress" placeholder="Adresse complète" maxLength={300} />
          <div className="field-row"><div><label className="field-label" htmlFor="receptionDate">Date de réception</label><input id="receptionDate" name="receptionDate" type="date" /></div><div><label className="field-label" htmlFor="receptionTime">Heure de réception</label><input id="receptionTime" name="receptionTime" type="time" /></div></div>
          <label className="field-label" id="step-photo" htmlFor="invitationText">Un mot pour vos invités <span className="optional">facultatif</span></label>
          <textarea id="invitationText" name="invitationText" placeholder="Nous serions heureux de célébrer ce jour avec vous…" rows={3} maxLength={1200} />
          <label className="field-label" htmlFor="welcomeMessage">Message de bienvenue <span className="optional">facultatif</span></label><textarea id="welcomeMessage" name="welcomeMessage" rows={2} maxLength={1200} />
          <label className="field-label" htmlFor="bibleVerse">Verset biblique <span className="optional">facultatif</span></label><textarea id="bibleVerse" name="bibleVerse" rows={2} maxLength={400} />
          <label className="field-label" htmlFor="additionalInfo">Informations complémentaires <span className="optional">facultatif</span></label><textarea id="additionalInfo" name="additionalInfo" rows={2} maxLength={800} />
          <label className="field-label" htmlFor="themePreset">Identité visuelle</label>
          <select id="themePreset" name="themePreset" defaultValue="classic"><option value="classic">Blanc & baie</option><option value="botanical">Botanique & sauge</option><option value="navy">Bleu nuit & champagne</option><option value="terracotta">Terracotta & sable</option></select>
          <fieldset className="card-style-field">
            <legend className="field-label">Modèle officiel de l’invitation</legend>
            <p className="field-hint">La même carte sera affichée à tous vos invités.</p>
            <div className="card-style-grid">
              {cardStyles.map((style) => <label key={style.id} className={`card-style-option ${selectedCardStyle === style.id ? 'selected' : ''}`}>
                <input type="radio" name="cardStyle" value={style.id} checked={selectedCardStyle === style.id} onChange={() => setSelectedCardStyle(style.id)} />
                <img src={style.image} alt="" loading="lazy" />
                <span>{style.name}</span>
              </label>)}
            </div>
          </fieldset>
          <div className="field-row photo-format-row">
            <div className="photo-field"><label className="field-label" htmlFor="coverPhoto">Photo des mariés</label><input ref={photoRef} id="coverPhoto" type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} /><span className="field-hint">Requise pour publier · JPEG, PNG ou WebP · 8 Mo max.</span></div>
            <div id="step-card"><label className="field-label" htmlFor="cardFormat">Format de carte</label><select id="cardFormat" name="cardFormat" defaultValue="mobile-story"><option value="mobile-story">Story mobile · 9:16</option><option value="portrait">Carte portrait · 4:5</option><option value="postcard">Carte postale · paysage</option></select></div>
          </div>
          {photoPreview && <div className="photo-preview"><img src={photoPreview} alt="Aperçu de la photo des mariés" /><button type="button" className="remove-photo" onClick={() => { setPhotoPreview(''); if (photoRef.current) photoRef.current.value = ''; }}>Retirer la photo</button></div>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary submit-button" id="step-share" type="submit" disabled={busy}>{busy ? 'Création du brouillon…' : 'Créer mon brouillon'} <span aria-hidden="true">↗</span></button>
          <p className="form-privacy">Sans compte. Votre brouillon reste privé grâce à un lien de gestion personnel.</p>
        </form>
        <aside className="planner-summary">
          <p className="eyebrow">RÉCAPITULATIF DU BROUILLON</p>
          <h2>Aperçu en direct</h2>
          <p>Cette carte utilise le modèle sélectionné et se met à jour avec vos informations.</p>
          <OfficialInvitationCard preview data={{ ...previewData, cardStyle: selectedCardStyle }} />
          <div className="planner-summary-rule" />
          <p><strong>À savoir</strong><br />Vous pourrez partager votre invitation après l’avoir vérifiée et publiée.</p>
          <div className="planner-summary-rule" />
          <p>Aucun compte n’est nécessaire. L’accès privé est transmis après la création du brouillon.</p>
        </aside>
      </section>
      <footer className="planner-footer"><span>JE ME MARIE</span><span>Un espace rien qu’à vous, jusqu’au grand jour.</span><span>© 2026</span></footer>
    </main>
  );
}
