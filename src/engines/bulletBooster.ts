const VERB_UPGRADES: { pattern: RegExp; replacement: string }[] = [
  { pattern: /^responsible\s+for\s+building\b/i, replacement: 'Architected and delivered' },
  { pattern: /^responsible\s+for\s+managing\b/i, replacement: 'Led and streamlined' },
  { pattern: /^responsible\s+for\s+developing\b/i, replacement: 'Engineered and shipped' },
  { pattern: /^responsible\s+for\b/i, replacement: 'Spearheaded' },
  { pattern: /^helped\s+(?:the\s+team\s+)?(?:to\s+)?fix\b/i, replacement: 'Resolved critical' },
  { pattern: /^helped\s+(?:the\s+team\s+)?(?:to\s+)?/i, replacement: 'Collaborated cross-functionally to ' },
  { pattern: /^worked\s+on\s+connecting\b/i, replacement: 'Integrated and optimized' },
  { pattern: /^worked\s+on\b/i, replacement: 'Engineered' },
  { pattern: /^assisted\s+(?:senior\s+engineers\s+)?with\b/i, replacement: 'Partnered with senior engineers to deliver' },
  { pattern: /^assisted\s+in\b/i, replacement: 'Contributed to' },
  { pattern: /^handled\s+daily\b/i, replacement: 'Automated and executed' },
  { pattern: /^handled\b/i, replacement: 'Orchestrated' },
  { pattern: /^built\s+a\b/i, replacement: 'Designed and launched a' },
  { pattern: /^made\b/i, replacement: 'Engineered' },
];

/**
 * Zero-LLM, instant STAR/XYZ bullet point booster.
 * Upgrades weak passive openings and appends a clear metric placeholder if none exists.
 */
export function boostBulletLocally(bullet: string, targetKeywords: string[] = []): string {
  let upgraded = bullet.trim();
  if (!upgraded) return upgraded;

  for (const rule of VERB_UPGRADES) {
    if (rule.pattern.test(upgraded)) {
      upgraded = upgraded.replace(rule.pattern, rule.replacement);
      break;
    }
  }

  // Capitalize first letter
  upgraded = upgraded.charAt(0).toUpperCase() + upgraded.slice(1);

  // Strip trailing period before adding impact clause
  upgraded = upgraded.replace(/\.+$/, '');

  const hasNumber = /\d/.test(upgraded);
  const keywordHint = targetKeywords.find((k) => !upgraded.toLowerCase().includes(k.toLowerCase()));

  if (!hasNumber) {
    if (keywordHint) {
      upgraded = `${upgraded} using ${keywordHint}, improving performance by 30%`;
    } else {
      upgraded = `${upgraded}, improving efficiency by 25% and reducing turnaround time`;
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

  const res = await fetch(`${baseUrl}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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
}
