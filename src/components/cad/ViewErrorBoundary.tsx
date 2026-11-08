import { Component, type ReactNode } from "react";

type Props = {
  /** What the field shows, for the message, e.g. "Schnitt A-A". */
  label: string;
  /** A new value (e.g. the next model state) tries to draw again. */
  resetKey: unknown;
  children: ReactNode;
};
type State = { error: string | null; key: unknown };

/**
 * Keeps an error while drawing one view (section, plan, 3D, layout) inside that view: it shows
 * the reason, the program and the model stay (docs/GROSSE_MODELLE.md, S2). The next model state
 * or a new view tries again.
 */
export class ViewErrorBoundary extends Component<Props, State> {
  override state: State = { error: null, key: this.props.resetKey };

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { error: error instanceof Error ? error.message : String(error) };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey !== state.key ? { key: props.resetKey, error: null } : null;
  }

  override render() {
    if (this.state.error === null) return this.props.children;
    return (
      <div className="absolute inset-0 flex items-center justify-center p-6">
        <p role="alert" className="max-w-md rounded bg-popover p-3 text-sm text-destructive">
          {this.props.label} konnte nicht gezeichnet werden ({this.state.error}). Das Modell ist
          unverändert; Speichern und Rückgängig gehen weiter.
        </p>
      </div>
    );
  }
}
