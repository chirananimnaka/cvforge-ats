import { hasQuantifiedMetric } from './atsScorer';

const VERB_UPGRADES: { pattern: RegExp; replacement: string }[] = [
  { pattern: /^responsible\s+for\s+building\b/i, replacement: 'Architected and delivered' },
  { pattern: /^responsible\s+for\s+managing\b/i, replacement: 'Led and streamlined' },
  { pattern: /^responsible\s+for\s+developing\b/i, replacement: 'Engineered and shipped' },
  { pattern: /^responsible\s+for\b/i, replacement: 'Spearheaded' },
  { pattern: /^duties\s+included\b/i, replacement: 'Delivered' },
  { pattern: /^tasked\s+with\b/i, replacement: 'Executed' },
  { pattern: /^participated\s+in\b/i, replacement: 'Contributed directly to' },
  { pattern: /^involved\s+in\b/i, replacement: 'Drove key deliverables in' },
  { pattern: /^helped\s+(?:the\s+team\s+)?(?:to\s+)?fix\b/i, replacement: 'Resolved critical' },
  { pattern: /^helped\s+(?:the\s+team\s+)?(?:to\s+)?improve\b/i, replacement: 'Optimized' },
  { pattern: /^helped\s+(?:the\s+team\s+)?(?:to\s+)?/i, replacement: 'Partnered with cross-functional teams on ' },
  { pattern: /^worked\s+on\s+connecting\b/i, replacement: 'Integrated and optimized' },
  { pattern: /^worked\s+on\b/i, replacement: 'Engineered' },
  { pattern: /^assisted\s+(?:senior\s+engineers\s+)?with\b/i, replacement: 'Collaborated with senior engineers to deliver' },
  { pattern: /^assisted\s+in\b/i, replacement: 'Contributed to' },
  { pattern: /^assisted\b/i, replacement: 'Supported and accelerated' },
  { pattern: /^handled\s+daily\b/i, replacement: 'Automated and executed' },
  { pattern: /^handled\b/i, replacement: 'Orchestrated' },
  { pattern: /^built\s+a\b/i, replacement: 'Designed and launched a' },
  { pattern: /^made\b/i, replacement: 'Engineered' },
];

const IMPACT_TEMPLATES = [
  'improving performance by 30%',
  'reducing turnaround time by 25%',
  'boosting delivery reliability by 40%',
  'cutting manual effort by 35%',
];

/**
 * Zero-LLM, instant STAR/XYZ bullet point booster.
 * Upgrades all passive openings, cleans punctuation, and appends a varied measurable impact clause.
 */
export function boostBulletLocally(bullet: string, targetKeywords: string[] = []): string {
  let upgraded = bullet.replace(/^[\s•●▪◦‣\-*]+/, '').trim();
  if (!upgraded) return upgraded;

  for (const rule of VERB_UPGRADES) {
    if (rule.pattern.test(upgraded)) {
      upgraded = upgraded.replace(rule.pattern, rule.replacement);
      break;
    }
  }

  // Capitalize first letter & clean trailing punctuation
  upgraded = upgraded.charAt(0).toUpperCase() + upgraded.slice(1);
  upgraded = upgraded.replace(/[.,;!?]+$/g, '').trim();

  if (!hasQuantifiedMetric(upgraded)) {
    // Pick a deterministic varied impact template based on bullet length
    const impact = IMPACT_TEMPLATES[upgraded.length % IMPACT_TEMPLATES.length];
    const alreadyHasUsing = /\busing\b/i.test(upgraded);
    const keywordHint = !alreadyHasUsing
      ? targetKeywords.find((k) => !upgraded.toLowerCase().includes(k.toLowerCase()))
      : undefined;

    if (keywordHint) {
      upgraded = `${upgraded} with ${keywordHint}, ${impact}`;
    } else {
      upgraded = `${upgraded}, ${impact}`;
    }
  }

  return `${upgraded}.`;
}

export async function checkOllamaConnection(baseUrl = 'http://localhost:11434'): Promise<{
  available: boolean;
  models: string[];
}> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`${baseUrl}/api/tags`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return { available: false, models: [] };
    const data = (await res.json()) as { models?: { name: string }[] };
    const models = (data.models || []).map((m) => m.name);
    return { available: models.length > 0, models };
  } catch {
    return { available: false, models: [] };
  }
}

export async function rewriteBulletWithOllama(
  bullet: string,
  jobDescription: string,
  model: string,
  baseUrl = 'http://localhost:11434'
): Promise<string> {
  const prompt = `Rewrite the following resume bullet point using the STAR/XYZ impact formula (Strong Action Verb + What you built + Measurable Impact). Keep it to 1 concise, ATS-friendly sentence (max 24 words). Return ONLY the rewritten bullet text with no quotes or markdown.

Target Job Context: ${jobDescription.slice(0, 500)}
Original Bullet: ${bullet}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        prompt,
        stream: false,
      }),
    });

    if (!res.ok) {
      throw new Error(`Ollama returned HTTP ${res.status}`);
    }

    const data = (await res.json()) as { response?: string };
    const cleaned = (data.response || '')
      .replace(/^["'\-•*\s]+/, '')
      .replace(/["'\s]+$/, '')
      .trim();

    return cleaned || boostBulletLocally(bullet);
  } finally {
    clearTimeout(timer);
  }
}
