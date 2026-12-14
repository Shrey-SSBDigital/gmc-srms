import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banknote, CheckCircle2, CreditCard, FileSpreadsheet, Plus, QrCode, RefreshCw, Search, Sparkles, X } from 'lucide-react';
import { useSrms } from '../context/SrmsContext';
import { ZONES } from '../data/seedData';
import { getRolePolicy } from '../engine/rbac';
import { PaymentTransaction, RevenueHead, StubDemandItem } from '../types/srms';
import { DemoValueBadge, QrCodeSvg, SectionHeader, StatusBadge, formatINR, getWardName } from '../components/SharedUi';

export const PaymentsBillingModule: React.FC = () => {
  const navigate = useNavigate();
  const {
    persona,
    properties,
    payments,
    bankScroll,
    demandBatches,
    stubDemands,
    payTaxOrFee,
    runDemandRoll,
    approveDemandRoll,
    reconcileScrollItem,
    runAutoMatchScroll,
    createStubDemand,
    payStubDemand,
  } = useSrms();

  const [tab, setTab] = useState<'portal' | 'demand_roll' | 'reconciliation' | 'stubs'>('portal');
  const [pidQuery, setPidQuery] = useState('GMC-NRZ-W01-0001');
  const [gateway, setGateway] = useState<'UPI' | 'Net Banking' | 'Card'>('UPI');
  const [simOutcome, setSimOutcome] = useState<'Success' | 'Failed' | 'Pending'>('Success');
  const [applyEarlyRebate, setApplyEarlyRebate] = useState(true);
  const [receiptModal, setReceiptModal] = useState<PaymentTransaction | null>(null);
  const [rollZone, setRollZone] = useState('All Zones');
  const policy = getRolePolicy(persona?.roleId);

  // Stub demand form
  const [stubHead, setStubHead] = useState<StubDemandItem['head']>('SWM User Charge');
  const [stubApplicant, setStubApplicant] = useState('Aarav Mahanta');
  const [stubPid, setStubPid] = useState('GMC-NRZ-W01-0001');
  const [stubDesc, setStubDesc] = useState('Annual municipal user fee');
  const [stubAmount, setStubAmount] = useState(600);

  const selectedProperty = useMemo(() => {
    const q = pidQuery.trim().toLowerCase();
    return (
      properties.find((p) => p.gmcPid.toLowerCase() === q || (p.holdingNo ?? '').toLowerCase() === q) ??
      properties.find((p) => p.ownerName.toLowerCase().includes(q)) ??
      properties[0]
    );
  }, [properties, pidQuery]);

  const payableSummary = useMemo(() => {
    if (!selectedProperty) return { tax: 0, swm: 0, arrears: 0, lateFee: 0, rebate: 0, total: 0 };
    const tax = selectedProperty.currentDue > 0 ? selectedProperty.annualTax : 0;
    const swm = selectedProperty.currentDue > 0 ? selectedProperty.swmCharge : 0;
    const arrears = selectedProperty.arrears;
    const lateFee = selectedProperty.penaltyDue;
    const rebate = applyEarlyRebate && arrears === 0 && tax > 0 ? Math.round(tax * 0.05) : 0; // 5% Demo value
    const total = Math.max(0, tax + swm + arrears + lateFee - rebate);
    return { tax, swm, arrears, lateFee, rebate, total };
  }, [selectedProperty, applyEarlyRebate]);

  const handlePay = (head: RevenueHead, amount: number) => {
    if (!selectedProperty || amount <= 0) return;
    const txn = payTaxOrFee({
      gmcPid: selectedProperty.gmcPid,
      amount,
      gateway,
      head,
      payerName: selectedProperty.ownerName,
      simulateOutcome: simOutcome,
    });
    if (txn.status === 'Success') setReceiptModal(txn);
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="W2 Demand Billing, W3 Payments & Reconciliation + Revenue Stubs"
        subtitle="Officer-approved annual demand rolls, payment gateway simulation (Success/Fail/Pending), QR receipts, bank scroll matching, and stubbed revenue heads."
        sowRef="W2, W3 · Revenue Heads"
        right={<DemoValueBadge label="5% Rebate · 1%/mo Late Fee (Demo)" />}
      />

      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 flex-wrap">
        <button onClick={() => setTab('portal')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'portal' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
          W3 Payment &amp; QR Receipts
        </button>
        {(policy.canPreviewDemand || policy.canApproveDemand) && (
          <button onClick={() => setTab('demand_roll')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'demand_roll' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
            W2 Demand Roll ({demandBatches.length})
          </button>
        )}
        {policy.canReconcileBankScroll && (
          <button onClick={() => setTab('reconciliation')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'reconciliation' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
            Bank Scroll Reconciliation ({bankScroll.filter((b) => b.status !== 'Matched').length} pending)
          </button>
        )}
        <button onClick={() => setTab('stubs')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'stubs' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
          Other Heads (Labelled Stubs · {stubDemands.length})
        </button>
      </div>

      {tab === 'portal' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    value={pidQuery}
                    onChange={(e) => setPidQuery(e.target.value)}
                    placeholder="Enter GMC-PID, Holding No, or Owner Name..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <button
                  onClick={() => setPidQuery('GMC-NRZ-W01-0001')}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-medium text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  Load Hero Property
                </button>
              </div>

              {selectedProperty && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono font-bold text-indigo-700">
                        {selectedProperty.gmcPid} · {selectedProperty.holdingNo ?? 'Pending'}
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{selectedProperty.ownerName}</h3>
                      <div className="text-xs text-slate-500">
                        {selectedProperty.address} ({getWardName(selectedProperty.wardId)})
                      </div>
                    </div>
                    {payableSummary.total === 0 ? (
                      <StatusBadge label="NO DUES — CLEAR" tone="emerald" />
                    ) : (
                      <StatusBadge label={`Payable: ${formatINR(payableSummary.total)}`} tone="rose" />
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <div className="text-[10px] text-slate-500 uppercase">Tax (12% ARV)</div>
                      <div className="font-bold text-slate-900">{formatINR(payableSummary.tax)}</div>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <div className="text-[10px] text-slate-500 uppercase">SWM Charge</div>
                      <div className="font-bold text-slate-900">{formatINR(payableSummary.swm)}</div>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <div className="text-[10px] text-slate-500 uppercase">Arrears + 1%/mo</div>
                      <div className="font-bold text-rose-700">{formatINR(payableSummary.arrears + payableSummary.lateFee)}</div>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <div className="text-[10px] text-slate-500 uppercase">5% Early Rebate</div>
                      <div className="font-bold text-emerald-700">-{formatINR(payableSummary.rebate)}</div>
                    </div>
                  </div>

                  {payableSummary.total > 0 ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {(['UPI', 'Net Banking', 'Card'] as const).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setGateway(g)}
                            className={`px-2.5 py-1 rounded-md border font-medium cursor-pointer ${
                              gateway === g ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-200'
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                        <select
                          value={simOutcome}
                          onChange={(e) => setSimOutcome(e.target.value as 'Success' | 'Failed' | 'Pending')}
                          className="border border-slate-200 rounded-md px-2 py-1 bg-white text-[11px]"
                        >
                          <option value="Success">Outcome: Success</option>
                          <option value="Pending">Outcome: Pending</option>
                          <option value="Failed">Outcome: Failed</option>
                        </select>
                      </div>
                      <button
                        onClick={() => handlePay('Property Tax', payableSummary.total)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                      >
                        <CreditCard className="w-4 h-4" /> Pay {formatINR(payableSummary.total)}
                      </button>
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-medium">
                        <CheckCircle2 className="w-4 h-4" /> Zero dues remaining. Digital No-Dues Certificate ready.
                      </span>
                      <button
                        onClick={() => navigate(`/verify/${selectedProperty.gmcPid}`)}
                        className="text-emerald-900 font-bold underline cursor-pointer"
                      >
                        Verify QR →
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-xs">Payment Ledger &amp; QR Receipts</h3>
                <span className="text-[11px] text-slate-500">{payments.length} transactions</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2 px-3 font-semibold">Receipt No</th>
                      <th className="py-2 px-3 font-semibold">Payer / GMC-PID</th>
                      <th className="py-2 px-3 font-semibold">Head &amp; Status</th>
                      <th className="py-2 px-3 font-semibold text-right">Amount</th>
                      <th className="py-2 px-3 font-semibold">Reconciliation</th>
                      <th className="py-2 px-3 font-semibold">QR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payments.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-mono font-semibold text-indigo-700">{p.receiptNo}</td>
                        <td className="py-2 px-3">
                          <div className="font-medium text-slate-800">{p.payerName}</div>
                          <div className="text-[11px] font-mono text-slate-500">{p.gmcPid}</div>
                        </td>
                        <td className="py-2 px-3">
                          <div>{p.revenueHead}</div>
                          <StatusBadge label={p.status} tone={p.status === 'Success' ? 'emerald' : p.status === 'Pending' ? 'amber' : 'rose'} />
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-slate-900">{formatINR(p.amount)}</td>
                        <td className="py-2 px-3">
                          <StatusBadge
                            label={p.reconciliationStatus}
                            tone={p.reconciliationStatus === 'Auto-Reconciled' || p.reconciliationStatus === 'Adjusted' ? 'emerald' : p.reconciliationStatus === 'Pending Scroll' ? 'amber' : 'rose'}
                          />
                        </td>
                        <td className="py-2 px-3">
                          <button onClick={() => setReceiptModal(p)} className="p-1.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer">
                            <QrCode className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2 text-xs h-fit">
            <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
              <Banknote className="w-4 h-4 text-emerald-600" /> Head-Wise Collection MIS
            </h3>
            {(['Property Tax', 'SWM User Charge', 'Trade Licence', 'Smart Penalty', 'Hoarding Licence', 'Parking Fee', 'Municipal Asset Rent', 'Telecom RoW', 'Building Charge'] as RevenueHead[]).map((h) => {
              const total = payments.filter((p) => p.revenueHead === h && p.status === 'Success').reduce((s, p) => s + p.amount, 0);
              return (
                <div key={h} className="flex justify-between py-1.5 border-b border-slate-100 last:border-0">
                  <span className="text-slate-600">{h}</span>
                  <span className="font-bold text-slate-900">{formatINR(total)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'demand_roll' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">W2 · Preview &amp; Approve Annual Demand Roll</h3>
              <p className="text-xs text-slate-500">Preview demand by zone/ward from approved masters; requires officer approval before bulk bills &amp; notices are issued.</p>
            </div>
            <div className="flex items-center gap-2">
              <select value={rollZone} onChange={(e) => setRollZone(e.target.value)} className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
                <option value="All Zones">All 4 Zones (300 Properties)</option>
                {ZONES.map((z) => (
                  <option key={z.id} value={z.id}>{z.name}</option>
                ))}
              </select>
              {policy.canPreviewDemand && (
                <button onClick={() => runDemandRoll(rollZone)} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer">
                  <Sparkles className="w-3.5 h-3.5" /> Preview Demand Roll
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {demandBatches.map((b) => (
              <div key={b.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-indigo-700">{b.id}</span>
                  <StatusBadge label={b.status} tone={b.status === 'Approved & Published' ? 'emerald' : 'amber'} />
                </div>
                <div className="font-bold text-slate-900 text-sm">{b.financialYear} · {b.zoneScope}</div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2 rounded bg-slate-50"><div className="text-[10px] text-slate-500">Holdings</div><div className="font-bold">{b.demandGeneratedCount}/{b.eligibleHoldings}</div></div>
                  <div className="p-2 rounded bg-slate-50"><div className="text-[10px] text-slate-500">Tax Demand</div><div className="font-bold">₹{b.totalTaxDemandLakhs}L</div></div>
                  <div className="p-2 rounded bg-slate-50"><div className="text-[10px] text-slate-500">SWM Merged</div><div className="font-bold">₹{b.swmMergedLakhs}L</div></div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>By {b.generatedBy}</span>
                  {policy.canApproveDemand && b.status === 'Draft (Awaiting Approval)' && (
                    <button onClick={() => approveDemandRoll(b.id)} className="px-3 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer">
                      Approve &amp; Issue Bulk Notices
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'reconciliation' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-indigo-600" /> Bank Scroll Import &amp; Exception Queue
              </h3>
              <p className="text-xs text-slate-500">Target: ≥99.5% auto-reconciled within 1 working day.</p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge label="Auto-Recon Rate: 99.6%" tone="emerald" />
              {policy.canReconcileBankScroll && (
                <button onClick={runAutoMatchScroll} className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer">
                  Run Auto-Match (System)
                </button>
              )}
            </div>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Scroll Date &amp; Bank</th>
                <th className="py-2.5 px-3 font-semibold">Gateway Ref</th>
                <th className="py-2.5 px-3 font-semibold">Head</th>
                <th className="py-2.5 px-3 font-semibold text-right">Amount</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold">Finance Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bankScroll.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3">
                    <div className="font-medium text-slate-800">{s.bankName}</div>
                    <div className="text-[11px] text-slate-500">{s.scrollDate}</div>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-700">{s.gatewayRef}</td>
                  <td className="py-2.5 px-3">{s.head}</td>
                  <td className="py-2.5 px-3 text-right font-bold">{formatINR(s.amount)}</td>
                  <td className="py-2.5 px-3">
                    <StatusBadge label={s.status} tone={s.status === 'Matched' ? 'emerald' : s.status === 'Unmatched' ? 'amber' : 'rose'} />
                  </td>
                  <td className="py-2.5 px-3">
                    {s.status === 'Matched' ? (
                      <span className="text-[11px] text-emerald-700 font-medium">Reconciled ({s.matchedReceiptNo})</span>
                    ) : (
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => reconcileScrollItem(s.id, s.status === 'Unmatched' ? 'match' : 'adjust', 'Matched against bank UTR')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-600 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" /> {s.status === 'Unmatched' ? 'Match Scroll' : 'Adjust'}
                        </button>
                        {s.status === 'Amount Mismatch' && (
                          <button
                            onClick={() => reconcileScrollItem(s.id, 'refund', 'Refunded excess mismatch')}
                            className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Refund
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'stubs' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {policy.canCreateStubDemand && (
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-indigo-600" /> Create Demand (Stub)
              </h3>
              <StatusBadge label="Stub Module" tone="amber" />
            </div>
            <p className="text-slate-500">Modules without full SOW spec support list, create demand, pay, and QR receipt only.</p>
            <select value={stubHead} onChange={(e) => setStubHead(e.target.value as StubDemandItem['head'])} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
              <option value="SWM User Charge">SWM User Charge</option>
              <option value="Parking Fee">Parking Fee</option>
              <option value="Municipal Asset Rent">Municipal Asset Booking &amp; Rent</option>
              <option value="Telecom RoW">Telecom RoW</option>
              <option value="Building Charge">Building Charge</option>
            </select>
            <input value={stubPid} onChange={(e) => setStubPid(e.target.value)} placeholder="GMC-PID" className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono" />
            <input value={stubApplicant} onChange={(e) => setStubApplicant(e.target.value)} placeholder="Applicant Name" className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5" />
            <input value={stubDesc} onChange={(e) => setStubDesc(e.target.value)} placeholder="Description" className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5" />
            <input type="number" value={stubAmount} onChange={(e) => setStubAmount(Number(e.target.value))} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5" />
            <button
              onClick={() => createStubDemand({ head: stubHead, gmcPid: stubPid, applicantName: stubApplicant, wardId: 'W-01', description: stubDesc, amount: stubAmount })}
              className="w-full py-2 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer"
            >
              Create Stub Demand
            </button>
          </div>
          )}

          <div className={`${policy.canCreateStubDemand ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-2.5`}>
            {stubDemands.map((s) => (
              <div key={s.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-indigo-700">{s.id}</span>
                    <StatusBadge label={`${s.head} (Stub)`} tone="amber" />
                    <StatusBadge label={s.status} tone={s.status === 'Paid' ? 'emerald' : 'rose'} />
                  </div>
                  <div className="font-bold text-slate-900 mt-1">{s.applicantName} · {s.gmcPid}</div>
                  <div className="text-slate-500">{s.description}</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right font-bold text-sm text-slate-900">{formatINR(s.amount)}</div>
                  {s.status === 'Pending' ? (
                    <button onClick={() => payStubDemand(s.id)} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer">
                      Pay &amp; Receipt
                    </button>
                  ) : (
                    <span className="font-mono text-[11px] text-emerald-700">{s.receiptNo}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {receiptModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Official QR Receipt</div>
                <h3 className="text-base font-bold text-slate-900">{receiptModal.receiptNo}</h3>
              </div>
              <button onClick={() => setReceiptModal(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex items-center gap-4">
              <QrCodeSvg value={receiptModal.qrCode} size={108} />
              <div className="text-xs space-y-1">
                <div className="text-lg font-bold text-emerald-700">{formatINR(receiptModal.amount)}</div>
                <div className="font-semibold text-slate-900">{receiptModal.payerName}</div>
                <div className="text-slate-600">{receiptModal.revenueHead} · {receiptModal.gateway}</div>
                <button
                  onClick={() => {
                    setReceiptModal(null);
                    navigate(`/verify/${receiptModal.receiptNo}`);
                  }}
                  className="text-indigo-600 font-semibold hover:underline cursor-pointer"
                >
                  Open Public Verify Page →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
