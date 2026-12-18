import { useEffect } from 'react';
import { Header } from './components/Header';
import { useView } from './state/route';
import { JoinView } from './views/JoinView';
import { LogView } from './views/LogView';
import { MessageView } from './views/MessageView';
import { MinutesView } from './views/MinutesView';
import { RunView } from './views/RunView';
import { WaterlineView } from './views/WaterlineView';

export function App() {
  const view = useView();

  // Each section starts at its heading rather than where the last one was left.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  // The phone pages stand alone, without the exhibit's navigation.
  if (view === 'join') return <JoinView />;
  if (view === 'run') return <RunView />;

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
