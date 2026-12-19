import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, QrCode, Search, ShieldAlert } from 'lucide-react';
import { useSrms } from '../context/SrmsContext';
import { QrCodeSvg, StatusBadge, formatINR, getWardName } from '../components/SharedUi';

export const PublicVerifyPage: React.FC = () => {
  const { code } = useParams();
  const navigate = useNavigate();
  const { payments, properties, mutations, tradeLicences, hoardings, allDocuments } = useSrms();
  const [inputCode, setInputCode] = useState(code ?? 'GMC-RCPT-2026-481201');

  const q = inputCode.trim();
  const qLower = q.toLowerCase();
  const matchedReceipt = payments.find((p) => p.receiptNo === q || p.qrCode === q);
  const matchedProp = properties.find((p) => p.gmcPid === q || p.holdingNo === q);
  const matchedMut = mutations.find((m) => m.id === q || m.certificateQr === q);
  const matchedTl = tradeLicences.find((t) => t.tlNo === q || t.qrCode === q);
  const matchedHoarding = hoardings.find((h) => h.gmcHid === q || h.qrCode === q);
  const matchedDoc = allDocuments.find(
    (d) =>
      d.qrVerifyCode === q ||
      d.id === q ||
      d.linkedEntityId === q ||
      d.gmcPid === q ||
      d.tags.some((tag) => tag.toLowerCase() === qLower)
  );

  const found = Boolean(matchedReceipt || matchedProp || matchedMut || matchedTl || matchedHoarding || matchedDoc);

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-5">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back
        </button>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                GMC Public QR Verification Portal
              </div>
              <h1 className="text-lg font-bold text-slate-900">Verify Receipts, Certificates &amp; Property IDs</h1>
            </div>
            <QrCode className="w-6 h-6 text-indigo-600" />
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                placeholder="Enter Receipt No, GMC-PID, Mutation ID, TL No, GMC-HID, or QR payload..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {[
              'GMC-RCPT-2026-481201',
              'GMC-NRZ-W01-0001',
              'TL-GMC-2026-1001',
              'GMC-HID-2026-101',
              'DOCQR-H101-1',
            ].map((sample) => (
              <button
                key={sample}
                onClick={() => setInputCode(sample)}
                className="px-2 py-1 rounded bg-slate-100 hover:bg-indigo-50 text-slate-700 font-mono cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>

          {found ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row items-center gap-4">
              <QrCodeSvg value={q} size={96} />
              <div className="space-y-1 text-xs flex-1">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800 text-sm">
                  <CheckCircle2 className="w-4 h-4" /> Authentic GMC Digital Record Verified
                </div>
                {matchedReceipt && (
                  <>
                    <div>Receipt: <strong className="font-mono">{matchedReceipt.receiptNo}</strong></div>
                    <div>Payer: <strong>{matchedReceipt.payerName}</strong> · {formatINR(matchedReceipt.amount)} ({matchedReceipt.revenueHead})</div>
                    <div>Status: <StatusBadge label={matchedReceipt.status} tone="emerald" /></div>
                  </>
                )}
                {matchedProp && (
                  <>
                    <div>GMC-PID: <strong className="font-mono">{matchedProp.gmcPid}</strong> · Holding: {matchedProp.holdingNo ?? 'Pending'}</div>
                    <div>Owner: <strong>{matchedProp.ownerName}</strong> ({getWardName(matchedProp.wardId)})</div>
                  </>
                )}
                {matchedMut && (
                  <>
                    <div>Mutation: <strong className="font-mono">{matchedMut.id}</strong> · {matchedMut.previousOwner} → {matchedMut.newOwner}</div>
                    <div>Stage: <StatusBadge label={matchedMut.currentStage} tone="emerald" /></div>
                  </>
                )}
                {matchedTl && (
                  <>
                    <div>Trade Licence: <strong className="font-mono">{matchedTl.tlNo}</strong> · {matchedTl.businessName}</div>
                    <div>Status: <StatusBadge label={matchedTl.status} tone={matchedTl.status === 'Valid' ? 'emerald' : 'rose'} /></div>
                  </>
                )}
                {matchedHoarding && (
                  <>
                    <div>Hoarding ID: <strong className="font-mono">{matchedHoarding.gmcHid}</strong> · {matchedHoarding.agencyName}</div>
                    <div>Location: {matchedHoarding.location}</div>
                  </>
                )}
                {matchedDoc && (
                  <>
                    <div>Document: <strong className="font-mono">{matchedDoc.name}</strong> ({matchedDoc.docType})</div>
                    <div>Retention: {matchedDoc.retentionYears} yrs · Status: <StatusBadge label={matchedDoc.status} tone="emerald" /></div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>No matching verified record found for &quot;{q}&quot;.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
