import React, { useState, memo } from 'react';
import { motion } from 'motion/react';

interface GameCardProps {
  children: React.ReactNode;
  className?: string;
  accent?: 'primary' | 'secondary' | 'tertiary';
  id?: string;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
}

function GameCardComponent({ children, className = '', accent = 'primary', id, onClick }: GameCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  // Accent colors mapping
  const colors = {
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
  }[accent];

  const isFlex = className.includes('flex');
  const isCol = className.includes('flex-col');
  const isItemsCenter = className.includes('items-center');
  const isJustifyBetween = className.includes('justify-between');
  const isTextCenter = className.includes('text-center');

  const innerClass = `relative z-10 h-full w-full pointer-events-auto ${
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

  return (
    <motion.div
      id={id}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        boxShadow: isHovered
          ? '0 20px 40px -10px rgba(0,0,0,0.4), inset 0 0 15px rgba(255,255,255,0.02)'
          : '0 10px 30px -10px rgba(0,0,0,0.5)',
      }}
      className={`relative rounded-2xl m3-glass p-6 overflow-hidden transition-[box-shadow,border-color] duration-300 contain-paint ${className}`}
    >
      {/* Assembly corner brackets matching panel curvature */}
      <div className="absolute inset-0 pointer-events-none z-1">
        {/* Top-Left Bracket */}
        <span
          className={`absolute w-4 h-4 border-t-3 border-l-3 rounded-tl-md ${colors.border} transition-all duration-300 ease-out`}
          style={{
            top: isHovered ? '8px' : '-4px',
            left: isHovered ? '8px' : '-4px',
            opacity: isHovered ? 1 : 0.2,
          }}
        />
        {/* Top-Right Bracket */}
        <span
          className={`absolute w-4 h-4 border-t-3 border-r-3 rounded-tr-md ${colors.border} transition-all duration-300 ease-out`}
          style={{
            top: isHovered ? '8px' : '-4px',
            right: isHovered ? '8px' : '-4px',
            opacity: isHovered ? 1 : 0.2,
          }}
        />
        {/* Bottom-Left Bracket */}
        <span
          className={`absolute w-4 h-4 border-b-3 border-l-3 rounded-bl-md ${colors.border} transition-all duration-300 ease-out`}
          style={{
            bottom: isHovered ? '8px' : '-4px',
            left: isHovered ? '8px' : '-4px',
            opacity: isHovered ? 1 : 0.2,
          }}
        />
        {/* Bottom-Right Bracket */}
        <span
          className={`absolute w-4 h-4 border-b-3 border-r-3 rounded-br-md ${colors.border} transition-all duration-300 ease-out`}
          style={{
            bottom: isHovered ? '8px' : '-4px',
            right: isHovered ? '8px' : '-4px',
            opacity: isHovered ? 1 : 0.2,
          }}
        />
      </div>

      {/* Main card children content */}
      <div className={innerClass}>
        {children}
      </div>
    </motion.div>
  );
}

export default memo(GameCardComponent);
