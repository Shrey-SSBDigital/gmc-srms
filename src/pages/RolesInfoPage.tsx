import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { PERSONAS } from '../data/seedData';
import { getRolePolicy } from '../engine/rbac';
import { StatusBadge } from '../components/SharedUi';

export const RolesInfoPage: React.FC = () => {
  const navigate = useNavigate();
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'EXTERNAL' | 'REVENUE' | 'FIELD' | 'GOVERNANCE'>('ALL');

  const filteredRoles = PERSONAS.filter((p) => {
    if (roleFilter === 'ALL') return true;
    if (roleFilter === 'EXTERNAL') return p.scope === 'self';
    if (roleFilter === 'REVENUE') return ['commissioner', 'revenue_officer', 'assessment_officer', 'mutation_officer', 'finance_officer'].includes(p.roleId);
    if (roleFilter === 'FIELD') return ['ward_officer', 'circle_officer', 'tl_inspector', 'hoarding_officer', 'enforcement_officer', 'field_collector', 'verification_officer', 'gis_officer'].includes(p.roleId);
    return ['legal_officer', 'call_centre', 'data_steward', 'system_admin'].includes(p.roleId);
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:underline mb-2">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Login Page (/)
            </Link>
            <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-6 h-6 text-indigo-600" /> All 19 GMC-SRMS Roles, Responsibilities &amp; Data Scope
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Strict separation of concern: each role sees only its permitted modules, ward/zone scope, and PII level.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
          >
            <KeyRound className="w-3.5 h-3.5" /> Go to Login Form
          </Link>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {(
            [
              { id: 'ALL', label: 'All 19 Roles' },
              { id: 'EXTERNAL', label: 'External (2)' },
              { id: 'REVENUE', label: 'Leadership & Revenue (5)' },
              { id: 'FIELD', label: 'Field, Ward & Licensing (8)' },
              { id: 'GOVERNANCE', label: 'Legal, Support & IT (4)' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setRoleFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                roleFilter === f.id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRoles.map((p) => {
            const policy = getRolePolicy(p.roleId);
            return (
              <div
                key={p.id}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:border-indigo-300 transition flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{p.roleLabel}</div>
                      <div className="text-xs text-slate-500">
                        {p.name} · {p.department}
                      </div>
                    </div>
                    <StatusBadge label={`Scope: ${p.scope}`} tone={p.mfaRequired ? 'indigo' : 'emerald'} />
                  </div>

                  <div className="text-xs space-y-1">
                    <div className="font-semibold text-slate-700">Responsibilities:</div>
                    <ul className="list-disc pl-4 text-slate-600 space-y-0.5">
                      {p.responsibilities.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="text-xs space-y-1">
                    <div className="font-semibold text-slate-700">Needed Data &amp; Permitted Routes:</div>
                    <div className="flex flex-wrap gap-1">
                      {p.neededData.map((d, i) => (
                        <span key={i} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                          {d}
                        </span>
                      ))}
                      {!p.canViewPii && (
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px]">
                          PII Masked
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 pt-0.5">
                      Routes: {policy.allowedRoutes.join(', ')}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono text-slate-500 truncate">{p.username}</span>
                  <button
                    onClick={() => navigate(`/?role=${p.id}`)}
                    className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 cursor-pointer shrink-0"
                  >
                    Pre-fill Login →
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2 text-xs">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> 6 Non-Negotiable Governance Rules
            </h3>
            <ul className="space-y-1 text-slate-600 list-disc pl-4">
              <li>Human officer approves every assessment, penalty, or enforcement action; AI/analytics only recommend.</li>
              <li>Every create, update, approval, rollback, and API exchange writes an immutable audit entry.</li>
              <li>Strict separation of concern: RBAC scoped by role, department, zone, and ward; PII masked where restricted.</li>
              <li>Master data is versioned, effective-dated, and approved before use.</li>
              <li>History is never overwritten (effective-dated ownership &amp; rates).</li>
              <li>Shared services reused across all modules — zero duplicate property/citizen records.</li>
            </ul>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2 text-xs">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-600" /> End-to-End 10-Step Process Guide (§S)
            </h3>
            <ol className="space-y-1 text-slate-600 list-decimal pl-4">
              <li>Apply for a holding number → approve → get PID and demand → pay → reconcile.</li>
              <li>Apply for mutation → roll back once → approve → download certificate.</li>
              <li>Fail a payment, then retry and match it in Bank Scroll.</li>
              <li>Send a defaulter notice and record an objection and hearing.</li>
              <li>Apply for a trade licence; penalise an unlicensed shop.</li>
              <li>License a hoarding; remove an unauthorised one.</li>
              <li>Raise a grievance through the call centre and close it.</li>
              <li>Ask the Official AI assistant a question and check its source.</li>
              <li>Commissioner views command dashboard and immutable audit trail.</li>
              <li>Admin/Steward changes a master rate and adds a workflow stage.</li>
            </ol>
          </div>
        </div>

        {/* All 16 End-to-End Flows Coverage Matrix */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-600" /> All 16 End-to-End GMC-SRMS Process Flows Covered
            </h3>
            <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              Role-Gated &amp; Audit-Logged
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              ['1. Holding Number', '/properties', 'Apply online (Property owner) → Upload docs (Property owner) → Tax preview (System) → Auto checks (System) → Field visit (Revenue Inspector / Ward Officer) → Approve/reject (Ward Officer) → Issue number & QR (System) → Raise tax demand (System) → Pay tax (Property owner) → Receipt & matching (System, Finance)'],
              ['2. Mutation', '/mutation', 'Apply (New owner) → Auto-fill (System) → Docs & fee (New owner) → Scrutiny (Mutation Cell) → Verify ownership (System, Circle Officer) → Field visit (Field Verification Officer) → Objections & hearing (Assessment Officer, Legal Cell) → Approve/reject (Mutation Officer) → Update owner (System) → Revise tax demand (System) → Download certificate (New owner)'],
              ['3. Trade Licence & Penalty', '/trade-penalty', 'Apply w/ fee (Business owner) → Inspection (TL Inspector) → Approve (TL Officer) → Issue (System) → Renew on expiry (Business owner) | Unlicensed: Search shop (TL Inspector) → Show status (System) → Capture proof (TL Inspector) → Issue penalty notice (TL Inspector) → Pay penalty (Business owner) → Remind & escalate (System, Enforcement Wing)'],
              ['4. Advertisement (Hoarding)', '/trade-penalty', 'Apply (Agency/owner) → Verify site (Revenue Inspector) → Pay fee (Agency/owner) → Approve (Hoarding Cell) → Issue ID & QR (System) → Inspect (Revenue Inspector) → Renew/transfer/cancel (Agency/owner) | Unauthorised: Detect (RI, GIS Cell) → Issue notice (Hoarding Cell) → Pay or contest (Hoarding owner) → Remove hoarding (Enforcement Wing)'],
              ['5. Demand & Billing', '/payments', 'Approve rates (Data Steward / Dept Head) → Calculate demand (System) → Review & approve (Revenue Officer) → Send bills (System)'],
              ['6. Payment & Matching', '/payments', 'View dues & pay (Citizen) → Issue receipt (System) → Match bank records (System) → Fix mismatch or refund (Finance Officer)'],
              ['7. Defaulter Recovery', '/recovery', 'Flag & score (System) → Review case (Revenue Officer) → Send reminder (System) → Issue demand notice (Revenue Officer) → Pay or object (Taxpayer) → Recovery action (Enforcement Wing)'],
              ['8. Notice & Legal', '/recovery', 'Issue notice (Legal Cell) → File objection (Citizen) → Hold hearing (Hearing Officer) → Pass order (Hearing Officer) → Appeal if needed (Citizen)'],
              ['9. Grievance & Call Centre', '/grievance-whatsapp', 'Raise complaint (Citizen) → Create ticket (Call Centre Agent) → Route & time SLA (System) → Resolve (Concerned officer) → Confirm or reopen (Citizen)'],
              ['10. Document Check', '/properties', 'Upload (Applicant) → Verify (Verification Officer) → Approve/reject/re-submit (Verification Officer) → Notify (System)'],
              ['11. Door-to-Door Collection', '/recovery', 'Assign route (Revenue Officer) → Visit house (Field Collector) → Pay or take notice (Taxpayer) → Receipt & report (System) → Match collection (Finance Officer)'],
              ['12. File Tracking', '/mutation', 'Create file (Dept staff) → Forward (Current officer) → Return or roll back (Current officer) → Escalate if late (System) → Close (Approving officer)'],
              ['13. Property Survey', '/gis-survey', 'Survey area (GIS Cell) → Flag changes (System) → Verify on site (Revenue Inspector) → Revise assessment (Assessment Officer)'],
              ['14. Master Data Change', '/admin', 'Propose change (Data Steward) → Approve (Department Head) → Publish with date (System)'],
              ['15. Security Audit', '/admin', 'Audit & test (Security Auditor) → Assign fixes (System Admin) → Fix (IT Cell) → Retest & close (Security Auditor)'],
              ['16. AI Assistant', '/official-ai', 'Ask question (GMC official) → Check access (System) → Answer with source (System) → Review before use (GMC official)'],
            ].map(([title, route, chain]) => (
              <div key={title} className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{title}</span>
                  <span className="font-mono text-[10px] text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">{route}</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{chain}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
