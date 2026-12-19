import { useEffect, useState } from 'react';
import { Check, ListChecks, Plus, Trash2, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { sanitize } from '../lib/utils';

interface Plan {
  id: string;
  user_id: string;
  title: string;
  start_date: string;
  end_date: string;
  color: string;
}

interface PlanItem {
  id: string;
  plan_id: string;
  label: string;
  is_done: boolean;
}

interface Props {
  userId: string;
  planDays: Set<string>;
  namingRange: { start: string; end: string } | null;
  onNamingRangeChange: (range: { start: string; end: string } | null) => void;
  onPlansChange: (plans: { start_date: string; end_date: string; color: string }[]) => void;
}

const PLAN_COLORS = ['#00d4ff', '#a78bfa', '#ec4899', '#22c55e', '#f59e0b'];

export default function StudyPlans({ userId, planDays, namingRange, onNamingRangeChange, onPlansChange }: Props) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [items, setItems] = useState<PlanItem[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [planTitle, setPlanTitle] = useState('');
  const [planColor, setPlanColor] = useState(PLAN_COLORS[0]);
  const [newItemLabel, setNewItemLabel] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const [plansResult, itemsResult] = await Promise.all([
        supabase.from('study_plans').select('*').eq('user_id', userId).order('start_date'),
        supabase.from('study_plan_items').select('*').eq('user_id', userId).order('created_at'),
      ]);
      if (cancelled) return;
      if (plansResult.error || itemsResult.error) {
        setError('Your study plans could not be loaded. Please try again.');
      } else if (plansResult.data && itemsResult.data) {
        setPlans(plansResult.data);
        setItems(itemsResult.data);
        onPlansChange(plansResult.data.map(({ start_date, end_date, color }) => ({ start_date, end_date, color })));
      }
      setLoaded(true);
    }
    load();
    return () => { cancelled = true; };
  }, [userId, onPlansChange]);

  const selectedPlan = plans.find(plan => plan.id === selectedPlanId) || null;
  const selectedItems = items.filter(item => item.plan_id === selectedPlanId);
  void selectedItems;


  async function createPlan() {
    if (!namingRange) return;
    const title = sanitize(planTitle, 60);
    if (!title) { setError('Give your study plan a name first.'); return; }
    setError('');
    setSaving(true);
    const { data, error: saveError } = await supabase.from('study_plans').insert({
      user_id: userId,
      title,
      start_date: namingRange.start,
      end_date: namingRange.end,
      color: planColor,
    }).select().single();
    if (saveError || !data) { setError('Your study plan could not be saved. Please try again.'); setSaving(false); return; }
    setPlans(prev => [...prev, data].sort((a, b) => a.start_date.localeCompare(b.start_date)));
    onPlansChange([...plans, data].map(({ start_date, end_date, color }) => ({ start_date, end_date, color })).sort((a, b) => a.start_date.localeCompare(b.start_date)));
    setSelectedPlanId(data.id);
    setPlanTitle('');
    setPlanColor(PLAN_COLORS[0]);
    onNamingRangeChange(null);
    setSaving(false);
  }

  async function deletePlan(planId: string) {
    setError('');
    const { error: deleteError } = await supabase.from('study_plans').delete().eq('id', planId);
    if (deleteError) { setError('That plan could not be deleted. Please try again.'); return; }
    setPlans(prev => prev.filter(plan => plan.id !== planId));
    setItems(prev => prev.filter(item => item.plan_id !== planId));
    onPlansChange(plans.filter(plan => plan.id !== planId).map(({ start_date, end_date, color }) => ({ start_date, end_date, color })));
    if (selectedPlanId === planId) setSelectedPlanId(null);
  }

  async function addItem() {
    const label = sanitize(newItemLabel, 100);
    if (!label || !selectedPlan) { setError('Type a checklist item first.'); return; }
    setError('');
    const { data, error: saveError } = await supabase.from('study_plan_items').insert({
      user_id: userId,
      plan_id: selectedPlan.id,
      label,
    }).select().single();
    if (saveError || !data) { setError('That checklist item could not be saved. Please try again.'); return; }
    setItems(prev => [...prev, data]);
    setNewItemLabel('');
  }

  async function toggleItem(item: PlanItem) {
    const next = !item.is_done;
    setItems(prev => prev.map(entry => entry.id === item.id ? { ...entry, is_done: next } : entry));
    const { error: updateError } = await supabase.from('study_plan_items').update({ is_done: next }).eq('id', item.id);
    if (updateError) {
      setItems(prev => prev.map(entry => entry.id === item.id ? { ...entry, is_done: item.is_done } : entry));
      setError('That item could not be updated. Please try again.');
    }
  }

  async function deleteItem(itemId: string) {
    setError('');
    const { error: deleteError } = await supabase.from('study_plan_items').delete().eq('id', itemId);
    if (deleteError) { setError('That item could not be removed. Please try again.'); return; }
    setItems(prev => prev.filter(item => item.id !== itemId));
  }

  function dayCount(plan: Plan): number {
    const start = new Date(plan.start_date + 'T00:00:00');
    const end = new Date(plan.end_date + 'T00:00:00');
    return Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  }

  function rangeLabel(range: { start: string; end: string }): string {
    const fmt = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return range.start === range.end ? fmt(range.start) : `${fmt(range.start)} – ${fmt(range.end)}`;
  }

  if (!loaded) {
    return <div className="glass p-5 text-sm text-white/40">Loading your study plans...</div>;
  }

  return (
    <div className="glass p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="label flex items-center gap-2">
          <ListChecks size={14} className="text-[#00d4ff]" />
          Study Plans
        </h3>
        <span className="text-[10px] text-[#4a6080]">{plans.length} plan{plans.length === 1 ? '' : 's'}</span>
      </div>

      {namingRange && (
        <div className="mb-4 rounded-xl border border-[#00d4ff]/30 bg-[#00d4ff]/5 p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#00d4ff]">Name this range</div>
              <div className="text-xs text-[#4a6080] mt-1">{rangeLabel(namingRange)}</div>
            </div>
            <button onClick={() => onNamingRangeChange(null)} aria-label="Cancel naming" className="text-[#4a6080] hover:text-white"><X size={16} /></button>
          </div>
          <input
            className="input-jarvis"
            value={planTitle}
            onChange={event => setPlanTitle(event.target.value)}
            placeholder="e.g. Physics finals prep"
            maxLength={60}
            autoFocus
          />
          <div className="flex gap-2 mt-3">
            {PLAN_COLORS.map(color => (
              <button
                key={color}
                onClick={() => setPlanColor(color)}
                aria-label={`Pick color ${color}`}
                className="h-6 w-6 rounded-full border-2 transition-transform hover:scale-110"
                style={{ background: color, borderColor: planColor === color ? '#fff' : 'transparent', boxShadow: planColor === color ? `0 0 10px ${color}` : 'none' }}
              />
            ))}
          </div>
          <button onClick={createPlan} disabled={saving} className="btn-primary w-full mt-4 text-sm">
            {saving ? 'Saving...' : 'Create study plan'}
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-3 mb-3 rounded-xl border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-xs text-rose-100">
          <span>{error}</span>
          <button onClick={() => setError('')} className="shrink-0 text-rose-200 hover:text-white">Dismiss</button>
        </div>
      )}

      {plans.length === 0 && !namingRange && (
        <div className="rounded-xl border border-dashed border-white/10 p-5 text-center">
          <p className="text-xs leading-5 text-[#4a6080]">Drag across calendar days to mark a study range, then checklist what you finish each day.</p>
        </div>
      )}

      <div className="space-y-2">
        {plans.map(plan => {
          const planItems = items.filter(item => item.plan_id === plan.id);
          const done = planItems.filter(item => item.is_done).length;
          const progress = planItems.length ? Math.round((done / planItems.length) * 100) : 0;
          const isSelected = plan.id === selectedPlanId;
          return (
            <div key={plan.id} className="overflow-hidden rounded-xl border transition-all" style={{ borderColor: isSelected ? `${plan.color}55` : 'rgba(255,255,255,.06)', background: `${plan.color}0d` }}>
              <button onClick={() => setSelectedPlanId(isSelected ? null : plan.id)} className="w-full px-4 py-3 text-left">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#c8e0f0]">{plan.title}</div>
                    <div className="text-[11px] text-[#4a6080] mt-0.5">{rangeLabel(plan)} · {dayCount(plan)} day{dayCount(plan) === 1 ? '' : 's'}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-xs font-bold" style={{ color: plan.color }}>{done}/{planItems.length}</div>
                    <div className="mt-1 h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full transition-all" style={{ width: `${progress}%`, background: plan.color }} />
                    </div>
                  </div>
                </div>
              </button>

              {isSelected && (
                <div className="border-t border-white/[0.06] px-4 py-3">
                  <div className="flex gap-2">
                    <input
                      className="input-jarvis flex-1 py-2 text-xs"
                      value={newItemLabel}
                      onChange={event => setNewItemLabel(event.target.value)}
                      onKeyDown={event => { if (event.key === 'Enter') addItem(); }}
                      placeholder="Add checklist item..."
                      maxLength={100}
                    />
                    <button onClick={addItem} aria-label="Add item" className="btn-ghost shrink-0 px-3 py-2"><Plus size={14} /></button>
                  </div>
                  <div className="mt-3 space-y-1.5">
                    {planItems.length === 0 && <p className="text-[11px] text-[#4a6080]">No checklist items yet. Add what you want to finish in this range.</p>}
                    {planItems.map(item => (
                      <div key={item.id} className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-white/[0.04]">
                        <button
                          onClick={() => toggleItem(item)}
                          aria-label={item.is_done ? `Mark ${item.label} as not done` : `Mark ${item.label} as done`}
                          className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border-2 transition-all"
                          style={{ borderColor: plan.color, background: item.is_done ? plan.color : 'transparent', width: 18, height: 18 }}
                        >
                          {item.is_done && <Check size={11} className="text-[#0a0f1a]" strokeWidth={3.5} />}
                        </button>
                        <span className={`min-w-0 flex-1 truncate text-xs ${item.is_done ? 'text-[#4a6080] line-through' : 'text-[#c8e0f0]'}`}>{item.label}</span>
                        <button onClick={() => deleteItem(item.id)} aria-label={`Delete ${item.label}`} className="shrink-0 text-[#4a6080] opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button onClick={() => deletePlan(plan.id)} className="mt-3 text-[11px] text-[#4a6080] transition-colors hover:text-red-400">Delete plan</button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {plans.length > 0 && <p className="mt-3 text-[10px] leading-4 text-[#4a6080]">{planDays.size} calendar days highlighted from your plans.</p>}
    </div>
  );
}
