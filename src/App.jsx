import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

const DEFAULT_CATEGORIES = [
  { id: "issue", label: "残存論点", color: "#C0392B", bg: "#FEF2F2", dot: "#EF4444" },
  { id: "idea", label: "アイデア", color: "#1A3558", bg: "#EFF6FF", dot: "#3B82F6" },
  { id: "todo", label: "TODO", color: "#B8922A", bg: "#FFFBEB", dot: "#F59E0B" },
  { id: "memo", label: "メモ", color: "#374151", bg: "#F9FAFB", dot: "#6B7280" },
];

const DEFAULT_ROLES = ["全体統括","会場担当","会計担当","式次第・司会","連絡担当","先生対応","景品・購入担当","当日運営","その他"];

const DOT_COLORS = [
  { dot:"#EF4444", bg:"#FEF2F2", color:"#C0392B" },
  { dot:"#3B82F6", bg:"#EFF6FF", color:"#1A3558" },
  { dot:"#F59E0B", bg:"#FFFBEB", color:"#B8922A" },
  { dot:"#10B981", bg:"#ECFDF5", color:"#065F46" },
  { dot:"#8B5CF6", bg:"#F5F3FF", color:"#5B21B6" },
  { dot:"#EC4899", bg:"#FDF2F8", color:"#9D174D" },
];

