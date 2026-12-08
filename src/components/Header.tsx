import { useAppState } from '../state/appState';
import { hrefFor, VIEWS, type View } from '../state/route';
import './Header.css';

interface HeaderProps {
  view: View;
}

export function Header({ view }: HeaderProps) {
  const synthetic = useAppState((state) => state.block.synthetic);

  return (
    <header className="header">
      <a className="header__brand" href={hrefFor('waterline')} aria-label="Liwa Waterline">
        Liwa<span className="header__brand-rest"> Waterline</span>
      </a>

      <nav className="header__nav" aria-label="Sections">
        {VIEWS.map(({ id, label }) => (
          <a
            key={id}
            className="header__link"
            href={hrefFor(id)}
            aria-current={id === view ? 'page' : undefined}
          >
            {label}
          </a>
        ))}
      </nav>

      <span className="header__tag" title="Values on screen are examples, not field measurements">
        {synthetic ? 'Synthetic inputs' : 'Pilot block record'}
      </span>
    </header>
  );
}
