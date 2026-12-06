import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { failed: boolean };

/**
 * یک خطای رندر نباید کل سایت را سفید کند. صفحهٔ بازیابی ساده نشان می‌دهد و
 * امکان بارگذاری دوباره می‌دهد؛ مقدار ذخیره‌شده در مرورگر دست‌نخورده می‌ماند.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // برای عیب‌یابی روی کنسول؛ هیچ دادهٔ شخصی این‌جا ثبت نمی‌شود.
    console.error("Unhandled UI error", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="container page-pad error-boundary" role="alert">
        <h1>مشکلی پیش آمد</h1>
        <p>نمایش این صفحه با خطا مواجه شد. اطلاعات حساب و رزروهای شما در امان است.</p>
        <div className="error-actions">
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            بارگذاری دوباره
          </button>
          <a className="btn btn-outline" href="/">
            بازگشت به خانه
          </a>
        </div>
      </div>
    );
  }
}
