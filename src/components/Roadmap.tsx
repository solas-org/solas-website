import React, { useState, useRef, useCallback, useEffect, memo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ROADMAP_MODULES } from '../data';
import { CheckCircle2, Circle } from 'lucide-react';
import { RoadmapModule } from '../types';

function RoadmapComponent() {
  const [hoveredModuleId, setHoveredModuleId] = useState<string | null>(null);
  const [clickedModule, setClickedModule] = useState<RoadmapModule | null>(null);
  const [descMaxHeight, setDescMaxHeight] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const descMeasureRef = useRef<HTMLDivElement>(null);

  // Grab-to-scroll horizontal container logic (mobile only)
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [hasMoved, setHasMoved] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Elastic overscroll offset
  const [overscrollX, setOverscrollX] = useState(0);

  // Edge hover scrolling properties
  const scrollSpeedRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);

  // Cleanup raf on unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, []);

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Calculate max description height on mount
  useEffect(() => {
    if (descMeasureRef.current) {
      const heights = Array.from(descMeasureRef.current.children).map(child =>
        child.getBoundingClientRect().height
      );
      setDescMaxHeight(Math.max(...heights) + 8); // +8 for padding
    }
  }, []);

  const handleModuleMouseEnter = (moduleId: string) => {
    if (isDragging) return;
    setHoveredModuleId(moduleId);
  };

  const handleModuleMouseLeave = () => {
    setHoveredModuleId(null);
  };

  const startEdgeScrollLoop = useCallback(() => {
    if (rafIdRef.current) return;
    const tick = () => {
      if (scrollSpeedRef.current !== 0 && scrollRef.current && !isDragging) {
        scrollRef.current.scrollLeft += scrollSpeedRef.current;
        rafIdRef.current = requestAnimationFrame(tick);
      } else {
        rafIdRef.current = null;
      }
    };
    rafIdRef.current = requestAnimationFrame(tick);
  }, [isDragging]);

  const handleContainerMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isMobile) return;
    if (!scrollRef.current || !containerRef.current || isDragging) {
      scrollSpeedRef.current = 0;
      return;
    }
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const width = rect.width;

    const threshold = 120;
    if (mouseX < threshold && mouseX > 0) {
      const intensity = (threshold - mouseX) / threshold;
      scrollSpeedRef.current = -intensity * 55;
    } else if (mouseX > width - threshold && mouseX < width) {
      const intensity = (mouseX - (width - threshold)) / threshold;
      scrollSpeedRef.current = intensity * 55;
    } else {
      scrollSpeedRef.current = 0;
    }

    if (scrollSpeedRef.current !== 0 && !rafIdRef.current) {
      startEdgeScrollLoop();
    }
  }, [isMobile, isDragging, startEdgeScrollLoop]);

  const handleContainerMouseLeave = useCallback(() => {
    if (!isMobile) return;
    scrollSpeedRef.current = 0;
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    setIsDragging(false);
    setOverscrollX(0);
  }, [isMobile]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!isMobile) return;
    if (!scrollRef.current) return;
    setIsDragging(true);
    setHoveredModuleId(null); // Hide popup when dragging
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    scrollRef.current.style.scrollBehavior = 'auto';
    setScrollLeft(scrollRef.current.scrollLeft);
    setHasMoved(false);
  }, [isMobile]);

  const handleMouseUp = useCallback(() => {
    if (!isMobile) return;
    setIsDragging(false);
    scrollSpeedRef.current = 0;
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    setOverscrollX(0);
  }, [isMobile]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isMobile) return;
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    if (Math.abs(walk) > 4) {
      setHasMoved(true);
    }

    const targetScrollLeft = scrollLeft - walk;
    const maxScroll = scrollRef.current.scrollWidth - scrollRef.current.clientWidth;

    if (targetScrollLeft < 0) {
      scrollRef.current.scrollLeft = 0;
      const excess = -targetScrollLeft;
      const overscroll = Math.min(150, Math.pow(excess, 0.75) * 1.5);
      setOverscrollX(overscroll);
    } else if (targetScrollLeft > maxScroll) {
      scrollRef.current.scrollLeft = maxScroll;
      const excess = targetScrollLeft - maxScroll;
      const overscroll = -Math.min(150, Math.pow(excess, 0.75) * 1.5);
      setOverscrollX(overscroll);
    } else {
      scrollRef.current.scrollLeft = targetScrollLeft;
      setOverscrollX(0);
    }
  }, [isMobile, isDragging, startEdgeScrollLoop]);

  const lastCompletedIndex = ROADMAP_MODULES.reduce((lastIdx, module, idx) => {
    return module.status === 'completed' ? idx : lastIdx;
  }, -1);

  const progressPercent = lastCompletedIndex >= 0
    ? (lastCompletedIndex / (ROADMAP_MODULES.length - 1)) * 100
    : 0;

  return (
    <section
      ref={containerRef}
      onMouseMove={isMobile ? handleContainerMouseMove : undefined}
      onMouseLeave={isMobile ? handleContainerMouseLeave : undefined}
      className="py-16 md:py-24 relative overflow-hidden"
    >
      <div className="max-w-6xl mx-auto px-4">

        {/* Section Header */}
        <div className="text-center mb-6">
          <h2 className="font-display text-2xl md:text-4xl text-white mt-2 tracking-tight">
            Роадмап проекта
          </h2>
          <p className="mt-3 text-m text-[#cac4d0] max-w-xl mx-auto">
            Текущий статус разработки ключевых компонентов движка. Наведите курсор на модули, чтобы узнать подробности.
          </p>
        </div>

        {/* Hidden measurement div for description heights */}
        <div ref={descMeasureRef} className="fixed inset-x-0 -top-40 pointer-events-none opacity-0" aria-hidden="true">
          {ROADMAP_MODULES.map(module => (
            <div key={module.id} className="text-center text-xs text-[#cac4d0]/70 leading-relaxed w-52">
              {module.description}
            </div>
          ))}
        </div>

        {/* ROADMAP TIMELINE WRAPPER */}
        <div className="relative pt-0 pb-8 px-2" id="roadmap-timeline-wrapper">

          {/* Scroll Container - grab-to-scroll only on mobile */}
          <div
            ref={scrollRef}
            onMouseDown={isMobile ? handleMouseDown : undefined}
            onMouseLeave={isMobile ? handleMouseUp : undefined}
            onMouseUp={isMobile ? handleMouseUp : undefined}
            onMouseMove={isMobile ? handleMouseMove : undefined}
            onScroll={() => setHoveredModuleId(null)}
            className={`overflow-x-auto overflow-y-visible -px-40 pt-5 scroll-smooth select-none relative ${
              isMobile && isDragging ? 'cursor-grabbing' : isMobile ? 'cursor-grab' : ''
            }`}
          >
            {/* Inner stretchy container */}
            <motion.div
              className="relative flex gap-x-3 py-4 min-w-max"
              animate={{ x: overscrollX }}
              transition={isDragging ? { type: 'tween', duration: 0 } : { type: 'spring', stiffness: 350, damping: 25 }}
            >
              {/* Horizontal Track */}
              <div className="absolute top-[20px] left-[85px] right-[85px] h-1 bg-white/10 -translate-y-1/2 rounded z-0 pointer-events-none">
                <div
                  className="absolute top-0 left-0 h-full bg-gradient-to-r from-m3-primary to-m3-tertiary rounded transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {/* Points Container */}
              {ROADMAP_MODULES.map((module) => {
                const isHovered = hoveredModuleId === module.id;

                return (
                  <div
                    key={module.id}
                    id={`roadmap-point-${module.id}`}
                    className="w-44 flex-shrink-0 flex flex-col items-center relative z-10"
                  >
                    {/* Stable hit area for hover - doesn't animate */}
                    <div
                      className="absolute inset-x-0 top-0 h-[120px] cursor-pointer"
                      onMouseEnter={() => handleModuleMouseEnter(module.id)}
                      onMouseLeave={handleModuleMouseLeave}
                      onClick={() => {
                        if (hasMoved) return;
                        if (window.innerWidth < 640) setClickedModule(module);
                      }}
                    />

                    {/* Point Ball - animates but doesn't handle hover */}
                    <motion.div
                      id={`roadmap-ball-${module.id}`}
                      animate={isHovered ? { scale: 1.3 } : { scale: 1 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                      className={`w-14 h-14 rounded-full flex items-center justify-center relative z-20 shadow-xl transition-colors duration-300 mt-10 pointer-events-none ${
                        module.status === 'completed'
                          ? 'bg-m3-primary text-m3-onPrimary shadow-[0_0_15px_rgba(208,188,255,0.5)]'
                          : module.status === 'in-progress'
                          ? 'bg-m3-tertiary text-m3-onTertiary shadow-[0_0_10px_rgba(239,184,200,0.35)]'
                          : 'bg-[#1d1b20] text-slate-500 border-2 border-white/10'
                      }`}
                    >
                      {module.status === 'completed' ? (
                        <CheckCircle2 className="w-7 h-7" />
                      ) : module.status === 'in-progress' ? (
                        <span className="relative flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-m3-tertiary opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-m3-tertiary"></span>
                        </span>
                      ) : (
                        <Circle className="w-6 h-6" />
                      )}
                    </motion.div>

                    {/* Caption underneath points - animates but doesn't handle hover */}
                    <div className={`mt-7 text-center select-none pointer-events-none ${isHovered ? 'scale-105' : ''} transition-transform`}>
                      <p className={`text-m font-semibold font-sans tracking-tight ${
                        module.status === 'completed' ? 'text-white' :
                        module.status === 'in-progress' ? 'text-m3-tertiary' : 'text-[#cac4d0]/70'
                      }`}>
                        {module.title}
                      </p>
                      {/* Description appears on hover */}
                      <div className="mt-2 text-center text-xs text-[#cac4d0]/70 leading-relaxed w-47 overflow-hidden" style={{ height: descMaxHeight || 80 }}>
                        <motion.p
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: isHovered ? 1 : 0, y: isHovered ? 0 : 8 }}
                          transition={{ duration: 0.2, ease: 'easeOut' }}
                          className="whitespace-normal"
                        >
                          {module.description}
                        </motion.p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          </div>

        </div>

        {/* Mobile Info dialogue explanation */}
        <div className="mt-8 text-center sm:hidden">
          <p className="text-xs text-[#cac4d0]/60 font-mono">
            Кликните по модулям, чтобы получить информацию о плане выпуска.
          </p>
        </div>

        {/* Popup Mobile Dialog */}
        {typeof document !== 'undefined' && createPortal(
          <AnimatePresence>
            {clickedModule && (
              <div
                onClick={() => setClickedModule(null)}
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm sm:hidden"
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-sm rounded-2xl p-6 bg-m3-surface border border-white/10 text-left"
                >
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="font-display font-bold text-lg text-white">
                      {clickedModule.title}
                    </h3>
                    <button
                      id="roadmap-close-details"
                      onClick={() => setClickedModule(null)}
                      className="text-white hover:text-m3-primary p-1 bg-[#1d1b20] rounded-full"
                    >
                      ×
                    </button>
                  </div>

                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                    clickedModule.status === 'completed' ? 'bg-[#381e72] text-[#eaddff]' :
                    clickedModule.status === 'in-progress' ? 'bg-[#c084fc]/15 text-[#fb7185]' : 'bg-white/5 text-neutral-400'
                  }`}>
                    {clickedModule.status === 'completed' ? 'Готово' :
                     clickedModule.status === 'in-progress' ? 'В разработке' : 'В планах'}
                  </span>

                  <p className="text-xs text-[#cac4d0] mt-3.5 leading-relaxed">
                    {clickedModule.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {clickedModule.tags.map(tag => (
                      <span key={tag} className="text-[10px] font-mono bg-white/5 px-2 py-0.5 rounded text-white font-medium border border-white/5">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
      </div>
    </section>
  );
}

export default memo(RoadmapComponent);
