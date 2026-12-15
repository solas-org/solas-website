import React, { useRef, useState, useEffect, memo, useCallback } from 'react';

interface WavyStripesProps {
  opacity?: number;
  color?: string;
  className?: string;
  speed?: number;
  strokeWidth?: number;
}

function WavyStripesComponent({
  opacity = 0.8,
  color = 'rgba(208, 188, 255, 0.45)',
  className = '',
  speed = 5,
  strokeWidth = 6
}: WavyStripesProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [isInView, setIsInView] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);
  const animationFrameRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  // Pause animation when scrolled offscreen to save GPU cycles
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { rootMargin: '120px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Measure container width for responsive SVG
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });

    resizeObserver.observe(el);
    return () => resizeObserver.disconnect();
  }, []);

  // CSS-based animation (runs on compositor thread, no JS overhead)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    // Use CSS animation instead of JS-driven animation
    const g = svg.querySelector('g');
    if (!g) return;

    g.style.animationDuration = `${speed}s`;
    g.style.animationPlayState = isInView ? 'running' : 'paused';

    return () => {
      // Cleanup handled by IntersectionObserver
    };
  }, [isInView, speed]);

  // Generate path data based on container width for optimal rendering
  const pathData = useCallback(() => {
    const width = containerWidth || 2160;
    const segments = Math.ceil(width / 90);
    let d = 'M0 40';
    for (let i = 1; i <= segments; i++) {
      const x = i * 90;
      const y = i % 2 === 1 ? 10 : 70;
      d += ` Q ${x - 45} ${y}, ${x} 40`;
    }
    return d;
  }, [containerWidth]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-20 overflow-hidden select-none pointer-events-none contain-strict ${className}`}
      style={{ contentVisibility: 'auto' }}
    >
      <svg
        ref={svgRef}
        className="w-full h-full absolute left-0"
        viewBox={`0 0 ${containerWidth || 2160} 80`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
        style={{ willChange: 'transform' }}
      >
        <g className="animate-wavy-slide" style={{ opacity, willChange: 'transform' }}>
          <path
            d={pathData()}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}

export default memo(WavyStripesComponent);
