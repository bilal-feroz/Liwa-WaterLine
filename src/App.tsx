import { Header } from './components/Header';
import { useView, type View } from './state/route';
import { WaterlineView } from './views/WaterlineView';

function Placeholder({ view }: { view: View }) {
  return (
    <main style={{ padding: 'var(--space-6)' }}>
      <p className="label">{view}</p>
      <h1>Coming next</h1>
    </main>
  );
}

export function App() {
  const view = useView();

  return (
    <>
      <Header view={view} />
      {view === 'waterline' ? <WaterlineView /> : <Placeholder view={view} />}
    </>
  );
}
