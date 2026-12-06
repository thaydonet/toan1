import { decodeFromWordPressShortcode } from './textHelpers';

export type ToolQuestionType = 'mcq' | 'msq' | 'sa' | 'tl';

export interface ToolQuestion {
  type: ToolQuestionType;
  question: string;
  option_a?: string;
  option_b?: string;
  option_c?: string;
  option_d?: string;
  correct_option?: string;
  explanation?: string;
  difficulty_level?: string;
  is_dynamic?: boolean;
}

export interface ToolQuizJson {
  title: string;
  questions: ToolQuestion[];
}

export function cleanText(text = ''): string {
  if (!text || typeof text !== 'string') {
    return '';
  }

  let s = text;
  const htmlTags: string[] = [];
  const htmlTagRegex =
    /<\/?(?:img|table|thead|tbody|tfoot|tr|th|td|caption|colgroup|col|br|hr|p|span|div|b|i|u|strong|em|sub|sup|figure|figcaption|svg)\b[^>]*?>/gi;

  s = s.replace(htmlTagRegex, (match) => {
    let sanitizedTag = match.replace(/\\?"/g, "'");
    sanitizedTag = sanitizedTag.replace(/\r\n|\r|\n/g, ' ');
    const placeholder = `___WP_TAG_${htmlTags.length}___`;
    htmlTags.push(sanitizedTag);
    return placeholder;
  });

  s = s.replace(/\\\\(?=[a-zA-Z;,.!%_{}()[\]\s\\])/g, '\\');
  s = s.replace(/\\(?=[a-zA-Z;,.!%_{}()[\]\s\\])/g, '\\\\');

  s = s
    .replace(/≤/g, '&le;')
    .replace(/≥/g, '&ge;')
    .replace(/≠/g, '&ne;')
    .replace(/±/g, '&plusmn;')
    .replace(/×/g, '&times;')
    .replace(/÷/g, '&divide;')
    .replace(/°/g, '&deg;')
    .replace(/π/g, '&pi;')
    .replace(/∞/g, '&infin;')
    .replace(/√/g, '&radic;')
    .replace(/≈/g, '&asymp;')
    .replace(/∈/g, '&isin;')
    .replace(/∉/g, '&notin;')
    .replace(/⊂/g, '&sub;')
    .replace(/⊆/g, '&sube;')
    .replace(/∅/g, '&empty;')
    .replace(/→/g, '&rarr;')
    .replace(/⇒/g, '&rArr;')
    .replace(/⇔/g, '&hArr;')
    .replace(/…/g, '&hellip;')
    .replace(/·/g, '&middot;')
    .replace(/•/g, '&bull;');

  s = s.replace(
    /&(?!(amp|lt|gt|quot|le|ge|ne|plusmn|times|divide|deg|pi|infin|radic|asymp|isin|notin|sub|sube|empty|rarr|rArr|hArr|hellip|middot|bull|#\d+|#x[0-9a-fA-F]+);)/g,
    '&amp;',
  );

  s = s
    .replace(/\[/g, '&#91;')
    .replace(/\]/g, '&#93;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\\?"/g, '&quot;')
    .replace(/%/g, '&#37;')
    .replace(/₫/g, 'dong');

  s = s.replace(/\r\n|\r|\n/g, ' ').replace(/\s+/g, ' ');

  htmlTags.forEach((tag, idx) => {
    s = s.replace(`___WP_TAG_${idx}___`, tag);
  });

  return s.trim();
}

export function generateQuizShortcode(data: ToolQuizJson): string {
  let sc = '[quiz_set time="15"]\n';
  const esc = (v?: string) => cleanText(v ?? '');

  const groups: Record<ToolQuestionType, ToolQuestion[]> = {
    mcq: [],
    msq: [],
    sa: [],
    tl: [],
  };

  for (const q of data.questions) {
    const bucket = groups[q.type];
    if (bucket) bucket.push(q);
  }

  if (groups.mcq.length > 0) {
    sc += '[q_group title="Phần I: Câu hỏi trắc nghiệm (MCQ):" single_choice_tron="y,y"]\n';
    for (const q of groups.mcq) {
      sc += `    [quiz_question question="${esc(q.question)}" option_a="${esc(q.option_a)}" option_b="${esc(q.option_b)}" option_c="${esc(q.option_c)}" option_d="${esc(q.option_d)}" correct="${esc(q.correct_option)}" explanation="${esc(q.explanation)}"]\n`;
    }
    sc += '[/q_group]\n';
  }
  if (groups.msq.length > 0) {
    sc += '[q_group title="Phần II: Câu hỏi Đúng/Sai (MSQ):" true_false_tron="y,n"]\n';
    for (const q of groups.msq) {
      sc += `    [quiz_question_T_F question="${esc(q.question)}" option_a="${esc(q.option_a)}" option_b="${esc(q.option_b)}" option_c="${esc(q.option_c)}" option_d="${esc(q.option_d)}" correct="${esc(q.correct_option)}" explanation="${esc(q.explanation)}"]\n`;
    }
    sc += '[/q_group]\n';
  }
  if (groups.sa.length > 0) {
    sc += '[q_group title="Phần III: Trả lời ngắn (SA):" short_answer_tron="y"]\n';
    for (const q of groups.sa) {
      sc += `    [quiz_question_TLN question="${esc(q.question)}" correct="${esc(q.correct_option)}" explanation="${esc(q.explanation)}"]\n`;
    }
    sc += '[/q_group]\n';
  }
  if (groups.tl.length > 0) {
    sc += '[q_group title="Câu hỏi Tự luận (TL):" short_answer_tron="y"]\n';
    for (const q of groups.tl) {
      sc += `    [quiz_question_TL question="${esc(q.question)}" explanation="${esc(q.explanation)}"]\n`;
    }
    sc += '[/q_group]\n';
  }

  sc += '[/quiz_set]';
  return sc;
}

export function parseQuizShortcode(shortcode: string): ToolQuizJson {
  if (!shortcode.trim()) throw new Error('Vui lòng nhập Shortcode.');

  const questions: ToolQuestion[] = [];
  const shortcodeRegex =
    /\[(quiz_question|quiz_question_T_F|quiz_question_TLN|quiz_question_TL)\s+([^\]]+)\]/g;
  let match: RegExpExecArray | null;

  while ((match = shortcodeRegex.exec(shortcode)) !== null) {
    const tag = match[1];
    const attributesStr = match[2] ?? '';
    const attrs: Record<string, string> = {};
    const attrRegex = /(\w+)="([^"]*)"/g;
    let attrMatch: RegExpExecArray | null;

    while ((attrMatch = attrRegex.exec(attributesStr)) !== null) {
      const key = attrMatch[1];
      if (key) {
        attrs[key] = decodeFromWordPressShortcode(attrMatch[2] ?? '');
      }
    }

    const qObj: ToolQuestion = {
      type: 'mcq',
      question: attrs.question ?? '',
      explanation: attrs.explanation ?? '',
      difficulty_level: 'medium',
      is_dynamic: false,
    };

    if (tag === 'quiz_question') {
      qObj.type = 'mcq';
      qObj.option_a = attrs.option_a;
      qObj.option_b = attrs.option_b;
      qObj.option_c = attrs.option_c;
      qObj.option_d = attrs.option_d;
      qObj.correct_option = attrs.correct;
    } else if (tag === 'quiz_question_T_F') {
      qObj.type = 'msq';
      qObj.option_a = attrs.option_a;
      qObj.option_b = attrs.option_b;
      qObj.option_c = attrs.option_c;
      qObj.option_d = attrs.option_d;
      qObj.correct_option = attrs.correct;
    } else if (tag === 'quiz_question_TLN') {
      qObj.type = 'sa';
      qObj.correct_option = attrs.correct;
    } else if (tag === 'quiz_question_TL') {
      qObj.type = 'tl';
    }

    questions.push(qObj);
  }

  return { title: 'Imported from Shortcode', questions };
}
