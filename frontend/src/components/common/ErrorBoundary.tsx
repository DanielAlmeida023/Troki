import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: undefined });
    window.location.reload();
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, error: undefined });
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center select-none bg-slate-50">
          <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mb-4 shadow-sm">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Algo no cargó correctamente</h2>
          <p className="text-xs text-gray-600 max-w-xs mb-6">
            Ocurrió una inconsistencia temporal de datos. Puedes reiniciar la vista para continuar.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
            <button
              type="button"
              onClick={this.handleReset}
              className="flex-1 min-h-[44px] rounded-xl bg-[#0047FF] hover:bg-[#0038CC] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition active:scale-95"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reintentar</span>
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="flex-1 min-h-[44px] rounded-xl bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition active:scale-95"
            >
              <Home className="w-4 h-4" />
              <span>Inicio</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
