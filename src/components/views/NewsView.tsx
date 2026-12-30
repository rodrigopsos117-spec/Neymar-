import React, { useState } from 'react';
import { CareerState, NewsItem } from '../../engine/types';
import { formatDatePt } from '../../engine/economy';

export const NewsView: React.FC<{ state: CareerState }> = ({ state }) => {
  const [filter, setFilter] = useState<'Todas' | NewsItem['category']>('Todas');

  const items = state.news.filter((n) => filter === 'Todas' || n.category === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#111821] border border-white/10">
          {(['Todas', 'Jogador', 'Clube', 'Mercado', 'Liga', 'Crise'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
                filter === cat ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="text-xs text-slate-400 font-mono tabular-nums">{items.length} notícias</div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#111821] p-8 text-sm text-slate-400 text-center">
          Sem notícias registadas nesta categoria até ao momento.
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 bg-[#111821] divide-y divide-white/8">
          {items.map((n) => (
            <article key={n.id} className="p-5 hover:bg-white/[0.02] transition-colors">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1.5">
                <span className={n.category === 'Crise' ? 'text-rose-400 font-medium' : n.category === 'Mercado' ? 'text-amber-400 font-medium' : 'text-emerald-400 font-medium'}>
                  {n.category}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{formatDatePt(n.date)}</span>
              </div>
              <h3 className="font-semibold text-lg text-slate-50 leading-snug">{n.headline}</h3>
              {n.body && <p className="text-sm text-slate-300 mt-1.5 leading-relaxed max-w-[78ch]">{n.body}</p>}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
