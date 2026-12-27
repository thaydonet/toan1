import { evaluate } from 'mathjs';

export interface DynamicQuizProps {
  index?: number;
  question: string;
  options: string[];
  answer: number;
  explanation?: string;
}

export interface EvaluatedQuizResult {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
  vars: Record<string, number | string>;
}

// Generate random integer between min and max inclusive
function getRandomInt(min: number, max: number, excludeZero: boolean = false): number {
  let val = Math.floor(Math.random() * (max - min + 1)) + min;
  if (excludeZero && val === 0) {
    while (val === 0) {
      val = Math.floor(Math.random() * (max - min + 1)) + min;
    }
  }
  return val;
}

// Extract and generate values for all variables in text
export function generateVariables(fullText: string): Record<string, number | string> {
  const vars: Record<string, number | string> = {};

  // Pattern 1: Set choice e.g. !b(2,4,6)!
  const setRegex = /!([a-zA-Z0-9_]+)\(([^)]+)\)!/g;
  let match: RegExpExecArray | null;
  while ((match = setRegex.exec(fullText)) !== null) {
    const varName = match[1];
    const choicesRaw = match[2];
    if (!varName || !choicesRaw) continue;
    if (vars[varName] === undefined) {
      const choices = choicesRaw.split(',').map((s) => s.trim());
      const picked = choices[Math.floor(Math.random() * choices.length)] ?? '';
      // Convert to number if numeric
      vars[varName] = !isNaN(Number(picked)) ? Number(picked) : picked;
    }
  }

  // Pattern 2: Range / default / exclude 0 e.g. !a!, !a:1:23!, !a#0!, !a:1:23#0!
  const rangeRegex = /!([a-zA-Z0-9_]+)(?::(-?\d+):(-?\d+))?(#0)?!/g;
  while ((match = rangeRegex.exec(fullText)) !== null) {
    const varName = match[1];
    if (!varName) continue;
    if (vars[varName] === undefined) {
      const min = match[2] !== undefined ? parseInt(match[2], 10) : -10;
      const max = match[3] !== undefined ? parseInt(match[3], 10) : 10;
      const excludeZero = match[4] === '#0';
      vars[varName] = getRandomInt(min, max, excludeZero);
    }
  }

  return vars;
}

// Substitute all !varName...! with their assigned values
function substituteVars(text: string, vars: Record<string, number | string>): string {
  let result = text;

  // Replace set patterns !b(2,4,6)!
  result = result.replace(/!([a-zA-Z0-9_]+)\(([^)]+)\)!/g, (_, varName) => {
    return vars[varName] !== undefined ? String(vars[varName]) : _;
  });

  // Replace range patterns !a:1:23#0!, !a#0!, !a!
  result = result.replace(/!([a-zA-Z0-9_]+)(?::(-?\d+):(-?\d+))?(#0)?!/g, (_, varName) => {
    return vars[varName] !== undefined ? String(vars[varName]) : _;
  });

  return result;
}

// Process iff(condition, trueVal, falseVal)
function processIff(text: string, vars: Record<string, number | string>): string {
  // Regex for iff(cond, trueVal, falseVal)
  return text.replace(/iff\(([^,]+),([^,]+),([^)]+)\)/gi, (_, condStr, trueVal, falseVal) => {
    try {
      const subCond = substituteVars(condStr, vars);
      const res = evaluate(subCond);
      return res ? trueVal.trim() : falseVal.trim();
    } catch {
      return trueVal.trim();
    }
  });
}

// Process {tinh: expression}, {tinh_dau: expression}, {tinh_heso: expression}
function processCalculations(text: string, vars: Record<string, number | string>): string {
  let result = text;

  // {tinh_dau: expr} -> formats signed term e.g. "+ 5" or "- 5"
  result = result.replace(/\{tinh_dau:\s*([^}]+)\}/gi, (_, expr) => {
    try {
      const subExpr = substituteVars(expr, vars);
      const val = Number(evaluate(subExpr));
      if (val >= 0) return `+ ${val}`;
      return `- ${Math.abs(val)}`;
    } catch {
      return _;
    }
  });

  // {tinh_heso: expr} -> formats coefficient in polynomial e.g. 1 -> "", -1 -> "-", 0 -> "0", >0 -> "+ n", <0 -> "- n"
  result = result.replace(/\{tinh_heso:\s*([^}]+)\}/gi, (_, expr) => {
    try {
      const subExpr = substituteVars(expr, vars);
      const val = Number(evaluate(subExpr));
      if (val === 1) return '';
      if (val === -1) return '-';
      if (val > 0) return `+ ${val}`;
      if (val < 0) return `- ${Math.abs(val)}`;
      return '0';
    } catch {
      return _;
    }
  });

  // Standard {tinh: expr}
  result = result.replace(/\{tinh:\s*([^}]+)\}/gi, (_, expr) => {
    try {
      const subExpr = substituteVars(expr, vars);
      const val = evaluate(subExpr);
      if (typeof val === 'number') {
        // Format decimals cleanly if needed
        if (Number.isInteger(val)) return val.toString();
        return Number(val.toFixed(4)).toString();
      }
      return String(val);
    } catch {
      return _;
    }
  });

  return result;
}

// Single-pass evaluation of a text template
export function evaluateTemplate(text: string, vars: Record<string, number | string>): string {
  let res = substituteVars(text, vars);
  res = processIff(res, vars);
  res = processCalculations(res, vars);
  return res;
}

// Main function to evaluate a dynamic quiz question with retry for option uniqueness
export function evaluateDynamicQuiz(props: DynamicQuizProps): EvaluatedQuizResult {
  const fullContent = [props.question, ...props.options, props.explanation || ''].join(' ');

  let attempts = 0;
  const maxAttempts = 35;

  while (attempts < maxAttempts) {
    attempts++;
    const vars = generateVariables(fullContent);

    const evalQuestion = evaluateTemplate(props.question, vars);
    const evalOptions = props.options.map(opt => evaluateTemplate(opt, vars));
    const evalExplanation = props.explanation ? evaluateTemplate(props.explanation, vars) : '';

    // Check if options are distinct
    const uniqueOptions = new Set(evalOptions);
    if (uniqueOptions.size === props.options.length) {
      // Find text of correct answer before shuffle
      const correctText = evalOptions[props.answer];

      // Shuffle options
      const indexed = evalOptions.map((opt) => ({ opt, isCorrect: opt === correctText }));
      for (let i = indexed.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const a = indexed[i];
        const b = indexed[j];
        if (a && b) {
          indexed[i] = b;
          indexed[j] = a;
        }
      }

      const shuffledOptions = indexed.map(x => x.opt);
      const newAnswerIdx = indexed.findIndex(x => x.isCorrect);

      return {
        question: evalQuestion,
        options: shuffledOptions,
        answer: newAnswerIdx,
        explanation: evalExplanation,
        vars,
      };
    }
  }

  // Fallback if max attempts exceeded
  const vars = generateVariables(fullContent);
  return {
    question: evaluateTemplate(props.question, vars),
    options: props.options.map(opt => evaluateTemplate(opt, vars)),
    answer: props.answer,
    explanation: props.explanation ? evaluateTemplate(props.explanation, vars) : '',
    vars,
  };
}
