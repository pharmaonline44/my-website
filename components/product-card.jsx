'use client';

import { CheckCircle2, XCircle, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

export function AvailabilityPill({ available }) {
  return available ? (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
      <CheckCircle2 className="w-3 h-3" /> Available
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
      <XCircle className="w-3 h-3" /> Currently Unavailable
    </span>
  );
}

export function ProductCard({ p, inCart, onAdd, onRemove }) {
  return (
    <Card className="card-shadow transition-all duration-200 border-slate-200/70 hover:border-teal-300 group fade-in-up">
      <div className="p-4 flex flex-col h-full">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="font-semibold text-slate-900 leading-snug group-hover:text-teal-700 transition-colors">{p.name}</div>
          <AvailabilityPill available={p.available} />
        </div>
        <div className="text-xs text-slate-500 mb-3">
          <span className="font-medium text-slate-700">{p.company}</span>
          <span className="mx-1.5">·</span>{p.dosage_form}<span className="mx-1.5">·</span>{p.pack}
        </div>
        <div className="text-[13px] text-slate-600 mb-3 flex-1">
          <span className="text-slate-400">Salt: </span><span className="text-slate-700">{p.salt}</span>
        </div>
        <div className="flex flex-wrap gap-1.5 mb-3">
          <Badge variant="secondary" className="text-[10px] font-normal bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-50">Supplied by: {p.firm}</Badge>
        </div>
        {p.available ? (
          inCart ? (
            <Button onClick={onRemove} variant="outline" size="sm" className="w-full border-teal-300 text-teal-700 hover:bg-teal-50">
              <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Remove from Enquiry
            </Button>
          ) : (
            <Button onClick={onAdd} size="sm" className="w-full bg-teal-600 hover:bg-teal-700">
              <Plus className="w-3.5 h-3.5 mr-1.5" /> Add to Enquiry
            </Button>
          )
        ) : (
          <Button disabled size="sm" variant="outline" className="w-full opacity-60">Currently Unavailable</Button>
        )}
      </div>
    </Card>
  );
}
