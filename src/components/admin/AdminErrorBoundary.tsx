import React from 'react';
import { AlertTriangle, LogOut, RotateCcw } from 'lucide-react';

interface AdminErrorBoundaryProps {
  children: React.ReactNode;
  onLogout?: () => void;
  fallbackTitle?: string;
}

interface AdminErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class AdminErrorBoundary extends React.Component<
  AdminErrorBoundaryProps,
  AdminErrorBoundaryState
> {
  state: AdminErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: unknown): AdminErrorBoundaryState {
    return {
      hasError: true,
      message:
        error instanceof Error && error.message
          ? error.message
          : 'Unexpected error aaya hai.',
    };
  }

  componentDidCatch(error: unknown) {
    console.error('[AdminErrorBoundary]', error);
  }

  handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] bg-[var(--bg)] text-[var(--text)] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--danger-soft)] text-[var(--danger-text)] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[var(--text)]">
                {this.props.fallbackTitle ?? 'Admin load nahi hua — dobara koshish karein'}
              </h2>
              <p className="text-xs text-[var(--muted)] mt-1.5 break-words">{this.state.message}</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={this.handleRetry}
                className="inline-flex items-center gap-1.5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-xs px-5 py-2.5 rounded-full cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Dobara Koshish Karein</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-1.5 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--soft)] font-bold text-xs px-4 py-2.5 rounded-full cursor-pointer"
              >
                Page Reload
              </button>
              {this.props.onLogout && (
                <button
                  type="button"
                  onClick={this.props.onLogout}
                  className="inline-flex items-center gap-1.5 bg-[var(--danger-soft)] border border-[var(--danger-border)] text-[var(--danger-text)] font-bold text-xs px-4 py-2.5 rounded-full cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
