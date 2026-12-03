import React from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an unhandled error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#09090B',
            color: '#F4F4F5',
            padding: '2rem',
            fontFamily: 'DM Sans, system-ui, sans-serif',
          }}
        >
          <div
            style={{
              maxWidth: '520px',
              width: '100%',
              background: '#161619',
              border: '1px solid rgba(220, 38, 38, 0.36)',
              borderRadius: '12px',
              padding: '2rem',
              textAlign: 'center',
              boxShadow: '0 24px 56px rgba(0, 0, 0, 0.65)',
            }}
          >
            <ShieldAlert size={48} color="#F87171" style={{ margin: '0 auto 1rem' }} />
            <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.25rem', color: '#FAFAFA' }}>
              Dashboard UI Encountered an Error
            </h2>
            <p style={{ color: '#A1A1AA', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              The application recovered from an unexpected rendering exception. Reload the dashboard to restore active telemetry.
            </p>
            {this.state.error?.message && (
              <pre
                style={{
                  background: 'rgba(220, 38, 38, 0.12)',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  color: '#FCA5A5',
                  fontSize: '0.75rem',
                  textAlign: 'left',
                  overflowX: 'auto',
                  marginBottom: '1.5rem',
                  border: '1px solid rgba(220, 38, 38, 0.32)',
                }}
              >
                {this.state.error.message}
              </pre>
            )}
            <button
              onClick={this.handleReset}
              className="btn btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.65rem 1.35rem',
                background: '#F4F4F5',
                color: '#09090B',
                border: 'none',
                borderRadius: '7px',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              <RefreshCw size={15} />
              <span>Reload Dashboard</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
