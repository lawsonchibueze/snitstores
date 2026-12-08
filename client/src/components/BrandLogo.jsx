import React from 'react';

export default function BrandLogo({ variant = 'light', size = 'md', subtitle }) {
  const heights = {
    sm: 'h-9',
    md: 'h-11',
    lg: 'h-14',
    xl: 'h-20',
  };

  if (variant === 'dark') {
    return (
      <div className="inline-flex items-center gap-3">
        <div className="bg-white rounded-xl px-2.5 py-1 shadow-sm border border-white/15 flex items-center justify-center overflow-hidden">
          <img
            src="/images/snitstores-logo.jpg"
            alt="Snitstores Logo"
            className={`${heights[size] || heights.md} w-auto object-contain scale-[1.45]`}
          />
        </div>
        {subtitle && (
          <div className="hidden sm:block border-l border-white/20 pl-3">
            <p className="text-xs font-semibold tracking-wider uppercase text-teal-300">
              {subtitle}
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-3">
      <div className="overflow-hidden flex items-center justify-center">
        <img
          src="/images/snitstores-logo.jpg"
          alt="Snitstores Logo"
          className={`${heights[size] || heights.md} w-auto object-contain mix-blend-multiply scale-[1.35]`}
        />
      </div>
      {subtitle && (
        <div className="hidden sm:block border-l border-slate-200 pl-3">
          <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-500">
            {subtitle}
          </p>
        </div>
      )}
    </div>
  );
}
