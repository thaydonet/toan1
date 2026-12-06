import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  onReset: () => void;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ExperienceErrorBoundary extends Component<Props, State> {
  override state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Đã xảy ra lỗi khi khởi chạy trải nghiệm.',
    };
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error UI is surfaced directly to the user without leaking stack traces.
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="exp-state-box exp-state-box--error" role="alert">
          <h2 style={{ marginBottom: '0.5rem', fontSize: '1.15rem' }}>
            Không thể hiển thị trải nghiệm
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>{this.state.message}</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              this.props.onReset();
            }}
          >
            Thử tải lại
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
