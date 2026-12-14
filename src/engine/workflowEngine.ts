import { RoleId, WorkflowDefinition, WorkflowStage, WorkflowTransition } from '../types/srms';

export function evaluateCondition(when: string | undefined, context: Record<string, unknown>): boolean {
  if (!when) return true;
  const trimmed = when.trim();
  if (trimmed === 'case.disputed' || trimmed === 'case.disputed == true') {
    return Boolean(context.disputed);
  }
  if (trimmed === '!case.disputed' || trimmed === 'case.disputed == false') {
    return !Boolean(context.disputed);
  }
  if (trimmed === 'case.fraudFlag') {
    return Boolean(context.fraudFlag);
  }
  return true;
}

export function getStageMeta(def: WorkflowDefinition, stageId: string): WorkflowStage | undefined {
  return def.stages.find((s) => s.id === stageId);
}

export function getAvailableTransitions(
  def: WorkflowDefinition,
  currentStageId: string,
  context: Record<string, unknown> = {}
): { transition: WorkflowTransition; targetStage: WorkflowStage }[] {
  const matches = def.transitions.filter(
    (t) => t.from === currentStageId && evaluateCondition(t.when, context)
  );
  return matches
    .map((transition) => {
      const targetStage = getStageMeta(def, transition.to);
      return targetStage ? { transition, targetStage } : null;
    })
    .filter((item): item is { transition: WorkflowTransition; targetStage: WorkflowStage } => Boolean(item));
}

export function canRoleActOnStage(stage: WorkflowStage | undefined, roleId: RoleId): boolean {
  if (!stage) return false;
  if (roleId === 'commissioner' || roleId === 'system_admin') return true;
  if (!stage.role || stage.role === 'applicant') return roleId === 'citizen' || roleId === 'business_advertiser';
  return stage.role === roleId;
}

export function computeSlaStatus(slaDeadlineIso: string, isClosed: boolean) {
  if (isClosed) {
    return { label: 'Completed', tone: 'emerald' as const, hoursRemaining: 0 };
  }
  const diffMs = new Date(slaDeadlineIso).getTime() - Date.now();
  const hoursRemaining = Math.round(diffMs / (1000 * 60 * 60));
  if (hoursRemaining < 0) {
    return { label: `Overdue (${Math.abs(hoursRemaining)}h)`, tone: 'rose' as const, hoursRemaining };
  }
  if (hoursRemaining <= 24) {
    return { label: `Due in ${hoursRemaining}h`, tone: 'amber' as const, hoursRemaining };
  }
  const days = Math.floor(hoursRemaining / 24);
  return {
    label: days >= 1 ? `${days}d ${hoursRemaining % 24}h left` : `${hoursRemaining}h left`,
    tone: 'sky' as const,
    hoursRemaining,
  };
}

export function getNextSlaDeadline(stage: WorkflowStage | undefined): string {
  const hours = stage?.slaHours ?? 72;
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}
