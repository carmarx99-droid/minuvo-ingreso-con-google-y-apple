import { Component, type ReactNode } from 'react';
import { es } from '../i18n/es.ts';
import { Button } from '../ui/Button.tsx';

/** Sin almacenamiento la app no puede cumplir lo que promete: mejor decirlo que perder datos. */
export function Failure() {
  return (
    <main className="page">
      <section className="focus">
        <h1>{es.error.title}</h1>
        <p>{es.error.body}</p>
        <Button kind="primary" wide onPress={() => location.reload()}>{es.error.retry}</Button>
      </section>
    </main>
  );
}

export class FailureBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? <Failure /> : this.props.children;
  }
}
