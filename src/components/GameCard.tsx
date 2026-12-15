import React, { useState, memo, useMemo, useCallback } from 'react';
import { motion } from 'motion/react';

interface GameCardProps {
  children: React.ReactNode;
  className?: string;
  accent?: 'primary' | 'secondary' | 'tertiary';
  id?: string;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
}

// Memoized corner bracket component to prevent re-renders
const CornerBracket = memo(function CornerBracket({
  position,
  borderClass,
  isHovered
}: {
  position: 'tl' | 'tr' | 'bl' | 'br';
  borderClass: string;
  isHovered: boolean;
}) {
  const styles = useMemo(() => ({
    top: position === 'tl' || position === 'tr' ? (isHovered ? '8px' : '-4px') : undefined,
    bottom: position === 'bl' || position === 'br' ? (isHovered ? '8px' : '-4px') : undefined,
    left: position === 'tl' || position === 'bl' ? (isHovered ? '8px' : '-4px') : undefined,
    right: position === 'tr' || position === 'br' ? (isHovered ? '8px' : '-4px') : undefined,
    opacity: isHovered ? 1 : 0.2,
  }), [position, isHovered]);

  const borderRadius = useMemo(() => ({
    tl: 'rounded-tl-md',
    tr: 'rounded-tr-md',
    bl: 'rounded-bl-md',
    br: 'rounded-br-md',
  }[position]), [position]);

  const borderStyle = useMemo(() => ({
    tl: 'border-t-3 border-l-3',
    tr: 'border-t-3 border-r-3',
    bl: 'border-b-3 border-l-3',
    br: 'border-b-3 border-r-3',
  }[position]), [position]);

  return (
    <span
      className={`absolute w-4 h-4 ${borderStyle} ${borderRadius} ${borderClass} transition-all duration-300 ease-out`}
      style={styles}
    />
  );
});

function GameCardComponent({ children, className = '', accent = 'primary', id, onClick }: GameCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  // Accent colors mapping - memoized
  const colors = useMemo(() => ({
    primary: {
      border: 'border-m3-primary',
      text: 'text-m3-primary',
    },
    secondary: {
      border: 'border-m3-secondary',
      text: 'text-m3-secondary',
    },
    tertiary: {
      border: 'border-m3-tertiary',
      text: 'text-m3-tertiary',
    },
  }[accent]), [accent]);

  // Parse className once - memoized
  const layoutClasses = useMemo(() => {
    const isFlex = className.includes('flex');
    const isCol = className.includes('flex-col');
    const isItemsCenter = className.includes('items-center');
    const isJustifyBetween = className.includes('justify-between');
    const isTextCenter = className.includes('text-center');

    return `relative z-10 h-full w-full pointer-events-auto ${
      isFlex ? 'flex' : ''
    } ${
      isCol ? 'flex-col' : ''
    } ${
      isItemsCenter ? 'items-center' : ''
    } ${
      isJustifyBetween ? 'justify-between' : ''
    } ${
      isTextCenter ? 'text-center' : ''
    }`;
  }, [className]);

  // Memoize hover handlers
  const handleMouseEnter = useCallback(() => setIsHovered(true), []);
  const handleMouseLeave = useCallback(() => setIsHovered(false), []);

  // Memoize box shadow style
  const boxShadowStyle = useMemo(() => ({
    boxShadow: isHovered
      ? '0 20px 40px -10px rgba(0,0,0,0.4), inset 0 0 15px rgba(255,255,255,0.02)'
      : '0 10px 30px -10px rgba(0,0,0,0.5)',
  }), [isHovered]);

  return (
    <motion.div
      id={id}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={boxShadowStyle}
      className={`relative rounded-2xl m3-glass p-6 overflow-hidden transition-[box-shadow,border-color] duration-300 contain-paint ${className}`}
    >
      {/* Assembly corner brackets matching panel curvature */}
      <div className="absolute inset-0 pointer-events-none z-1">
        {/* Top-Left Bracket */}
        <CornerBracket position="tl" borderClass={colors.border} isHovered={isHovered} />
        {/* Top-Right Bracket */}
        <CornerBracket position="tr" borderClass={colors.border} isHovered={isHovered} />
        {/* Bottom-Left Bracket */}
        <CornerBracket position="bl" borderClass={colors.border} isHovered={isHovered} />
        {/* Bottom-Right Bracket */}
        <CornerBracket position="br" borderClass={colors.border} isHovered={isHovered} />
      </div>

      {/* Main card children content */}
      <div className={layoutClasses}>
        {children}
      </div>
    </motion.div>
  );
}

export default memo(GameCardComponent);
