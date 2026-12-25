import * as pdfjsLib from 'pdfjs-dist';
import type { ExtractedImage, ParsedDocument } from '../types/resume';
import { structureRawResumeText } from './resumeStructurer';

// Configure PDF.js worker for Vite & GitHub Pages
if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();
}

interface PdfImageObject {
  width: number;
  height: number;
  data?: Uint8ClampedArray | Uint8Array;
  bitmap?: ImageBitmap;
  kind?: number;
}

function pdfImageToDataUrl(imgObj: PdfImageObject): string | null {
  if (typeof document === 'undefined') return null;
  const { width, height } = imgObj;
  if (!width || !height || width < 60 || height < 60) return null;

  const aspectRatio = width / height;
  // Filter out wide decorative lines/headers or super thin strips
  if (aspectRatio > 2.4 || aspectRatio < 0.4) return null;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (imgObj.bitmap) {
    ctx.drawImage(imgObj.bitmap, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.92);
  }

  if (!imgObj.data) return null;

  const imageData = ctx.createImageData(width, height);
  const src = imgObj.data;
  const dst = imageData.data;
  const pixelCount = width * height;

  if (src.length === pixelCount * 4) {
    dst.set(src);
  } else if (src.length === pixelCount * 3) {
    // RGB -> RGBA
    for (let i = 0, j = 0; i < src.length; i += 3, j += 4) {
      dst[j] = src[i];
      dst[j + 1] = src[i + 1];
      dst[j + 2] = src[i + 2];
      dst[j + 3] = 255;
    }
  } else if (src.length === pixelCount) {
    // Grayscale -> RGBA
    for (let i = 0, j = 0; i < src.length; i++, j += 4) {
      dst[j] = src[i];
      dst[j + 1] = src[i];
      dst[j + 2] = src[i];
      dst[j + 3] = 255;
    }
  } else {
    return null;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.92);
}

async function extractImagesFromPdfPage(
  page: pdfjsLib.PDFPageProxy,
  pageIndex: number
): Promise<ExtractedImage[]> {
  const images: ExtractedImage[] = [];
  const seen = new Set<string>();

  try {
    const opList = await page.getOperatorList();
    const { OPS } = pdfjsLib;

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      if (fn === OPS.paintImageXObject || fn === OPS.paintImageXObjectRepeat) {
        const imgName = opList.argsArray[i]?.[0];
        if (!imgName || typeof imgName !== 'string' || seen.has(imgName)) continue;
        seen.add(imgName);

        const imgObj = await new Promise<PdfImageObject | null>((resolve) => {
          const timeout = setTimeout(() => resolve(null), 1500);
          try {
            page.objs.get(imgName, (obj: unknown) => {
              clearTimeout(timeout);
              resolve((obj as PdfImageObject) || null);
            });
          } catch {
            clearTimeout(timeout);
            resolve(null);
          }
        });

        if (imgObj) {
          const dataUrl = pdfImageToDataUrl(imgObj);
          if (dataUrl) {
            images.push({
              id: `pdf-p${pageIndex}-${imgName}`,
              dataUrl,
              width: imgObj.width,
              height: imgObj.height,
              source: 'pdf',
            });
          }
        }
      } else if (fn === OPS.paintInlineImageXObject) {
        const imgObj = opList.argsArray[i]?.[0] as PdfImageObject | undefined;
        if (imgObj) {
          const dataUrl = pdfImageToDataUrl(imgObj);
          if (dataUrl) {
            images.push({
              id: `pdf-p${pageIndex}-inline-${i}`,
              dataUrl,
              width: imgObj.width,
              height: imgObj.height,
              source: 'pdf',
            });
          }
        }
      }
    }
  } catch {
    // Non-fatal: continue with text extraction even if image extraction fails
  }

  return images;
}

export async function parsePdfFile(file: File): Promise<ParsedDocument> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const pageTexts: string[] = [];
  const allImages: ExtractedImage[] = [];
  let multiColumnLines = 0;
  let totalLines = 0;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1 });
    const textContent = await page.getTextContent();

    // Group items by approximate Y line to detect multi-column layout risk
    const yBuckets = new Map<number, { x: number; text: string }[]>();
    const rawTokens: string[] = [];

    for (const item of textContent.items) {
      if (!('str' in item)) continue;
      const str = item.str;
      if (!str.trim()) continue;
      const x = item.transform[4];
      const y = Math.round(item.transform[5] / 4) * 4;
      const list = yBuckets.get(y) || [];
      list.push({ x, text: str });
      yBuckets.set(y, list);
      rawTokens.push(str + (item.hasEOL ? '\n' : ' '));
    }

    // Detect lines that have text in both left third and right half with a large horizontal gap
    const midX = viewport.width * 0.45;
    for (const [, lineItems] of yBuckets) {
      totalLines++;
      const sorted = [...lineItems].sort((a, b) => a.x - b.x);
      const hasLeft = sorted.some((it) => it.x < viewport.width * 0.35);
      const hasRight = sorted.some((it) => it.x > midX);
      if (hasLeft && hasRight && sorted.length >= 3) {
        // Ignore typical single-line "Role ... Date" header where right side is short
        const rightText = sorted
          .filter((it) => it.x > midX)
          .map((it) => it.text)
          .join(' ');
        if (rightText.length > 26) {
          multiColumnLines++;
        }
      }
    }

    // Reconstruct reading order by Y descending, X ascending
    const orderedLines = Array.from(yBuckets.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([, items]) =>
        items
          .sort((a, b) => a.x - b.x)
          .map((it) => it.text)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim()
      )
      .filter(Boolean);

    pageTexts.push(orderedLines.join('\n'));

    // Extract embedded images from page 1 (and page 2 if none yet)
    if (pageNum <= 2 && allImages.length < 4) {
      const pageImages = await extractImagesFromPdfPage(page, pageNum);
      allImages.push(...pageImages);
    }
  }

  // Sort extracted images by headshot likelihood (closest to portrait/square 0.85 ratio)
  const extractedImages = allImages.sort((a, b) => {
    const scoreA = Math.abs(a.width / a.height - 0.85);
    const scoreB = Math.abs(b.width / b.height - 0.85);
    return scoreA - scoreB;
  });

  const rawText = pageTexts.join('\n\n').trim();
  const hasMultiColumnRisk = totalLines > 5 && multiColumnLines / totalLines > 0.18;
  const primaryPhoto = extractedImages[0]?.dataUrl ?? null;
  const resume = structureRawResumeText(rawText, primaryPhoto);

  return {
    fileName: file.name,
    fileType: 'pdf',
    rawText,
    pageCount: pdf.numPages,
    hasMultiColumnRisk,
    hasTablesOrGraphicsRisk: extractedImages.length > 2 || hasMultiColumnRisk,
    extractedImages,
    resume,
  };
}
