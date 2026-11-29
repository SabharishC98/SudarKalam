'use client';

import React from 'react';

/**
 * Production-ready ambient background.
 * Ultra-lightweight, zero-network, pure CSS radial gradients and subtle grid.
 */
export function SudarKalamBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none bg-[#090907]"
    >
      {/* Subtle ambient lighting glows */}
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-[#6C5636]/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/3 -left-40 w-[500px] h-[500px] bg-[#D4AF37]/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-2/3 -right-40 w-[600px] h-[600px] bg-[#6C5636]/10 rounded-full blur-[140px] pointer-events-none" />

      {/* Subtle architectural dot grid for depth */}
      <div
        className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#D6CFC4 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
    </div>
  );
}
