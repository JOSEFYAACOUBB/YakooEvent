/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import { toast } from "./i18n/toast";
import { supabase } from "../../supabaseClient";
import { Card, confirmAction, must } from "./shared";

export default function FAQPage() {
  const [faq, setFaq] = useState<{ id: number; question: string; answer: string; emoji?: string; tag?: string }[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchFaq(); }, []);

  const fetchFaq = async () => {
    const { data, error } = await supabase.from('faq').select('*').order('display_order', { ascending: true });
    if (error) toast.error('Chargement impossible : ' + error.message);
    if (data && data.length > 0) setFaq(data.map((f: any) => ({ id: f.id, question: f.question, answer: f.answer, emoji: f.emoji || '❓', tag: f.tag || '' })));
    else setFaq([]);
  };

  const addItem = () => setFaq(prev => [...prev, { id: Date.now(), question: '', answer: '', emoji: '❓', tag: '' }]);

  const deleteItem = async (id: number) => {
    try {
      if (id > 1000000) { setFaq(prev => prev.filter(f => f.id !== id)); return; }
      if (!await confirmAction('Supprimer cette question du site ?')) return;
      await must(supabase.from('faq').delete().eq('id', id));
      setFaq(prev => prev.filter(f => f.id !== id));
      toast.success('Question supprimée.');
    } catch (e: any) { toast.error(e.message); }
  };

  const move = (i: number, by: number) => setFaq(prev => {
    const next = [...prev];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    return next;
  });

  const saveFaq = async () => {
    const blank = faq.findIndex(f => !f.question.trim() || !f.answer.trim());
    if (blank >= 0) { toast.error(`La question ${blank + 1} doit avoir un titre et une réponse.`); return; }
    setSaving(true);
    try {
      for (let i = 0; i < faq.length; i++) {
        const item = faq[i];
        const payload = { question: item.question, answer: item.answer, emoji: item.emoji || '❓', tag: item.tag || '', display_order: i + 1 };
        if (item.id > 1000000) await must(supabase.from('faq').insert([payload]));
        else await must(supabase.from('faq').update(payload).eq('id', item.id));
      }
      toast.success('Questions enregistrées');
      fetchFaq();
    } catch (e: any) { toast.error(e.message); } finally { setSaving(false); }
  };

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="font-bold text-base" style={{ color: "#1B2A4A" }}>Questions affichées sur le site</h3>
          <p className="text-xs mt-0.5" style={{ color: "#56637F" }}>L'ordre ici est celui du site. Pensez à enregistrer après vos changements.</p>
        </div>
        <button onClick={addItem} className="flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg text-white" style={{ background: "#F5A623", color: "#1B2A4A" }}>
          <Plus size={14} /> Ajouter une question
        </button>
      </div>
      <div className="space-y-3 max-w-3xl">
        {faq.map((item, i) => (
          <div key={item.id} className="rounded-xl p-4" style={{ background: "#F8F9FB", border: "1px solid rgba(27,42,74,0.06)" }}>
            <div className="flex items-center gap-3 mb-3">
              <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "#1B2A4A", color: "white" }}>Q{i + 1}</span>
              <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Monter" className="ms-auto w-7 h-7 flex items-center justify-center disabled:opacity-30"><ArrowUp size={16} /></button>
              <button onClick={() => move(i, 1)} disabled={i === faq.length - 1} aria-label="Descendre" className="w-7 h-7 flex items-center justify-center disabled:opacity-30"><ArrowDown size={16} /></button>
              <button aria-label="Supprimer" onClick={() => deleteItem(item.id)} className=" w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50"><Trash2 size={13} style={{ color: "#C8321F" }} /></button>
            </div>
            <input value={item.question} onChange={e => setFaq(prev => prev.map(f => f.id === item.id ? { ...f, question: e.target.value } : f))}
              className="w-full px-3 py-2 text-sm rounded-lg outline-none mb-2" placeholder="Question..."
              style={{ background: "white", border: "1px solid rgba(27,42,74,0.1)", color: "#1B2A4A" }} />
            <textarea value={item.answer} onChange={e => setFaq(prev => prev.map(f => f.id === item.id ? { ...f, answer: e.target.value } : f))}
              rows={3} className="w-full px-3 py-2 text-sm rounded-lg outline-none resize-none" placeholder="Réponse détaillée..."
              style={{ background: "white", border: "1px solid rgba(27,42,74,0.1)", color: "#1B2A4A" }} />
          </div>
        ))}
      </div>
      {faq.length === 0 && <div className="text-center py-12 text-sm" style={{ color: "#69758F" }}>Aucune question pour le moment.</div>}
      <button onClick={saveFaq} disabled={saving} className="mt-5 px-6 py-2.5 text-sm font-bold rounded-xl text-white flex items-center gap-2" style={{ background: "#F5A623", color: "#1B2A4A", opacity: saving ? 0.7 : 1 }}>
        {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />} Enregistrer
      </button>
    </Card>
  );
}
