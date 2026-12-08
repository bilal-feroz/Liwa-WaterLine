import { Header } from './components/Header';
import { useView } from './state/route';
import { LogView } from './views/LogView';
import { MessageView } from './views/MessageView';
import { MinutesView } from './views/MinutesView';
import { WaterlineView } from './views/WaterlineView';

export function App() {
  const view = useView();

  return (
    <>
      <Header view={view} />
      {view === 'waterline' && <WaterlineView />}
      {view === 'message' && <MessageView />}
      {view === 'minutes' && <MinutesView />}
      {view === 'log' && <LogView />}
    </>
  );
}
