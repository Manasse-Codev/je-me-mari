import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { formatFrenchDate, type WeddingEvent } from '../../api';
import { getCardStyle } from './cardStyles';
import { detectPhotoFocus, type PhotoFocus } from './photoCrop';

export type InvitationData = Partial<Pick<WeddingEvent,
  'coupleNames' | 'groomName' | 'brideName' | 'familyNames' | 'eventType' | 'ceremonyType' | 'eventDate' | 'eventTime' | 'coverPhotoUrl' |
  'venueName' | 'venueAddress' | 'receptionName' | 'receptionAddress' | 'receptionDate' | 'receptionTime' |
  'invitationText' | 'welcomeMessage' | 'bibleVerse' | 'additionalInfo' | 'cardStyle'
>>;

type OfficialInvitationCardProps = {
  data: InvitationData;
  preview?: boolean;
  children?: ReactNode;
  className?: string;
  onLayoutStatus?: (valid: boolean) => void;
};

export default function OfficialInvitationCard({ data, preview = false, children, className = '', onLayoutStatus }: OfficialInvitationCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const [layoutIssue, setLayoutIssue] = useState('');
  const [artReady, setArtReady] = useState(false);
  const [photoReady, setPhotoReady] = useState(!data.coverPhotoUrl);
  const [photoFocus, setPhotoFocus] = useState<PhotoFocus>({ x: 0.5, y: 0.38 });
  const style = getCardStyle(data.cardStyle);
  const coupleNames = data.coupleNames || [data.groomName, data.brideName].filter(Boolean).join(' & ');
  const date = data.eventDate ? formatFrenchDate(data.eventDate) : '';
  const variables = {
    '--official-ratio': style.aspectRatio,
    '--official-accent': style.accent,
    '--official-ornamental': style.ornamental,
    '--official-surface': style.surface,
    '--official-text': style.id === 'gold-rim-red-heart' ? '#fff7e8' : '#33272b',
    '--official-top': style.textTop,
    '--official-left': style.textLeft,
    '--official-width': style.textWidth,
    '--official-photo-top': style.photoTop,
    '--official-photo-left': style.photoLeft,
    '--official-photo-size': style.photoSize,
    '--official-align': style.align
  } as CSSProperties;

  useLayoutEffect(() => {
    const card = cardRef.current;
    const copy = copyRef.current;
    if (!card || !copy || !artReady) return;
    const measure = () => {
      const cardRect = card.getBoundingClientRect();
      const copyRect = copy.getBoundingClientRect();
      const availableHeight = cardRect.bottom - copyRect.top - cardRect.height * 0.04;
      let fits = false;
      for (let percent = 100; percent >= 50; percent -= 5) {
        copy.style.setProperty('--official-text-scale', String(percent / 100));
        if (copy.scrollHeight <= availableHeight + 1 && copy.scrollWidth <= copy.clientWidth + 1) {
          fits = true;
          break;
        }
      }
      const missing = [
        !coupleNames.trim() ? 'les noms des mariés' : '',
        !data.eventDate ? 'la date' : '',
        !data.eventTime ? 'l’heure' : '',
        !data.venueName?.trim() ? 'le lieu' : '',
        !data.venueAddress?.trim() ? 'l’adresse' : '',
        !data.coverPhotoUrl ? 'la photo des mariés' : ''
      ].filter(Boolean);
      const issues = [...missing.map((field) => `Renseignez ${field}.`), ...(data.coverPhotoUrl && !photoReady ? ['La photo des mariés ne s’est pas chargée correctement.'] : []), ...(!fits ? ['Le contenu dépasse la zone disponible. Raccourcissez un ou plusieurs textes ou choisissez un modèle avec davantage d’espace.'] : [])];
      setLayoutIssue(issues.join(' '));
      onLayoutStatus?.(issues.length === 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(card);
    return () => observer.disconnect();
  }, [artReady, coupleNames, data, onLayoutStatus, photoReady]);

  useLayoutEffect(() => { setPhotoReady(!data.coverPhotoUrl); setPhotoFocus({ x: 0.5, y: 0.38 }); }, [data.coverPhotoUrl]);

  return (
    <>
    <article ref={cardRef} className={`official-invitation ${preview ? 'preview' : ''} ${className}`} style={variables} aria-label={`Carte officielle ${style.name}`}>
      <img className="official-invitation-art" src={style.image} alt={`Modèle ${style.name}`} onLoad={() => setArtReady(true)} />
      {data.coverPhotoUrl && <img className="official-invitation-couple-photo" style={{ objectPosition: `${photoFocus.x * 100}% ${photoFocus.y * 100}%` }} src={data.coverPhotoUrl} alt={`Les mariés, ${coupleNames}`} onLoad={(event) => { setPhotoReady(true); void detectPhotoFocus(event.currentTarget).then(setPhotoFocus); }} onError={() => setPhotoReady(false)} />}
      <div ref={copyRef} className="official-invitation-copy">
        {data.eventType && <p className="official-invitation-kind">{data.eventType}{data.ceremonyType ? ` · ${data.ceremonyType}` : ''}</p>}
        {data.familyNames && <p className="official-invitation-family">{data.familyNames}</p>}
        <h2>{coupleNames || (preview ? 'Noms des mariés' : '')}</h2>
        {date && <p className="official-invitation-date">{date}{data.eventTime ? ` · ${data.eventTime}` : ''}</p>}
        {data.venueName && <p className="official-invitation-venue">{data.venueName}</p>}
        {data.venueAddress && <p className="official-invitation-address">{data.venueAddress}</p>}
        {data.receptionName && <p className="official-invitation-reception">Réception · {data.receptionName}</p>}
        {(data.receptionDate || data.receptionTime) && <p className="official-invitation-reception">{data.receptionDate ? formatFrenchDate(data.receptionDate) : ''}{data.receptionTime ? ` · ${data.receptionTime}` : ''}</p>}
        {data.receptionAddress && <p className="official-invitation-address">{data.receptionAddress}</p>}
        {data.invitationText && <p className="official-invitation-message">{data.invitationText}</p>}
        {data.welcomeMessage && <p className="official-invitation-message">{data.welcomeMessage}</p>}
        {data.bibleVerse && <p className="official-invitation-verse">{data.bibleVerse}</p>}
        {data.additionalInfo && <p className="official-invitation-extra">{data.additionalInfo}</p>}
      </div>
    </article>
    {children && <div className="official-invitation-actions">{children}</div>}
    {layoutIssue && <p className="official-invitation-warning" role="alert">{layoutIssue}</p>}
    </>
  );
}
