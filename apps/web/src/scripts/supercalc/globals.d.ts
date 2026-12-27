interface MathJsNode {
  type?: string;
  op?: string;
  name?: string;
  value?: unknown;
  content?: MathJsNode;
  isSymbolNode?: boolean;
  isFunctionNode?: boolean;
  isOperatorNode?: boolean;
  isConstantNode?: boolean;
  isParenthesisNode?: boolean;
  fn?: { name: string } | string;
  args?: MathJsNode[];
  filter: (cb: (node: MathJsNode) => boolean) => MathJsNode[];
  compile: () => { evaluate: (scope?: Record<string, unknown>) => unknown };
  evaluate: (scope?: Record<string, unknown>) => unknown;
  toString: () => string;
  toTex: (opts?: { parenthesis?: string }) => string;
}

interface MathJsRationalizeDetailed {
  expression: MathJsNode;
  variables: string[];
  coefficients: number[];
  numerator?: MathJsNode;
  denominator?: MathJsNode;
}

interface MathJsInstance {
  [key: string]: unknown;
  parse: (expr: string) => MathJsNode;
  evaluate: (expr: string, scope?: Record<string, unknown>) => number;
  simplify: (expr: string | MathJsNode, rules?: string[]) => MathJsNode;
  derivative: (expr: string | MathJsNode, variable: string) => MathJsNode;
  rationalize: {
    (expr: string | MathJsNode): MathJsNode;
    (
      expr: string | MathJsNode,
      scope: Record<string, unknown>,
      detailed: true,
    ): MathJsRationalizeDetailed;
  };
  lusolve: (A: number[][], B: number[][]) => number[][];
  format: (val: unknown, opts?: { precision?: number }) => string;
  dot: (a: number[], b: number[]) => number;
  norm: (a: number[]) => number;
  cross: (a: number[], b: number[]) => number[] | { toArray: () => number[] };
  distance: (a: number[], b: number[]) => number;
}

interface NerdamerResult {
  toString: () => string;
  toTeX: () => string;
}

declare const math: MathJsInstance;
declare const nerdamer: (expr: string) => NerdamerResult;

interface Window {
  renderMathInElement?: (el: HTMLElement, opts?: unknown) => void;
  katex?: Record<string, unknown>;
  copyText?: (btn: HTMLElement) => void;
}
