declare const math: any;
declare const nerdamer: any;

interface Window {
  renderMathInElement?: (el: HTMLElement, opts?: unknown) => void;
  katex?: any;
  copyText?: (btn: HTMLElement) => void;
}
