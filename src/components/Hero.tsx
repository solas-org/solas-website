import React, { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Download, BookOpen, CodeXml, GitMerge, Gamepad2, Layers } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import type { ShapeName } from '@m3e/shape';
import GameButton from './GameButton';
import { M3Shape } from './EdlShapes';

interface HeroProps {
  onDocsClick: () => void;
  onDownloadClick: () => void;
  engineVersion: string;
}

/* -------------------------------------------------------------------------- */
/*  Галерея рендеров: файлы public/hero_render/1.webp, 2.webp, 3.webp ...      */
/* -------------------------------------------------------------------------- */

/** Расширение файлов в public/hero_render/ */
const RENDER_EXT = 'webp';
/** Предохранитель: дальше этого номера не ищем */
const RENDER_MAX = 24;
const SLIDE_MS = 5200;
const renderSrc = (n: number) => `${import.meta.env.BASE_URL}hero_render/${n}.${RENDER_EXT}`;

/**
 * Количество кадров определяется по самой папке: по порядку проверяем 1.webp, 2.webp, ...
 * (HEAD-запросом, без скачивания) и останавливаемся на первом отсутствующем файле.
 * Работает и после деплоя: добавили файл в папку — кадр появился, пересборка не нужна.
 * Нумерация должна идти подряд без пропусков.
 */
function useRenderFrames() {
  const [frames, setFrames] = useState<string[]>([]);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const exists = async (src: string) => {
      try {
        const res = await fetch(src, { method: 'HEAD' });
        // SPA-хостинги на «нет файла» отдают index.html с кодом 200 — отсекаем по content-type
        return res.ok && (res.headers.get('content-type') ?? '').startsWith('image/');
      } catch {
        return false;
      }
    };
    (async () => {
      const found: string[] = [];
      for (let n = 1; n <= RENDER_MAX; n++) {
        const src = renderSrc(n);
        if (!(await exists(src))) break;
        if (cancelled) return;
        found.push(src);
        setFrames([...found]);
      }
      if (!cancelled) setDone(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { frames, done };
}

function useIsLg() {
  const [v, setV] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const f = () => setV(mq.matches);
    f();
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  return v;
}

/** Высота элемента (ResizeObserver) */
function useElementHeight<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [h, setH] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setH(el.getBoundingClientRect().height));
    ro.observe(el);
    setH(el.getBoundingClientRect().height);
    return () => ro.disconnect();
  }, []);
  return [ref, h] as const;
}

/* -------------------------------------------------------------------------- */
/*  Динамические цвета M3 (CSS-переменные темы, hex — запасной вариант)       */
/* -------------------------------------------------------------------------- */

const m3 = (role: string, fallback: string) => `var(--color-m3-${role}, ${fallback})`;
const mix = (color: string, pct: number, into = 'transparent') => `color-mix(in srgb, ${color} ${pct}%, ${into})`;

const T = {
  // данные -> tertiary
  data: m3('tertiary', '#EFB8C8'),
  onData: m3('onTertiary', '#492532'),
  dataBox: m3('tertiaryContainer', '#633B48'),
  onDataBox: m3('onTertiaryContainer', '#FFD8E4'),
  // логика -> primary
  logic: m3('primary', '#D0BCFF'),
  onLogic: m3('onPrimary', '#381E72'),
  logicBox: m3('primaryContainer', '#4F378B'),
  onLogicBox: m3('onPrimaryContainer', '#EADDFF'),
  // сущность / графика -> secondary
  entity: m3('secondary', '#CCC2DC'),
  onEntity: m3('onSecondary', '#332D41'),
  entityBox: m3('secondaryContainer', '#4A4458'),
  onEntityBox: m3('onSecondaryContainer', '#E8DEF8'),
};

// производные: оттенки внутри своих контейнеров
const DECOR = {
  logicOnBox: mix(T.logic, 30, T.logicBox),
};

const FLEX: React.CSSProperties = { fontFamily: "var(--font-display)" };
const H3_VAR = "'wght' 750, 'wdth' 100, 'opsz' 72";

/* -------------------------------------------------------------------------- */
/*  Помощники                                                                 */
/* -------------------------------------------------------------------------- */

