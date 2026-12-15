import type { WeddingEvent } from '../../api';
import OfficialInvitationCard from './OfficialInvitationCard';
import GuestInvitationDownloads from './GuestInvitationDownloads';

type GuestCardProps = {
  event: WeddingEvent;
  guestName: string;
  guestNumber: string;
  onEdit: () => void;
};

export default function GuestCard({ event, guestName, guestNumber, onEdit }: GuestCardProps) {
  const firstName = guestName.trim().split(/\s+/)[0];
  return (
    <section className="guest-confirmation-card" aria-labelledby="guest-card-title" aria-live="polite">
      <p className="eyebrow">PRÉSENCE CONFIRMÉE</p>
      <h2 id="guest-card-title">Merci {firstName}, votre présence est confirmée.</h2>
      <p className="guest-card-intro">Voici la carte officielle du mariage, identique pour tous les invités.</p>
      <p className="guest-confirmation-number">Votre référence RSVP : <strong>{guestNumber}</strong></p>
      <OfficialInvitationCard data={event} />
      <GuestInvitationDownloads event={event} />
      <div className="guest-confirmation-actions">
        <button type="button" className="button button-secondary" onClick={onEdit}>Modifier ma réponse</button>
        <a className="button button-primary" href={`/i/${encodeURIComponent(event.slug ?? '')}`}>Retour à l’invitation</a>
      </div>
    </section>
  );
}
