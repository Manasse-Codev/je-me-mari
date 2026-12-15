import { Route, Routes } from 'react-router-dom';
import PlannerPage from './features/planner/PlannerPage';
import AccessPage from './features/access/AccessPage';
import ManagementPage from './features/planner/ManagementPage';
import GuestPage from './features/guest/GuestPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<PlannerPage />} />
      <Route path="/acces" element={<AccessPage />} />
      <Route path="/gestion/:eventId" element={<ManagementPage />} />
      <Route path="/i/:slug" element={<GuestPage />} />
      <Route path="/i/:slug/repondre" element={<GuestPage />} />
      <Route path="*" element={<main className="page-shell"><p>Cette page n’existe pas.</p><a className="text-link" href="/">Retour à la planification</a></main>} />
    </Routes>
  );
}
