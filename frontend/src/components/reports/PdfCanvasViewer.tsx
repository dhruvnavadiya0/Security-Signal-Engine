import { useEffect, useRef, useState } from 'react';
import * as pdfjs from 'pdfjs-dist';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import '../../PdfViewer.css';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

interface PdfCanvasViewerProps {
  blob: Blob;
}

export function PdfCanvasViewer({ blob }: PdfCanvasViewerProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let loadingTask: ReturnType<typeof pdfjs.getDocument> | undefined;
    const loadDocument = async () => {
      const buffer = await blob.arrayBuffer();
      if (cancelled) return;
      loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
      const pdf = await loadingTask.promise;
      if (cancelled) { await loadingTask.destroy(); return; }
      setDocument(pdf);
      setLoading(false);
    };
    void loadDocument().catch((reason: unknown) => {
      if (!cancelled) {
        setError(reason instanceof Error ? reason.message : 'The report could not be rendered.');
        setLoading(false);
      }
    });
    return () => { cancelled = true; setDocument(null); void loadingTask?.destroy(); };
  }, [blob]);

  useEffect(() => {
    if (!document || !viewportRef.current || !pagesRef.current) return;
    let cancelled = false;
    const renderTasks: RenderTask[] = [];
    const renderPage = async () => {
      try {
        const availableWidth = Math.max(320, viewportRef.current!.clientWidth - 36);
        for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
          if (cancelled) return;
          const canvas = pagesRef.current?.querySelector<HTMLCanvasElement>(`canvas[data-page="${pageNumber}"]`);
          if (!canvas) continue;
          const page = await document.getPage(pageNumber);
          const unscaled = page.getViewport({ scale: 1 });
          const fitScale = Math.min(1.35, availableWidth / unscaled.width);
          const viewport = page.getViewport({ scale: fitScale * zoom });
          const context = canvas.getContext('2d');
          if (!context) throw new Error('Canvas rendering is not available in this browser.');
          const outputScale = window.devicePixelRatio || 1;
          canvas.width = Math.floor(viewport.width * outputScale);
          canvas.height = Math.floor(viewport.height * outputScale);
          canvas.style.width = `${viewport.width}px`;
          canvas.style.height = `${viewport.height}px`;
          const task = page.render({ canvas, canvasContext: context, viewport, transform: outputScale === 1 ? undefined : [outputScale, 0, 0, outputScale, 0, 0], background: '#ffffff' });
          renderTasks.push(task);
          await task.promise;
        }
      } catch (reason) {
        if (!cancelled && !(reason instanceof Error && reason.name === 'RenderingCancelledException')) {
          setError(reason instanceof Error ? reason.message : 'The report page could not be rendered.');
        }
      }
    };
    void renderPage();
    return () => { cancelled = true; renderTasks.forEach((task) => task.cancel()); };
  }, [document, zoom]);

  const goToPage = (nextPage: number) => {
    const page = Math.min(document?.numPages ?? nextPage, Math.max(1, nextPage));
    setPageNumber(page);
    pagesRef.current?.querySelector<HTMLElement>(`[data-page="${page}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const syncPageFromScroll = () => {
    if (!viewportRef.current || !pagesRef.current) return;
    const viewportTop = viewportRef.current.getBoundingClientRect().top;
    const pages = Array.from(pagesRef.current.querySelectorAll<HTMLElement>('.pdf-page'));
    const nearest = pages.reduce((best, page) => {
      const distance = Math.abs(page.getBoundingClientRect().top - viewportTop);
      return distance < best.distance ? { number: Number(page.dataset.page), distance } : best;
    }, { number: 1, distance: Number.POSITIVE_INFINITY });
    setPageNumber(nearest.number);
  };

  return <div className="pdf-canvas-viewer">
    <div className="pdf-toolbar" aria-label="PDF page controls">
      <button type="button" className="pdf-tool-button" onClick={() => goToPage(pageNumber - 1)} disabled={pageNumber <= 1 || !document} aria-label="Previous PDF page"><ChevronLeft size={16}/></button>
      <span className="pdf-page-count">{loading ? 'Loading report…' : error ? 'Preview unavailable' : `Page ${pageNumber} of ${document?.numPages ?? 0}`}</span>
      <button type="button" className="pdf-tool-button" onClick={() => goToPage(pageNumber + 1)} disabled={!document || pageNumber >= document.numPages} aria-label="Next PDF page"><ChevronRight size={16}/></button>
      <span className="pdf-toolbar-spacer"/>
      <button type="button" className="pdf-tool-button" onClick={() => setZoom((n) => Math.max(.7, Math.round((n - .15) * 100) / 100))} disabled={zoom <= .7} aria-label="Zoom out"><ZoomOut size={15}/></button>
      <span className="pdf-zoom-label">{Math.round(zoom * 100)}%</span>
      <button type="button" className="pdf-tool-button" onClick={() => setZoom((n) => Math.min(1.8, Math.round((n + .15) * 100) / 100))} disabled={zoom >= 1.8} aria-label="Zoom in"><ZoomIn size={15}/></button>
    </div>
    <div className="pdf-page-viewport" ref={viewportRef} onScroll={syncPageFromScroll}>
      {error ? <div className="pdf-render-error" role="alert">{error}</div> : <>
        {loading && <div className="pdf-render-loading">Preparing page preview…</div>}
        <div className="pdf-pages" ref={pagesRef}>{Array.from({ length: document?.numPages ?? 0 }, (_, index) => index + 1).map((number) => <section className="pdf-page" key={number} data-page={number}><canvas data-page={number} aria-label={`PDF report page ${number}`} /></section>)}</div>
      </>}
    </div>
  </div>;
}
