import React from 'react';
import { ReconnectErrorState } from '@/components/common/ReconnectErrorState';

interface ProfileErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string;
}

interface ProfileErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ProfileErrorBoundary extends React.Component<
  ProfileErrorBoundaryProps,
  ProfileErrorBoundaryState
> {
  constructor(props: ProfileErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ProfileErrorBoundaryState {
    return {
      hasError: true,
      message:
        error instanceof Error
          ? error.message
          : 'Không thể hiển thị nội dung mục này. Vui lòng thử lại.',
    };
  }

  componentDidUpdate(prevProps: ProfileErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, message: '' });
    }
  }

  private handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <ReconnectErrorState
          title="Đã xảy ra sự cố hiển thị"
          message={this.state.message}
          onRetry={this.handleRetry}
          autoRetry={false}
        />
      );
    }

    return this.props.children;
  }
}
