import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMsg = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed === 'object' && 'error' in parsed) {
        displayMsg = parsed.error || displayMsg;
      }
    } catch {
      // Not JSON, keep plain error message
    }
    return { hasError: true, errorMessage: displayMsg };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Vaanix ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0E0B16] text-[#F4F1FA] flex items-center justify-center p-6">
          <div className="w-full max-w-sm bg-[#1E1A2B] border border-[#EC4899]/40 rounded-3xl p-6 space-y-4 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-[#EC4899]/15 border border-[#EC4899]/30 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6 text-[#EC4899]" />
            </div>
            <h2 className="text-lg font-black text-[#F4F1FA]">Connection Interrupted</h2>
            <p className="text-xs text-[#9A94AE] leading-relaxed break-words">
              {this.state.errorMessage}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] font-bold text-xs text-[#F4F1FA] flex items-center justify-center space-x-2 shadow-lg shadow-[#8B5CF6]/30"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload Vaanix</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
