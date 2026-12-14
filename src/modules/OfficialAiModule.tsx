import React, { useState } from 'react';
import { BookOpen, Bot, FileEdit, Lock, Mic, Plus, Send, ShieldCheck } from 'lucide-react';
import { useSrms } from '../context/SrmsContext';
import { SectionHeader, StatusBadge } from '../components/SharedUi';

interface AiExchange {
  question: string;
  answer: string;
  draftNote?: string;
  citations: { id: string; title: string; sourceRef: string; effectiveDate: string }[];
  timestamp: string;
}

export const OfficialAiModule: React.FC = () => {
  const {
    persona,
    knowledgeBase,
    scopedProperties,
    updateKnowledgeItemStatus,
    addKnowledgeItem,
    logAiQuery,
    confirmAiReview,
  } = useSrms();

  const [tab, setTab] = useState<'assistant' | 'governance'>('assistant');
  const [query, setQuery] = useState('');
  const [voiceListening, setVoiceListening] = useState(false);
  const [exchanges, setExchanges] = useState<AiExchange[]>([]);

  const [kbTitle, setKbTitle] = useState('');
  const [kbDept, setKbDept] = useState('Revenue Branch');
  const [kbRef, setKbRef] = useState('GMC/CIR-2026/19');
  const [kbContent, setKbContent] = useState('');

  if (!persona || ['citizen', 'business_advertiser'].includes(persona.roleId)) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-xl mx-auto mt-8 space-y-3 shadow-sm">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Access Restricted: Officials-Only AI Assistant (§8)</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          The Official AI Assistant is English-only and strictly restricted to MFA-authenticated GMC officials. It is never exposed to citizens or public channels.
        </p>
      </div>
    );
  }

  const handleAsk = (rawQ: string, asDraft = false) => {
    const q = rawQ.trim();
    if (!q) return;
    const tokens = q.toLowerCase().split(/\W+/).filter((t) => t.length > 2);
    const published = knowledgeBase.filter((k) => k.status === 'PUBLISHED');

    const scored = published
      .map((item) => {
        const hay = `${item.title} ${item.content} ${item.keywords.join(' ')}`.toLowerCase();
        const hits = tokens.filter((t) => hay.includes(t)).length;
        return { item, hits };
      })
      .filter((x) => x.hits > 0)
      .sort((a, b) => b.hits - a.hits);

    const top = scored.slice(0, 2).map((x) => x.item);
    const scopeLine = `Role scope applied: ${persona.roleLabel} (${persona.scope.toUpperCase()}, ${scopedProperties.length} properties in scope).`;

    const answer =
      top.length > 0
        ? `${scopeLine}\n\n${top.map((t) => `• ${t.content}`).join('\n\n')}`
        : `${scopeLine}\n\nI cannot answer this from approved GMC documents. Per §8 AI rules, I only answer from approved circulars and permitted scope data without guessing.`;

    const draftNote =
      asDraft && top.length > 0
        ? `DRAFT OFFICER NOTE (For Human Review — No Action Taken Automatically):\nRef: ${top[0].sourceRef} (Eff. ${top[0].effectiveDate})\nPrepared for: ${persona.name} (${persona.roleLabel})\nSummary: Based on ${top[0].title}, officer review is recommended before recording approval in SRMS.`
        : undefined;

    const citations = top.map((t) => ({
      id: t.id,
      title: t.title,
      sourceRef: t.sourceRef,
      effectiveDate: t.effectiveDate,
    }));

    setExchanges((prev) => [
      {
        question: q,
        answer,
        draftNote,
        citations,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev,
    ]);
    logAiQuery(q, citations.map((c) => c.id), draftNote);
    setQuery('');
  };

  const simulateVoice = () => {
    setVoiceListening(true);
    setTimeout(() => {
      setVoiceListening(false);
      setQuery('What is the ARV property tax formula and human approval rule?');
    }, 800);
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Officials-Only AI Assistant (English Text & Voice)"
        subtitle="Grounded strictly in approved circulars & permitted role/ward data. Drafts notes for officer review; takes zero automated actions."
        sowRef="§8 Official AI"
        right={<StatusBadge label={`MFA Official · Scope: ${persona.scope.toUpperCase()}`} tone="emerald" />}
      />

      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button onClick={() => setTab('assistant')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'assistant' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
          Official AI Assistant
        </button>
        <button onClick={() => setTab('governance')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'governance' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
          Knowledge Base Approval ({knowledgeBase.length})
        </button>
      </div>

      {tab === 'assistant' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex gap-2">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAsk(query)}
                placeholder="Ask in English (text or voice)..."
                className="flex-1 text-xs border border-slate-200 rounded-lg px-3 py-2"
              />
              <button
                type="button"
                onClick={simulateVoice}
                className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                  voiceListening ? 'bg-rose-50 border-rose-300 text-rose-700' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <Mic className="w-3.5 h-3.5" /> {voiceListening ? 'Listening...' : 'Voice'}
              </button>
              <button onClick={() => handleAsk(query, false)} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer">
                <Send className="w-3.5 h-3.5" /> Ask
              </button>
              <button onClick={() => handleAsk(query, true)} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer" title="Generate draft note for officer review">
                <FileEdit className="w-3.5 h-3.5" /> Draft Note
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                'What is the ARV property tax formula and human approval rule?',
                'How do mutation rollback and disputed cases work?',
                'What are the trade licence and hoarding penalties?',
                'What are the KPI targets for reconciliation and grievances?',
              ].map((p) => (
                <button key={p} onClick={() => handleAsk(p, true)} className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-[11px] font-medium cursor-pointer">
                  {p}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {exchanges.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                  <Bot className="w-8 h-8 text-indigo-400 mx-auto mb-2" />
                  Select a prompt or use Voice/Text. Every query, source citation, and draft note is logged to the immutable audit log.
                </div>
              ) : (
                exchanges.map((ex, i) => (
                  <div key={i} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                    <div className="font-bold text-slate-900 flex justify-between">
                      <span>Q: {ex.question}</span>
                      <span className="text-[10px] font-normal text-slate-400">{ex.timestamp}</span>
                    </div>
                    <div className="text-slate-700 whitespace-pre-line leading-relaxed">{ex.answer}</div>
                    {ex.draftNote && (
                      <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 font-mono text-[11px] whitespace-pre-line">
                        {ex.draftNote}
                      </div>
                    )}
                    {ex.citations.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap gap-2">
                          {ex.citations.map((c) => (
                            <span key={c.id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-medium">
                              <ShieldCheck className="w-3 h-3" /> {c.sourceRef} · Eff. {c.effectiveDate}
                            </span>
                          ))}
                        </div>
                        <button
                          onClick={() => confirmAiReview(ex.question)}
                          className="px-2.5 py-1 rounded bg-slate-800 text-white text-[10px] font-semibold cursor-pointer"
                        >
                          Confirm Review Before Use
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2.5 text-xs h-fit">
            <h3 className="font-bold text-slate-900 flex items-center gap-1.5"><BookOpen className="w-4 h-4 text-indigo-600" /> Swappable Model Adapter</h3>
            <p className="text-slate-600">Answers are served behind a swappable model adapter with strict guardrails:</p>
            <ul className="space-y-1.5 text-slate-600 list-disc pl-4">
              <li>Authorised officials only (English text &amp; voice).</li>
              <li>Respects user&apos;s role ({persona.roleLabel}) &amp; scope ({persona.scope}).</li>
              <li>Says so explicitly when no approved document covers the question.</li>
              <li>Drafts notes for officer review; never executes state changes.</li>
            </ul>
          </div>
        </div>
      )}

      {tab === 'governance' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!kbTitle.trim() || !kbContent.trim()) return;
              addKnowledgeItem(kbTitle, kbDept, kbRef, kbContent, kbTitle.toLowerCase().split(/\W+/).filter((w) => w.length > 3));
              setKbTitle('');
              setKbContent('');
            }}
            className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3 text-xs h-fit"
          >
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5"><Plus className="w-4 h-4 text-indigo-600" /> Draft Approved Document</h3>
            <input required value={kbTitle} onChange={(e) => setKbTitle(e.target.value)} placeholder="Title..." className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5" />
            <div className="grid grid-cols-2 gap-2">
              <input value={kbDept} onChange={(e) => setKbDept(e.target.value)} className="border border-slate-200 rounded-lg px-2.5 py-1.5" />
              <input value={kbRef} onChange={(e) => setKbRef(e.target.value)} className="border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono" />
            </div>
            <textarea required rows={4} value={kbContent} onChange={(e) => setKbContent(e.target.value)} placeholder="Circular / SOP text..." className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5" />
            <button type="submit" className="w-full py-2 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer">Save Draft</button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {knowledgeBase.map((k) => (
              <div key={k.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2 text-xs">
                <div className="flex flex-wrap justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-indigo-700">{k.id}</span>
                    <span className="font-mono text-[11px] text-slate-500">{k.sourceRef}</span>
                    <StatusBadge label={k.status} tone={k.status === 'PUBLISHED' ? 'emerald' : k.status === 'DRAFT' ? 'amber' : 'rose'} />
                  </div>
                  <span className="text-[11px] text-slate-500">Eff: {k.effectiveDate}</span>
                </div>
                <div className="font-bold text-slate-900">{k.title}</div>
                <div className="text-slate-600">{k.content}</div>
                <div className="flex gap-2">
                  {k.status !== 'PUBLISHED' && (
                    <button onClick={() => updateKnowledgeItemStatus(k.id, 'PUBLISHED')} className="px-3 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer">Approve &amp; Publish</button>
                  )}
                  {k.status === 'PUBLISHED' && (
                    <button onClick={() => updateKnowledgeItemStatus(k.id, 'ROLLED_BACK')} className="px-3 py-1 rounded bg-rose-600 text-white font-semibold cursor-pointer">Rollback</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
