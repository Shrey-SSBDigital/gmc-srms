import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Building2, CreditCard, FileText, FolderOpen, MessageSquare, Smartphone } from 'lucide-react';
import { useSrms } from '../context/SrmsContext';
import { DemoValueBadge, SectionHeader, StatusBadge, formatINR, getWardName } from '../components/SharedUi';

export const CitizenPortalPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    persona,
    properties,
    holdingApps,
    mutations,
    allDocuments,
    stubDemands,
    notifications,
    lang,
    setLang,
    t,
    payTaxOrFee,
    payStubDemand,
  } = useSrms();

  const myProperty = properties[0];

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t.citizenPortalTitle}
        subtitle={t.citizenPortalSub}
        sowRef="Citizen Portal · Mobile App"
        right={
          <div className="flex items-center gap-2">
            <DemoValueBadge label={t.demoValueTag} />
            <div className="flex rounded-lg border border-slate-200 overflow-hidden text-xs">
              {(['en', 'as', 'hi'] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={`px-3 py-1.5 font-semibold cursor-pointer ${
                    lang === l ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  {l === 'en' ? 'English' : l === 'as' ? 'অসমীয়া' : 'हिन्दी'}
                </button>
              ))}
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Citizen Web Portal Cards */}
        <div className="lg:col-span-7 space-y-5">
          {/* Primary Property Due Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-xs font-mono font-bold text-indigo-700">{myProperty.gmcPid} · {myProperty.holdingNo}</div>
                <h3 className="text-base font-bold text-slate-900">{myProperty.ownerName}</h3>
                <div className="text-xs text-slate-500">{myProperty.address} ({getWardName(myProperty.wardId)})</div>
              </div>
              <StatusBadge label={myProperty.currentDue > 0 ? `${t.totalDueLabel}: ${formatINR(myProperty.currentDue)}` : 'NO DUES'} tone={myProperty.currentDue > 0 ? 'rose' : 'emerald'} />
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[10px] text-slate-500">{t.annualTaxLabel}</div>
                <div className="font-bold">{formatINR(myProperty.annualTax)}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[10px] text-slate-500">{t.userChargeLabel}</div>
                <div className="font-bold">{formatINR(myProperty.swmCharge)}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[10px] text-slate-500">{t.arrearsLabel}</div>
                <div className="font-bold text-rose-700">{formatINR(myProperty.arrears + myProperty.penaltyDue)}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {myProperty.currentDue > 0 ? (
                <button
                  onClick={() => payTaxOrFee({ gmcPid: myProperty.gmcPid, amount: myProperty.currentDue, gateway: 'UPI', head: 'Property Tax' })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                >
                  <CreditCard className="w-4 h-4" /> {t.payTaxBtn}
                </button>
              ) : (
                <button
                  onClick={() => navigate(`/verify/${myProperty.gmcPid}`)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  {t.downloadNoDues}
                </button>
              )}
              <button onClick={() => navigate('/properties')} className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                {t.applyHoldingBtn}
              </button>
              <button onClick={() => navigate('/mutation')} className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                {t.applyMutationBtn}
              </button>
            </div>
          </div>

          {/* Document Wallet & Other Municipal Charges (Stubs) */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3 text-xs">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <FolderOpen className="w-4 h-4 text-indigo-600" /> {t.docWalletTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {allDocuments.slice(0, 4).map((d) => (
                <button
                  key={d.id}
                  onClick={() => navigate(`/verify/${d.qrVerifyCode}`)}
                  className="text-left p-2.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-indigo-300 flex justify-between items-center cursor-pointer"
                >
                  <div className="truncate">
                    <div className="font-semibold text-slate-800 truncate">{d.name}</div>
                    <div className="text-[10px] text-slate-500">{d.docType}</div>
                  </div>
                  <StatusBadge label={d.status} tone={d.status === 'Verified' ? 'emerald' : 'amber'} />
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">{t.otherServicesTitle}</h3>
              <StatusBadge label="Stubs" tone="amber" />
            </div>
            <div className="space-y-2">
              {stubDemands.slice(0, 4).map((s) => (
                <div key={s.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-slate-800">{s.head} — {s.description}</div>
                    <div className="text-[10px] text-slate-500">{s.gmcPid} · {formatINR(s.amount)}</div>
                  </div>
                  {s.status === 'Pending' ? (
                    <button onClick={() => payStubDemand(s.id)} className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer">
                      Pay
                    </button>
                  ) : (
                    <StatusBadge label="Paid" tone="emerald" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Simulated Citizen Mobile App (Mobile-width screen) */}
        <div className="lg:col-span-5 max-w-sm mx-auto w-full bg-slate-900 rounded-[2.2rem] p-3 shadow-xl border-4 border-slate-800">
          <div className="bg-slate-50 rounded-[1.6rem] overflow-hidden">
            <div className="bg-indigo-700 text-white px-4 py-4 space-y-1">
              <div className="flex items-center justify-between text-[10px] text-indigo-200">
                <span className="flex items-center gap-1"><Smartphone className="w-3.5 h-3.5" /> {t.mobileSimTitle}</span>
                <span>{lang.toUpperCase()}</span>
              </div>
              <div className="text-sm font-bold">Namaskar, {persona?.name ?? 'Aarav Mahanta'}</div>
              <div className="text-[11px] text-indigo-100">{myProperty.gmcPid}</div>
            </div>

            <div className="p-3.5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => navigate('/payments')} className="p-3 rounded-xl bg-white border border-slate-200 text-left hover:border-indigo-400 cursor-pointer">
                  <CreditCard className="w-4 h-4 text-emerald-600 mb-1" />
                  <div className="font-bold text-slate-800">Property Tax</div>
                  <div className="text-[10px] text-rose-600">{formatINR(myProperty.currentDue)}</div>
                </button>
                <button onClick={() => navigate('/properties')} className="p-3 rounded-xl bg-white border border-slate-200 text-left hover:border-indigo-400 cursor-pointer">
                  <Building2 className="w-4 h-4 text-indigo-600 mb-1" />
                  <div className="font-bold text-slate-800">Holding Apps</div>
                  <div className="text-[10px] text-slate-500">{holdingApps.length} tracked</div>
                </button>
                <button onClick={() => navigate('/mutation')} className="p-3 rounded-xl bg-white border border-slate-200 text-left hover:border-indigo-400 cursor-pointer">
                  <FileText className="w-4 h-4 text-amber-600 mb-1" />
                  <div className="font-bold text-slate-800">Mutation</div>
                  <div className="text-[10px] text-slate-500">{mutations.length} records</div>
                </button>
                <button onClick={() => navigate('/grievance-whatsapp')} className="p-3 rounded-xl bg-white border border-slate-200 text-left hover:border-indigo-400 cursor-pointer">
                  <MessageSquare className="w-4 h-4 text-emerald-600 mb-1" />
                  <div className="font-bold text-slate-800">WhatsApp / Help</div>
                  <div className="text-[10px] text-slate-500">24×7 Seva Bot</div>
                </button>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-1.5">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-indigo-600" /> Recent Push Notifications
                </div>
                {notifications.length === 0 ? (
                  <div className="text-[11px] text-slate-500">Pay tax or submit an application to receive live mock push alerts.</div>
                ) : (
                  notifications.slice(0, 3).map((n) => (
                    <div key={n.id} className="text-[11px] text-slate-600 border-t border-slate-100 pt-1">
                      <span className="font-semibold text-indigo-700">[{n.channel}]</span> {n.template}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
