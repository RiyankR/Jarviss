import { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, BarChart3, CalendarDays, Plus, Receipt, Trash2, WalletCards, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { sanitize } from '../lib/utils';
import type { MoneyTransaction } from '../types';

interface Props { userId: string }
type TransactionType = 'income' | 'expense';

interface FormState {
  title: string;
  amount: string;
  type: TransactionType;
  category: string;
  transaction_date: string;
}

const CATEGORIES = ['Food', 'Transport', 'Study', 'Entertainment', 'Savings', 'Other'];
const today = () => new Date().toISOString().split('T')[0];
const blankForm = (): FormState => ({ title: '', amount: '', type: 'expense', category: 'Other', transaction_date: today() });

function money(value: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(value);
}

export default function Money({ userId }: Props) {
  const [transactions, setTransactions] = useState<MoneyTransaction[]>([]);
  const [form, setForm] = useState<FormState>(blankForm);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data, error: loadError } = await supabase
        .from('money_transactions')
        .select('*')
        .eq('user_id', userId)
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false });
      if (loadError) setError('Your ledger could not be loaded. Please try again.');
      if (data) setTransactions(data);
      setLoading(false);
    }
    load();
  }, [userId]);

  const totals = useMemo(() => {
    const income = transactions.filter(item => item.type === 'income').reduce((sum, item) => sum + Number(item.amount), 0);
    const expenses = transactions.filter(item => item.type === 'expense').reduce((sum, item) => sum + Number(item.amount), 0);
    const month = today().slice(0, 7);
    const monthlyExpenses = transactions.filter(item => item.type === 'expense' && item.transaction_date.startsWith(month)).reduce((sum, item) => sum + Number(item.amount), 0);
    return { income, expenses, balance: income - expenses, monthlyExpenses };
  }, [transactions]);

  async function addTransaction() {
    const title = sanitize(form.title, 80);
    const amount = Number(form.amount);
    if (!title || !amount || amount < 0) { setError('Add a title and a positive amount first.'); return; }
    setSaving(true);
    setError('');
    const { data, error: saveError } = await supabase.from('money_transactions').insert({
      user_id: userId,
      title,
      amount,
      type: form.type,
      category: form.category,
      transaction_date: form.transaction_date || today(),
    }).select().single();
    if (saveError || !data) {
      setError('That transaction could not be saved. Please try again.');
    } else {
      setTransactions(prev => [data, ...prev].sort((a, b) => b.transaction_date.localeCompare(a.transaction_date)));
      setForm(blankForm());
      setShowForm(false);
    }
    setSaving(false);
  }

  async function deleteTransaction(id: string) {
    const { error: deleteError } = await supabase.from('money_transactions').delete().eq('id', id);
    if (deleteError) { setError('That transaction could not be removed.'); return; }
    setTransactions(prev => prev.filter(item => item.id !== id));
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="section-title mb-2"><WalletCards size={18} /> Life Lab / Money</div>
          <h1 className="text-3xl font-semibold tracking-tight text-white">Make your money visible.</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-white/45">A calm, visual ledger for everyday spending, income, and the small choices that add up.</p>
        </div>
        <button onClick={() => { setShowForm(value => !value); setError(''); }} className="btn-primary flex items-center justify-center gap-2">
          {showForm ? <X size={16} /> : <Plus size={16} />}{showForm ? 'Close' : 'Add transaction'}
        </button>
      </div>

      {error && <div className="flex items-center justify-between gap-4 rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-100"><span>{error}</span><button onClick={() => setError('')} className="btn-ghost px-3 py-2 text-xs">Dismiss</button></div>}

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr_1fr]">
        <div className="relative overflow-hidden rounded-[28px] border border-fuchsia-300/15 bg-gradient-to-br from-fuchsia-500/20 via-violet-500/10 to-transparent p-6 shadow-2xl shadow-fuchsia-950/20">
          <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-fuchsia-400/20 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-fuchsia-100/55"><BarChart3 size={14} /> Current balance</div>
            <div className={`mt-5 text-4xl font-semibold tracking-tight ${totals.balance >= 0 ? 'text-white' : 'text-rose-200'}`}>{money(totals.balance)}</div>
            <p className="mt-3 text-sm text-white/45">{transactions.length ? 'Your recorded income minus spending.' : 'Start with one transaction to see your rhythm.'}</p>
          </div>
        </div>
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-emerald-200/60"><ArrowDownLeft size={14} /> Income</div>
          <div className="mt-6 text-2xl font-semibold text-emerald-200">{money(totals.income)}</div>
          <div className="mt-2 text-xs text-white/35">All recorded income</div>
        </div>
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-amber-200/60"><ArrowUpRight size={14} /> Spending</div>
          <div className="mt-6 text-2xl font-semibold text-amber-200">{money(totals.expenses)}</div>
          <div className="mt-2 text-xs text-white/35">{money(totals.monthlyExpenses)} this month</div>
        </div>
      </div>

      {showForm && (
        <div className="glass-card animate-slide-up p-6">
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-fuchsia-100"><Receipt size={16} /> New ledger entry</div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-2"><label className="label mb-2 block">What was it?</label><input className="input-jarvis" value={form.title} onChange={event => setForm(prev => ({ ...prev, title: event.target.value }))} placeholder="Coffee, tutoring, allowance..." maxLength={80} autoFocus /></div>
            <div><label className="label mb-2 block">Amount</label><input className="input-jarvis" type="number" min="0.01" step="0.01" value={form.amount} onChange={event => setForm(prev => ({ ...prev, amount: event.target.value }))} placeholder="0.00" /></div>
            <div><label className="label mb-2 block">Type</label><select className="input-jarvis" value={form.type} onChange={event => setForm(prev => ({ ...prev, type: event.target.value as TransactionType }))}><option value="expense">Expense</option><option value="income">Income</option></select></div>
            <div><label className="label mb-2 block">Category</label><select className="input-jarvis" value={form.category} onChange={event => setForm(prev => ({ ...prev, category: event.target.value }))}>{CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></div>
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-4">
            <div><label className="label mb-2 block">Date</label><input className="input-jarvis" type="date" value={form.transaction_date} onChange={event => setForm(prev => ({ ...prev, transaction_date: event.target.value }))} /></div>
            <button onClick={addTransaction} disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save entry'}</button>
          </div>
        </div>
      )}

      <div className="glass-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-5"><div><div className="section-title mb-1"><CalendarDays size={14} /> Recent activity</div><p className="text-xs text-white/35">Your latest money moves</p></div><span className="tag">{transactions.length} entries</span></div>
        {loading ? <div className="p-10 text-center text-sm text-white/40">Loading your ledger...</div> : transactions.length === 0 ? <div className="p-12 text-center"><WalletCards size={36} className="mx-auto mb-3 text-fuchsia-300/35" /><p className="text-sm text-white/55">Your ledger is ready.</p><p className="mt-1 text-xs text-white/30">Add your first entry to start seeing the pattern.</p></div> : <div className="divide-y divide-white/[0.05]">{transactions.map(item => <div key={item.id} className="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-white/[0.025]"><div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${item.type === 'income' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-amber-400/10 text-amber-300'}`}>{item.type === 'income' ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}</div><div className="min-w-0 flex-1"><div className="truncate text-sm font-medium text-white/85">{item.title}</div><div className="mt-1 text-xs text-white/35">{item.category} · {new Date(`${item.transaction_date}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div></div><div className={`text-sm font-semibold ${item.type === 'income' ? 'text-emerald-300' : 'text-amber-200'}`}>{item.type === 'income' ? '+' : '-'}{money(Number(item.amount))}</div><button aria-label={`Delete ${item.title}`} onClick={() => deleteTransaction(item.id)} className="rounded-lg p-2 text-white/20 transition-colors hover:bg-rose-400/10 hover:text-rose-300"><Trash2 size={15} /></button></div>)}</div>}
      </div>
    </div>
  );
}
