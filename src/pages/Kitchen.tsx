import { useEffect, useMemo, useState } from 'react';
import { ChefHat, Clock3, ExternalLink, Flame, Leaf, Plus, Search, Sparkles, Trash2, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { sanitize } from '../lib/utils';
import type { PantryItem } from '../types';

interface Props { userId: string }
interface RecipeIdea { id: string; name: string; description: string; time: string; tags: string[]; ingredients: string[]; steps: string[]; accent: string }

const RECIPE_IDEAS: RecipeIdea[] = [
  { id: 'midnight-ramen', name: 'Midnight Ramen Upgrade', description: 'Turn a basic noodle packet into a silky, spicy bowl with whatever is waiting in the fridge.', time: '12 min', tags: ['comfort', 'fast'], ingredients: ['noodles', 'egg', 'soy sauce', 'spring onion'], steps: ['Cook the noodles halfway and save a little cooking water.', 'Stir soy sauce, chili, and a spoon of peanut butter into the broth.', 'Drop in the egg, finish with spring onion, and serve hot.'], accent: '#e879f9' },
  { id: 'chickpea-crunch', name: 'Crispy Chickpea Smash', description: 'A crunchy, protein-rich toast or wrap filling with a bright lemon finish.', time: '15 min', tags: ['budget', 'protein'], ingredients: ['chickpeas', 'bread', 'lemon', 'yogurt'], steps: ['Mash chickpeas with yogurt, lemon, salt, and pepper.', 'Toast the bread or warm a wrap until crisp.', 'Top with herbs, chili flakes, and a drizzle of oil.'], accent: '#f59e0b' },
  { id: 'rainbow-fried-rice', name: 'Rainbow Fried Rice', description: 'A colorful, zero-waste skillet for leftover rice and vegetables.', time: '18 min', tags: ['leftovers', 'one-pan'], ingredients: ['rice', 'egg', 'carrot', 'peas'], steps: ['Chop the vegetables into small pieces and fry until bright.', 'Push them aside, scramble the egg, then fold in the rice.', 'Season with soy sauce and finish with sesame or spring onion.'], accent: '#22c55e' },
  { id: 'apple-oat-jar', name: 'Apple Cinnamon Oat Jar', description: 'A no-cook breakfast that tastes like dessert but keeps your morning steady.', time: '5 min', tags: ['breakfast', 'no-cook'], ingredients: ['oats', 'apple', 'milk', 'cinnamon'], steps: ['Mix oats, milk, cinnamon, and a little honey in a jar.', 'Fold through diced apple and chill overnight or for 20 minutes.', 'Add yogurt, nuts, or seeds before eating.'], accent: '#60a5fa' },
  { id: 'pesto-bean-pasta', name: 'Green Pantry Pasta', description: 'A silky pasta made from greens, beans, and a quick blender sauce.', time: '20 min', tags: ['creative', 'vegetarian'], ingredients: ['pasta', 'beans', 'spinach', 'garlic'], steps: ['Blend spinach, garlic, oil, and a splash of pasta water.', 'Toss hot pasta with the green sauce and beans.', 'Finish with lemon, cheese, or toasted breadcrumbs.'], accent: '#34d399' },
  { id: 'banana-storm', name: 'Banana Storm Pancakes', description: 'Soft three-ingredient pancakes for using up ripe bananas.', time: '14 min', tags: ['sweet', 'easy'], ingredients: ['banana', 'egg', 'oats'], steps: ['Mash the banana and whisk in egg and oats.', 'Cook small pancakes in a lightly oiled pan until golden.', 'Stack with yogurt, fruit, or a little honey.'], accent: '#facc15' },
];

const CATEGORIES = ['Fridge', 'Cupboard', 'Freezer', 'Spices', 'Other'];
const youtubeUrl = (name: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} recipe`)}`;

export default function Kitchen({ userId }: Props) {
  const [pantry, setPantry] = useState<PantryItem[]>([]);
  const [ingredient, setIngredient] = useState('');
  const [quantity, setQuantity] = useState('');
  const [category, setCategory] = useState('Other');
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeIdea | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      const { data, error: loadError } = await supabase.from('pantry_items').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (loadError) setError('Your pantry could not be loaded.');
      if (data) setPantry(data);
      setLoading(false);
    }
    load();
  }, [userId]);

  const rankedRecipes = useMemo(() => RECIPE_IDEAS.map(recipe => {
    const matches = recipe.ingredients.filter(recipeIngredient => pantry.some(item => {
      const pantryName = item.name.toLowerCase();
      const ingredientName = recipeIngredient.toLowerCase();
      return pantryName.includes(ingredientName) || ingredientName.includes(pantryName);
    })).length;
    return { recipe, matches };
  }).sort((a, b) => b.matches - a.matches), [pantry]);

  async function addIngredient() {
    const name = sanitize(ingredient, 50);
    if (!name) { setError('Add an ingredient name first.'); return; }
    setSaving(true);
    setError('');
    const { data, error: saveError } = await supabase.from('pantry_items').insert({ user_id: userId, name, quantity: sanitize(quantity, 30), category }).select().single();
    if (saveError || !data) setError('That ingredient could not be added.');
    else { setPantry(prev => [data, ...prev]); setIngredient(''); setQuantity(''); }
    setSaving(false);
  }

  async function removeIngredient(id: string) {
    const { error: deleteError } = await supabase.from('pantry_items').delete().eq('id', id);
    if (deleteError) { setError('That ingredient could not be removed.'); return; }
    setPantry(prev => prev.filter(item => item.id !== id));
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="relative overflow-hidden rounded-[30px] border border-emerald-300/15 bg-gradient-to-br from-emerald-500/15 via-fuchsia-500/10 to-transparent p-7 md:p-9">
        <div className="absolute -right-12 -top-24 h-72 w-72 rounded-full bg-fuchsia-400/15 blur-3xl" />
        <div className="relative grid gap-8 lg:grid-cols-[1.25fr_.75fr] lg:items-end">
          <div><div className="section-title mb-3"><ChefHat size={18} /> Life Lab / Kitchen</div><h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-white md:text-4xl">Cook something clever with what you already have.</h1><p className="mt-3 max-w-xl text-sm leading-6 text-white/50">Build your home pantry, get creative recipe ideas, and jump to visual cooking inspiration when you need it.</p></div>
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4 backdrop-blur-xl"><div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-emerald-200/60"><Leaf size={14} /> Pantry pulse</div><div className="mt-4 flex items-end gap-3"><span className="text-4xl font-semibold text-white">{pantry.length}</span><span className="pb-1 text-sm text-white/40">ingredients ready</span></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-fuchsia-400" style={{ width: `${Math.min(100, pantry.length * 10)}%` }} /></div></div>
        </div>
      </div>

      {error && <div className="flex items-center justify-between gap-4 rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-100"><span>{error}</span><button onClick={() => setError('')} className="btn-ghost px-3 py-2 text-xs">Dismiss</button></div>}

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="glass-card p-5">
          <div className="mb-5 flex items-center justify-between"><div><div className="section-title mb-1"><Search size={14} /> Home pantry</div><p className="text-xs text-white/35">Add what you have</p></div><span className="tag">{pantry.length}</span></div>
          <div className="space-y-3"><input className="input-jarvis" value={ingredient} onChange={event => setIngredient(event.target.value)} onKeyDown={event => event.key === 'Enter' && addIngredient()} placeholder="e.g. tomatoes" maxLength={50} /><div className="grid grid-cols-2 gap-2"><input className="input-jarvis" value={quantity} onChange={event => setQuantity(event.target.value)} placeholder="Quantity" maxLength={30} /><select className="input-jarvis" value={category} onChange={event => setCategory(event.target.value)}>{CATEGORIES.map(item => <option key={item}>{item}</option>)}</select></div><button onClick={addIngredient} disabled={saving} className="btn-primary flex w-full items-center justify-center gap-2 py-3"><Plus size={15} />{saving ? 'Adding...' : 'Add ingredient'}</button></div>
          <div className="mt-6 space-y-2">{loading ? <p className="text-xs text-white/35">Checking the pantry...</p> : pantry.length === 0 ? <div className="rounded-2xl border border-dashed border-white/10 p-4 text-center text-xs leading-5 text-white/35">Your first ingredient unlocks better matches.</div> : pantry.map(item => <div key={item.id} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5"><div className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(52,211,153,.6)]" /><div className="min-w-0 flex-1"><div className="truncate text-xs font-medium text-white/75">{item.name}</div><div className="text-[10px] text-white/30">{item.quantity || item.category}</div></div><button aria-label={`Remove ${item.name}`} onClick={() => removeIngredient(item.id)} className="text-white/20 hover:text-rose-300"><Trash2 size={13} /></button></div>)}</div>
        </aside>

        <section className="space-y-4"><div className="flex items-end justify-between"><div><div className="section-title mb-1"><Sparkles size={14} /> Recipe generator</div><p className="text-xs text-white/35">Best matches appear first, but every idea is playable.</p></div><div className="hidden items-center gap-2 text-xs text-white/30 sm:flex"><Flame size={14} className="text-orange-300" /> creative mode on</div></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{rankedRecipes.map(({ recipe, matches }, index) => <button key={recipe.id} onClick={() => setSelectedRecipe(recipe)} className="group relative overflow-hidden rounded-3xl border border-white/[0.08] bg-white/[0.035] p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:border-fuchsia-300/30 hover:bg-white/[0.06]"><div className="absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl" style={{ background: recipe.accent, opacity: 0.2 }} /><div className="relative"><div className="mb-5 flex items-start justify-between"><span className="rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-[0.16em]" style={{ borderColor: `${recipe.accent}55`, color: recipe.accent }}>{matches ? `${matches}/${recipe.ingredients.length} matched` : 'idea spark'}</span><Clock3 size={15} className="text-white/25" /></div><h3 className="text-lg font-semibold text-white/90">{recipe.name}</h3><p className="mt-2 min-h-[48px] text-xs leading-5 text-white/40">{recipe.description}</p><div className="mt-5 flex items-center justify-between"><span className="text-xs text-white/35">{recipe.time}</span><span className="text-xs font-medium text-fuchsia-200/70 transition-colors group-hover:text-fuchsia-100">Open idea <span className="ml-1">→</span></span></div></div>{index === 0 && <div className="absolute bottom-0 left-0 h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${recipe.accent}, transparent)` }} />}</button>)}</div></section>
      </div>

      {selectedRecipe && <div className="fixed inset-0 z-50 flex items-center justify-center p-4"><button aria-label="Close recipe" onClick={() => setSelectedRecipe(null)} className="absolute inset-0 bg-black/80 backdrop-blur-xl" /><div className="relative z-10 max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-fuchsia-300/20 bg-[#120b1c] p-6 shadow-2xl shadow-fuchsia-950/40"><div className="flex items-start justify-between gap-4"><div><div className="section-title mb-2"><ChefHat size={15} /> Kitchen idea</div><h2 className="text-2xl font-semibold text-white">{selectedRecipe.name}</h2></div><button onClick={() => setSelectedRecipe(null)} className="rounded-xl p-2 text-white/40 hover:bg-white/10 hover:text-white"><X size={18} /></button></div><p className="mt-4 text-sm leading-6 text-white/55">{selectedRecipe.description}</p><div className="mt-6 flex flex-wrap gap-2">{selectedRecipe.tags.map(tag => <span className="tag" key={tag}>{tag}</span>)}</div><div className="mt-7"><div className="section-title mb-3">Ingredients</div><div className="flex flex-wrap gap-2">{selectedRecipe.ingredients.map(item => <span key={item} className={`rounded-xl border px-3 py-2 text-xs ${pantry.some(pantryItem => pantryItem.name.toLowerCase().includes(item) || item.includes(pantryItem.name.toLowerCase())) ? 'border-emerald-300/25 bg-emerald-300/10 text-emerald-100' : 'border-white/10 bg-white/[0.03] text-white/50'}`}>{item}</span>)}</div></div><div className="mt-7"><div className="section-title mb-3">How to make it</div><ol className="space-y-3">{selectedRecipe.steps.map((step, index) => <li key={step} className="flex gap-3 text-sm leading-6 text-white/65"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-fuchsia-400/15 text-xs text-fuchsia-200">{index + 1}</span>{step}</li>)}</ol></div><a href={youtubeUrl(selectedRecipe.name)} target="_blank" rel="noreferrer" className="btn-primary mt-8 flex items-center justify-center gap-2"><ExternalLink size={15} /> Find video ideas on YouTube</a></div></div>}
    </div>
  );
}
