import React, { createElement, memo, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { motion, AnimatePresence, useAnimationControls, useReducedMotion } from 'motion/react';
import { Settings, Database, Cpu, Component } from 'lucide-react';
import '@m3e/shape'; // регистрирует <m3e-shape>
import type { ShapeName } from '@m3e/shape';
import type { EntityType } from '../types';

/* -------------------------------------------------------------------------- */
/*  Базовый слой: обёртка над <m3e-shape>                                      */
/* -------------------------------------------------------------------------- */

/** Пружинный easing (демпфированная пружина, лёгкий перелёт ~9%). Сгенерирован из x(t) затухающего осциллятора. */
const SPRING =
  'linear(0, 0.15, 0.447, 0.734, 0.941, 1.054, 1.093, 1.087, 1.061, 1.032, 1.01, 0.997, 0.992, 0.991, 0.993, 0.996, 0.999, 1, 1.001, 1.001, 1.001, 1, 1, 1, 1)';

type ShapeProps = {
  name: ShapeName;
  color: string;
  /** длительность морфинга clip-path, мс */
  morphMs?: number;
  style?: CSSProperties;
};

/**
 * <m3e-shape> заполняет родителя на 100%. Размер задаётся контейнером.
 * Через createElement, чтобы не зависеть от JSX-типизации кастомных элементов (React 18/19).
 */
export const M3Shape = memo(function M3Shape({ name, color, morphMs = 1000, style }: ShapeProps) {
  return createElement('m3e-shape', {
    name,
    style: {
      display: 'block',
      width: '100%',
      height: '100%',
      '--m3e-shape-size': '100%',
      '--m3e-shape-container-color': color,
      '--m3e-shape-transition': `clip-path ${morphMs}ms ${SPRING}, background-color 700ms ease`,
      ...style,
    } as CSSProperties,
  });
});

/** Циклически меняет имя фигуры -> m3e-shape сам плавно морфит между ними. */
function useShapeCycle(names: readonly ShapeName[], interval = 3000, offset = 0): ShapeName {
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  const sig = names.join('|');

  useEffect(() => setI(0), [sig]);

  useEffect(() => {
    if (reduced || names.length < 2) return;
    let iv: number | undefined;
    const t = window.setTimeout(() => {
      iv = window.setInterval(() => setI(v => v + 1), interval);
    }, offset);
    return () => {
      window.clearTimeout(t);
      if (iv) window.clearInterval(iv);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, interval, offset, reduced]);

  return names[i % names.length];
}

export const CyclingShape = memo(function CyclingShape({
  names,
  color,
  interval,
  offset,
  morphMs,
}: {
  names: readonly ShapeName[];
  color: string;
  interval?: number;
  offset?: number;
  morphMs?: number;
}) {
  const name = useShapeCycle(names, interval, offset);
  return <M3Shape name={name} color={color} morphMs={morphMs} />;
});

/* -------------------------------------------------------------------------- */
/*  Палитра и композиции по типам сущности                                     */
/* -------------------------------------------------------------------------- */

type StageType = EntityType | 'Empty';

/** M3-роль из темы (CSS-переменная), hex — запасной вариант, если токена нет */
export const m3 = (role: string, fallback: string) => `var(--color-m3-${role}, ${fallback})`;
export const mix = (color: string, pct: number, into = 'transparent') => `color-mix(in srgb, ${color} ${pct}%, ${into})`;

/**
 * Цвета типов сущности — те же роли, что у кнопок выбора типа:
 *   Config      -> tertiary
 *   System      -> primary
 *   Composition -> secondary
 */
const TERTIARY = m3('tertiary', '#EFB8C8');
const PRIMARY = m3('primary', '#D0BCFF');
const SECONDARY = m3('secondary', '#CCC2DC');

const C = {
  tertiary: TERTIARY,
  tertiaryLight: mix(TERTIARY, 55, 'white'),
  tertiaryDeep: mix(TERTIARY, 65, m3('tertiaryContainer', '#633B48')),
  primary: PRIMARY,
  primaryLight: mix(PRIMARY, 55, 'white'),
  primaryDeep: mix(PRIMARY, 65, m3('primaryContainer', '#4F378B')),
  secondary: SECONDARY,
  secondaryLight: mix(SECONDARY, 55, 'white'),
};

const INK = {
  tertiary: m3('onTertiary', '#492532'),
  primary: m3('onPrimary', '#381E72'),
  secondary: m3('onSecondary', '#332D41'),
};

type SlotTheme = { names: readonly ShapeName[]; color: string; scale: number; opacity: number; interval?: number; offset?: number };

type Theme = {
  back: SlotTheme;
  mid: SlotTheme;
  core: SlotTheme;
  ink: string; // цвет иконки/подписи на ядре
};

const THEMES: Record<StageType, Theme> = {
  Empty: {
    back: { names: ['circle', '12-sided-cookie'], color: 'rgba(255,255,255,0.035)', scale: 0.95, opacity: 1, interval: 4200 },
    mid: { names: ['circle'], color: 'rgba(255,255,255,0.03)', scale: 0.5, opacity: 0 },
    core: { names: ['circle', 'pixel-circle', 'circle', '12-sided-cookie'], color: 'rgba(255,255,255,0.08)', scale: 0.6, opacity: 1, interval: 3400 },
    ink: '#8d8796',
  },
  Config: {
    back: { names: ['soft-burst', 'flower', 'puffy'], color: mix(C.tertiary, 14), scale: 1, opacity: 1, interval: 3800 },
    mid: { names: ['4-leaf-clover', 'puffy', '4-sided-cookie'], color: mix(C.tertiary, 24), scale: 0.8, opacity: 1, interval: 3200, offset: 500 },
    core: { names: ['puffy', 'bun', '4-sided-cookie', 'puffy-diamond'], color: C.tertiary, scale: 0.62, opacity: 1, interval: 2800, offset: 900 },
    ink: INK.tertiary,
  },
  System: {
    back: { names: ['very-sunny', 'sunny'], color: mix(C.primary, 13), scale: 1, opacity: 1, interval: 3600 },
    mid: { names: ['9-sided-cookie', 'sunny', 'hexagon'], color: mix(C.primary, 20), scale: 0.8, opacity: 1, interval: 3000, offset: 400 },
    core: { names: ['sunny', '9-sided-cookie', 'very-sunny', 'hexagon'], color: C.primary, scale: 0.62, opacity: 1, interval: 2600, offset: 800 },
    ink: INK.primary,
  },
  Composition: {
    back: { names: ['burst', 'soft-burst', 'very-sunny'], color: mix(C.secondary, 14), scale: 1, opacity: 1, interval: 3400 },
    mid: { names: ['flower', '8-leaf-clover', 'soft-burst'], color: mix(C.secondary, 24), scale: 0.8, opacity: 1, interval: 3000, offset: 600 },
    core: { names: ['6-sided-cookie', 'flower', '12-sided-cookie', '7-sided-cookie'], color: C.secondary, scale: 0.62, opacity: 1, interval: 2700, offset: 1000 },
    ink: INK.secondary,
  },
};

/* -------------------------------------------------------------------------- */
/*  Слои сцены                                                                 */
/* -------------------------------------------------------------------------- */

const STAGE_SPRING = { type: 'spring', stiffness: 90, damping: 11, mass: 0.9 } as const;

/** Постоянный слой: масштаб/прозрачность — пружиной, вращение — константой (чтобы не было рывков при смене типа). */
function Slot({ theme, spinSec, z }: { theme: SlotTheme; spinSec: number; z: number }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className="absolute inset-0 pointer-events-none"
      style={{ zIndex: z }}
      animate={{ scale: theme.scale, opacity: theme.opacity }}
      transition={STAGE_SPRING}
    >
      <motion.div
        className="absolute inset-0"
        animate={reduced ? undefined : { rotate: spinSec > 0 ? 360 : -360 }}
        transition={{ repeat: Infinity, ease: 'linear', duration: Math.abs(spinSec) }}
      >
        <CyclingShape names={theme.names} color={theme.color} interval={theme.interval} offset={theme.offset} />
      </motion.div>
    </motion.div>
  );
}

type SatelliteProps = {
  /** стартовый угол, градусы (0 = сверху) */
  angle?: number;
  /** радиус орбиты, доля от размера сцены (0.5 = край) */
  radius: number;
  /** размер фигуры, доля от размера сцены */
  size: number;
  /** период обращения по орбите, сек (знак = направление). Без значения — спутник неподвижен. */
  orbit?: number;
  /** период собственного вращения, сек (знак = направление) */
  spin?: number;
  delay?: number;
  children: ReactNode;
};

/** Спутник: вылетает из центра пружиной, затем живёт по орбите. */
function Satellite({ angle = 0, radius, size, orbit, spin, delay = 0, children }: SatelliteProps) {
  const reduced = useReducedMotion();
  const dir = orbit && orbit < 0 ? -1 : 1;

  return (
    <motion.div
      className="absolute inset-0 pointer-events-none"
      style={{ zIndex: 5 }}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0, transition: { duration: 0.35, ease: 'easeIn' } }}
      transition={{ type: 'spring', stiffness: 110, damping: 10, delay }}
    >
      <motion.div
        className="absolute inset-0"
        style={orbit ? undefined : { rotate: angle }}
        initial={orbit ? { rotate: angle } : undefined}
        animate={orbit && !reduced ? { rotate: [angle, angle + 360 * dir] } : orbit ? { rotate: angle } : undefined}
        transition={{ repeat: Infinity, ease: 'linear', duration: Math.abs(orbit ?? 1) }}
      >
        <div
          className="absolute"
          style={{
            left: '50%',
            top: `${(0.5 - radius) * 100}%`,
            width: `${size * 100}%`,
            aspectRatio: '1 / 1',
            transform: 'translate(-50%, -50%)',
          }}
        >
          <motion.div
            className="w-full h-full"
            animate={spin && !reduced ? { rotate: spin > 0 ? 360 : -360 } : undefined}
            transition={{ repeat: Infinity, ease: 'linear', duration: Math.abs(spin ?? 1) }}
          >
            {children}
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** Декор (спутники) для каждого типа. */
function Decor({ type }: { type: StageType }) {
  switch (type) {
    case 'Empty':
      return (
        <>
          <Satellite key="e1" radius={0.47} size={0.07} orbit={42} angle={0}>
            <M3Shape name="circle" color="rgba(255,255,255,0.13)" />
          </Satellite>
          <Satellite key="e2" radius={0.47} size={0.05} orbit={-58} angle={170} delay={0.1}>
            <M3Shape name="circle" color="rgba(255,255,255,0.1)" />
          </Satellite>
        </>
      );

    case 'Config':
      // «биты данных»: пиксельные кружки, которые сами перетекают в квадраты и ромбы
      return (
        <>
          <Satellite key="c1" radius={0.5} size={0.13} orbit={16} angle={0} spin={9}>
            <CyclingShape names={['pixel-circle', 'square', 'diamond']} color={C.tertiary} interval={2600} />
          </Satellite>
          <Satellite key="c2" radius={0.5} size={0.1} orbit={16} angle={120} spin={-7} delay={0.08}>
            <CyclingShape names={['pixel-circle', 'diamond', 'square']} color={C.tertiaryLight} interval={2600} offset={700} />
          </Satellite>
          <Satellite key="c3" radius={0.5} size={0.08} orbit={16} angle={240} spin={6} delay={0.16}>
            <CyclingShape names={['square', 'pixel-circle', 'diamond']} color={C.tertiaryDeep} interval={2600} offset={1400} />
          </Satellite>
        </>
      );

    case 'System':
      // «шестерёнки»: sunny/very-sunny вращаются в противоход ядру
      return (
        <>
          <Satellite key="s1" radius={0.5} size={0.26} angle={-42} spin={-7}>
            <CyclingShape names={['sunny', 'very-sunny']} color={C.primaryDeep} interval={3200} />
          </Satellite>
          <Satellite key="s2" radius={0.48} size={0.19} angle={140} spin={6} delay={0.1}>
            <CyclingShape names={['very-sunny', 'sunny']} color={C.primaryLight} interval={3200} offset={800} />
          </Satellite>
          <Satellite key="s3" radius={0.52} size={0.08} orbit={22} angle={60} delay={0.2}>
            <CyclingShape names={['hexagon', 'pentagon', 'diamond']} color={C.primary} interval={2200} />
          </Satellite>
        </>
      );

    case 'Composition':
      // данные (розовые) и логика (фиолетовая) обращаются вокруг общего ядра
      return (
        <>
          <Satellite key="m1" radius={0.5} size={0.16} orbit={10} angle={0} spin={8}>
            <CyclingShape names={['pixel-circle', 'puffy', 'pixel-circle', 'square']} color={C.tertiary} interval={2400} />
          </Satellite>
          <Satellite key="m2" radius={0.5} size={0.19} orbit={10} angle={180} spin={-6} delay={0.1}>
            <CyclingShape names={['sunny', '9-sided-cookie', 'sunny', 'very-sunny']} color={C.primary} interval={2400} offset={600} />
          </Satellite>
          <Satellite key="m3" radius={0.5} size={0.06} orbit={-18} angle={90} delay={0.2}>
            <M3Shape name="circle" color={C.secondary} />
          </Satellite>
          <Satellite key="m4" radius={0.5} size={0.09} orbit={-18} angle={270} spin={5} delay={0.25}>
            <CyclingShape names={['4-leaf-clover', 'diamond', '4-leaf-clover']} color={C.secondaryLight} interval={2000} />
          </Satellite>
        </>
      );
  }
}

const ICONS: Record<StageType, ReactNode> = {
  Empty: <Settings className="w-9 h-9" />,
  Config: <Database className="w-11 h-11" />,
  System: <Cpu className="w-11 h-11" />,
  Composition: <Component className="w-11 h-11" />,
};

/* -------------------------------------------------------------------------- */
/*  Публичные компоненты                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Сцена-визуализатор сущности: три постоянных слоя (back / mid / core), которые морфятся
 * между типами, + набор спутников для каждого типа.
 * Реакция на добавление/удаление компонента — «толчок» всей сцены.
 */
export const EdlEntityStage = memo(function EdlEntityStage({
  entityType,
  componentCount,
}: {
  entityType: StageType;
  componentCount: number;
}) {
  const theme = THEMES[entityType];
  const kick = useAnimationControls();
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    kick.start({ scale: [1, 1.1, 0.97, 1], transition: { duration: 0.6, ease: 'easeOut' } });
  }, [componentCount, kick, reduced]);

  return (
    <motion.div animate={kick} className="relative w-60 h-60 my-4 mx-auto z-10" id="orb-visualizer-container">
      <Slot theme={theme.back} spinSec={44} z={1} />
      <Slot theme={theme.mid} spinSec={-30} z={2} />
      <Slot theme={theme.core} spinSec={70} z={3} />

      <AnimatePresence>
        <Decor key={entityType} type={entityType} />
      </AnimatePresence>

      {/* иконка + подпись по центру ядра */}
      <div className="absolute inset-0 flex flex-col items-center justify-center z-10 pointer-events-none">
        <AnimatePresence mode="wait">
          <motion.div
            key={entityType}
            className="flex flex-col items-center"
            style={{ color: theme.ink }}
            initial={{ opacity: 0, scale: 0.5, rotate: -25 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.5, rotate: 25 }}
            transition={{ type: 'spring', stiffness: 200, damping: 16 }}
          >
            {ICONS[entityType]}
            <span className="text-xs font-mono font-bold mt-2 uppercase tracking-wider block">
              {entityType === 'Empty' ? 'Entity' : entityType}
            </span>
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
});

