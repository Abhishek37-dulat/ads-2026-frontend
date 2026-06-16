"use client";

import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Topbar } from "@/components/Topbar";
import { Icon } from "@/components/Icon";
import { api } from "@/lib/api";
import { useCreatives } from "@/lib/hooks";
import { useSessionUser } from "@/lib/auth";
import type { CreativeView } from "@/lib/types";

export default function CreativePage() {
  const user = useSessionUser();
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement | null>(null);
  const { data: creatives } = useCreatives();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cards, setCards] = useState<string[]>([]);

  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    form.append("name", file.name);
    try {
      await api.upload("/v1/creatives", form);
      await qc.invalidateQueries({ queryKey: ["creatives"] });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function createCarousel() {
    setBusy(true);
    try {
      await api.post("/v1/creatives/carousel", { name: "Carousel", cardIds: cards });
      setCards([]);
      await qc.invalidateQueries({ queryKey: ["creatives"] });
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this creative?")) return;
    await api.del(`/v1/creatives/${id}`);
    await qc.invalidateQueries({ queryKey: ["creatives"] });
  }

  const list = creatives ?? [];
  return <div className="content">
    <Topbar title="Creative Library" sub={user?.workspaceName} actions={<><input ref={input} type="file" accept="image/*,video/*" hidden onChange={(event) => upload(event.target.files?.[0])} /><button className="btn btn-accent" disabled={busy} onClick={() => input.current?.click()}><Icon name="upload" size={16} /> Upload image or video</button></>} />
    <div className="page page-wide">
      <div className="page-head"><div><div className="page-title">Real campaign creatives</div><div className="page-desc">Files are stored privately for this workspace and uploaded to Meta only when a campaign is published.</div></div></div>
      {error && <div className="card card-pad" style={{ color: "var(--danger)", marginBottom: 16 }}>{error}</div>}
      {cards.length >= 2 && <div className="card card-pad" style={{ marginBottom: 16, display: "flex", alignItems: "center", gap: 12 }}><div style={{ flex: 1 }}><b>{cards.length} images selected</b><div className="muted" style={{ fontSize: 12 }}>Create a reusable carousel from these cards.</div></div><button className="btn btn-accent" disabled={busy || cards.length > 10} onClick={createCarousel}>Create carousel</button><button className="btn btn-ghost" onClick={() => setCards([])}>Clear</button></div>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 14 }}>
        {list.map((creative: CreativeView) => {
          const selected = cards.includes(creative.id);
          return <div key={creative.id} className="card" style={{ overflow: "hidden", borderColor: selected ? "var(--accent)" : "var(--line)" }}>
            <div style={{ aspectRatio: "16/10", background: creative.kind === "VIDEO" ? "linear-gradient(135deg,#111827,#4F46E5)" : creative.kind === "CAROUSEL" ? "linear-gradient(135deg,#7C2D12,#F59E0B)" : "linear-gradient(135deg,#0F766E,#5EEAD4)", display: "grid", placeItems: "center", color: "#fff" }}><Icon name={creative.kind === "VIDEO" ? "play" : creative.kind === "CAROUSEL" ? "layers" : "image"} size={32} /></div>
            <div style={{ padding: 12 }}><div style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{creative.name}</div><div className="muted mono" style={{ fontSize: 10.5, marginTop: 3 }}>{creative.kind} · {creative.sizeBytes ? `${Math.round(creative.sizeBytes / 1024)} KB` : "definition"}</div><div style={{ display: "flex", gap: 6, marginTop: 10 }}>{creative.kind === "IMAGE" && <button className="btn btn-sm btn-soft" onClick={() => setCards((current) => selected ? current.filter((id) => id !== creative.id) : [...current, creative.id])}>{selected ? "Remove card" : "Add to carousel"}</button>}<button className="btn btn-sm btn-ghost" onClick={() => remove(creative.id)}>Delete</button></div></div>
          </div>;
        })}
      </div>
      {list.length === 0 && <div className="card card-pad muted" style={{ textAlign: "center" }}>Upload an image or video to begin.</div>}
    </div>
  </div>;
}
