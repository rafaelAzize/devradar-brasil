import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RadarMark } from '@/components/ui/Logo';

/** Evita a tela em branco: mostra uma recuperação amigável se uma página falhar. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erro de renderização', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid min-h-[60vh] place-items-center px-6 text-center" role="alert">
        <div>
          <RadarMark className="mx-auto mb-5 h-12 w-12" />
          <h1 className="text-2xl font-semibold">Perdemos o sinal por um instante</h1>
          <p className="muted mt-2">Algo inesperado aconteceu. Recarregue a página para tentar de novo.</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-volt-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-volt-600"
          >
            Recarregar
          </button>
        </div>
      </div>
    );
  }
}
