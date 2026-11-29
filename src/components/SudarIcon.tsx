'use client';

import React from 'react';
import {
  Swords,
  Shield,
  Trophy,
  Vault,
  Sparkles,
  FileText,
  LucideIcon,
} from 'lucide-react';

export type SudarIconName =
  | 'talwars'
  | 'shield'
  | 'trophy'
  | 'vault'
  | 'dragon'
  | 'manuscript';

interface SudarIconProps {
  name: SudarIconName;
  size?: number;
  className?: string;
  alt?: string;
}

const ICON_MAP: Record<SudarIconName, LucideIcon> = {
  talwars: Swords,
  shield: Shield,
  trophy: Trophy,
  vault: Vault,
  dragon: Sparkles,
  manuscript: FileText,
};

/**
 * SudarIcon
 * Renders high-performance, crisp SVG vector icons using Lucide,
 * replacing heavy legacy JPEG assets for production speed and zero layout shift.
 */
export function SudarIcon({ name, size = 20, className = '' }: SudarIconProps) {
  const IconComponent = ICON_MAP[name] || Swords;

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <IconComponent size={size} className="w-full h-full" />
    </span>
  );
}
