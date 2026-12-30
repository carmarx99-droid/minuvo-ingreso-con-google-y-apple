import type { ReactNode } from 'react';
import { es } from '../i18n/es.ts';
import { useThumb } from './thumb.ts';

export interface Tab<Id extends string> {
  id: Id;
  label: string;
  icon: ReactNode;
  /** Reemplaza el nombre visible mientras algo corre ahí, como el tiempo que falta. */
  live?: ReactNode;
  /** Algo nuevo adentro: un punto, y esto para quien no lo ve. */
  badge?: string;
}
export interface TabBarProps<Id extends string> {
  tabs: readonly Tab<Id>[];
  current: Id;
  onChange: (id: Id) => void;
}

export function TabBar<Id extends string>({ tabs, current, onChange }: TabBarProps<Id>) {
  const bar = useThumb<HTMLDivElement>(`${current} ${tabs.length}`, '[aria-current]');
  return (
    <nav className="tabs" aria-label={es.sections}>
      <div ref={bar} className="tabs-pill bar">
        <i className="thumb" aria-hidden="true" />
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className="tab"
            aria-current={tab.id === current ? 'page' : undefined}
            onClick={() => onChange(tab.id)}
          >
            {tab.icon}
            {tab.live ?? tab.label}
            {tab.badge && <span className="tab-badge"><span className="sr-only">, {tab.badge}</span></span>}
          </button>
        ))}
      </div>
    </nav>
  );
}
