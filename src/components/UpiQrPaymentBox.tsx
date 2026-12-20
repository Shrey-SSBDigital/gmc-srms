import React from 'react';
import { QrCodeSvg, formatINR } from './SharedUi';

interface UpiQrPaymentBoxProps {
  amount: number;
  reference: string;
  label?: string;
  compact?: boolean;
}

/**
 * Displays a scannable UPI QR code for any municipal payment flow.
 */
export const UpiQrPaymentBox: React.FC<UpiQrPaymentBoxProps> = ({
  amount,
  reference,
  label = 'Scan & Pay via UPI',
  compact = false,
}) => {
  const safeAmount = Math.max(0, Math.round(amount));
  const upiUri = `upi://pay?pa=gmc.revenue@sbi&pn=Guwahati%20Municipal%20Corporation&am=${safeAmount}&cu=INR&tn=${encodeURIComponent(reference)}`;

  if (compact) {
    return (
      <div className="inline-flex items-center gap-3 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
        <QrCodeSvg value={upiUri} size={64} />
        <div className="text-[11px] space-y-0.5">
          <div className="font-bold text-emerald-900">{label}</div>
          <div className="font-semibold text-slate-800">{formatINR(safeAmount)}</div>
          <div className="font-mono text-[10px] text-slate-500">UPI: gmc.revenue@sbi</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-3.5">
      <QrCodeSvg value={upiUri} size={84} />
      <div className="space-y-1 text-xs">
        <div className="font-bold text-emerald-900">{label}</div>
        <div className="text-sm font-extrabold text-slate-900">{formatINR(safeAmount)}</div>
        <div className="text-[11px] text-slate-600">
          UPI ID: <span className="font-mono font-semibold text-slate-800">gmc.revenue@sbi</span>
        </div>
        <div className="text-[10px] text-slate-500">
          Ref: <span className="font-mono">{reference}</span> · GPay / PhonePe / Paytm / BHIM
        </div>
      </div>
    </div>
  );
};
