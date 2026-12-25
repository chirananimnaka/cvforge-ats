import * as pdfjsLib from 'pdfjs-dist';
import type { ExtractedImage, ParsedDocument } from '../types/resume';
import { structureRawResumeText } from './resumeStructurer';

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

export interface TextSpan {
  x: number;
  y: number;
  width: number;
  height: number;
  str: string;
}

function pdfImageToDataUrl(imgObj: PdfImageObject): string | null {
  if (typeof document === 'undefined') return null;
  const { width, height } = imgObj;
  if (!width || !height || width < 60 || height < 60) return null;

  const aspectRatio = width / height;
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
    for (let i = 0, j = 0; i < src.length; i += 3, j += 4) {
      dst[j] = src[i];
      dst[j + 1] = src[i + 1];
      dst[j + 2] = src[i + 2];
      dst[j + 3] = 255;
    }
  } else if (src.length === pixelCount) {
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
    // Non-fatal
  }

  return images;
}

/**
 * Proximity-based Y-line clustering + gap-aware span joining (avoids splitting kerning pairs into "Re act").
 */
function groupSpansIntoLines(spans: TextSpan[]): string[] {
  if (spans.length === 0) return [];
  const sortedByY = [...spans].sort((a, b) => b.y - a.y);
  const rows: { y: number; items: TextSpan[] }[] = [];

  for (const sp of sortedByY) {
    const tolerance = Math.max(3, sp.height * 0.4);
    const existing = rows.find((r) => Math.abs(r.y - sp.y) <= tolerance);
    if (existing) {
      existing.items.push(sp);
    } else {
      rows.push({ y: sp.y, items: [sp] });
    }
  }

  return rows
    .sort((a, b) => b.y - a.y)
    .map((row) => {
      const ordered = row.items.sort((a, b) => a.x - b.x);
      let line = '';
      for (let i = 0; i < ordered.length; i++) {
        const cur = ordered[i];
        if (i === 0) {
          line = cur.str;
        } else {
          const prev = ordered[i - 1];
          const gap = cur.x - (prev.x + prev.width);
          const spaceThreshold = Math.max(1.5, cur.height * 0.16);
          line += gap > spaceThreshold ? ` ${cur.str}` : cur.str;
        }
      }
      return line.replace(/\s+/g, ' ').trim();
    })
    .filter(Boolean);
}

/**
 * Detects 2-column layouts (both left-sidebar and right-sidebar, gutter 26%..74% of page width).
 */
export function reconstructColumnAwareText(
  spans: TextSpan[],
  pageWidth: number
): { rawLinearText: string; columnCleanText: string; isTwoColumn: boolean } {
  const rawLinearText = groupSpansIntoLines(spans).join('\n');
  if (spans.length < 10 || pageWidth <= 0) {
    return { rawLinearText, columnCleanText: rawLinearText, isTwoColumn: false };
  }

  let bestSplitX: number | null = null;
  let bestScore = -1;

  for (let ratio = 0.26; ratio <= 0.74; ratio += 0.02) {
    const splitX = pageWidth * ratio;
    const gutterHalf = pageWidth * 0.015;
    let leftCount = 0;
    let rightCount = 0;
    let crossingCount = 0;

    for (const sp of spans) {
      const start = sp.x;
      const end = sp.x + Math.max(sp.width, sp.str.length * 4);
      if (end <= splitX - gutterHalf) {
        leftCount++;
      } else if (start >= splitX + gutterHalf) {
        rightCount++;
      } else if (sp.height < 18) {
        crossingCount++;
      }
    }

    const totalBody = leftCount + rightCount + crossingCount;
    if (
      totalBody > 12 &&
      Math.min(leftCount, rightCount) >= 6 &&
      crossingCount / totalBody < 0.08
    ) {
      const balance = Math.min(leftCount, rightCount) - crossingCount * 3;
      if (balance > bestScore) {
        bestScore = balance;
        bestSplitX = splitX;
      }
    }
  }

  if (bestSplitX === null) {
    return { rawLinearText, columnCleanText: rawLinearText, isTwoColumn: false };
  }

  const topBanner: TextSpan[] = [];
  const leftCol: TextSpan[] = [];
  const rightCol: TextSpan[] = [];

  const maxY = Math.max(...spans.map((s) => s.y));
  for (const sp of spans) {
    const end = sp.x + Math.max(sp.width, sp.str.length * 4);
    const crossesSplit = sp.x < bestSplitX && end > bestSplitX;
    if (crossesSplit && sp.y > maxY - 120) {
      topBanner.push(sp);
    } else if (sp.x + sp.width * 0.3 < bestSplitX) {
      leftCol.push(sp);
    } else {
      rightCol.push(sp);
    }
  }

  const parts: string[] = [];
  if (topBanner.length > 0) parts.push(groupSpansIntoLines(topBanner).join('\n'));

  const leftLines = groupSpansIntoLines(leftCol);
  const rightLines = groupSpansIntoLines(rightCol);

  const leftMaxFont = Math.max(0, ...leftCol.map((s) => s.height));
  const rightMaxFont = Math.max(0, ...rightCol.map((s) => s.height));

  if (rightMaxFont > leftMaxFont + 2) {
    parts.push(rightLines.join('\n'));
    parts.push(leftLines.join('\n'));
  } else {
    parts.push(leftLines.join('\n'));
    parts.push(rightLines.join('\n'));
  }

  return {
    rawLinearText,
    columnCleanText: parts.filter(Boolean).join('\n\n'),
    isTwoColumn: true,
  };
}

export async function parsePdfFile(file: File): Promise<ParsedDocument> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  try {
    const rawPageTexts: string[] = [];
    const cleanPageTexts: string[] = [];
    const allImages: ExtractedImage[] = [];
    let hasMultiColumnRisk = false;

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();

      const spans: TextSpan[] = [];
      for (const item of textContent.items) {
        if (!('str' in item)) continue;
        const str = item.str.trim();
        if (!str) continue;
        const fontHeight = Math.hypot(item.transform[2], item.transform[3]) || item.height || 10;
        spans.push({
          x: item.transform[4],
          y: item.transform[5],
          width: item.width || str.length * 5,
          height: fontHeight,
          str,
        });
      }

      const { rawLinearText, columnCleanText, isTwoColumn } = reconstructColumnAwareText(
        spans,
        viewport.width
      );

      if (isTwoColumn) hasMultiColumnRisk = true;
      rawPageTexts.push(rawLinearText);
      cleanPageTexts.push(columnCleanText);

      if (pageNum <= 2 && allImages.length < 4) {
        const pageImages = await extractImagesFromPdfPage(page, pageNum);
        allImages.push(...pageImages);
      }
    }

    const extractedImages = allImages.sort((a, b) => {
      const scoreA = Math.abs(a.width / a.height - 0.85);
      const scoreB = Math.abs(b.width / b.height - 0.85);
      return scoreA - scoreB;
    });

    const rawText = rawPageTexts.join('\n\n').trim();
    const structuredSourceText = cleanPageTexts.join('\n\n').trim();
    const primaryPhoto = extractedImages[0]?.dataUrl ?? null;
    const resume = structureRawResumeText(structuredSourceText, primaryPhoto);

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
  } finally {
    await pdf.destroy().catch(() => {});
  }
}
