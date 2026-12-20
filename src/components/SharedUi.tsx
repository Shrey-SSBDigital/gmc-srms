import React from 'react';
import { WARDS, ZONES } from '../data/seedData';

export function formatINR(amount: number): string {
  return '₹' + Math.round(amount).toLocaleString('en-IN');
}

export function getWardName(wardId: string): string {
  const w = WARDS.find((x) => x.id === wardId);
  return w ? `Ward ${w.number} · ${w.name}` : wardId;
}

export function getZoneName(zoneId: string): string {
  const z = ZONES.find((x) => x.id === zoneId);
  return z ? z.name : zoneId;
}

export const DemoValueBadge: React.FC<{ label?: string }> = () => null;

export const StatusBadge: React.FC<{
  label: string;
  tone?: 'emerald' | 'amber' | 'rose' | 'sky' | 'indigo' | 'slate' | 'purple';
}> = ({ label, tone = 'slate' }) => {
  const tones: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    rose: 'bg-rose-50 text-rose-700 border-rose-200',
    sky: 'bg-sky-50 text-sky-700 border-sky-200',
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${tones[tone]}`}>
      {label}
    </span>
  );
};

export const QrCodeSvg: React.FC<{ value: string; size?: number }> = ({ value, size = 96 }) => {
  const grid = 21;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r: number, c: number) => {
    const inCorner = (rr: number, cc: number) => rr < 7 && cc < 7;
    if (inCorner(r, c) || inCorner(r, grid - 1 - c) || inCorner(grid - 1 - r, c)) {
      const lr = r < 7 ? r : grid - 1 - r;
      const lc = c < 7 ? c : grid - 1 - c;
      return lr === 0 || lr === 6 || lc === 0 || lc === 6 || (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
    }
    return null;
  };

  const cells: React.ReactNode[] = [];
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const finder = isFinder(r, c);
      let filled = false;
      if (finder !== null) {
        filled = finder;
      } else {
        const bit = ((hash >>> ((r * 7 + c * 13) % 24)) ^ (r * 31 + c * 17)) & 1;
        filled = bit === 1;
      }
      if (filled) {
        cells.push(<rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" />);
      }
    }
  }

  return (
    <div className="inline-flex flex-col items-center bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
      <svg width={size} height={size} viewBox={`0 0 ${grid} ${grid}`} className="block">
        <rect width={grid} height={grid} fill="#ffffff" />
        {cells}
      </svg>
      <span className="mt-1 text-[9px] font-mono text-slate-500 max-w-[120px] truncate">{value}</span>
    </div>
  );
};

export const SectionHeader: React.FC<{
  title: string;
  subtitle: string;
  sowRef?: string;
  right?: React.ReactNode;
}> = ({ title, subtitle, sowRef, right }) => (
  <div className="bg-white rounded-2xl border border-slate-200/90 border-l-4 border-l-indigo-600 px-5 py-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
    <div>
      <div className="flex items-center gap-2.5 flex-wrap">
        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">{title}</h2>
        {sowRef && (
          <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-gradient-to-r from-indigo-50 to-sky-50 text-indigo-700 border border-indigo-200/80">
            {sowRef}
          </span>
        )}
      </div>
      <p className="text-xs sm:text-sm text-slate-600 mt-1">{subtitle}</p>
    </div>
    {right && <div className="flex items-center gap-2 flex-wrap">{right}</div>}
  </div>
);