function formatTime(ts) {
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2,"0")}:${d.getMinutes().toString().padStart(2,"0")}`;
}

export default function App() {
  const [entries, setEntries] = useState([]);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [text, setText] = useState("");
  const [category, setCategory] = useState("issue");
  const [filter, setFilter] = useState("all");
  const [nameSet, setNameSet] = useState(false);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState("main"); // "main" | "settings"

  // 設定（ローカル保存）
  const [categories, setCategories] = useState(() => {
    try { return JSON.parse(localStorage.getItem("categories")) || DEFAULT_CATEGORIES; } catch { return DEFAULT_CATEGORIES; }
  });
  const [roles, setRoles] = useState(() => {
    try { return JSON.parse(localStorage.getItem("roles")) || DEFAULT_ROLES; } catch { return DEFAULT_ROLES; }
  });

  // 設定入力用
  const [newCatLabel, setNewCatLabel] = useState("");
  const [newCatColor, setNewCatColor] = useState(0);
  const [newRole, setNewRole] = useState("");

  useEffect(() => { localStorage.setItem("categories", JSON.stringify(categories)); }, [categories]);
  useEffect(() => { localStorage.setItem("roles", JSON.stringify(roles)); }, [roles]);

  async function loadEntries() {
    const { data } = await supabase.from("entries").select("*").order("created_at", { ascending: true });
    if (data) setEntries(data);
  }

  useEffect(() => {
    loadEntries();
    const interval = setInterval(loadEntries, 5000);
    return () => clearInterval(interval);
  }, []);

  async function handleSubmit() {
    if (!text.trim() || !name.trim()) return;
    setSaving(true);
    await supabase.from("entries").insert({ name: name.trim(), role: role || "その他", category, text: text.trim() });
    setText("");
    await loadEntries();
    setSaving(false);
  }

  async function handleDelete(id) {
    await supabase.from("entries").delete().eq("id", id);
    await loadEntries();
  }

  function addCategory() {
    if (!newCatLabel.trim()) return;
    const col = DOT_COLORS[newCatColor];
    const newCat = { id: Date.now().toString(), label: newCatLabel.trim(), ...col };
    setCategories([...categories, newCat]);
    setNewCatLabel("");
  }

  function deleteCategory(id) {
    if (categories.length <= 1) return;
    setCategories(categories.filter(c => c.id !== id));
    if (category === id) setCategory(categories[0].id);
  }

  function addRole() {
    if (!newRole.trim() || roles.includes(newRole.trim())) return;
    setRoles([...roles, newRole.trim()]);
    setNewRole("");
  }

  function deleteRole(r) {
    if (roles.length <= 1) return;
    setRoles(roles.filter(x => x !== r));
  }

  const filtered = filter === "all" ? entries : entries.filter(e => e.category === filter);
  const counts = categories.reduce((acc, c) => { acc[c.id] = entries.filter(e => e.category === c.id).length; return acc; }, {});
  const catMap = Object.fromEntries(categories.map(c => [c.id, c]));

  // ── ログイン画面 ──
  if (!nameSet) {
    return (
      <div style={{ minHeight:"100vh", background:"#0F172A", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"sans-serif", padding:20 }}>
        <div style={{ background:"#1E293B", borderRadius:16, padding:"40px 36px", width:"100%", maxWidth:400, border:"1px solid #334155" }}>
          <h2 style={{ margin:"0 0 24px", fontSize:22, color:"#F1F5F9" }}>議事録に参加する</h2>
          <label style={{ display:"block", fontSize:12, color:"#94A3B8", marginBottom:6 }}>名前</label>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="例：石原理彩"
            style={{ width:"100%", padding:"10px 12px", background:"#0F172A", border:"1px solid #334155", borderRadius:8, color:"#F1F5F9", fontSize:15, boxSizing:"border-box", marginBottom:16, outline:"none" }} />
          <label style={{ display:"block", fontSize:12, color:"#94A3B8", marginBottom:6 }}>担当役割</label>
          <select value={role} onChange={e => setRole(e.target.value)}
            style={{ width:"100%", padding:"10px 12px", background:"#0F172A", border:"1px solid #334155", borderRadius:8, color:role?"#F1F5F9":"#64748B", fontSize:14, boxSizing:"border-box", marginBottom:28, outline:"none" }}>
            <option value="">選択してください</option>
            {roles.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <button onClick={() => name.trim() && setNameSet(true)} disabled={!name.trim()}
            style={{ width:"100%", padding:12, background:name.trim()?"#B8922A":"#334155", border:"none", borderRadius:8, color:"#fff", fontSize:15, fontWeight:600, cursor:name.trim()?"pointer":"default" }}>
            入室する →
          </button>
        </div>
      </div>
    );
  }

  // ── 設定画面 ──
  if (page === "settings") {
    return (
      <div style={{ minHeight:"100vh", background:"#0F172A", fontFamily:"sans-serif" }}>
        <div style={{ background:"#1E293B", borderBottom:"1px solid #334155", padding:"14px 20px", display:"flex", alignItems:"center", justifyContent:"space-between", position:"sticky", top:0, zIndex:10 }}>
          <div style={{ fontSize:16, fontWeight:600, color:"#F1F5F9" }}>⚙️ 設定</div>
          <button onClick={() => setPage("main")} style={{ background:"#334155", border:"none", borderRadius:8, color:"#F1F5F9", padding:"6px 16px", cursor:"pointer", fontSize:13 }}>← 戻る</button>
        </div>
        <div style={{ maxWidth:600, margin:"0 auto", padding:"24px 16px" }}>

          {/* カテゴリ管理 */}
          <div style={{ background:"#1E293B", border:"1px solid #334155", borderRadius:14, padding:20, marginBottom:20 }}>
            <h3 style={{ margin:"0 0 16px", color:"#F1F5F9", fontSize:16 }}>カテゴリの管理</h3>
            <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:16 }}>
              {categories.map(c => (
                <div key={c.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", background:"#0F172A", borderRadius:8, padding:"10px 14px", border:"1px solid #334155" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                    <div style={{ width:12, height:12, borderRadius:"50%", background:c.dot }} />
                    <span style={{ color:"#E2E8F0", fontSize:14 }}>{c.label}</span>
                  </div>
                  <button onClick={() => deleteCategory(c.id)} style={{ background:"none", border:"none", color:"#EF4444", cursor:"pointer", fontSize:16, padding:"0 4px" }}>✕</button>
                </div>
              ))}
            </div>
            <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
              <input value={newCatLabel} onChange={e => setNewCatLabel(e.target.value)} placeholder="新しいカテゴリ名"
                onKeyDown={e => e.key==="Enter" && addCategory()}
                style={{ flex:1, minWidth:120, padding:"8px 12px", background:"#0F172A", border:"1px solid #334155", borderRadius:8, color:"#F1F5F9", fontSize:13, outline:"none" }} />
              <div style={{ display:"flex", gap:4 }}>
                {DOT_COLORS.map((c, i) => (
                  <div key={i} onClick={() => setNewCatColor(i)}
                    style={{ width:24, height:24, borderRadius:"50%", background:c.dot, cursor:"pointer", border:newCatColor===i?"2px solid #fff":"2px solid transparent" }} />
                ))}
              </div>
              <button onClick={addCategory}
                style={{ padding:"8px 16px", background:"#B8922A", border:"none", borderRadius:8, color:"#fff", fontSize:13, fontWeight:600, cursor:"pointer" }}>追加</button>
            </div>
          </div>

          {/* 役割管理 */}
          <div style={{ background:"#1E293B", border:"1px solid #334155", borderRadius:14, padding:20 }}>
            <h3 style={{ margin:"0 0 16px", color:"#F1F5F9", fontSize:16 }}>役割の管理</h3>
            <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:16 }}>
              {roles.map(r => (
                <div key={r} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", background:"#0F172A", borderRadius:8, padding:"10px 14px", border:"1px solid #334155" }}>
                  <span style={{ color:"#E2E8F0", fontSize:14 }}>{r}</span>
                  <button onClick={() => deleteRole(r)} style={{ background:"none", border:"none", color:"#EF4444", cursor:"pointer", fontSize:16, padding:"0 4px" }}>✕</button>
                </div>
              ))}
            </div>
            <div style={{ display:"flex", gap:8 }}>
              <input value={newRole} onChange={e => setNewRole(e.target.value)} placeholder="新しい役割名"
                onKeyDown={e => e.key==="Enter" && addRole()}
                style={{ flex:1, padding:"8px 12px", background:"#0F172A", border:"1px solid #334155", borderRadius:8, color:"#F1F5F9", fontSize:13, outline:"none" }} />
              <button onClick={addRole}
                style={{ padding:"8px 16px", background:"#B8922A", border:"none", borderRadius:8, color:"#fff", fontSize:13, fontWeight:600, cursor:"pointer" }}>追加</button>
            </div>
          </div>

        </div>
      </div>
    );
  }

  // ── メイン画面 ──
  return (
    <div style={{ minHeight:"100vh", background:"#0F172A", fontFamily:"sans-serif" }}>
      <div style={{ background:"#1E293B", borderBottom:"1px solid #334155", padding:"14px 20px", display:"flex", alignItems:"center", justifyContent:"space-between", position:"sticky", top:0, zIndex:10 }}>
        <div style={{ fontSize:16, fontWeight:600, color:"#F1F5F9" }}>幹事キックオフ 議事録</div>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <span style={{ fontSize:12, color:"#94A3B8" }}>{name} / {role||"その他"}</span>
          <button onClick={() => setPage("settings")} style={{ background:"#334155", border:"none", borderRadius:8, color:"#94A3B8", padding:"5px 12px", cursor:"pointer", fontSize:12 }}>⚙️ 設定</button>
        </div>
      </div>
      <div style={{ maxWidth:800, margin:"0 auto", padding:"20px 16px" }}>
        <div style={{ display:"grid", gridTemplateColumns:`repeat(${categories.length},1fr)`, gap:8, marginBottom:20 }}>
          {categories.map(c => (
            <div key={c.id} onClick={() => setFilter(filter===c.id?"all":c.id)}
              style={{ background:filter===c.id?c.bg:"#1E293B", border:`1px solid ${filter===c.id?c.dot:"#334155"}`, borderRadius:10, padding:"10px 12px", cursor:"pointer" }}>
              <div style={{ fontSize:20, fontWeight:700, color:filter===c.id?c.color:"#94A3B8" }}>{counts[c.id]||0}</div>
              <div style={{ fontSize:11, color:filter===c.id?c.color:"#64748B" }}>{c.label}</div>
            </div>
          ))}
        </div>
        <div style={{ background:"#1E293B", border:"1px solid #334155", borderRadius:14, padding:"16px 16px 12px", marginBottom:20 }}>
          <div style={{ display:"flex", gap:6, marginBottom:12, flexWrap:"wrap" }}>
            {categories.map(c => (
              <button key={c.id} onClick={() => setCategory(c.id)}
                style={{ padding:"5px 12px", borderRadius:20, border:`1px solid ${category===c.id?c.dot:"#334155"}`, background:category===c.id?c.bg:"transparent", color:category===c.id?c.color:"#64748B", fontSize:12, cursor:"pointer", fontWeight:category===c.id?600:400 }}>
                {c.label}
              </button>
            ))}
          </div>
          <textarea value={text} onChange={e => setText(e.target.value)} rows={3}
            onKeyDown={e => { if(e.key==="Enter"&&(e.metaKey||e.ctrlKey)) handleSubmit(); }}
            placeholder="内容を入力... (Ctrl+Enterで送信)"
            style={{ width:"100%", background:"#0F172A", border:"1px solid #334155", borderRadius:8, padding:"10px 12px", color:"#E2E8F0", fontSize:14, resize:"none", outline:"none", boxSizing:"border-box", lineHeight:1.7 }} />
          <div style={{ display:"flex", justifyContent:"flex-end", marginTop:8 }}>
            <button onClick={handleSubmit} disabled={!text.trim()||saving}
              style={{ padding:"8px 20px", background:text.trim()?(catMap[category]?.dot||"#B8922A"):"#334155", border:"none", borderRadius:8, color:"#fff", fontSize:13, fontWeight:600, cursor:text.trim()?"pointer":"default" }}>
              {saving?"...":"投稿する"}
            </button>
          </div>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {filtered.length===0 ? (
            <div style={{ textAlign:"center", color:"#475569", padding:"48px 20px", border:"1px dashed #334155", borderRadius:14 }}>まだ投稿がありません</div>
          ) : filtered.map(entry => {
            const cat = catMap[entry.category]||catMap[categories[0]?.id]||categories[0];
            return (
              <div key={entry.id} style={{ background:"#1E293B", border:"1px solid #334155", borderLeft:`3px solid ${cat?.dot||"#6B7280"}`, borderRadius:12, padding:"14px 16px" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                  <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
                    <span style={{ fontSize:11, padding:"2px 8px", borderRadius:12, background:cat?.bg||"#F9FAFB", color:cat?.color||"#374151", fontWeight:600 }}>{cat?.label||entry.category}</span>
                    <span style={{ fontSize:13, fontWeight:600, color:"#E2E8F0" }}>{entry.name}</span>
                    <span style={{ fontSize:11, color:"#64748B", background:"#0F172A", padding:"1px 8px", borderRadius:10 }}>{entry.role}</span>
                  </div>
                  <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                    <span style={{ fontSize:11, color:"#475569" }}>{formatTime(entry.created_at)}</span>
                    {entry.name===name && (
                      <button onClick={() => handleDelete(entry.id)} style={{ background:"none", border:"none", color:"#475569", cursor:"pointer", fontSize:14 }}>✕</button>
                    )}
                  </div>
                </div>
                <div style={{ fontSize:14, color:"#CBD5E1", lineHeight:1.7, whiteSpace:"pre-wrap" }}>{entry.text}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}