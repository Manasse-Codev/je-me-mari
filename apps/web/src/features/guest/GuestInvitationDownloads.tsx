import { useState } from 'react';
import type { WeddingEvent } from '../../api';
import { createOfficialCardFile } from './renderOfficialCard';

export default function GuestInvitationDownloads({ event }: { event: WeddingEvent }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function download(format: 'png' | 'pdf') {
    setBusy(true);
    setError('');
    try {
      const file = await createOfficialCardFile(event, format);
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invitation-${event.slug || 'mariage'}.${format}`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'La carte ne peut pas être téléchargée pour le moment.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="guest-invitation-downloads" aria-label="Télécharger la carte d’invitation">
    <p>Télécharger la carte officielle</p>
    <div>
      <button type="button" className="button button-secondary" onClick={() => void download('png')} disabled={busy}>{busy ? 'Préparation…' : 'Télécharger en PNG'}</button>
      <button type="button" className="button button-secondary" onClick={() => void download('pdf')} disabled={busy}>{busy ? 'Préparation…' : 'Télécharger en PDF'}</button>
    </div>
    {error && <p className="guest-download-error" role="alert">{error}</p>}
  </div>;
}
