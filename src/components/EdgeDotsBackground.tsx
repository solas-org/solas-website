import React, { useEffect, useRef, useState, memo } from 'react';

interface EdgeDotsBackgroundProps {
  activeTab: 'landing' | 'docs';
  contentRef: React.RefObject<HTMLDivElement | null>;
}

const MOBILE_QUERY = '(max-width: 767px)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

// Геометрия и анимация (в координатах документа)
const SAFE_GAP = 40;          // минимальный отступ (px) до основного контента
const FADE_ZONE = 20;         // ширина зоны плавного растворения перед SAFE_GAP
const BOX_RADIUS = 120;        // радиус закругления вокруг верхних и нижних углов сайта
const SLICE_STEP = 100;        // шаг вертикального профиля контура документа (px)
const SPACING_X = 20;         // базовый шаг сетки по X
const SPACING_Y = 20;         // шаг сетки по Y
const EDGE_MARGIN = 10;       // отступ от краёв страницы
const DOT_MIN_RADIUS = 1.0;   // минимальный радиус (ближе к контенту)
const DOT_MAX_RADIUS = 4.3;   // максимальный радиус (у краёв страницы)
const FLOW_SPEED = 5;        // скорость лёгкого течения (px/сек)
const COLOR_BUCKETS = 20;     // предвычисленные оттенки primary
const TAU = Math.PI * 2;

type RGB = [number, number, number];

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function parseCssColor(value: string, fallback: RGB): RGB {
  const s = value.trim();
  if (!s) return fallback;

  if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (hex.length === 3) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
      ];
    }
    if (hex.length >= 6) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ];
    }
  }

  const m = s.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  if (m) {
    return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
  }

  return fallback;
}

function buildColorLut(primary: RGB, bg: RGB): string[] {
  const lut: string[] = new Array(COLOR_BUCKETS);
  for (let i = 0; i < COLOR_BUCKETS; i++) {
    const t = i / (COLOR_BUCKETS - 1);
    const mix = 0.24 + 0.72 * Math.pow(t, 0.85);
    const r = Math.round(bg[0] + (primary[0] - bg[0]) * mix);
    const g = Math.round(bg[1] + (primary[1] - bg[1]) * mix);
    const b = Math.round(bg[2] + (primary[2] - bg[2]) * mix);
    const alpha = (0.04 + 0.44 * Math.pow(t, 1.0)).toFixed(3);
    lut[i] = `rgba(${r},${g},${b},${alpha})`;
  }
  return lut;
}

