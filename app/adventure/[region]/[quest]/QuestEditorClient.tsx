"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, Lightbulb, Play, RotateCcw, CheckCircle, XCircle,
  AlertCircle, Zap, Flame, Loader2, ChevronRight, ArrowRight,
  Terminal, BookOpen
} from "lucide-react";

interface Quest {
  id: string; slug: string; title: string;
  story_intro: string | null; instructions: string;
  language: "javascript" | "python";
  starter_code: string | null; expected_output: string;
  test_cases: { input: string; expected_output: string }[];
  hints: { level: number; text: string }[];
  difficulty: string; exp_reward: number; order_index: number;
  prerequisite_quest_id: string | null;
}
interface Region    { slug: string; name: string; color: string }
interface NextQuest { slug: string; title: string; difficulty: string; exp_reward: number }
interface LastAttempt { submitted_code: string; status: string; exp_earned: number; socratic_feedback: string | null }
interface TestResult  { passed: boolean; input: string; actual: string; expected: string; error?: string }
type FeedbackStatus = "syntax_error" | "logic_error" | "passed_dirty" | "passed_clean" | null;

const DIFF_COLOR: Record<string, string> = { easy:"#34D399", normal:"#22D3EE", hard:"#A78BFA", expert:"#F59E0B" };
const DIFF_LABEL: Record<string, string> = { easy:"Mudah", normal:"Normal", hard:"Sulit", expert:"Expert" };

declare global {
  interface Window {
    monaco: {
      editor: {
        create: (el: HTMLElement, opts: object) => MonacoInstance
        defineTheme: (name: string, data: object) => void
      }
    }
    require: {
      (deps: string[], cb: (m: Window['monaco']) => void): void
      config: (o: object) => void
    }
  }
}
interface MonacoInstance {
  getValue: () => string
  setValue: (v: string) => void
  onDidChangeModelContent: (fn: () => void) => { dispose: () => void }
  layout: () => void
  dispose: () => void
}

