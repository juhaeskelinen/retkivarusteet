import { Component, type ReactNode } from 'react';
import { unexpectedMessage } from './api.ts';

interface Props {
  children: ReactNode;
}

interface State {
  failure: { reason: unknown } | null;
}

/** Shows a failure of the interface itself in plain markup, which works whatever it was that failed. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failure: null };

  static getDerivedStateFromError(reason: unknown): State {
    return { failure: { reason } };
  }

  render() {
    if (!this.state.failure) return this.props.children;
    return (
      <p role="alert" style={{ margin: '1rem 1.5rem', font: '15px/1.4 system-ui, sans-serif' }}>
        {unexpectedMessage(this.state.failure.reason)}
      </p>
    );
  }
}