function EdgeDotsBackgroundComponent({ activeTab, contentRef }: EdgeDotsBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia(MOBILE_QUERY).matches;
  });

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (isMobile) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reducedMotionMq = window.matchMedia(REDUCED_MOTION_QUERY);
    let reduceMotion = reducedMotionMq.matches;

    let viewWidth = window.innerWidth;
    let viewHeight = window.innerHeight;
    let docWidth = document.documentElement.clientWidth || viewWidth;
    let docHeight = Math.max(document.documentElement.scrollHeight, viewHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let colorLut: string[] = [];
    let profileDirty = true;
    let rafId: number | null = null;
    const startTime = performance.now();

    // Профиль контента в координатах всего документа [0 .. docHeight]
    let sliceCount = Math.ceil(docHeight / SLICE_STEP) + 1;
    let rawLeft = new Float32Array(sliceCount);
    let rawRight = new Float32Array(sliceCount);
    let edgeLeft = new Float32Array(sliceCount);
    let edgeRight = new Float32Array(sliceCount);
    let tempBuf = new Float32Array(sliceCount);
    let globalTop = 16;
    let globalBottom = docHeight - 80;

    const bucketX: number[][] = Array.from({ length: COLOR_BUCKETS }, () => []);
    const bucketY: number[][] = Array.from({ length: COLOR_BUCKETS }, () => []);
    const bucketR: number[][] = Array.from({ length: COLOR_BUCKETS }, () => []);

    const refreshThemeColors = () => {
      const styles = getComputedStyle(document.documentElement);
      const primary = parseCssColor(styles.getPropertyValue('--color-m3-primary'), [208, 188, 255]);
      const bg = parseCssColor(styles.getPropertyValue('--color-m3-background'), [8, 6, 11]);
      colorLut = buildColorLut(primary, bg);
    };

    const ensureSliceBuffers = () => {
      const needed = Math.ceil(docHeight / SLICE_STEP) + 1;
      if (needed !== sliceCount) {
        sliceCount = needed;
        rawLeft = new Float32Array(sliceCount);
        rawRight = new Float32Array(sliceCount);
        edgeLeft = new Float32Array(sliceCount);
        edgeRight = new Float32Array(sliceCount);
        tempBuf = new Float32Array(sliceCount);
      }
    };

    const resizeCanvas = () => {
      viewWidth = window.innerWidth;
      viewHeight = window.innerHeight;
      docWidth = document.documentElement.clientWidth || viewWidth;
      docHeight = Math.max(document.documentElement.scrollHeight, viewHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(viewWidth * dpr);
      canvas.height = Math.floor(viewHeight * dpr);
      canvas.style.width = `${viewWidth}px`;
      canvas.style.height = `${viewHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ensureSliceBuffers();
      profileDirty = true;
    };

    const smoothArray = (src: Float32Array, dst: Float32Array, radius: number) => {
      for (let i = 0; i < sliceCount; i++) {
        let sum = 0;
        let cnt = 0;
        const from = Math.max(0, i - radius);
        const to = Math.min(sliceCount - 1, i + radius);
        for (let k = from; k <= to; k++) {
          sum += src[k];
          cnt++;
        }
        tempBuf[i] = sum / cnt;
      }
      for (let i = 0; i < sliceCount; i++) {
        let sum = 0;
        let cnt = 0;
        const from = Math.max(0, i - radius);
        const to = Math.min(sliceCount - 1, i + radius);
        for (let k = from; k <= to; k++) {
          sum += tempBuf[k];
          cnt++;
        }
        dst[i] = sum / cnt;
      }
    };

    /**
     * Строит статичный профиль границ сайта в координатах документа.
     * Разрывы между секциями сшиваются, чтобы точки огибали сайт целиком снаружи.
     */
    const rebuildDocumentProfile = () => {
      profileDirty = false;
      docWidth = document.documentElement.clientWidth || window.innerWidth;
      docHeight = Math.max(document.documentElement.scrollHeight, window.innerHeight);
      ensureSliceBuffers();

      const scrollY = window.scrollY;
      const root = contentRef.current || document;

      interface DocBox {
        top: number;
        bottom: number;
        left: number;
        right: number;
      }
      const boxes: DocBox[] = [];

      // Sticky-шапку фиксируем в её стартовой позиции вверху страницы (yDoc = 16..16+h),
      // чтобы при прокрутке фон оставался привязанным к странице.
      const headerEl = root.querySelector('header > div');
      if (headerEl) {
        const hr = headerEl.getBoundingClientRect();
        if (hr.width > 0 && hr.height > 0) {
          boxes.push({
            top: 16,
            bottom: 16 + hr.height,
            left: hr.left,
            right: hr.right,
          });
        }
      }

      const sectionEls = root.querySelectorAll(
        '#docs-view-layout-container, section:not(#project-support-section) > div, #project-support-section .max-w-4xl'
      );

      for (let i = 0; i < sectionEls.length; i++) {
        const r = sectionEls[i].getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;
        boxes.push({
          top: r.top + scrollY,
          bottom: r.bottom + scrollY,
          left: r.left,
          right: r.right,
        });
      }

      if (boxes.length === 0) {
        globalTop = docHeight * 0.5;
        globalBottom = docHeight * 0.5;
        rawLeft.fill(docWidth * 0.5);
        rawRight.fill(docWidth * 0.5);
        edgeLeft.fill(docWidth * 0.5);
        edgeRight.fill(docWidth * 0.5);
        return;
      }

      let minTop = Infinity;
      let maxBottom = -Infinity;
      for (let i = 0; i < boxes.length; i++) {
        if (boxes[i].top < minTop) minTop = boxes[i].top;
        if (boxes[i].bottom > maxBottom) maxBottom = boxes[i].bottom;
      }
      globalTop = Math.max(0, minTop);
      globalBottom = Math.min(docHeight, maxBottom);

      const hasCoverage = new Uint8Array(sliceCount);
      for (let s = 0; s < sliceCount; s++) {
        const y = s * SLICE_STEP;
        let minL = docWidth;
        let maxR = 0;
        let hit = false;

        for (let b = 0; b < boxes.length; b++) {
          const box = boxes[b];
          if (y >= box.top && y <= box.bottom) {
            if (box.left < minL) minL = box.left;
            if (box.right > maxR) maxR = box.right;
            hit = true;
          }
        }

        if (hit) {
          rawLeft[s] = minL;
          rawRight[s] = maxR;
          hasCoverage[s] = 1;
        }
      }

      // Сшиваем вертикальные зазоры между секциями линейной интерполяцией
      let lastHit = -1;
      for (let s = 0; s < sliceCount; s++) {
        if (hasCoverage[s]) {
          if (lastHit === -1) {
            for (let k = 0; k < s; k++) {
              rawLeft[k] = rawLeft[s];
              rawRight[k] = rawRight[s];
            }
          } else if (s - lastHit > 1) {
            const span = s - lastHit;
            const l0 = rawLeft[lastHit];
            const l1 = rawLeft[s];
            const r0 = rawRight[lastHit];
            const r1 = rawRight[s];
            for (let k = lastHit + 1; k < s; k++) {
              const f = (k - lastHit) / span;
              rawLeft[k] = l0 + (l1 - l0) * f;
              rawRight[k] = r0 + (r1 - r0) * f;
            }
          }
          lastHit = s;
        }
      }
      if (lastHit !== -1 && lastHit < sliceCount - 1) {
        for (let k = lastHit + 1; k < sliceCount; k++) {
          rawLeft[k] = rawLeft[lastHit];
          rawRight[k] = rawRight[lastHit];
        }
      }

      // Сглаживаем переходы (Header -> Hero -> Support) и не даём границе зайти внутрь контента
      smoothArray(rawLeft, edgeLeft, 5);
      smoothArray(rawRight, edgeRight, 5);
      for (let s = 0; s < sliceCount; s++) {
        if (edgeLeft[s] > rawLeft[s]) edgeLeft[s] = rawLeft[s];
        if (edgeRight[s] < rawRight[s]) edgeRight[s] = rawRight[s];
      }
    };

    const sampleSlice = (arr: Float32Array, yDoc: number): number => {
      const f = clamp(yDoc / SLICE_STEP, 0, sliceCount - 1);
      const i0 = Math.floor(f);
      const i1 = Math.min(sliceCount - 1, i0 + 1);
      const frac = f - i0;
      return arr[i0] + (arr[i1] - arr[i0]) * frac;
    };

    /**
     * 2D SDF от (xDoc, yDoc) до скруглённого контура всего сайта.
     */
    const distanceToPageContent = (xDoc: number, yDoc: number): number => {
      const left = sampleSlice(edgeLeft, yDoc);
      const right = sampleSlice(edgeRight, yDoc);

      const dx = Math.max(left - xDoc, xDoc - right);
      const dy = Math.max(globalTop - yDoc, yDoc - globalBottom);

      const qx = dx + BOX_RADIUS;
      const qy = dy + BOX_RADIUS;

      return (
        Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
        Math.min(Math.max(qx, qy), 0) -
        BOX_RADIUS
      );
    };

    const drawFrame = (now: number) => {
      const currentDocH = Math.max(document.documentElement.scrollHeight, viewHeight);
      if (profileDirty || currentDocH !== docHeight) {
        rebuildDocumentProfile();
      }

      ctx.clearRect(0, 0, viewWidth, viewHeight);

      const scrollY = window.scrollY;
      const elapsed = reduceMotion ? 0 : (now - startTime) * 0.001;

      const numCols = Math.max(1, Math.round((docWidth - EDGE_MARGIN * 2) / SPACING_X));
      const stepX = (docWidth - EDGE_MARGIN * 2) / numCols;

      // Периодический сдвиг по Y в пределах одного шага SPACING_Y: поток непрерывный, швов нет
      const flowOffset = reduceMotion ? 0 : (elapsed * FLOW_SPEED) % SPACING_Y;
      const visTop = scrollY - SPACING_Y;
      const visBottom = scrollY + viewHeight + SPACING_Y;

      for (let i = 0; i < COLOR_BUCKETS; i++) {
        bucketX[i].length = 0;
        bucketY[i].length = 0;
        bucketR[i].length = 0;
      }

      for (let col = 0; col <= numCols; col++) {
        const xBase = EDGE_MARGIN + col * stepX;
        const staggerY = (col & 1) * (SPACING_Y * 0.5);

        const kMin = Math.floor((visTop - staggerY - flowOffset) / SPACING_Y);
        const kMax = Math.ceil((visBottom - staggerY - flowOffset) / SPACING_Y);

        const edgeHoriz = Math.min(xBase, docWidth - xBase);
        const waveScale = Math.min(1, edgeHoriz / 36);

        for (let k = kMin; k <= kMax; k++) {
          const yDoc = k * SPACING_Y + staggerY + flowOffset;
          if (yDoc < 2 || yDoc > docHeight - 2) continue;

          const yCanvas = yDoc - scrollY;
          if (yCanvas < -10 || yCanvas > viewHeight + 10) continue;

          const waveX =
            (Math.sin(yDoc * 0.014 - elapsed * 0.7 + col * 0.55) * 4.0 +
              Math.cos(xBase * 0.01 + elapsed * 0.45) * 2.2) *
            waveScale;

          const xDoc = xBase + waveX;
          if (xDoc < 2 || xDoc > docWidth - 2) continue;

          const distContent = distanceToPageContent(xDoc, yDoc);
          const clearance = distContent - SAFE_GAP;
          if (clearance <= 0) continue;

          // Расстояние до 4 краёв самой СТРАНИЦЫ (левого, правого, верхнего, нижнего)
          const dHoriz = Math.min(xDoc, docWidth - xDoc);
          const dVert = Math.min(yDoc, docHeight - yDoc);
          const edgeDist = Math.max(0, smin(dHoriz, dVert, 32));

          const totalBand = edgeDist + clearance;
          const edgeT = totalBand > 0 ? clamp(1 - edgeDist / totalBand, 0, 1) : 0;
          const fade = smoothstep(0, FADE_ZONE, clearance);

          // У верхнего и нижнего края страницы точки мягко появляются без резкого скачка
          const docBorderSoft = smoothstep(2, 10, Math.min(yDoc, docHeight - yDoc));
          const t = clamp(edgeT * (0.15 + 0.85 * fade) * docBorderSoft, 0, 1);
          if (t < 0.025) continue;

          const r = DOT_MIN_RADIUS + (DOT_MAX_RADIUS - DOT_MIN_RADIUS) * Math.pow(t, 1.1);
          const bucket = Math.min(COLOR_BUCKETS - 1, Math.floor(t * COLOR_BUCKETS));

          bucketX[bucket].push(xDoc);
          bucketY[bucket].push(yCanvas);
          bucketR[bucket].push(r);
        }
      }

      for (let b = 0; b < COLOR_BUCKETS; b++) {
        const xs = bucketX[b];
        const count = xs.length;
        if (count === 0) continue;

        const ys = bucketY[b];
        const rs = bucketR[b];
        ctx.fillStyle = colorLut[b];
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const x = xs[i];
          const y = ys[i];
          const r = rs[i];
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, TAU);
        }
        ctx.fill();
      }
    };

    const tick = (now: number) => {
      if (document.hidden || reduceMotion) {
        rafId = null;
        return;
      }
      drawFrame(now);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (reduceMotion) {
        drawFrame(performance.now());
        return;
      }
      if (rafId === null && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const handleScroll = () => {
      if (reduceMotion) {
        drawFrame(performance.now());
      }
    };

    const handleLayoutChange = () => {
      profileDirty = true;
      if (reduceMotion) {
        drawFrame(performance.now());
      }
    };

    const handleResize = () => {
      resizeCanvas();
      if (reduceMotion) {
        drawFrame(performance.now());
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        profileDirty = true;
        startLoop();
      }
    };

    const handleReducedMotionChange = () => {
      reduceMotion = reducedMotionMq.matches;
      stopLoop();
      startLoop();
    };

    refreshThemeColors();
    resizeCanvas();
    startLoop();

    const themeObserver = new MutationObserver(() => {
      refreshThemeColors();
      if (reduceMotion) drawFrame(performance.now());
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style'],
    });

    let contentResizeObserver: ResizeObserver | null = null;
    if (contentRef.current) {
      contentResizeObserver = new ResizeObserver(handleLayoutChange);
      contentResizeObserver.observe(contentRef.current);
    }

    const t1 = window.setTimeout(handleLayoutChange, 100);
    const t2 = window.setTimeout(handleLayoutChange, 450);

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    reducedMotionMq.addEventListener('change', handleReducedMotionChange);

    return () => {
      stopLoop();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      themeObserver.disconnect();
      contentResizeObserver?.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      reducedMotionMq.removeEventListener('change', handleReducedMotionChange);
    };
  }, [isMobile, activeTab, contentRef]);

  if (isMobile) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 hidden md:block"
    />
  );
}

export default memo(EdgeDotsBackgroundComponent);
