/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { toast } from "./i18n/toast";
import { supabase } from "../../supabaseClient";
import { Card } from "./shared";

/** Un réglage du site, enregistré dans site_content. */
export function SiteSetting({ name, title, help, options, unit }: {
  name: string; title: string; help: string; options?: [string, string][]; unit?: string;
}) {
  const [value, setValue] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => {
    supabase.from("site_content").select("content_value").eq("key_name", name).then(({ data, error }) => {
      if (error) { toast.error("Réglage non chargé : " + error.message); return; }
      const now = data?.[0]?.content_value ?? "";
      setValue(now); setSaved(now);
    });
  }, [name]);
  const save = async () => {
    const { error } = await supabase.from("site_content").upsert([{ key_name: name, content_value: value.trim(), description: title }], { onConflict: "key_name" });
    if (error) { toast.error("Réglage non enregistré : " + error.message); return; }
    setSaved(value); toast.success("Réglage enregistré");
  };
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-end gap-3">
        <label className="a-field">{title}
          {options
            ? <select value={value} disabled={saved === null} onChange={e => setValue(e.target.value)}>{options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select>
            : <input type="number" min={0} max={100000} placeholder="Aucune limite" value={value} disabled={saved === null} onChange={e => setValue(e.target.value.replace(/\D/g, ""))} />}
        </label>
        {unit && <span className="pb-2">{unit}</span>}
        <button className="a-btn a-btn-amber" disabled={saved === null || value === saved} onClick={save}>Enregistrer</button>
      </div>
      <p className="muted mt-3">{help}</p>
    </Card>
  );
}
