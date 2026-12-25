import { pipeline, env } from '@huggingface/transformers';

// Always fetch quantized ONNX weights from Hugging Face CDN in browser (cached in Cache Storage)
env.allowLocalModels = false;
env.useBrowserCache = true;

type Embedder = (
  text: string,
  options: { pooling: 'mean'; normalize: boolean }
) => Promise<{ data: Float32Array }>;

let embedderPromise: Promise<Embedder> | null = null;

async function getEmbedder(): Promise<Embedder> {
  if (!embedderPromise) {
    embedderPromise = pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
      dtype: 'q8',
    }) as unknown as Promise<Embedder>;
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

self.onmessage = async (event: MessageEvent<{ id: number; cvText: string; jdText: string }>) => {
  const { id, cvText, jdText } = event.data;
  if (!cvText.trim() || !jdText.trim()) {
    self.postMessage({ id, status: 'ready', score: 0 });
    return;
  }

  try {
    self.postMessage({ id, status: 'loading' });
    const extractor = await getEmbedder();

    // Limit to ~1600 chars for fast sub-second browser inference
    const [cvVec, jdVec] = await Promise.all([
      extractor(cvText.slice(0, 1600), { pooling: 'mean', normalize: true }),
      extractor(jdText.slice(0, 1600), { pooling: 'mean', normalize: true }),
    ]);

    const cosine = dotProduct(cvVec.data, jdVec.data);
    // Calibrate MiniLM cosine similarity (typical good resume-JD match: 0.45 - 0.85) to 0 - 100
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
