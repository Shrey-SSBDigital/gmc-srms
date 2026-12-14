import React, { useEffect, useState } from 'react';
import { Headphones, MessageCircle, Plus, Send, ShieldCheck } from 'lucide-react';
import { useSrms } from '../context/SrmsContext';
import { WARDS } from '../data/seedData';
import { getRolePolicy } from '../engine/rbac';
import { GrievanceTicket } from '../types/srms';
import { DemoValueBadge, SectionHeader, StatusBadge, formatINR, getWardName } from '../components/SharedUi';

interface ChatMsg {
  sender: 'citizen' | 'bot';
  text: string;
  time: string;
  actionButton?: { label: string; gmcPid: string; amount: number };
}

export const GrievanceWhatsAppModule: React.FC = () => {
  const {
    persona,
    properties,
    holdingApps,
    mutations,
    grievances,
    callTickets,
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
  const [tab, setTab] = useState<'whatsapp' | 'grievance' | 'callcentre'>(defaultGrvTab);

  useEffect(() => {
    setTab(defaultGrvTab);
  }, [defaultGrvTab]);
  const [ccForm, setCcForm] = useState({
    callerName: 'Rohan Kalita',
    callerPhone: '+91 98640 77123',
    channel: 'IVR / Phone' as const,
    category: 'Property Tax' as GrievanceTicket['category'],
    wardId: WARDS[0].id,
    subject: '',
  });
  const [waInput, setWaInput] = useState('');
  const [waMessages, setWaMessages] = useState<ChatMsg[]>([
    { sender: 'bot', text: t.whatsappGreeting, time: '10:00 AM' },
  ]);

  const [gForm, setGForm] = useState({
    channel: 'Portal' as GrievanceTicket['channel'],
    category: 'Property Tax' as GrievanceTicket['category'],
    gmcPid: 'GMC-NRZ-W01-0001',
    wardId: 'W-01',
    subject: '',
    description: '',
  });
  const [resRemarks, setResRemarks] = useState<Record<string, string>>({});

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

    const pidMatch = properties.find((p) => upper.includes(p.gmcPid));
    const mutMatch = mutations.find((m) => upper.includes(m.id) || upper.includes(m.fileTrackingNo));
    const holdMatch = holdingApps.find((h) => upper.includes(h.id) || upper.includes(h.fileTrackingNo));

    if (upper.startsWith('DUE') || pidMatch) {
      const prop = pidMatch ?? properties[0];
      reply = {
        sender: 'bot',
        text: `Property: ${prop.gmcPid}\nWard: ${getWardName(prop.wardId)}\nAnnual Tax: ${formatINR(prop.annualTax)} | Arrears+Late: ${formatINR(prop.arrears + prop.penaltyDue)}\nTotal Payable: ${formatINR(prop.currentDue)}`,
        time: now,
        actionButton: prop.currentDue > 0 ? { label: `${t.payTaxBtn}: ${formatINR(prop.currentDue)}`, gmcPid: prop.gmcPid, amount: prop.currentDue } : undefined,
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
    } else if (upper.includes('RECEIPT')) {
      reply = {
        sender: 'bot',
        text: 'Latest QR Receipt: GMC-RCPT-2026-481201 (Verified).',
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
        subtitle="50 seeded grievances (7-day demo SLA), citizen closure/reopen loop, IVR Call Centre console & multilingual WhatsApp Tax Bot."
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

      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 flex-wrap">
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
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!gForm.subject.trim()) return;
              submitGrievance(gForm);
              setGForm({ ...gForm, subject: '', description: '' });
            }}
            className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3 text-xs h-fit"
          >
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5"><Plus className="w-4 h-4 text-indigo-600" /> {t.raiseGrievanceBtn}</h3>
            <select value={gForm.channel} onChange={(e) => setGForm({ ...gForm, channel: e.target.value as GrievanceTicket['channel'] })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
              <option value="Portal">Channel: Web Portal</option>
              <option value="Mobile App">Channel: Mobile App</option>
              <option value="WhatsApp">Channel: WhatsApp</option>
              <option value="Phone / IVR">Channel: Phone / IVR</option>
            </select>
            <select value={gForm.category} onChange={(e) => setGForm({ ...gForm, category: e.target.value as GrievanceTicket['category'] })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
              <option value="Property Tax">Property Tax</option>
              <option value="Trade Licence">Trade Licence</option>
              <option value="SWM">SWM</option>
              <option value="Building">Building</option>
              <option value="Legal / Notice">Legal / Notice</option>
            </select>
            <select value={gForm.wardId} onChange={(e) => setGForm({ ...gForm, wardId: e.target.value })} className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
              {WARDS.map((w) => (
                <option key={w.id} value={w.id}>Ward {w.number} · {w.name}</option>
              ))}
            </select>
            <input value={gForm.gmcPid} onChange={(e) => setGForm({ ...gForm, gmcPid: e.target.value })} placeholder="GMC-PID" className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono" />
            <input required value={gForm.subject} onChange={(e) => setGForm({ ...gForm, subject: e.target.value })} placeholder="Subject..." className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5" />
            <textarea rows={3} value={gForm.description} onChange={(e) => setGForm({ ...gForm, description: e.target.value })} placeholder="Details..." className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5" />
            <button type="submit" className="w-full py-2 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer">Submit (7-Day Demo SLA)</button>
          </form>

          <div className="lg:col-span-2 space-y-3 max-h-[600px] overflow-y-auto pr-1">
            {grievances.slice(0, 20).map((g) => (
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
        </div>
      )}

      {tab === 'callcentre' && (
        <div className="space-y-4">
          {policy.canCreateCallTicket && (
            <div className="bg-white rounded-xl border border-indigo-200 p-4 shadow-sm space-y-2.5 text-xs">
              <h3 className="font-bold text-slate-900 text-sm">Create Call Centre Ticket &amp; Auto-Route SLA (Call Centre Agent)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input value={ccForm.callerName} onChange={(e) => setCcForm({ ...ccForm, callerName: e.target.value })} placeholder="Caller Name" className="border border-slate-200 rounded-lg px-2.5 py-1.5" />
                <input value={ccForm.callerPhone} onChange={(e) => setCcForm({ ...ccForm, callerPhone: e.target.value })} placeholder="Caller Phone" className="border border-slate-200 rounded-lg px-2.5 py-1.5" />
                <select value={ccForm.category} onChange={(e) => setCcForm({ ...ccForm, category: e.target.value as GrievanceTicket['category'] })} className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
                  <option value="Property Tax">Property Tax</option><option value="Trade Licence">Trade Licence</option><option value="SWM">SWM</option><option value="Building">Building</option><option value="Legal / Notice">Legal / Notice</option>
                </select>
                <select value={ccForm.wardId} onChange={(e) => setCcForm({ ...ccForm, wardId: e.target.value })} className="border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
                  {WARDS.map((w) => (<option key={w.id} value={w.id}>W{w.number} · {w.name}</option>))}
                </select>
              </div>
              <div className="flex gap-2">
                <input value={ccForm.subject} onChange={(e) => setCcForm({ ...ccForm, subject: e.target.value })} placeholder="Caller complaint summary..." className="flex-1 border border-slate-200 rounded-lg px-2.5 py-1.5" />
                <button
                  onClick={() => {
                    if (!ccForm.subject.trim()) return;
                    createCallCentreTicket(ccForm);
                    setCcForm({ ...ccForm, subject: '' });
                  }}
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer"
                >
                  Create Ticket &amp; Route
                </button>
              </div>
            </div>
          )}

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
