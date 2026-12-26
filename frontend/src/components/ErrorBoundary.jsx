import { Component } from 'react';
import { AlertTriangle } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Something went wrong.',
    };
  }

  componentDidCatch(error) {
    console.error('[UI ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#060d1f] p-6 text-white">
          <div className="w-full max-w-md rounded-2xl border border-red-500/30 bg-[#0c1836] p-8 text-center shadow-xl">
            <AlertTriangle className="mx-auto mb-4 h-10 w-10 text-red-400" />
            <h1 className="text-xl font-bold">Unexpected Error</h1>
            <p className="mt-2 text-sm text-slate-300">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-lg bg-[#2589ff] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#56a6ff]"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
