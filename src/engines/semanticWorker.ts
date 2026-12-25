import { pipeline, env } from '@huggingface/transformers';

env.allowLocalModels = false;
env.useBrowserCache = true;

type Embedder = (
  text: string,
  options: { pooling: 'mean'; normalize: boolean }
) => Promise<{ data: Float32Array }>;

let embedderPromise: Promise<Embedder> | null = null;

async function getEmbedder(): Promise<Embedder> {
  if (!embedderPromise) {
    embedderPromise = (
      pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
        dtype: 'q8',
      }) as unknown as Promise<Embedder>
    ).catch((err) => {
      // Clear cached promise so transient network failures can retry later
      embedderPromise = null;
      throw err;
    });
  }
  return embedderPromise;
}

function dotProduct(a: Float32Array, b: Float32Array): number {
  let sum = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

self.onmessage = async (event: MessageEvent<{ id: number; cvText?: string; jdText?: string }>) => {
  const { id, cvText = '', jdText = '' } = event.data || { id: 0 };
  if (!cvText.trim() || !jdText.trim()) {
    self.postMessage({ id, status: 'ready', score: 0 });
    return;
  }

  try {
    self.postMessage({ id, status: 'loading' });
    const extractor = await getEmbedder();

    const [cvVec, jdVec] = await Promise.all([
      extractor(cvText.slice(0, 1600), { pooling: 'mean', normalize: true }),
      extractor(jdText.slice(0, 1600), { pooling: 'mean', normalize: true }),
    ]);

    const cosine = dotProduct(cvVec.data, jdVec.data);
    const score = Math.max(0, Math.min(100, Math.round(Math.max(0, cosine) * 112)));
    self.postMessage({ id, status: 'ready', score });
  } catch (err) {
    self.postMessage({
      id,
      status: 'error',
      error: err instanceof Error ? err.message : 'Semantic model failed to load',
    });
  }
};
