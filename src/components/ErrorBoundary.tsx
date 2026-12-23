import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : '未知執行錯誤',
    };
  }

  componentDidCatch(error: unknown): void {
    // Keep console output for debugging without crashing the page
    console.error('[電學工坊] 執行時期錯誤:', error);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  handleResetAndReload = (): void => {
    try {
      window.localStorage.removeItem('voltcraft_zh_progress_v1');
    } catch {
      // Ignore restricted storage environments
    }
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] flex items-center justify-center bg-[#F4F6F8] p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 text-red-700">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="text-base font-bold text-slate-900">
                實驗室發生暫時性錯誤
              </h1>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              畫面渲染過程出現異常，別擔心，你的學習進度已儲存在本機。請點選下方按鈕重新載入頁面。
            </p>
            {this.state.errorMessage && (
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs font-mono-tech text-slate-500 break-all">
                {this.state.errorMessage}
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                onClick={this.handleReload}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                重新載入
              </button>
              <button
                onClick={this.handleResetAndReload}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                重設進度並重載
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