/** Маленький значок компонента: data → пиксельный «бит», logic → шестерёнка. При hover морфится и поворачивается. */
export const ShapeBadge = memo(function ShapeBadge({
  kind,
  hovered = false,
  sizeRem = 1.75,
  dim = false,
}: {
  kind: 'data' | 'logic';
  hovered?: boolean;
  sizeRem?: number;
  dim?: boolean;
}) {
  // «появление»: старт с circle -> морф в целевую форму
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const rest: ShapeName = kind === 'data' ? 'diamond' : 'burst';
  const active: ShapeName = kind === 'data' ? 'puffy-diamond' : 'sunny';
  const name: ShapeName = !mounted ? 'circle' : hovered ? active : rest;

  return (
    <motion.span
      className="inline-block shrink-0"
      style={{ width: `${sizeRem}rem`, height: `${sizeRem}rem`, opacity: dim ? 0.35 : 1 }}
      animate={{ rotate: hovered ? 90 : 0, scale: hovered ? 1.15 : 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 12 }}
    >
      <M3Shape name={name} color={kind === 'data' ? C.tertiary : C.primary} morphMs={800} />
    </motion.span>
  );
});

/** Пустое состояние списка: «дышащая» фигура, которая медленно перетекает из одной формы в другую. */
export const EmptyStateShape = memo(function EmptyStateShape() {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className="w-14 h-14"
      animate={reduced ? undefined : { y: [0, -6, 0] }}
      transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
    >
      <CyclingShape names={['circle', '4-leaf-clover', 'soft-burst', 'pixel-circle']} color="rgba(255,255,255,0.12)" interval={2400} />
    </motion.div>
  );
});

/** Битовая маска в виде фигур: бит 1 — «распускается» в цветную форму, бит 0 — тусклый кружок. */
export const BitmaskShapes = memo(function BitmaskShapes({
  items,
  selectedIds,
}: {
  items: { id: string; type: string }[];
  selectedIds: Set<string>;
}) {
  return (
    <div className="flex flex-wrap justify-center gap-1.5 mb-3" aria-hidden>
      {items.map(item => {
        const on = selectedIds.has(item.id);
        const isData = item.type === 'data';
        const name: ShapeName = on ? (isData ? 'diamond' : 'burst') : 'circle';
        const color = on ? (isData ? C.tertiary : C.primary) : 'rgba(255,255,255,0.1)';
        return (
          <motion.span
            key={item.id}
            className="inline-block w-5 h-5"
            animate={{ scale: on ? 1 : 0.55, rotate: on ? 0 : -45 }}
            transition={{ type: 'spring', stiffness: 260, damping: 12 }}
          >
            <M3Shape name={name} color={color} morphMs={700} />
          </motion.span>
        );
      })}
    </div>
  );
});
