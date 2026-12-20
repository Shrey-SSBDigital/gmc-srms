import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Headphones, MessageCircle, Plus, Send, ShieldCheck } from 'lucide-react';
import { useSrms } from '../context/SrmsContext';
import { WARDS } from '../data/seedData';
import { getRolePolicy } from '../engine/rbac';
import { GrievanceTicket } from '../types/srms';
import { DemoValueBadge, SectionHeader, StatusBadge, formatINR, getWardName } from '../components/SharedUi';
import { FormModal } from '../components/FormModal';
import { TablePagination } from '../components/TablePagination';

interface ChatMsg {
  sender: 'citizen' | 'bot';
  text: string;
  time: string;
  actionButton?: { label: string; gmcPid: string; amount: number };
}

export const GrievanceWhatsAppModule: React.FC<{ fixedTab?: 'whatsapp' | 'grievance' | 'callcentre' }> = ({ fixedTab }) => {
  const navigate = useNavigate();
  const {
    persona,
    properties,
    scopedProperties,
    holdingApps,
    mutations,
    grievances,
    callTickets,
    knowledgeBase,
    t,
    lang,
    setLang,
    submitGrievance,
    resolveGrievance,
    createCallCentreTicket,
    payTaxOrFee,
  } = useSrms();

  const policy = getRolePolicy(persona?.roleId);
  const defaultGrvTab = policy.canUseWhatsAppBot ? 'whatsapp' : 'grievance';
  const [tab, setTab] = useState<'whatsapp' | 'grievance' | 'callcentre'>(fixedTab ?? defaultGrvTab);
  const [grvPage, setGrvPage] = useState(1);

  useEffect(() => {
    setTab(fixedTab ?? defaultGrvTab);
  }, [fixedTab, defaultGrvTab]);
  const [ccForm, setCcForm] = useState({
    callerName: 'Rohan Kalita',
    callerPhone: '+91 98640 77123',
    channel: 'IVR / Phone' as 'IVR / Phone' | 'WhatsApp' | 'Email' | 'SMS',
    category: 'Property Tax' as GrievanceTicket['category'],
    wardId: WARDS[0].id,
    subject: 'Clarification requested on property tax late fee calculation',
  });
  const [kbQuery, setKbQuery] = useState('');
  const [showGrvModal, setShowGrvModal] = useState(false);
  const [showCcModal, setShowCcModal] = useState(false);
  const [waInput, setWaInput] = useState('');
  const [waMessages, setWaMessages] = useState<ChatMsg[]>([
    { sender: 'bot', text: t.whatsappGreeting, time: '10:00 AM' },
  ]);

  const [gForm, setGForm] = useState({
    channel: 'Portal' as GrievanceTicket['channel'],
    category: 'Property Tax' as GrievanceTicket['category'],
    gmcPid: scopedProperties[0]?.gmcPid ?? 'GMC-EVZ-W04-0016',
    wardId: scopedProperties[0]?.wardId ?? 'W-04',
    subject: 'Requesting built-up area review on annual tax bill',
    description: 'Submitted grievance for verification and resolution.',
  });
  const [gDocName, setGDocName] = useState('');
  const [resRemarks, setResRemarks] = useState<Record<string, string>>({});

  const visibleGrievances =
    persona?.scope === 'self'
      ? grievances.filter(
          (g) =>
            g.citizenName.toLowerCase() === (persona?.name ?? '').toLowerCase() ||
            g.gmcPid === scopedProperties[0]?.gmcPid
        )
      : grievances;

  const grvCategoryStats = (['Property Tax', 'Trade Licence', 'SWM', 'Building', 'Legal / Notice'] as GrievanceTicket['category'][]).map((cat) => {
    const items = visibleGrievances.filter((g) => g.category === cat);
    const escalated = items.filter((g) => g.escalated).length;
    return { cat, total: items.length, escalated };
  });

  const sendWaMessage = (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const upper = text.toUpperCase();
    let reply: ChatMsg = {
      sender: 'bot',
      text: 'I did not match that ID. Try "DUE GMC-NRZ-W01-0001", "STATUS MUT-2026-0201", or "RECEIPT". (Public Bot — separate from Officials-Only AI)',
      time: now,
    };

    const pidMatch = properties.find(
      (p) =>
        upper.includes(p.gmcPid) ||
        (p.holdingNo && upper.includes(p.holdingNo.toUpperCase())) ||
        (text.replace(/\D/g, '').length >= 6 && p.ownerPhone.replace(/\D/g, '').includes(text.replace(/\D/g, '')))
    );
    const mutMatch = mutations.find((m) => upper.includes(m.id) || upper.includes(m.fileTrackingNo));
    const holdMatch = holdingApps.find((h) => upper.includes(h.id) || upper.includes(h.fileTrackingNo));
    const grvMatch = grievances.find((g) => upper.includes(g.id));

    if (upper.startsWith('DUE') || pidMatch) {
      const prop = pidMatch ?? properties[0];
      reply = {
        sender: 'bot',
        text: `Property: ${prop.gmcPid} (${prop.holdingNo ?? 'Pending'})\nWard: ${getWardName(prop.wardId)}\nAnnual Tax: ${formatINR(prop.annualTax)} | Arrears+Late: ${formatINR(prop.arrears + prop.penaltyDue)}\nTotal Payable: ${formatINR(prop.currentDue)}`,
        time: now,
        actionButton: prop.currentDue > 0 ? { label: `${t.payTaxBtn}: ${formatINR(prop.currentDue)}`, gmcPid: prop.gmcPid, amount: prop.currentDue } : undefined,
      };
    } else if (grvMatch) {
      reply = {
        sender: 'bot',
        text: `Grievance ${grvMatch.id} (${grvMatch.category})\nStatus: ${grvMatch.status.toUpperCase()}\nSLA: ${grvMatch.elapsedHours}h / ${grvMatch.slaHours}h${grvMatch.resolutionRemarks ? `\nRemarks: ${grvMatch.resolutionRemarks}` : ''}`,
        time: now,
      };
    } else if (mutMatch) {
      reply = {
        sender: 'bot',
        text: `Mutation ${mutMatch.id} (${mutMatch.fileTrackingNo})\nStage: ${mutMatch.currentStage.toUpperCase()}\nDharitree: ${mutMatch.dharitreeStatus}`,
        time: now,
      };
    } else if (holdMatch) {
      reply = {
        sender: 'bot',
        text: `Holding App ${holdMatch.id} (${holdMatch.fileTrackingNo})\nStage: ${holdMatch.currentStage.toUpperCase()}`,
        time: now,
      };
    } else if (upper.includes('NODUES') || upper.includes('NOTICE')) {
      reply = {
        sender: 'bot',
        text: 'Demand Notice & No-Dues Verification Link (Mock):\nOpen /verify/GMC-NRZ-W01-0001 to verify & print your digital certificate.',
        time: now,
      };
    } else if (upper.includes('RECEIPT')) {
      reply = {
        sender: 'bot',
        text: 'Latest QR Receipt: GMC-RCPT-2026-481201 (Verified at /verify/GMC-RCPT-2026-481201).',
        time: now,
      };
    }

    setWaMessages((prev) => [...prev, { sender: 'citizen', text, time: now }, reply]);
    setWaInput('');
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="W9 Grievances, Call Centre & Citizen WhatsApp Simulator"
        subtitle="50 seeded grievances (7-day SLA), citizen closure/reopen loop, IVR Call Centre console & multilingual WhatsApp Tax Bot."
        sowRef="W9 · Citizen Channels"
        right={
          <div className="flex items-center gap-2">
            <DemoValueBadge label="SLA 7 days (Demo)" />
            <div className="flex rounded-lg border border-slate-200 overflow-hidden text-xs">
              {(['en', 'as', 'hi'] as const).map((l) => (
                <button key={l} onClick={() => setLang(l)} className={`px-2.5 py-1 font-semibold cursor-pointer ${lang === l ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600'}`}>
                  {l === 'en' ? 'EN' : l === 'as' ? 'অসমীয়া' : 'हिन्दी'}
                </button>
              ))}
            </div>
          </div>
        }
      />

      <div className={fixedTab ? 'hidden' : 'flex items-center gap-2 border-b border-slate-200 pb-2 flex-wrap'}>
        {policy.canUseWhatsAppBot && (
          <button onClick={() => setTab('whatsapp')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'whatsapp' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
            WhatsApp Simulator (Mobile)
          </button>
        )}
        <button onClick={() => setTab('grievance')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'grievance' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
          W9 Grievances ({grievances.length})
        </button>
        {persona?.roleId === 'call_centre' && (
          <button onClick={() => setTab('callcentre')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'callcentre' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
            Call Centre Console ({callTickets.length})
          </button>
        )}
      </div>

      {tab === 'whatsapp' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-slate-900 rounded-[2rem] p-3 shadow-xl border-4 border-slate-800 max-w-sm mx-auto w-full">
            <div className="bg-[#efeae2] rounded-[1.5rem] overflow-hidden flex flex-col h-[500px]">
              <div className="bg-[#075e54] text-white px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 text-emerald-300" />
                  <div>
                    <div className="text-xs font-bold">GMC Seva WhatsApp Bot</div>
                    <div className="text-[10px] text-emerald-200">Public Citizen Channel</div>
                  </div>
                </div>
                <span className="text-[10px] bg-emerald-800 px-2 py-0.5 rounded-full">{lang.toUpperCase()}</span>
              </div>

              <div className="flex-1 p-3 space-y-2.5 overflow-y-auto text-xs">
                {waMessages.map((m, idx) => (
                  <div key={idx} className={`flex ${m.sender === 'citizen' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-xl px-3 py-2 shadow-sm whitespace-pre-line ${m.sender === 'citizen' ? 'bg-[#d9fdd3] text-slate-900' : 'bg-white text-slate-800'}`}>
                      <div>{m.text}</div>
                      {m.actionButton && (
                        <button
                          onClick={() => payTaxOrFee({ gmcPid: m.actionButton!.gmcPid, amount: m.actionButton!.amount, gateway: 'UPI', head: 'Property Tax' })}
                          className="mt-2 w-full py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
                        >
                          {m.actionButton.label}
                        </button>
                      )}
                      <div className="text-[9px] text-slate-400 text-right mt-1">{m.time}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-2 bg-white border-t border-slate-200 flex gap-2">
                <input
                  value={waInput}
                  onChange={(e) => setWaInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendWaMessage(waInput)}
                  placeholder="DUE GMC-NRZ-W01-0001..."
                  className="flex-1 text-xs px-3 py-1.5 rounded-full border border-slate-300 focus:outline-none"
                />
                <button onClick={() => sendWaMessage(waInput)} className="p-2 rounded-full bg-[#075e54] text-white cursor-pointer">
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3 text-xs">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Citizen Chatbot Boundary &amp; Quick Commands
            </h3>
            <p className="text-slate-600">
              The Citizen WhatsApp Chatbot is completely separate from the Officials-Only AI Assistant (§8). Citizens check dues, get pay links, view receipts/notices, and track file statuses.
            </p>
            <div className="flex flex-wrap gap-2">
              {['DUE GMC-NRZ-W01-0001', 'STATUS MUT-2026-0201', 'STATUS HAPP-2026-0101', 'RECEIPT'].map((q) => (
                <button key={q} onClick={() => sendWaMessage(q)} className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-[11px] cursor-pointer">
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'grievance' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowGrvModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> {t.raiseGrievanceBtn}
            </button>
            <FormModal open={showGrvModal} onClose={() => setShowGrvModal(false)} title={t.raiseGrievanceBtn} subtitle="Auto-routes by category with a 7-day SLA timer." maxWidth="2xl">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!gForm.subject.trim()) return;
                  submitGrievance({
                    ...gForm,
                    description: gDocName ? `${gForm.description} [Attachment: ${gDocName}]`.trim() : gForm.description,
                  });
                  setGDocName('');
                  setShowGrvModal(false);
                }}
                className="space-y-3 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select value={gForm.channel} onChange={(e) => setGForm({ ...gForm, channel: e.target.value as GrievanceTicket['channel'] })} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white">
                    <option value="Portal">Channel: Web Portal</option><option value="Mobile App">Channel: Mobile App</option><option value="WhatsApp">Channel: WhatsApp</option><option value="Phone / IVR">Channel: Phone / IVR</option>
                  </select>
                  <select value={gForm.category} onChange={(e) => setGForm({ ...gForm, category: e.target.value as GrievanceTicket['category'] })} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white">
                    <option value="Property Tax">Property Tax</option><option value="Trade Licence">Trade Licence</option><option value="SWM">SWM</option><option value="Building">Building</option><option value="Legal / Notice">Legal / Notice</option>
                  </select>
                  <select value={gForm.wardId} onChange={(e) => setGForm({ ...gForm, wardId: e.target.value })} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white">
                    {WARDS.map((w) => (<option key={w.id} value={w.id}>Ward {w.number} · {w.name}</option>))}
                  </select>
                  <input value={gForm.gmcPid} onChange={(e) => setGForm({ ...gForm, gmcPid: e.target.value })} placeholder="GMC-PID" className="w-full border border-slate-200 rounded-lg px-2.5 py-2 font-mono" />
                </div>
                <input required value={gForm.subject} onChange={(e) => setGForm({ ...gForm, subject: e.target.value })} placeholder="Subject..." className="w-full border border-slate-200 rounded-lg px-2.5 py-2" />
                <textarea rows={3} value={gForm.description} onChange={(e) => setGForm({ ...gForm, description: e.target.value })} placeholder="Details..." className="w-full border border-slate-200 rounded-lg px-2.5 py-2" />
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Supporting Document (Optional)</label>
                  <input type="file" onChange={(e) => setGDocName(e.target.files?.[0]?.name ?? '')} className="w-full border border-slate-200 rounded-lg px-2 py-1 text-[11px] bg-white" />
                  {gDocName && <div className="text-[10px] text-emerald-700 mt-0.5">Attached: {gDocName}</div>}
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button type="button" onClick={() => setShowGrvModal(false)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer">Submit Grievance (7-Day SLA)</button>
                </div>
              </form>
            </FormModal>
          </div>

          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
            {/* Recurring Error / Dispute-Prone Category Analytics */}
            <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
              {grvCategoryStats.map((s) => (
                <div key={s.cat} className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="font-semibold text-slate-700 truncate">{s.cat}</div>
                  <div className="font-bold text-slate-900">{s.total} <span className="text-[10px] font-normal text-rose-600">({s.escalated} esc.)</span></div>
                </div>
              ))}
            </div>
            {visibleGrievances.slice((grvPage - 1) * 6, grvPage * 6).map((g) => (
              <div key={g.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-indigo-700">{g.id}</span>
                    <StatusBadge label={g.channel} tone="slate" />
                    <StatusBadge label={g.category} tone="indigo" />
                    <StatusBadge label={g.status} tone={g.status.includes('Closed') || g.status === 'Resolved' ? 'emerald' : g.escalated ? 'rose' : 'amber'} />
                  </div>
                  <span className="text-[11px] text-slate-500">SLA: {g.elapsedHours}h / {g.slaHours}h</span>
                </div>
                <div className="font-bold text-slate-900">{g.subject}</div>
                <div className="text-slate-600">{g.description}</div>
                {g.resolutionRemarks && (
                  <div className="p-2 rounded bg-emerald-50 border border-emerald-200 text-emerald-900">
                    <strong>Resolution:</strong> {g.resolutionRemarks}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  {policy.canResolveGrievance && g.status !== 'Resolved' && g.status !== 'Closed by Citizen' && (
                    <>
                      <input value={resRemarks[g.id] ?? ''} onChange={(e) => setResRemarks({ ...resRemarks, [g.id]: e.target.value })} placeholder="Officer resolution..." className="flex-1 border border-slate-200 rounded px-2 py-1" />
                      <button onClick={() => resolveGrievance(g.id, resRemarks[g.id] || 'Resolved after verification.', 'resolve')} className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer">Resolve</button>
                      <button onClick={() => resolveGrievance(g.id, resRemarks[g.id] || 'Overdue escalated.', 'escalate')} className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold cursor-pointer">Escalate</button>
                    </>
                  )}
                  {g.status === 'Resolved' && (
                    <>
                      <button onClick={() => resolveGrievance(g.id, 'Citizen confirmed closure', 'close')} className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer">Confirm Closure</button>
                      <button onClick={() => resolveGrievance(g.id, 'Citizen reopened grievance', 'reopen')} className="px-2.5 py-1 rounded bg-amber-600 text-white font-semibold cursor-pointer">Reopen</button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
          {visibleGrievances.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
              <TablePagination totalItems={visibleGrievances.length} currentPage={grvPage} pageSize={6} onPageChange={setGrvPage} />
            </div>
          )}
        </div>
      )}

      {tab === 'callcentre' && (
        <div className="space-y-4">
          {/* Agent Performance & SLA Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Total Interactions</div>
              <div className="text-base font-bold text-slate-900">{callTickets.length}</div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Active</div>
              <div className="text-base font-bold text-amber-700">{callTickets.filter((c) => c.status === 'Active').length}</div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Resolved</div>
              <div className="text-base font-bold text-emerald-700">{callTickets.filter((c) => c.status === 'Resolved').length}</div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Escalated</div>
              <div className="text-base font-bold text-rose-700">{callTickets.filter((c) => c.status === 'Escalated').length}</div>
            </div>
          </div>

          {policy.canCreateCallTicket && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowCcModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Create Call Centre Ticket
              </button>
              <FormModal open={showCcModal} onClose={() => setShowCcModal(false)} title="Create Call Centre Ticket & Auto-Route SLA" subtitle="Creates both a Call Centre interaction & a routed Grievance." maxWidth="2xl">
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div><label className="block font-semibold text-slate-700 mb-1">Caller Name</label><input value={ccForm.callerName} onChange={(e) => setCcForm({ ...ccForm, callerName: e.target.value })} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" /></div>
                    <div><label className="block font-semibold text-slate-700 mb-1">Caller Phone</label><input value={ccForm.callerPhone} onChange={(e) => setCcForm({ ...ccForm, callerPhone: e.target.value })} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" /></div>
                    <div><label className="block font-semibold text-slate-700 mb-1">Channel</label><select value={ccForm.channel} onChange={(e) => setCcForm({ ...ccForm, channel: e.target.value as 'IVR / Phone' | 'WhatsApp' | 'Email' | 'SMS' })} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white"><option value="IVR / Phone">IVR / Phone</option><option value="WhatsApp">WhatsApp</option><option value="SMS">SMS</option><option value="Email">Email</option></select></div>
                    <div><label className="block font-semibold text-slate-700 mb-1">Category</label><select value={ccForm.category} onChange={(e) => setCcForm({ ...ccForm, category: e.target.value as GrievanceTicket['category'] })} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white"><option value="Property Tax">Property Tax</option><option value="Trade Licence">Trade Licence</option><option value="SWM">SWM</option><option value="Building">Building</option><option value="Legal / Notice">Legal / Notice</option></select></div>
                    <div className="sm:col-span-2"><label className="block font-semibold text-slate-700 mb-1">Ward</label><select value={ccForm.wardId} onChange={(e) => setCcForm({ ...ccForm, wardId: e.target.value })} className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white">{WARDS.map((w) => (<option key={w.id} value={w.id}>W{w.number} · {w.name}</option>))}</select></div>
                  </div>
                  <div><label className="block font-semibold text-slate-700 mb-1">Complaint Summary</label><input value={ccForm.subject} onChange={(e) => setCcForm({ ...ccForm, subject: e.target.value })} className="w-full border border-slate-200 rounded-lg px-2.5 py-2" /></div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button type="button" onClick={() => setShowCcModal(false)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer">Cancel</button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!ccForm.subject.trim()) return;
                        createCallCentreTicket(ccForm);
                        setShowCcModal(false);
                      }}
                      className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer"
                    >
                      Create Ticket &amp; Route
                    </button>
                  </div>
                </div>
              </FormModal>
            </div>
          )}

          {/* Agent Context-Aware Knowledge Assist */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-sm">Agent Knowledge Assist (Approved SOPs &amp; Rules)</h3>
                {policy.canUseOfficialAi && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/official-ai?q=${encodeURIComponent('Give Call Centre agent guidance on active tickets, service SLAs and grievance escalation')}&purpose=${encodeURIComponent('Call Centre Support')}`
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-[11px] font-semibold cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5" /> Official AI Agent Assist (§13)
                  </button>
                )}
              </div>
              <input
                value={kbQuery}
                onChange={(e) => setKbQuery(e.target.value)}
                placeholder="Search ARV, mutation, SLA, penalty..."
                className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs min-w-[220px]"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {knowledgeBase
                .filter((k) => {
                  if (k.status !== 'PUBLISHED') return false;
                  const q = kbQuery.trim().toLowerCase();
                  if (!q) return true;
                  return `${k.title} ${k.content} ${k.keywords.join(' ')}`.toLowerCase().includes(q);
                })
                .slice(0, 4)
                .map((k) => (
                  <div key={k.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <div className="font-bold text-slate-800">{k.title}</div>
                    <div className="text-[11px] text-slate-600 line-clamp-2">{k.content}</div>
                    <div className="text-[10px] font-mono text-indigo-600">{k.sourceRef} · Eff. {k.effectiveDate}</div>
                  </div>
                ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5"><Headphones className="w-4 h-4 text-indigo-600" /> Call Centre Interaction Console</h3>
            <StatusBadge label="IVR Active" tone="emerald" />
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Ticket</th>
                <th className="py-2.5 px-3 font-semibold">Channel &amp; Caller</th>
                <th className="py-2.5 px-3 font-semibold">Summary</th>
                <th className="py-2.5 px-3 font-semibold">Agent</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {callTickets.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">{c.id}</td>
                  <td className="py-2.5 px-3"><div className="font-semibold">{c.callerName}</div><div className="text-[11px] text-slate-500">{c.channel} · {c.callerPhone}</div></td>
                  <td className="py-2.5 px-3">{c.summary}</td>
                  <td className="py-2.5 px-3">{c.agentName}</td>
                  <td className="py-2.5 px-3"><StatusBadge label={c.status} tone={c.status === 'Resolved' ? 'emerald' : 'amber'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  );
};
