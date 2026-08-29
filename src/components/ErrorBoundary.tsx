import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
  name?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error(`[ErrorBoundary: ${this.props.name || "Default"}] Caught an unhandled error:`, error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl text-left space-y-4 max-w-xl mx-auto my-8 shadow-2xl">
          <div className="flex items-center gap-2.5 text-amber-500">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <h4 className="font-extrabold text-sm font-display tracking-wide">Something went wrong in the travel planner</h4>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed font-sans">
            An unexpected error occurred inside this section of the workspace. This is usually due to temporary API network delays or malformed data payload layouts.
          </p>
          {this.state.error && (
            <pre className="text-[10px] font-mono bg-slate-950 text-amber-200/80 p-3.5 rounded-xl overflow-x-auto leading-normal border border-slate-900/50">
              {this.state.error.message}
            </pre>
          )}
          <div className="flex gap-3 pt-1">
            <button
              onClick={this.handleReset}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer transition flex items-center gap-1.5 active:scale-98 shadow-md"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Component</span>
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl cursor-pointer transition border border-slate-700/50 active:scale-98"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
