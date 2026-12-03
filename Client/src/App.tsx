import GameTable from './components/GameTable';
import EffectsPreviewPage from './components/EffectsPreviewPage';
import HuCandidatesPage from './components/HuCandidatesPage';
import './App.css';

export default function App() {
  if (window.location.pathname === '/effects-preview' && new URLSearchParams(window.location.search).get('candidates') === 'ordinary-hu') return <HuCandidatesPage />;
  if (window.location.pathname === '/effects-preview') return <EffectsPreviewPage />;
  return <GameTable />;
}
