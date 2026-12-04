import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

async function waitForImages(container: HTMLElement): Promise<void> {
  const images = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    images.map((img) => {
      if (img.complete && img.naturalWidth > 0) {
        return Promise.resolve();
      }
      return new Promise<void>((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
      });
    })
  );
}

export async function exportSlipElementToPdf(
  element: HTMLElement,
  filename: string
): Promise<void> {
  await waitForImages(element);

  const widthPx = Math.max(element.offsetWidth || 816, element.scrollWidth || 816);
  const heightPx = element.scrollHeight || 1056;

  const dataUrl = await toPng(element, {
    width: widthPx,
    height: heightPx,
    pixelRatio: 3,
    backgroundColor: '#ffffff',
    skipFonts: true,
    cacheBust: false,
  });

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
    compress: true,
  });

  const pageWidthPt = 612;
  const pageHeightPt = 792;
  const renderedHeightPt = (heightPx * pageWidthPt) / widthPx;

  if (renderedHeightPt <= pageHeightPt + 2) {
    pdf.addImage(dataUrl, 'PNG', 0, 0, pageWidthPt, pageHeightPt, undefined, 'FAST');
  } else {
    let remainingHeight = renderedHeightPt;
    let positionY = 0;
    pdf.addImage(dataUrl, 'PNG', 0, positionY, pageWidthPt, renderedHeightPt, undefined, 'FAST');
    remainingHeight -= pageHeightPt;

    while (remainingHeight > 2) {
      positionY -= pageHeightPt;
      pdf.addPage('letter', 'portrait');
      pdf.addImage(dataUrl, 'PNG', 0, positionY, pageWidthPt, renderedHeightPt, undefined, 'FAST');
      remainingHeight -= pageHeightPt;
    }
  }

  pdf.save(filename);
}
