import { Header } from './components/Header';
import { useView, type View } from './state/route';
import { MessageView } from './views/MessageView';
import { MinutesView } from './views/MinutesView';
import { WaterlineView } from './views/WaterlineView';

function Placeholder({ view }: { view: View }) {
  return (
    <main className="page on-paper">
      <div className="page__inner">
        <p className="label">{view}</p>
        <h1 className="page__title">Coming next</h1>
      </div>
    </main>
  );
}

export function App() {
  const view = useView();

  return (
    <>
      <Header view={view} />
      {view === 'waterline' && <WaterlineView />}
      {view === 'message' && <MessageView />}
      {view === 'minutes' && <MinutesView />}
      {view === 'log' && <Placeholder view={view} />}
    </>
  );
}
