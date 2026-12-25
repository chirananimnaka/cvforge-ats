import mammoth from 'mammoth';
import JSZip from 'jszip';
import type { ExtractedImage, ParsedDocument } from '../types/resume';
import { structureRawResumeText } from './resumeStructurer';

const IMAGE_MIME_MAP: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

function getImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve({ width: 200, height: 200 });
      return;
    }
    let settled = false;
    const finish = (dims: { width: number; height: number }) => {
      if (settled) return;
      settled = true;
      resolve(dims);
    };
    const timer = setTimeout(() => finish({ width: 200, height: 200 }), 250);
    const img = new Image();
    img.onload = () => {
      clearTimeout(timer);
      finish({ width: img.naturalWidth || 200, height: img.naturalHeight || 200 });
    };
    img.onerror = () => {
      clearTimeout(timer);
      finish({ width: 0, height: 0 });
    };
    img.src = dataUrl;
  });
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Extracts embedded images (e.g. profile photo) from a DOCX file's word/media/ folder.
 */
export async function extractImagesFromDocxBuffer(arrayBuffer: ArrayBuffer): Promise<ExtractedImage[]> {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const images: ExtractedImage[] = [];

  const mediaFiles = Object.keys(zip.files).filter((path) => path.startsWith('word/media/'));

  for (let i = 0; i < mediaFiles.length; i++) {
    const filePath = mediaFiles[i];
    const ext = filePath.split('.').pop()?.toLowerCase() || '';
    const mime = IMAGE_MIME_MAP[ext];
    if (!mime) continue;

    const bytes = await zip.files[filePath].async('uint8array');
    // Skip tiny icon assets (< 2KB)
    if (bytes.length < 2000) continue;

    const dataUrl = `data:${mime};base64,${uint8ToBase64(bytes)}`;
    const dims = await getImageDimensions(dataUrl);
    if (dims.width < 48 || dims.height < 48) continue;

    const aspectRatio = dims.width / Math.max(dims.height, 1);
    // Filter out extreme decorative bars/banners
    if (aspectRatio > 3.0 || aspectRatio < 0.35) continue;

    images.push({
      id: `docx-img-${i}`,
      dataUrl,
      width: dims.width,
      height: dims.height,
      source: 'docx',
    });
  }

  // Sort by how close to a portrait/square headshot aspect ratio (0.75 - 1.0)
  return images.sort((a, b) => {
    const scoreA = Math.abs(a.width / a.height - 0.85);
    const scoreB = Math.abs(b.width / b.height - 0.85);
    return scoreA - scoreB;
  });
}

export async function parseDocxFile(file: File): Promise<ParsedDocument> {
  const arrayBuffer = await file.arrayBuffer();
  const [textResult, extractedImages, htmlResult] = await Promise.all([
    mammoth.extractRawText({ arrayBuffer }),
    extractImagesFromDocxBuffer(arrayBuffer),
    mammoth.convertToHtml({ arrayBuffer }).catch(() => ({ value: '' })),
  ]);

  const rawText = (textResult.value || '').trim();
  const hasTablesOrGraphicsRisk = /<table\b/i.test(htmlResult.value || '');
  const primaryPhoto = extractedImages[0]?.dataUrl ?? null;
  const resume = structureRawResumeText(rawText, primaryPhoto);

  return {
    fileName: file.name,
    fileType: 'docx',
    rawText,
    pageCount: Math.max(1, Math.ceil(rawText.split(/\s+/).length / 450)),
    hasMultiColumnRisk: hasTablesOrGraphicsRisk,
    hasTablesOrGraphicsRisk,
    extractedImages,
    resume,
  };
}
