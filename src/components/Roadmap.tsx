import React, { useState, useRef, useCallback, useEffect, memo, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ROADMAP_MODULES } from '../data';
import { CheckCircle2, Circle, Loader2 } from 'lucide-react';
import { RoadmapModule } from '../types';
import GameCard from './GameCard';

// Register the m3e-shape custom element
if (typeof window !== 'undefined' && !customElements.get('m3e-shape')) {
  import('@m3e/shape').catch(() => {});
}

// JSX IntrinsicElements augmentation for m3e-shape custom element
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'm3e-shape': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        name?: string;
      };
    }
  }
}

// All available m3e-shape names (34 shapes from @m3e/shape)
const ALL_SHAPES = [
  '4-leaf-clover', '4-sided-cookie', '6-sided-cookie', '7-sided-cookie',
  '8-leaf-clover', '9-sided-cookie', '12-sided-cookie',
  'arch', 'arrow', 'boom', 'bun', 'burst',
  'circle', 'diamond', 'fan', 'flower', 'gem',
  'ghost-ish', 'heart', 'hexagon', 'oval', 'pentagon',
  'pill', 'pixel-circle', 'pixel-triangle', 'puffy', 'puffy-diamond',
  'semicircle', 'slanted', 'soft-boom', 'soft-burst',
  'square', 'sunny', 'triangle', 'very-sunny',
];