function useMonacoEditor(
  containerRef: React.RefObject<HTMLDivElement | null>,
  initialValue: string,
  onChange: (v: string) => void,
  language: string
) {
  const editorRef = useRef<MonacoInstance | null>(null);
  const [ready, setReady] = useState(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    let disposed = false;
    let editor: MonacoInstance | null = null;

    const init = (monaco: Window['monaco']) => {
      if (!containerRef.current || disposed) return;
      if (containerRef.current.querySelector('.monaco-editor')) return;

      monaco.editor.defineTheme("sira", {
        base: "vs-dark", inherit: true,
        rules: [
          { token: "comment",  foreground: "546e7a", fontStyle: "italic" },
          { token: "keyword",  foreground: "c792ea" },
          { token: "string",   foreground: "c3e88d" },
          { token: "number",   foreground: "f78c6c" },
          { token: "type",     foreground: "ffcb6b" },
          { token: "function", foreground: "82aaff" },
          { token: "variable", foreground: "eeffff" },
          { token: "operator", foreground: "89ddff" },
        ],
        colors: {
          "editor.background":              "#0A0E1A",
          "editor.foreground":              "#EEFFFF",
          "editor.lineHighlightBackground": "#0D1526",
          "editor.selectionBackground":     "#1A3A5C",
          "editorLineNumber.foreground":    "#2A3550",
          "editorLineNumber.activeForeground": "#5C7CA0",
          "editorCursor.foreground":        "#80CBC4",
          "editorIndentGuide.background1":  "#1A2540",
          "editorBracketMatch.background":  "#1A3A5C80",
          "editorBracketMatch.border":      "#80CBC4",
          "editorGutter.background":        "#080C18",
          "scrollbarSlider.background":     "#1A2540",
          "scrollbarSlider.hoverBackground":"#243050",
          "editor.findMatchBackground":     "#F78C6C40",
        },
      });

      editor = monaco.editor.create(containerRef.current!, {
        value: initialValue,
        language: language === "python" ? "python" : "javascript",
        theme: "sira",
        fontSize: 14,
        fontFamily: "'JetBrains Mono', 'Cascadia Code', 'Fira Code', monospace",
        fontLigatures: true,
        lineNumbers: "on",
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: 2,
        insertSpaces: true,
        wordWrap: "on",
        bracketPairColorization: { enabled: true },
        guides: { bracketPairs: true, indentation: true },
        suggest: { showKeywords: true, showSnippets: true },
        quickSuggestions: { other: true, comments: false, strings: false },
        scrollbar: { verticalScrollbarSize: 4, horizontalScrollbarSize: 4 },
        padding: { top: 14, bottom: 14 },
        overviewRulerBorder: false,
        renderLineHighlight: "gutter",
        contextmenu: false,
      });

      editorRef.current = editor;
      setReady(true);
      editor.onDidChangeModelContent(() => {
        if (!disposed) onChangeRef.current(editor!.getValue());
      });
    };

    if (typeof window !== 'undefined') {
      if (window.monaco) {
        init(window.monaco);
      } else if (!document.getElementById('monaco-loader')) {
        const s = document.createElement('script');
        s.id = 'monaco-loader';
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs/loader.min.js';
        s.onload = () => {
          window.require.config({ paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs' } });
          window.require(['vs/editor/editor.main'], (m) => {
            window.monaco = m;
            init(m);
          });
        };
        document.head.appendChild(s);
      } else {
        const poll = setInterval(() => {
          if (window.monaco) { clearInterval(poll); init(window.monaco); }
        }, 100);
      }
    }

    return () => {
      disposed = true;
      if (editorRef.current) { editorRef.current.dispose(); editorRef.current = null; }
    };
  }, []);

  const setValue = useCallback((v: string) => {
    if (editorRef.current && editorRef.current.getValue() !== v) {
      editorRef.current.setValue(v);
    }
  }, []);

  return { ready, setValue };
}

function ExpPopup({ exp, streak, leveledUp, newLevel }: { exp: number; streak: number; leveledUp: boolean; newLevel: number }) {
  return (
    <div style={{ position:"fixed", bottom:72, right:20, zIndex:1000, display:"flex", flexDirection:"column", gap:8, animation:"slideIn .35s ease" }}>
      <div style={{ background:"linear-gradient(135deg,#0D2418,#162E20)", border:"1px solid #34D39940", borderRadius:12, padding:"10px 16px", display:"flex", alignItems:"center", gap:10 }}>
        <Zap size={16} color="#34D399" fill="#34D399" />
        <span style={{ color:"#34D399", fontWeight:700, fontSize:14 }}>+{exp} EXP</span>
      </div>
      {streak > 1 && (
        <div style={{ background:"linear-gradient(135deg,#1F1500,#2A1A00)", border:"1px solid #F59E0B40", borderRadius:12, padding:"8px 14px", display:"flex", alignItems:"center", gap:8 }}>
          <Flame size={13} color="#F59E0B" />
          <span style={{ color:"#F59E0B", fontSize:12, fontWeight:600 }}>{streak} hari streak!</span>
        </div>
      )}
      {leveledUp && (
        <div style={{ background:"linear-gradient(135deg,#180F2E,#1E1040)", border:"1px solid #A78BFA40", borderRadius:12, padding:"8px 14px", display:"flex", alignItems:"center", gap:8 }}>
          <span>⚡</span>
          <span style={{ color:"#A78BFA", fontSize:12, fontWeight:600 }}>Level Up → {newLevel}!</span>
        </div>
      )}
    </div>
  );
}

function TestRow({ r, i }: { r: TestResult; i: number }) {
  const [open, setOpen] = useState(!r.passed);
  const c = r.passed ? "#34D399" : "#F87171";
  const bg = r.passed ? "#0A1F10" : "#1F0A0A";
  const border = r.passed ? "#1A3A20" : "#3A1A1A";
  return (
    <div style={{ borderRadius:8, border:`1px solid ${border}`, marginBottom:6, overflow:"hidden" }}>
      <button onClick={() => setOpen(o => !o)} style={{ width:"100%", display:"flex", alignItems:"center", gap:10, padding:"8px 12px", background:bg, border:"none", cursor:"pointer", color:c }}>
        {r.passed ? <CheckCircle size={13}/> : <XCircle size={13}/>}
        <span style={{ fontSize:12, fontWeight:600 }}>Test {i + 1}</span>
        {r.input && <span style={{ fontSize:11, color:"#3A4F6A", flex:1, textAlign:"left", fontFamily:"monospace", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{r.input}</span>}
        <ChevronRight size={11} color="#3A4F6A" style={{ transform: open ? "rotate(90deg)" : "none", transition:"transform .2s", flexShrink:0 }} />
      </button>
      {open && (
        <div style={{ padding:"8px 12px", background:"#07090F", borderTop:`1px solid ${border}` }}>
          {r.error && !r.passed && <div style={{ fontSize:11, color:"#F87171", fontFamily:"monospace", marginBottom:6 }}>⚠ {r.error}</div>}
          <div style={{ display:"grid", gridTemplateColumns:"80px 1fr", gap:"3px 8px", fontSize:11, fontFamily:"monospace" }}>
            <span style={{ color:"#3A4F6A" }}>Output:</span>
            <span style={{ color: r.passed ? "#34D399" : "#F87171", wordBreak:"break-all" }}>{r.actual || "(kosong)"}</span>
            <span style={{ color:"#3A4F6A" }}>Expected:</span>
            <span style={{ color:"#5C7CA0", wordBreak:"break-all" }}>{r.expected}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function Feedback({ status, text, exp, isRetry }: { status: FeedbackStatus; text: string; exp: number; isRetry: boolean }) {
  if (!status) return null;
  const cfg = {
    passed_clean: { icon:<CheckCircle size={14}/>, color:"#34D399", bg:"#0A1F10", border:"#1A3A20", label:"Kode Bersih! ✓" },
    passed_dirty:  { icon:<CheckCircle size={14}/>, color:"#22D3EE", bg:"#091A20", border:"#1A3040", label:"Quest Selesai!" },
    logic_error:   { icon:<XCircle    size={14}/>, color:"#F87171", bg:"#1F0909", border:"#3A1414", label:"Logika Belum Tepat" },
    syntax_error:  { icon:<AlertCircle size={14}/>, color:"#F59E0B", bg:"#1F1409", border:"#3A2814", label:"Kesalahan Sintaks" },
  }[status]!;
  return (
    <div style={{ borderRadius:10, border:`1px solid ${cfg.border}`, background:cfg.bg, padding:"11px 14px", animation:"fadeUp .3s ease" }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:5 }}>
        <span style={{ color:cfg.color }}>{cfg.icon}</span>
        <span style={{ color:cfg.color, fontWeight:700, fontSize:12 }}>{cfg.label}</span>
        {exp > 0 && <span style={{ marginLeft:"auto", color:"#34D399", fontSize:12, fontWeight:700 }}>+{exp} EXP</span>}
        {exp === 0 && isRetry && <span style={{ marginLeft:"auto", color:"#3A4F6A", fontSize:11 }}>+25 clean code bonus</span>}
      </div>
      <p style={{ margin:0, fontSize:12, color:"#5C7CA0", lineHeight:1.65 }}>{text}</p>
    </div>
  );
}

export default function QuestEditorClient({
  quest, region, lastAttempt, isFirstPass, nextQuest
}: {
  quest: Quest; region: Region; lastAttempt: LastAttempt | null;
  isFirstPass: boolean; userId: string; nextQuest: NextQuest | null;
}) {
  const router = useRouter();
  const editorContainerRef = useRef<HTMLDivElement>(null);

  const [code,        setCode]        = useState(lastAttempt?.submitted_code ?? quest.starter_code ?? "");
  const [feedback,    setFeedback]    = useState<{ status: FeedbackStatus; text: string; exp: number } | null>(null);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [submitting,  setSubmitting]  = useState(false);
  const [hintsUsed,   setHintsUsed]   = useState(0);
  const [hintText,    setHintText]    = useState<string | null>(null);
  const [startTime]                   = useState(Date.now());
  const [runOutput,   setRunOutput]   = useState<string | null>(null);
  const [running,     setRunning]     = useState(false);
  const [panel,       setPanel]       = useState<"instructions" | "output">("instructions");
  const [expPopup,    setExpPopup]    = useState<{ exp: number; streak: number; leveledUp: boolean; newLevel: number } | null>(null);

  const isPython    = quest.language === "python";
  const isRetry     = !isFirstPass;
  const hintsLeft   = (quest.hints?.length ?? 0) - hintsUsed;
  const passed      = feedback?.status === "passed_clean" || feedback?.status === "passed_dirty";
  const regionColor = region.color || "#22D3EE";

  const pyWorkerRef = useRef<Worker | null>(null);
  const pyPendingRef = useRef<Map<string, (res: { output: string; stderr: string; result: string | null; error: string | null }) => void>>(new Map());

  useEffect(() => {
    if (!isPython) return;
    const worker = new Worker("/pyodide-worker.js");
    worker.onmessage = (e: MessageEvent<{ id: string; output?: string; stderr?: string; result?: string | null; error?: string | null }>) => {
      const { id, output = "", stderr = "", result = null, error = null } = e.data;
      const resolve = pyPendingRef.current.get(id);
      if (resolve) {
        pyPendingRef.current.delete(id);
        resolve({ output, stderr, result, error });
      }
    };
    pyWorkerRef.current = worker;
    const pendingMap = pyPendingRef.current;
    return () => {
      pendingMap.clear();
      worker.terminate();
      pyWorkerRef.current = null;
    };
  }, [isPython]);

  const { ready: editorReady, setValue: setEditorValue } = useMonacoEditor(
    editorContainerRef, code, setCode, quest.language
  );

  const handleRun = useCallback(async () => {
    setPanel("output");
    if (isPython) {
      if (!pyWorkerRef.current) {
        setRunOutput("// Python runtime belum siap, coba lagi sebentar.");
        return;
      }
      setRunning(true);
      setRunOutput("Menjalankan Python...");
      const id = Math.random().toString(36).slice(2);
      const res = await new Promise<{ output: string; stderr: string; result: string | null; error: string | null }>((resolve) => {
        pyPendingRef.current.set(id, resolve);
        pyWorkerRef.current?.postMessage({ id, code, packages: [] });
      });
      setRunning(false);
      if (res.error) {
        setRunOutput([res.stderr, res.error].filter(Boolean).join("\n"));
      } else {
        const out = [res.output, res.stderr, !res.output && res.result ? res.result : ""].filter(Boolean).join("\n").trim();
        setRunOutput(out || "// Tidak ada output\n// Tambahkan print() untuk melihat hasil");
      }
      return;
    }
    const logs: string[] = [];
    const fc = {
      log:   (...a: unknown[]) => logs.push(a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(" ")),
      error: (...a: unknown[]) => logs.push("[err] " + a.map(String).join(" ")),
      warn:  (...a: unknown[]) => logs.push("[warn] " + a.map(String).join(" ")),
    };
    try {
      const dom = `var document={getElementById:function(){var s={};return{style:s,innerHTML:'',textContent:'',value:'',classList:{_c:new Set,toggle:function(c){this._c.has(c)?this._c.delete(c):this._c.add(c);return this._c.has(c)},add:function(c){this._c.add(c)},remove:function(c){this._c.delete(c)},contains:function(c){return this._c.has(c)}},addEventListener:function(e,fn){s['_'+e]=fn},click:function(){if(s['_click'])s['_click']()}}},querySelector:function(){return{style:{},innerHTML:'',textContent:'',classList:{toggle:function(){},add:function(){},remove:function(){},contains:function(){return false}},addEventListener:function(){}}},querySelectorAll:function(){return[]},createElement:function(t){return{tagName:t,style:{},classList:{add:function(){},remove:function(){}},appendChild:function(){},addEventListener:function(){}}},body:{appendChild:function(){},innerHTML:''}};var window={document:document,localStorage:{getItem:function(){return null},setItem:function(){},removeItem:function(){}}};`;
      new Function("console", dom + "\n" + code)(fc);
      setRunOutput(logs.join("\n") || "// Tidak ada output\n// Tambahkan console.log() untuk melihat hasil");
    } catch (e: unknown) {
      setRunOutput("// " + (e instanceof Error ? e.message : String(e)));
    }
  }, [code, isPython]);

  const handleSubmit = async () => {
    if (submitting || !code.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    setTestResults([]);
    setRunOutput(null);
    const dur = Math.round((Date.now() - startTime) / 1000);
    try {
      const res = await fetch("/api/quests/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quest_id: quest.id,
          submitted_code: code,
          hints_used_count: hintsUsed,
          duration_sec: dur,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ status: "syntax_error", text: data.error ?? "Terjadi kesalahan server.", exp: 0 });
        setPanel("output");
        return;
      }
      const d = data.data;
      setFeedback({ status: d?.status as FeedbackStatus, text: d?.socratic_feedback ?? "", exp: d?.exp_earned ?? 0 });
      if (d?.test_results?.length) {
        setTestResults(d.test_results);
        setPanel("output");
      }
      const isPassed = d?.status === "passed_clean" || d?.status === "passed_dirty";
      if (isPassed && (d?.exp_earned ?? 0) > 0) {
        setExpPopup({ exp: d.exp_earned, streak: d.current_streak ?? 0, leveledUp: d.leveled_up ?? false, newLevel: d.new_level ?? 1 });
        setTimeout(() => setExpPopup(null), 4500);
      }
      if (isPassed) {
        fetch("/api/badges/award", { method: "POST" }).catch(() => {});
        setTimeout(() => router.refresh(), 2000);
      }
    } catch {
      setFeedback({ status: "syntax_error", text: "Koneksi gagal. Periksa internet dan coba lagi.", exp: 0 });
      setPanel("output");
    } finally {
      setSubmitting(false);
    }
  };

  const handleHint = () => {
    const h = quest.hints?.[hintsUsed];
    if (!h) return;
    setHintText(h.text);
    setHintsUsed(n => n + 1);
    setPanel("instructions");
  };

  const handleReset = () => {
    const starter = quest.starter_code ?? "";
    setCode(starter);
    setEditorValue(starter);
    setFeedback(null);
    setRunOutput(null);
    setTestResults([]);
  };

  return (
    <div style={{ height:"100vh", background:"#07090F", color:"#CDD9E5", display:"flex", flexDirection:"column", overflow:"hidden", fontFamily:"-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" }}>
      {expPopup && <ExpPopup {...expPopup} />}

      <div style={{ height:44, background:"#0A0E1A", borderBottom:"1px solid #141C30", display:"flex", alignItems:"center", padding:"0 14px", gap:10, flexShrink:0 }}>
        <button onClick={() => router.push("/adventure")}
          style={{ display:"flex", alignItems:"center", gap:6, background:"none", border:"none", color:"#3A4F6A", cursor:"pointer", fontSize:13, padding:"4px 8px", borderRadius:6 }}
          onMouseEnter={e => (e.currentTarget.style.color = "#CDD9E5")}
          onMouseLeave={e => (e.currentTarget.style.color = "#3A4F6A")}>
          <ArrowLeft size={13}/> Peta
        </button>
        <span style={{ color:"#141C30" }}>│</span>
        <span style={{ fontSize:12, color:"#3A4F6A" }}>{region.name}</span>
        <span style={{ color:"#141C30" }}>›</span>
        <span style={{ fontSize:12, color:regionColor, fontWeight:600 }}>#{quest.order_index} {quest.title}</span>
        <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:8 }}>
          <span style={{ fontSize:11, color: DIFF_COLOR[quest.difficulty] ?? "#3A4F6A", background:(DIFF_COLOR[quest.difficulty]??"#3A4F6A")+"18", padding:"2px 8px", borderRadius:99, border:`1px solid ${DIFF_COLOR[quest.difficulty]??"#3A4F6A"}30` }}>
            {DIFF_LABEL[quest.difficulty] ?? quest.difficulty}
          </span>
          <span style={{ fontSize:11, color:"#34D399", background:"#34D39918", padding:"2px 8px", borderRadius:99, border:"1px solid #34D39930" }}>+{quest.exp_reward} EXP</span>
          <span style={{ fontSize:11, padding:"2px 8px", borderRadius:99, border:"1px solid #141C30",
            color: quest.language === "python" ? "#3B82F6" : "#F7DF1E", background: quest.language === "python" ? "#3B82F618" : "#F7DF1E18"
          }}>
            {quest.language === "python" ? "Python" : "JavaScript"}
          </span>
        </div>
      </div>

      <div style={{ flex:1, display:"flex", overflow:"hidden" }}>
        <div style={{ width:360, flexShrink:0, background:"#0A0E1A", borderRight:"1px solid #141C30", display:"flex", flexDirection:"column", overflow:"hidden" }}>
          <div style={{ display:"flex", borderBottom:"1px solid #141C30", flexShrink:0 }}>
            {(["instructions","output"] as const).map(tab => (
              <button key={tab} onClick={() => setPanel(tab)} style={{
                flex:1, height:36, border:"none", cursor:"pointer", fontSize:12,
                fontWeight: panel===tab ? 600 : 400,
                background: "none",
                color: panel===tab ? "#CDD9E5" : "#3A4F6A",
                borderBottom: panel===tab ? `2px solid ${regionColor}` : "2px solid transparent",
                display:"flex", alignItems:"center", justifyContent:"center", gap:6,
                transition:"color .15s",
              }}>
                {tab === "instructions" ? <><BookOpen size={11}/>Instruksi</> : <><Terminal size={11}/>Output</>}
              </button>
            ))}
          </div>

          <div style={{ flex:1, overflowY:"auto", padding:16 }}>
            {panel === "instructions" ? (
              <>
                {quest.story_intro && (
                  <div style={{ background:"#0D1221", border:"1px solid #141C30", borderRadius:10, padding:"11px 13px", marginBottom:14, fontSize:12, color:"#3A4F6A", lineHeight:1.75, fontStyle:"italic" }}>
                    {quest.story_intro}
                  </div>
                )}
                <div style={{ fontSize:13, color:"#8DA0BE", lineHeight:1.8, marginBottom:14 }}>
                  {quest.instructions}
                </div>

                <div style={{ marginBottom:14 }}>
                  <div style={{ fontSize:10, color:"#3A4F6A", marginBottom:6, textTransform:"uppercase", letterSpacing:.7 }}>Output yang Diharapkan</div>
                  <div style={{ background:"#060810", border:"1px solid #141C30", borderRadius:8, padding:"9px 11px", fontFamily:"'JetBrains Mono',monospace", fontSize:11, color:"#80CBC4", whiteSpace:"pre-wrap", wordBreak:"break-all", maxHeight:120, overflowY:"auto" }}>
                    {quest.expected_output}
                  </div>
                </div>

                {(quest.test_cases?.filter(tc => tc.input)).length > 0 && (
                  <div style={{ marginBottom:14 }}>
                    <div style={{ fontSize:10, color:"#3A4F6A", marginBottom:6, textTransform:"uppercase", letterSpacing:.7 }}>Test Cases</div>
                    {quest.test_cases.filter(tc => tc.input).slice(0,3).map((tc, i) => (
                      <div key={i} style={{ background:"#060810", border:"1px solid #141C30", borderRadius:6, padding:"7px 10px", marginBottom:4, fontSize:11, fontFamily:"monospace" }}>
                        <span style={{ color:"#3A4F6A" }}>Input: </span>
                        <span style={{ color:"#82AAFF" }}>{tc.input}</span>
                        <br/>
                        <span style={{ color:"#3A4F6A" }}>Output: </span>
                        <span style={{ color:"#80CBC4" }}>{tc.expected_output}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ background:"#0A0E1A", border:"1px solid #141C30", borderRadius:8, padding:"10px 12px", marginBottom:14 }}>
                  <div style={{ fontSize:10, color:"#3A4F6A", marginBottom:7, textTransform:"uppercase", letterSpacing:.7 }}>Hadiah EXP</div>
                  {[
                    { label: isRetry ? "Attempt lagi" : "Tanpa hint", val: isRetry ? "+0" : `+${quest.exp_reward * 2}`, color:"#34D399" },
                    { label: "Dengan hint", val: `+${quest.exp_reward}`, color:"#22D3EE" },
                    { label: "Clean Code ≥80", val: "+25 bonus", color:"#A78BFA" },
                  ].map(r => (
                    <div key={r.label} style={{ display:"flex", justifyContent:"space-between", fontSize:12, marginBottom:3 }}>
                      <span style={{ color:"#3A4F6A" }}>{r.label}</span>
                      <span style={{ color:r.color, fontWeight:700 }}>{r.val}</span>
                    </div>
                  ))}
                </div>

                {hintText && (
                  <div style={{ background:"#120E00", border:"1px solid #FBBF2430", borderRadius:8, padding:"10px 12px", marginBottom:12, animation:"fadeUp .3s ease" }}>
                    <div style={{ fontSize:11, color:"#FBBF24", marginBottom:5, fontWeight:700 }}>💡 Hint</div>
                    <div style={{ fontSize:12, color:"#B8860B", lineHeight:1.7 }}>{hintText}</div>
                  </div>
                )}

                {feedback && <Feedback {...feedback} isRetry={isRetry} />}
                {passed && nextQuest && (
                  <button onClick={() => router.push(`/adventure/${region.slug}/${nextQuest.slug}`)}
                    style={{ width:"100%", marginTop:12, padding:"9px", background:regionColor, border:"none", borderRadius:8, color:"#07090F", fontWeight:700, fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:8, transition:"opacity .2s" }}
                    onMouseEnter={e => (e.currentTarget.style.opacity = ".85")}
                    onMouseLeave={e => (e.currentTarget.style.opacity = "1")}>
                    Quest Berikutnya <ArrowRight size={13}/>
                  </button>
                )}
              </>
            ) : (
              <>
                {testResults.length > 0 && (
                  <div style={{ marginBottom:14 }}>
                    <div style={{ fontSize:10, color:"#3A4F6A", marginBottom:8, textTransform:"uppercase", letterSpacing:.7 }}>
                      Hasil Test — {testResults.filter(r=>r.passed).length}/{testResults.length} passed
                    </div>
                    {testResults.map((r, i) => <TestRow key={i} r={r} i={i} />)}
                  </div>
                )}
                {feedback && <div style={{ marginBottom:14 }}><Feedback {...feedback} isRetry={isRetry} /></div>}
                {runOutput && (
                  <div>
                    <div style={{ fontSize:10, color:"#3A4F6A", marginBottom:6, textTransform:"uppercase", letterSpacing:.7 }}>Console</div>
                    <pre style={{ margin:0, padding:"10px 12px", background:"#060810", border:"1px solid #141C30", borderRadius:8, fontSize:11, color:"#80CBC4", fontFamily:"'JetBrains Mono',monospace", whiteSpace:"pre-wrap", wordBreak:"break-all", maxHeight:220, overflowY:"auto" }}>
                      {runOutput}
                    </pre>
                  </div>
                )}
                {passed && nextQuest && (
                  <button onClick={() => router.push(`/adventure/${region.slug}/${nextQuest.slug}`)}
                    style={{ width:"100%", marginTop:8, marginBottom:14, padding:"9px", background:regionColor, border:"none", borderRadius:8, color:"#07090F", fontWeight:700, fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:8, transition:"opacity .2s" }}
                    onMouseEnter={e => (e.currentTarget.style.opacity = ".85")}
                    onMouseLeave={e => (e.currentTarget.style.opacity = "1")}>
                    Quest Berikutnya <ArrowRight size={13}/>
                  </button>
                )}
                {!testResults.length && !runOutput && !feedback && (
                  <div style={{ color:"#1A2540", textAlign:"center", marginTop:50 }}>
                    <Terminal size={28} style={{ marginBottom:12, opacity:.5 }}/>
                    <p style={{ fontSize:12, margin:0 }}>Klik <strong>Run</strong> untuk preview<br/>atau <strong>Submit</strong> untuk dinilai</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden", background:"#0A0E1A" }}>
          <div style={{ height:36, background:"#080C18", borderBottom:"1px solid #141C30", display:"flex", alignItems:"center", padding:"0 12px", gap:8, flexShrink:0 }}>
            <div style={{ display:"flex", alignItems:"center", gap:6, padding:"4px 12px", background:"#0A0E1A", borderRadius:"4px 4px 0 0", border:"1px solid #141C30", borderBottom:"1px solid #0A0E1A", marginBottom:-1, fontSize:12, color:"#5C7CA0" }}>
              <span style={{ width:7, height:7, borderRadius:"50%", background: quest.language==="python"?"#3B82F6":"#F7DF1E", display:"inline-block" }}/>
              solution.{quest.language === "python" ? "py" : "js"}
            </div>
            <button onClick={handleReset}
              style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:5, background:"none", border:"1px solid #141C30", borderRadius:6, color:"#3A4F6A", padding:"3px 10px", cursor:"pointer", fontSize:11 }}
              onMouseEnter={e => { e.currentTarget.style.borderColor="#82AAFF"; e.currentTarget.style.color="#82AAFF"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor="#141C30"; e.currentTarget.style.color="#3A4F6A"; }}>
              <RotateCcw size={10}/> Reset
            </button>
          </div>

          <div style={{ flex:1, position:"relative" }}>
            {!editorReady && (
              <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", background:"#0A0E1A", zIndex:10 }}>
                <Loader2 size={18} color="#3A4F6A" style={{ animation:"spin 1s linear infinite" }}/>
                <span style={{ marginLeft:10, color:"#3A4F6A", fontSize:13 }}>Memuat editor…</span>
              </div>
            )}
            <div ref={editorContainerRef} style={{ height:"100%", width:"100%" }} />
          </div>

          <div style={{ height:50, background:"#080C18", borderTop:"1px solid #141C30", display:"flex", alignItems:"center", padding:"0 12px", gap:8, flexShrink:0 }}>
            <button onClick={handleHint} disabled={hintsLeft === 0} style={{
              display:"flex", alignItems:"center", gap:5, padding:"0 13px", height:32, borderRadius:6, border:`1px solid ${hintsLeft>0?"#FBBF2430":"#141C30"}`,
              background:"none", color: hintsLeft>0?"#FBBF24":"#1A2540", cursor: hintsLeft>0?"pointer":"not-allowed", fontSize:12, flexShrink:0,
            }}>
              <Lightbulb size={12} strokeWidth={1.75}/> Hint ({hintsLeft})
            </button>

            <button onClick={handleRun} disabled={!code.trim() || running} style={{
              display:"flex", alignItems:"center", gap:5, padding:"0 13px", height:32, borderRadius:6,
              border:"1px solid #141C30", background:"none", color:"#3A4F6A",
              cursor: !code.trim() || running ? "not-allowed" : "pointer", fontSize:12, flexShrink:0,
            }}
              onMouseEnter={e => { if(code.trim() && !running){ e.currentTarget.style.borderColor="#82AAFF"; e.currentTarget.style.color="#82AAFF"; }}}
              onMouseLeave={e => { e.currentTarget.style.borderColor="#141C30"; e.currentTarget.style.color="#3A4F6A"; }}>
              {running ? <Loader2 size={11} style={{ animation:"spin 1s linear infinite" }}/> : <Play size={10} strokeWidth={2.5} fill="currentColor"/>} {running ? "Running..." : "Run"}
            </button>

            <button onClick={handleSubmit} disabled={submitting || !code.trim()} style={{
              flex:1, height:32, borderRadius:6, border:"none",
              cursor: submitting||!code.trim() ? "not-allowed" : "pointer",
              background: submitting||!code.trim() ? "#141C30" : passed ? "#0D2018" : regionColor,
              color: submitting||!code.trim() ? "#1A2540" : passed ? "#34D399" : "#07090F",
              fontSize:13, fontWeight:700,
              boxShadow: !submitting&&!passed&&code.trim() ? `0 0 18px ${regionColor}30` : "none",
              display:"flex", alignItems:"center", justifyContent:"center", gap:7, transition:"all .2s",
            }}>
              {submitting ? (
                <><Loader2 size={12} style={{ animation:"spin 1s linear infinite" }}/> Memvalidasi…</>
              ) : passed ? (
                <><CheckCircle size={13}/> Selesai!</>
              ) : (
                <><Play size={12} strokeWidth={2.5} fill="currentColor"/> Submit Quest</>
              )}
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes slideIn { from { opacity:0; transform:translateX(20px); } to { opacity:1; transform:translateX(0); } }
        @keyframes fadeUp  { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:translateY(0); } }
      `}</style>
    </div>
  );
}