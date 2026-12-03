import React, { memo } from 'react';
import { motion } from 'motion/react';

interface GameButtonProps {
  children: React.ReactNode;
  id?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  variant?: 'primary' | 'secondary' | 'tertiary' | 'outline';
  disabled?: boolean;
}

function GameButtonComponent({
  children,
  id,
  onClick,
  className = '',
  variant = 'primary',
  disabled = false,
}: GameButtonProps) {
  // Choose colors based on the button theme
  const getColors = () => {
    switch (variant) {
      case 'primary':
        return 'bg-m3-primary text-m3-onPrimary border-[3px] border-m3-primary/30 hover:border-m3-primary/60';
      case 'secondary':
        return 'bg-m3-secondary hover:bg-[#bebee0] text-m3-onSecondary border-[3px] border-m3-secondary/30 hover:border-m3-secondary/60';
      case 'tertiary':
        return 'bg-m3-tertiary hover:bg-[#efa6ba] text-m3-onTertiary border-[3px] border-m3-tertiary/30 hover:border-m3-tertiary/60';
      case 'outline':
        return 'bg-transparent hover:bg-white/5 text-m3-primary border-[3px] border-m3-primary/30 hover:border-m3-primary/60';
    }
  };

  const colors = getColors();

  return (
    <div
      className="cursor-pointer select-none"
      onClick={(e) => !disabled && onClick?.(e as unknown as React.MouseEvent<HTMLButtonElement>)}
      style={{ display: 'inline-flex' }}
    >
      <motion.button
        id={id}
        disabled={disabled}
        whileHover={{ scale: 1.02 }}
        whileTap={{
          scale: 0.94,
          y: 1,
        }}
        transition={{
          type: 'spring',
          stiffness: 450,
          damping: 15,
          mass: 0.8,
        }}
        className={`relative px-6 py-3 font-mono font-bold text-xs tracking-wider uppercase m3-btn-expressive pointer-events-none flex items-center justify-center gap-2 active:outline-none focus:outline-none outline-none overflow-hidden ${colors} ${className}`}
        style={{ pointerEvents: disabled ? 'none' : 'auto' }}
      >
        {children}
      </motion.button>
    </div>
  );
}

export default memo(GameButtonComponent);
