import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';

type ExchangeResponse = { eventId: string };

export default function AccessPage() {
  const navigate = useNavigate();
  const started = useRef(false);
  const [message, setMessage] = useState('Ouverture de votre espace privé…');

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const token = decodeURIComponent(window.location.hash.slice(1));
    window.history.replaceState(null, '', '/acces');
    if (!token) {
      setMessage('Le lien de gestion est incomplet. Reprenez le lien reçu lors de la création du brouillon.');
      return;
    }
    void api<ExchangeResponse>('/api/v1/access/exchange', { method: 'POST', body: JSON.stringify({ token }) })
      .then(({ eventId }) => navigate(`/gestion/${eventId}`, { replace: true }))
      .catch((cause: unknown) => setMessage(cause instanceof Error ? cause.message : 'Ce lien de gestion est invalide ou expiré.'));
  }, [navigate]);

  return <main className="status-page"><a href="/" className="wordmark"><span className="wordmark-mark">J</span>je me marie</a><div className="status-card"><span className="status-icon">✳</span><p>{message}</p>{message !== 'Ouverture de votre espace privé…' && <a className="text-link" href="/">Retour à la planification</a>}</div></main>;
}