// Shuffle array utility (Fisher-Yates)
function shuffleArray<T>(array: T[], seed?: number): T[] {
  const arr = [...array];
  // Simple seeded random for consistency during render
  let random = seed !== undefined ? seed : Math.random();
  const rand = () => {
    random = (random * 16807) % 2147483647;
    return (random - 1) / 2147483646;
  };

  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Status-based shape colors
const STATUS_SHAPE_COLORS = {
  completed: 'var(--color-m3-primary, #D0BCFF)',
  'in-progress': 'var(--color-m3-tertiary, #EFB8C8)',
  planned: 'rgba(255, 255, 255, 0.65)',
} as const;

// Vertical offset for progress bar (half a GameCard height)
const VERTICAL_OFFSET = 64; // px - half card height

function RoadmapComponent() {
  const [clickedModule, setClickedModule] = useState<RoadmapModule | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Random seed for shape assignment - changes on each page load
  const shapeSeed = useMemo(() => Math.random(), []);

  // Randomly assign shapes to modules on each page load
  const moduleShapes = useMemo(() => {
    const shuffledShapes = shuffleArray(ALL_SHAPES, shapeSeed);
    const shapes: Record<string, string> = {};
    ROADMAP_MODULES.forEach((module, index) => {
      shapes[module.id] = shuffledShapes[index % shuffledShapes.length];
    });
    return shapes;
  }, [shapeSeed]);

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Compute progress
  const lastCompletedIndex = useMemo(() =>
    ROADMAP_MODULES.reduce((lastIdx, module, idx) =>
      module.status === 'completed' ? idx : lastIdx, -1
    ), []);

  const progressPercent = useMemo(() =>
    lastCompletedIndex >= 0
      ? (lastCompletedIndex / (ROADMAP_MODULES.length - 1)) * 100
      : 0,
    [lastCompletedIndex]
  );

  // Get shape for module
  const getModuleShape = useCallback((module: RoadmapModule) => {
    return moduleShapes[module.id] || 'circle';
  }, [moduleShapes]);

  // Get shape color based on status
  const getShapeColor = useCallback((module: RoadmapModule) => {
    return STATUS_SHAPE_COLORS[module.status];
  }, []);

  // Shape styles - status-based color, no glow
  const getShapeStyles = useCallback((module: RoadmapModule, isMobile: boolean) => {
    const baseSize = isMobile ? 36 : 70;
    return {
      '--m3e-shape-size': `${baseSize}px`,
      width: `${baseSize}px`,
      height: `${baseSize}px`,
      flexShrink: 0,
      '--m3e-shape-container-color': getShapeColor(module),
    } as React.CSSProperties;
  }, [getShapeColor]);

  return (
    <section
      ref={containerRef}
      className="py-16 md:py-24 relative overflow-hidden"
    >
      <div className="max-w-6xl mx-auto px-4">

        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="font-display text-2xl md:text-4xl text-white mt-2 tracking-tight">
            Роадмап проекта
          </h2>
          <p className="mt-3 text-m text-[#cac4d0] max-w-xl mx-auto">
            Текущий статус разработки ключевых компонентов движка. Прогресс отображается слева.
          </p>
        </div>

        {/* Vertical Timeline */}
        <div className="relative">
          {/* Progress Track - Left Side */}
          <div className="absolute left-5 w-1 bg-white/10 rounded pointer-events-none hidden md:block"
            style={{ top: `${VERTICAL_OFFSET}px`, bottom: `${VERTICAL_OFFSET}px` }}>
            <motion.div
              className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-m3-primary to-m3-tertiary rounded"
              initial={{ scaleY: 0 }}
              animate={{ scaleY: progressPercent / 100 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: 'top' }}
            />
          </div>

          {/* Mobile Progress Bar - Top */}
          <div className="md:hidden mb-8">
            <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-m3-primary to-m3-tertiary rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
            <p className="text-xs text-[#cac4d0]/60 text-center mt-2 font-mono">
              Прогресс: {Math.round(progressPercent)}%
            </p>
          </div>

          {/* Modules List */}
          <div className="space-y-6 md:space-y-8 relative z-10">
            {ROADMAP_MODULES.map((module, index) => {
              const shapeName = getModuleShape(module);
              const shapeStyles = getShapeStyles(module, isMobile);
              const isLast = index === ROADMAP_MODULES.length - 1;

              return (
                <motion.div
                  key={module.id}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="relative"
                  style={{ position: 'relative' }}
                >
                  {/* Connector Line - visible on desktop between items */}
                  {!isLast && !isMobile && (
                    <div className="absolute left-5 w-1 bg-white/5 rounded pointer-events-none"
                      style={{ top: `${VERTICAL_OFFSET + 40}px`, bottom: `${VERTICAL_OFFSET}px` }} />
                  )}

                  {/* Shape positioned on the progress line - centered vertically on this card */}
                  {!isMobile && (
                    <div className="absolute left-5.5 top-1/2 -translate-y-1/2 -translate-x-1/2  z-10">
                      <m3e-shape
                        name={shapeName}
                        style={shapeStyles}
                        className="relative transition-all duration-300"
                      />
                    </div>
                  )}

                  <div className="flex gap-4 md:gap-6 items-start relative">
                    {/* Mobile: Shape inline before card */}
                    {isMobile && (
                      <div className="flex items-center justify-center min-w-[40px]">
                        <m3e-shape
                          name={shapeName}
                          style={shapeStyles}
                          className="relative transition-all duration-300"
                        />
                      </div>
                    )}

                    {/* Content Column - GameCard style */}
                    <div className="flex-1 min-w-0 pt-1 ml-20 md:pt-0">
                      <GameCard accent="primary" className="p-3 md:p-4">
                        {/* Header Row - Title only, no status badge */}
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-2">
                          <div className="flex items-center gap-3">
                            <h3 className="font-display text-sm md:text-base text-white">
                              {module.title}
                            </h3>
                          </div>
                        </div>

                        {/* Description - Always visible */}
                        <p className="text-sm text-[#cac4d0]/80 leading-relaxed mb-2">
                          {module.description}
                        </p>

                        {/* Tags */}
                        <div className="flex flex-wrap gap-1.5">
                          {module.tags.map(tag => (
                            <span key={tag} className="text-[10px] font-mono bg-white/5 px-2 py-1 rounded text-white/80 font-medium border border-white/5 hover:border-m3-primary/30 hover:text-white transition-colors">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </GameCard>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Mobile bottom info */}
        <div className="mt-10 text-center md:hidden">
          <p className="text-xs text-[#cac4d0]/60 font-mono">
            Прокрутите для просмотра всех модулей
          </p>
        </div>

      </div>
    </section>
  );
}

export default memo(RoadmapComponent);