function Spin({ sec, children, className = 'absolute inset-0' }: { sec: number; children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      animate={reduced ? undefined : { rotate: sec > 0 ? 360 : -360 }}
      transition={{ repeat: Infinity, ease: 'linear', duration: Math.abs(sec) }}
    >
      {children}
    </motion.div>
  );
}

/** Иконка внутри фигуры; фигура морфится и поворачивается, когда карточка в hover. */
const ShapeIcon = memo(function ShapeIcon({
  rest,
  active,
  hovered,
  color,
  ink,
  children,
}: {
  rest: ShapeName;
  active: ShapeName;
  hovered: boolean;
  color: string;
  ink: string;
  children: ReactNode;
}) {
  return (
    <div className="relative w-16 h-16 shrink-0">
      <motion.div
        className="absolute inset-0"
        animate={{ rotate: hovered ? 45 : 0, scale: hovered ? 1.12 : 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 12 }}
      >
        <M3Shape name={hovered ? active : rest} color={color} morphMs={800} />
      </motion.div>
      <div className="absolute inset-0 flex items-center justify-center" style={{ color: ink }}>
        {children}
      </div>
    </div>
  );
});

/** Карточка бенто: свой цвет контейнера, свой радиус, hover отдаётся детям. */
function BentoCard({
  id,
  className,
  bg,
  fg,
  children,
}: {
  id: string;
  className: string;
  bg: string;
  fg: string;
  children: (hovered: boolean) => ReactNode;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      id={id}
      className={`relative overflow-hidden flex flex-col p-8 md:p-10 ${className}`}
      style={{ background: bg, color: fg }}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      {children(hovered)}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Галерея рендеров                                                          */
/* -------------------------------------------------------------------------- */

const BADGE_SHAPES: ShapeName[] = ['soft-burst', '9-sided-cookie', 'flower', 'sunny', 'very-sunny', '12-sided-cookie'];
const THUMBS_VISIBLE = 6; // сколько миниатюр помещается в ряд, остальные — прокрутка
const THUMB_GAP = 8; // px
const THUMB_PAD = 6; // px, место под обводку активной миниатюры

/**
 * Если задан targetHeight (десктоп), галерея целиком (кадр 16:9 + ряд миниатюр) подгоняется
 * под эту высоту — по высоте блока «заголовок + подпись». Ширина не превышает колонку.
 */
const RenderGallery = memo(function RenderGallery({ frames, done, targetHeight }: { frames: string[]; done: boolean; targetHeight?: number }) {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const count = frames.length;
  const k = Math.min(Math.max(count, 1), THUMBS_VISIBLE);

  // автопролистывание; выбор кадра или смена паузы перезапускает таймер
  useEffect(() => {
    if (reduced || paused || count < 2) return;
    const id = window.setTimeout(() => setActive(i => (i + 1) % count), SLIDE_MS);
    return () => window.clearTimeout(id);
  }, [active, paused, reduced, count]);

  // активная миниатюра — по центру ряда (прокрутка только внутри ряда, страница не двигается)
  useEffect(() => {
    const box = thumbsRef.current;
    const el = box?.children[active] as HTMLElement | undefined;
    if (!box || !el) return;
    box.scrollTo({ left: Math.max(0, el.offsetLeft - (box.clientWidth - el.clientWidth) / 2), behavior: reduced ? 'auto' : 'smooth' });
  }, [active, reduced]);

  // ширина, при которой кадр + миниатюры дают ровно targetHeight
  const width = useMemo(() => {
    if (!targetHeight) return undefined;
    const extra = THUMB_PAD; // отступ над миниатюрами + паддинг ряда
    const thumbsOverhead = (9 / 16) * ((THUMB_PAD * 2 + THUMB_GAP * (k - 1)) / k);
    const w = ((targetHeight - extra + thumbsOverhead) * 16) / (9 * (1 + 1 / k));
    return Math.max(w, 300);
  }, [targetHeight, k]);

  if (done && count === 0) return null; // папка пуста — галерею не показываем

  return (
    <motion.div
      className="relative w-full"
      style={width ? { width: `min(100%, ${Math.round(width)}px)` } : undefined}
      role="group"
      aria-roledescription="carousel"
      aria-label="Рендеры Solas Engine"
      initial={reduced ? false : { opacity: 0, scale: 0.92, rotate: -2 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 70, damping: 14, delay: 0.35 }}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* счётчик: фигура меняется с каждым кадром */}
      <div className="absolute -top-5 -right-2 sm:-right-4 w-16 h-16 z-10 pointer-events-none" aria-hidden>
        <M3Shape name={BADGE_SHAPES[active % BADGE_SHAPES.length]} color={T.logic} morphMs={900} />
        <div className="absolute inset-0 flex items-center justify-center" style={{ color: T.onLogic, ...FLEX, fontVariationSettings: "'wght' 800, 'opsz' 32" }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={active} className="text-xl" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: 0.18 }}>
              {count ? active + 1 : ''}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>

      {/* кадр 16:9 */}
      <div
        className={`relative aspect-video overflow-hidden rounded-[3rem_1rem_3rem_1rem] md:rounded-[4.5rem_1.25rem_4.5rem_1.25rem] ${count ? '' : 'animate-pulse'}`}
        style={{ background: T.logicBox }}
      >
        {frames.map((src, i) => (
          <motion.img
            key={src}
            src={src}
            alt={`Рендер Solas Engine, кадр ${i + 1} из ${count}`}
            aria-hidden={i !== active}
            loading={i === 0 ? 'eager' : 'lazy'}
            decoding="async"
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover"
            initial={false}
            animate={{ opacity: i === active ? 1 : 0, scale: i === active ? 1 : 1.08 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          />
        ))}
      </div>

      {/* миниатюры 16:9: активная «округляется»; если кадров больше, чем влезает — ряд прокручивается */}
      <div
        ref={thumbsRef}
        className="relative mt-4 grid overflow-x-auto"
        style={{
          gridAutoFlow: 'column',
          gridAutoColumns: `calc((100% - ${THUMB_GAP * (k - 1)}px) / ${k})`,
          gap: THUMB_GAP,
          padding: THUMB_PAD,
          scrollbarWidth: 'none',
          minHeight: count ? undefined : 0,
        }}
      >
        {frames.map((src, i) => {
          const on = i === active;
          return (
            <motion.button
              key={src}
              type="button"
              aria-label={`Показать кадр ${i + 1}`}
              aria-current={on}
              onClick={() => setActive(i)}
              className="relative aspect-video overflow-hidden cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 transition-shadow"
              style={{ background: T.logicBox, outlineColor: T.logic, boxShadow: on ? `0 0 0 3px ${T.logic}` : '0 0 0 0 transparent' }}
              animate={{ borderRadius: on ? '1rem' : '0.45rem', opacity: on ? 1 : 0.6 }}
              whileHover={{ opacity: 1, scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            >
              <img src={src} alt="" loading="lazy" decoding="async" draggable={false} className="w-full h-full object-cover" />
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
});

/* -------------------------------------------------------------------------- */
/*  Звёздочки вокруг заголовка (из исходного варианта)                        */
/* -------------------------------------------------------------------------- */

const Sparkle = memo(function Sparkle({ style }: { style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg" style={style}>
      <path d="M93.781 51.578C95 50.969 96 49.359 96 48c0-1.375-1-2.969-2.219-3.578 0 0-22.868-1.514-31.781-10.422-8.915-8.91-10.438-31.781-10.438-31.781C50.969 1 49.375 0 48 0s-2.969 1-3.594 2.219c0 0-1.5 22.87-10.406 31.781-8.908 8.913-31.781 10.422-31.781 10.422C1 45.031 0 46.625 0 48c0 1.359 1 2.969 2.219 3.578 0 0 22.873 1.51 31.781 10.422 8.906 8.911 10.406 31.781 10.406 31.781C45.031 95 46.625 96 48 96s2.969-1 3.562-2.219c0 0 1.523-22.871 10.438-31.781 8.913-8.908 31.781-10.422 31.781-10.422Z" />
    </svg>
  );
});

const SPARKLE_POSITIONS = [
  { x: -2, y: 15, s: 1.1, d: 1 },
  { x: 20, y: 90, s: 1.3, d: 2 },
  { x: 50, y: 5, s: 1.2, d: 3 },
  { x: 80, y: 85, s: 1.0, d: 2 },
  { x: 102, y: 20, s: 0.9, d: 4 },
] as const;

const TITLE = 'Создавайте геймплей, не тратьте годы на дебаг';

/* -------------------------------------------------------------------------- */
/*  Hero                                                                      */
/* -------------------------------------------------------------------------- */

function HeroComponent({ onDocsClick, onDownloadClick, engineVersion }: HeroProps) {
  const { frames, done } = useRenderFrames();
  const isLg = useIsLg();
  // высота блока «заголовок + подпись» — по ней подгоняется галерея
  const [textRef, textHeight] = useElementHeight<HTMLDivElement>();

  const sparkles = useMemo(
    () =>
      SPARKLE_POSITIONS.map((pos, i) => (
        <Sparkle key={i} style={{ '--x': pos.x, '--y': pos.y, '--s': pos.s, '--d': pos.d } as React.CSSProperties} />
      )),
    [],
  );

  return (
    <section className="relative overflow-hidden px-4 pt-10 pb-20 md:pt-20 md:pb-28">
      <div className="mx-auto max-w-6xl text-left grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-10 items-start">
        {/* Заголовок + подпись: расстояние между ними уменьшено */}
        <div ref={textRef} className="lg:col-start-1 lg:row-start-1 order-1">
          <motion.h1
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:text-6xl leading-[1.1] text-white tracking-tight max-w-4xl"
            style={{ ...FLEX, fontVariationSettings: "'wght' 820, 'wdth' 104, 'opsz' 144" }}
          >
            <div className="crystal-glow-container">
              {sparkles}
              <div className="crystal-glow-text-base">{TITLE}</div>
              <div className="crystal-glow-text-glare" aria-hidden="true">{TITLE}</div>
            </div>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 text-sm sm:text-base md:text-lg text-[#cac4d0] max-w-xl leading-relaxed"
          >
            <span className="font-semibold text-white">Solas</span> — высокопроизводительный игровой движок с открытым исходным кодом для инди-разработчиков, написанный на современном .NET. Совмещает интуитивный Data-oriented подход, максимальное удобство разработки, инновационный рендер. Он по настоящему ваш!
          </motion.p>
        </div>

        {/* Галерея: справа, сверху вровень с заголовком, по высоте = заголовок + подпись */}
        <div className="lg:col-start-2 lg:row-start-1 lg:row-span-2 order-3 flex lg:justify-end pt-4 lg:pt-5">
          <RenderGallery frames={frames} done={done} targetHeight={isLg && textHeight ? textHeight : undefined} />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-6xl mx-auto flex sm:items-center gap-4"
      >
        <GameButton id="hero-download-btn-xl" onClick={onDownloadClick} variant="primary" className="px-8 py-4 text-sm sm:text-base">
          <Download className="w-5 h-5" />
          Установить SDK v{engineVersion}
        </GameButton>
        <GameButton id="hero-docs-btn-xl" onClick={onDocsClick} variant="outline" className="px-8 py-4 text-sm sm:text-base">
          <BookOpen className="w-5 h-5 text-m3-primary" />
          Документация
        </GameButton>
      </motion.div>

      {/* Бенто: у каждой карточки свой цвет, свой «характер» углов и своя фигура */}
      <div className="mx-auto mt-24 md:mt-32 w-full max-w-6xl text-left grid grid-cols-1 md:grid-cols-20 gap-4 md:gap-5">
        {/* 1. DX — шестерёнка */}
        <BentoCard
          id="hero-core-card-1"
          bg={T.logicBox}
          fg={T.onLogicBox}
          className="md:col-span-8 min-h-[22rem] rounded-[3rem_1rem_3rem_1rem] md:rounded-[4.5rem_1.25rem_4.5rem_1.25rem]"
        >
          {hovered => (
            <>
              <div className="absolute -right-16 -bottom-16 w-64 h-64 pointer-events-none" aria-hidden>
                <Spin sec={60}>
                  <M3Shape name={hovered ? 'very-sunny' : 'sunny'} color={DECOR.logicOnBox} morphMs={1100} />
                </Spin>
              </div>
              <div className="relative z-10 flex flex-col flex-1">
                <ShapeIcon rest="9-sided-cookie" active="sunny" hovered={hovered} color={T.logic} ink={T.onLogic}>
                  <CodeXml className="w-7 h-7" />
                </ShapeIcon>
                <h3 className="mt-8 mb-3 text-3xl sm:text-4xl leading-tight tracking-tight" style={{ ...FLEX, fontVariationSettings: H3_VAR }}>
                  Удобство разработки (DX)
                </h3>
                <p className="leading-relaxed pb-20">
                  Понятный flow разработки, изоляция и иерархия пространств, автоматическое внедрение зависимостей, встроенная многопоточность и эффективное получение объектов по компонентам – всё, чтобы разработчикам было максимально комфортно создавать геймплей.
                </p>
              </div>
            </>
          )}
        </BentoCard>

        {/* 2. Данные и логика — сущность между ними */}
        <BentoCard
          id="hero-core-card-3"
          bg={T.dataBox}
          fg={T.onDataBox}
          className="md:col-span-12 rounded-[1rem_3rem_1rem_3rem] md:rounded-[1.25rem_4.5rem_1.25rem_4.5rem]"
        >
          {hovered => (
            <div className="relative z-10 flex flex-col flex-1">
              <ShapeIcon rest="6-sided-cookie" active="flower" hovered={hovered} color={T.data} ink={T.onData}>
                <Gamepad2 className="w-7 h-7" />
              </ShapeIcon>
              <h3 className="mt-8 mb-3 text-3xl sm:text-4xl leading-tight tracking-tight" style={{ ...FLEX, fontVariationSettings: H3_VAR }}>
                Разделение данных и логики
              </h3>
              <p className="leading-relaxed max-w-2xl">
                Solas использует современный Data-Oriented подход, разделяя данные, логику и сущности. Все, что вам нужно сделать – наследоваться от подходящего C# интерфейса. Максимально оптимизирован благодаря генерации кода, максимально удобен благодаря грамотному дизайну – баланс, который вы заслужили.
              </p>

              {/* данные | сущность | логика: при наведении подтягиваются к центру */}
              <div className="relative w-full h-32 mt-auto pt-8 mb-[-0.5rem]" aria-hidden>
                <motion.div
                  className="absolute left-1/2 top-1/2 w-20 h-20 -mt-10 -ml-10"
                  animate={{ x: hovered ? -84 : -150, rotate: hovered ? 120 : 0 }}
                  transition={{ type: 'spring', stiffness: 120, damping: 11 }}
                >
                  <M3Shape name={hovered ? 'soft-burst' : 'pixel-circle'} color={T.data} morphMs={900} />
                </motion.div>
                <motion.div
                  className="absolute left-1/2 top-1/2 w-28 h-28 -mt-14 -ml-14"
                  animate={{ scale: hovered ? 1.12 : 1 }}
                  transition={{ type: 'spring', stiffness: 160, damping: 10 }}
                >
                  <Spin sec={40}>
                    <M3Shape name={hovered ? 'flower' : '6-sided-cookie'} color={T.entity} morphMs={1000} />
                  </Spin>
                </motion.div>
                <motion.div
                  className="absolute left-1/2 top-1/2 w-20 h-20 -mt-10 -ml-10"
                  animate={{ x: hovered ? 84 : 150, rotate: hovered ? -120 : 0 }}
                  transition={{ type: 'spring', stiffness: 120, damping: 11 }}
                >
                  <M3Shape name={hovered ? 'very-sunny' : 'sunny'} color={T.logic} morphMs={900} />
                </motion.div>
              </div>
            </div>
          )}
        </BentoCard>

        {/* 3. Графика — слои материала накладываются друг на друга */}
        <BentoCard
          id="hero-core-card-graphics"
          bg={T.entityBox}
          fg={T.onEntityBox}
          className="md:col-span-12 min-h-[22rem] rounded-[3rem_1rem_1rem_3rem] md:rounded-[7rem_1.25rem_1.25rem_7rem]"
        >
          {hovered => (
            <div className="relative z-10 flex flex-col md:flex-row md:items-center gap-8 flex-1 md:pl-4">
              <div className="flex flex-col flex-1">
                <ShapeIcon rest="flower" active="soft-burst" hovered={hovered} color={T.entity} ink={T.onEntity}>
                  <Layers className="w-7 h-7" />
                </ShapeIcon>
                <h3 className="mt-8 mb-3 text-3xl sm:text-4xl leading-tight tracking-tight" style={{ ...FLEX, fontVariationSettings: H3_VAR }}>
                  Инновационный подход к графике
                </h3>
                <p className="leading-relaxed">
                  Вся графика = материалы. Вместо создания отдельного шейдера под каждый новый материал, Solas предлагает удобную систему компонентов-шейдеров, которые можно накладывать на друг друга, получая уникальные эффекты. А синхронизация таких компонентов с C# позволяет анимировать шейдеры без страха указать неправильную строку.
                </p>
              </div>

              {/* три «слоя-шейдера»: в покое слиты, при наведении расходятся; смешение цветов показывает итоговый эффект */}
              <div className="relative w-56 h-56 shrink-0 mx-auto md:mx-0" aria-hidden>
                {[
                  { rest: 'flower', on: 'soft-burst', color: T.logic, spin: 46, from: { x: -26, y: -18, rotate: 0 }, to: { x: -64, y: -30, rotate: -20 } },
                  { rest: '9-sided-cookie', on: 'sunny', color: T.data, spin: -38, from: { x: 24, y: -4, rotate: 0 }, to: { x: 62, y: 8, rotate: 16 } },
                  { rest: 'soft-burst', on: 'very-sunny', color: T.onEntityBox, spin: 58, from: { x: 0, y: 26, rotate: 0 }, to: { x: 0, y: 62, rotate: 24 } },
                ].map((l, i) => (
                  <motion.div
                    key={i}
                    className="absolute left-1/2 top-1/2 w-36 h-36 -ml-[4.5rem] -mt-[4.5rem]"
                    style={{ mixBlendMode: 'screen', opacity: 0.88 }}
                    animate={hovered ? l.to : l.from}
                    transition={{ type: 'spring', stiffness: 90, damping: 12, delay: i * 0.05 }}
                  >
                    <Spin sec={l.spin}>
                      <M3Shape name={(hovered ? l.on : l.rest) as ShapeName} color={l.color} morphMs={1000} />
                    </Spin>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </BentoCard>

        {/* 4. Git — две формы сливаются в одну */}
        <BentoCard
          id="hero-core-card-2"
          bg={T.logicBox}
          fg={T.onLogicBox}
          className="md:col-span-8 min-h-[22rem] rounded-[1rem_1rem_3.5rem_1rem] md:rounded-[1.25rem_1.25rem_5rem_1.25rem]"
        >
          {hovered => (
            <>
              <div className="absolute right-6 bottom-6 w-48 h-24 pointer-events-none" aria-hidden>
                <motion.div
                  className="absolute left-1/2 top-1/2 w-20 h-20 -mt-10 -ml-10"
                  animate={{ x: hovered ? -8 : -46, rotate: hovered ? 90 : 0 }}
                  transition={{ type: 'spring', stiffness: 140, damping: 12 }}
                >
                  <M3Shape name={hovered ? 'puffy' : 'pixel-circle'} color={T.logic} morphMs={900} />
                </motion.div>
                <motion.div
                  className="absolute left-1/2 top-1/2 w-20 h-20 -mt-10 -ml-10"
                  animate={{ x: hovered ? 8 : 46, rotate: hovered ? -90 : 0 }}
                  transition={{ type: 'spring', stiffness: 140, damping: 12 }}
                >
                  <M3Shape name={hovered ? 'puffy' : 'pixel-circle'} color={DECOR.logicOnBox} morphMs={900} />
                </motion.div>
              </div>
              <div className="relative z-10 flex flex-col flex-1">
                <ShapeIcon rest="puffy" active="soft-burst" hovered={hovered} color={T.logic} ink={T.onLogic}>
                  <GitMerge className="w-7 h-7" />
                </ShapeIcon>
                <h3 className="mt-8 mb-3 text-3xl sm:text-4xl leading-tight tracking-tight" style={{ ...FLEX, fontVariationSettings: H3_VAR }}>
                  Простые слияния в Git
                </h3>
                <p className="leading-relaxed pb-24">
                  Вместо огромных и нечитаемых сцен в формате YAML, Solas хранит данные в максимально компактном виде, сохраняя только то, что вам нужно. Вы можете выбрать заготовленные сериализаторы (JSON/Binary) или даже написать свой!
                </p>
              </div>
            </>
          )}
        </BentoCard>
      </div>
    </section>
  );
}

export default memo(HeroComponent);
