import { useState, useRef, useEffect } from "react";

/* ─────────────────── CONFIG ─────────────────── */
const API = "http://localhost:8082/api"; // Spring Boot base URL

/* ─────────────────── SEED TICKETS (local state, no DB needed for tickets) ─────────────────── */
const CATEGORIES = ["Billing","Technical","Account","Shipping","Product","Refund","Other"];
const PRIORITIES  = ["Low","Medium","High","Critical"];
const STATUSES    = ["Open","In Progress","On Hold","Resolved","Closed"];
const AGENTS      = ["Alex Morgan","Rita Patel","Sam Torres","Dev Team"];

const now = () => new Date().toISOString();
const fmtDate = iso => new Date(iso).toLocaleString("en-IN",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
const fmtShort = iso => new Date(iso).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});

const SEED_TICKETS = [
  { id:"TKT-001", userId:2, title:"Cannot login – password reset loop", category:"Account",  priority:"High",     status:"Open",        assignedTo:"Alex Morgan", description:"I've been stuck in a password reset loop for 2 days.", tags:["login","password"], createdAt:"2025-05-18T09:30:00", updatedAt:"2025-05-18T09:30:00",
    timeline:[{type:"created",by:"Demo User",at:"2025-05-18T09:30:00",note:"Ticket created"}], responses:[]},
  { id:"TKT-002", userId:2, title:"Payment deducted but order not placed", category:"Billing", priority:"Critical", status:"In Progress", assignedTo:"Rita Patel", description:"₹4,999 was debited but no order confirmation.", tags:["payment","billing"], createdAt:"2025-05-20T11:00:00", updatedAt:"2025-05-22T10:00:00",
    timeline:[{type:"created",by:"Demo User",at:"2025-05-20T11:00:00",note:"Ticket created"}], responses:[]},
];

/* ─────────────────── THEME ─────────────────── */
const C = {
  bg:"#080C14", surface:"#0F1624", card:"#141D2E", border:"rgba(255,255,255,0.07)",
  borderHover:"rgba(255,255,255,0.14)", accent:"#3B82F6", accentDim:"rgba(59,130,246,0.12)",
  accentGlow:"rgba(59,130,246,0.25)", green:"#22C55E", greenDim:"rgba(34,197,94,0.12)",
  amber:"#F59E0B", amberDim:"rgba(245,158,11,0.12)", red:"#EF4444", redDim:"rgba(239,68,68,0.12)",
  purple:"#A855F7", purpleDim:"rgba(168,85,247,0.12)", text:"#F1F5F9", textMid:"#94A3B8",
  textDim:"#4B5563",
};
const statusMeta = {
  "Open":        { color:C.accent,  bg:C.accentDim,  dot:"#3B82F6" },
  "In Progress": { color:C.amber,   bg:C.amberDim,   dot:"#F59E0B" },
  "On Hold":     { color:C.purple,  bg:C.purpleDim,  dot:"#A855F7" },
  "Resolved":    { color:C.green,   bg:C.greenDim,   dot:"#22C55E" },
  "Closed":      { color:C.textMid, bg:"rgba(148,163,184,0.10)", dot:"#64748B" },
};
const priorityMeta = {
  "Low":      { color:"#22C55E", bg:"rgba(34,197,94,0.10)" },
  "Medium":   { color:"#F59E0B", bg:"rgba(245,158,11,0.10)" },
  "High":     { color:"#EF4444", bg:"rgba(239,68,68,0.10)" },
  "Critical": { color:"#FF0055", bg:"rgba(255,0,85,0.12)" },
};

/* ─────────────────── SMALL COMPONENTS ─────────────────── */
const Pill = ({label,meta}) => (
  <span style={{background:meta.bg,color:meta.color,fontSize:11,fontWeight:600,padding:"3px 9px",borderRadius:20,display:"inline-flex",alignItems:"center",gap:5,whiteSpace:"nowrap"}}>
    {"dot" in meta && <span style={{width:6,height:6,borderRadius:"50%",background:meta.dot,flexShrink:0}}/>}
    {label}
  </span>
);

const Avatar = ({name,size=34,color}) => {
  const colors = ["#3B82F6","#8B5CF6","#EC4899","#14B8A6","#F59E0B","#22C55E"];
  const bg = color || colors[(name||"?").charCodeAt(0)%colors.length];
  const init = (name||"?").split(" ").map(n=>n[0]).join("").slice(0,2).toUpperCase();
  return <div style={{width:size,height:size,borderRadius:"50%",background:bg,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontWeight:700,fontSize:size*0.36,flexShrink:0}}>{init}</div>;
};

const Tag = ({label}) => (
  <span style={{background:"rgba(148,163,184,0.08)",color:C.textMid,fontSize:11,fontWeight:500,padding:"2px 8px",borderRadius:4,border:"1px solid rgba(148,163,184,0.12)"}}>{label}</span>
);

const StatCard = ({icon,label,value,color,bg}) => (
  <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:"18px 20px",display:"flex",alignItems:"center",gap:14}}>
    <div style={{width:44,height:44,borderRadius:12,background:bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>{icon}</div>
    <div>
      <p style={{color:C.textMid,fontSize:12,fontWeight:600,margin:"0 0 2px",textTransform:"uppercase",letterSpacing:.6}}>{label}</p>
      <p style={{fontSize:26,fontWeight:700,color,margin:0}}>{value}</p>
    </div>
  </div>
);

/* ─────────────────── INPUT COMPONENT ─────────────────── */
const Inp = ({label,type="text",value,onChange,placeholder,onKeyDown}) => (
  <div style={{marginBottom:16}}>
    <label style={{color:C.textMid,fontSize:11,fontWeight:600,letterSpacing:.8,textTransform:"uppercase",display:"block",marginBottom:6}}>{label}</label>
    <input
      type={type} value={value} onChange={onChange} onKeyDown={onKeyDown}
      placeholder={placeholder}
      style={{width:"100%",background:"rgba(255,255,255,0.04)",border:`1px solid ${C.border}`,borderRadius:10,padding:"11px 14px",color:C.text,fontSize:14,boxSizing:"border-box",outline:"none",fontFamily:"inherit"}}
    />
  </div>
);

/* ═══════════════════════════════════════════════════════════
   SCREEN 1 — ROLE SELECTION
═══════════════════════════════════════════════════════════ */
function RoleScreen({onSelect}) {
  return (
    <div style={{minHeight:"100vh",background:C.bg,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'DM Sans',sans-serif",padding:16}}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet"/>
      <div style={{width:"100%",maxWidth:480,textAlign:"center"}}>
        <div style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:70,height:70,background:"linear-gradient(135deg,#3B82F6,#8B5CF6)",borderRadius:20,fontSize:34,marginBottom:20}}>🎫</div>
        <h1 style={{color:C.text,fontSize:30,fontWeight:700,margin:"0 0 8px",letterSpacing:-.5}}>SupportDesk</h1>
        <p style={{color:C.textMid,fontSize:15,margin:"0 0 48px"}}>PS-16 · Customer Support Ticketing Portal</p>

        <p style={{color:C.textMid,fontSize:13,fontWeight:600,textTransform:"uppercase",letterSpacing:1.2,margin:"0 0 20px"}}>I am a</p>

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
          {[
            {role:"admin",   icon:"🛡️", title:"Admin",    desc:"Manage all tickets,\nassign agents, view analytics"},
            {role:"customer",icon:"👤", title:"Customer",  desc:"Raise support tickets\nand track your requests"},
          ].map(({role,icon,title,desc})=>(
            <button key={role} onClick={()=>onSelect(role)}
              style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:18,padding:"32px 20px",cursor:"pointer",transition:"all .2s",textAlign:"center",display:"flex",flexDirection:"column",alignItems:"center",gap:12}}
              onMouseEnter={e=>{e.currentTarget.style.borderColor=C.accent;e.currentTarget.style.background=C.accentDim;}}
              onMouseLeave={e=>{e.currentTarget.style.borderColor=C.border;e.currentTarget.style.background=C.surface;}}
            >
              <div style={{fontSize:40}}>{icon}</div>
              <div style={{color:C.text,fontSize:18,fontWeight:700}}>{title}</div>
              <div style={{color:C.textMid,fontSize:13,lineHeight:1.6,whiteSpace:"pre-line"}}>{desc}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   SCREEN 2 — LOGIN / SIGNUP
═══════════════════════════════════════════════════════════ */
function AuthScreen({role, onLogin, onBack}) {
  const [mode, setMode]     = useState("login"); // "login" | "signup"
  const [form, setForm]     = useState({name:"",email:"",username:"",password:"",confirmPassword:""});
  const [err, setErr]       = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");

  const f = (k) => (e) => setForm(p=>({...p,[k]:e.target.value}));

  const handleSignup = async () => {
    setErr(""); setSuccess("");
    if(!form.name||!form.username||!form.password||!form.email){setErr("All fields are required.");return;}
    if(form.password!==form.confirmPassword){setErr("Passwords do not match.");return;}
    if(form.password.length<6){setErr("Password must be at least 6 characters.");return;}
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/signup`,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({name:form.name,email:form.email,username:form.username,password:form.password,role}),
      });
      const data = await res.json();
      if(!res.ok) throw new Error(data.message||"Signup failed");
      setSuccess("Account created! Please log in.");
      setMode("login");
      setForm(p=>({...p,password:"",confirmPassword:"",name:"",email:""}));
    } catch(e){ setErr(e.message); }
    finally{ setLoading(false); }
  };

  const handleLogin = async () => {
    setErr(""); setSuccess("");
    if(!form.username||!form.password){setErr("Username and password required.");return;}
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/login`,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({username:form.username,password:form.password,role}),
      });
      const data = await res.json();
      if(!res.ok) throw new Error(data.message||"Invalid credentials");
      onLogin(data); // data = {id, name, username, email, role, token}
    } catch(e){ setErr(e.message); }
    finally{ setLoading(false); }
  };

  return (
    <div style={{minHeight:"100vh",background:C.bg,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'DM Sans',sans-serif",padding:16}}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet"/>
      <div style={{width:"100%",maxWidth:440}}>
        {/* Back */}
        <button onClick={onBack} style={{background:"none",border:"none",color:C.textMid,cursor:"pointer",fontSize:13,marginBottom:24,display:"flex",alignItems:"center",gap:6,padding:0}}>
          ← Back to role selection
        </button>

        {/* Header */}
        <div style={{textAlign:"center",marginBottom:28}}>
          <div style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:56,height:56,background:"linear-gradient(135deg,#3B82F6,#8B5CF6)",borderRadius:16,fontSize:26,marginBottom:14}}>
            {role==="admin"?"🛡️":"👤"}
          </div>
          <h1 style={{color:C.text,fontSize:24,fontWeight:700,margin:"0 0 4px"}}>
            {mode==="login"?"Sign In":"Create Account"}
          </h1>
          <p style={{color:C.textMid,fontSize:13,margin:0}}>
            {role==="admin"?"Admin Portal":"Customer Portal"} · SupportDesk
          </p>
        </div>

        {/* Card */}
        <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:20,padding:"30px 32px"}}>

          {/* Tab Switch */}
          <div style={{display:"flex",background:C.card,borderRadius:10,padding:4,marginBottom:24}}>
            {["login","signup"].map(m=>(
              <button key={m} onClick={()=>{setMode(m);setErr("");setSuccess("");}}
                style={{flex:1,padding:"9px",borderRadius:8,border:"none",cursor:"pointer",fontSize:13,fontWeight:600,transition:"all .2s",
                  background:mode===m?"linear-gradient(135deg,#3B82F6,#6366F1)":"transparent",
                  color:mode===m?"#fff":C.textMid}}>
                {m==="login"?"Sign In":"Sign Up"}
              </button>
            ))}
          </div>

          {success && <div style={{color:C.green,fontSize:12,background:C.greenDim,padding:"10px 12px",borderRadius:8,marginBottom:14,fontWeight:500}}>✅ {success}</div>}
          {err     && <div style={{color:C.red,  fontSize:12,background:C.redDim,  padding:"10px 12px",borderRadius:8,marginBottom:14,fontWeight:500}}>⚠️ {err}</div>}

          {mode==="signup" && (
            <>
              <Inp label="Full Name"  value={form.name}  onChange={f("name")}  placeholder="John Doe"/>
              <Inp label="Email"      type="email" value={form.email} onChange={f("email")} placeholder="you@example.com"/>
            </>
          )}

          <Inp label="Username" value={form.username} onChange={f("username")} placeholder="your_username"
            onKeyDown={e=>e.key==="Enter"&&mode==="login"&&handleLogin()}/>
          <Inp label="Password" type="password" value={form.password} onChange={f("password")} placeholder="••••••••"
            onKeyDown={e=>e.key==="Enter"&&mode==="login"&&handleLogin()}/>

          {mode==="signup" && (
            <Inp label="Confirm Password" type="password" value={form.confirmPassword} onChange={f("confirmPassword")} placeholder="••••••••"/>
          )}

          <button
            onClick={mode==="login"?handleLogin:handleSignup}
            disabled={loading}
            style={{width:"100%",background:loading?"rgba(59,130,246,.5)":"linear-gradient(135deg,#3B82F6,#6366F1)",border:"none",borderRadius:10,padding:"13px",color:"#fff",fontSize:15,fontWeight:700,cursor:loading?"not-allowed":"pointer",letterSpacing:.3,marginTop:4}}>
            {loading?"Please wait…":mode==="login"?"Sign In →":"Create Account →"}
          </button>

          <p style={{textAlign:"center",color:C.textDim,fontSize:12,marginTop:18,marginBottom:0}}>
            {mode==="login"?"Don't have an account? ":"Already have an account? "}
            <span onClick={()=>{setMode(mode==="login"?"signup":"login");setErr("");setSuccess("");}} style={{color:C.accent,cursor:"pointer",fontWeight:600}}>
              {mode==="login"?"Sign Up":"Sign In"}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────── TICKET TABLE ─────────────────── */
function TicketTable({tickets,user,onView,showCustomer,title,subtitle,allUsers=[]}) {
  if(!tickets.length) return <div style={{color:C.textMid,fontSize:14,padding:20,textAlign:"center"}}>No tickets found.</div>;
  return (
    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:16,overflow:"hidden"}}>
      {title&&<div style={{padding:"18px 22px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div><h2 style={{color:C.text,fontSize:15,fontWeight:700,margin:0}}>{title}</h2>{subtitle&&<p style={{color:C.textDim,fontSize:12,margin:"2px 0 0"}}>{subtitle}</p>}</div>
      </div>}
      <table style={{width:"100%",borderCollapse:"collapse"}}>
        <thead>
          <tr style={{background:"rgba(255,255,255,0.02)"}}>
            {["Ticket ID","Title","Category","Priority","Status","Assigned","Updated",""].map(h=>(
              <th key={h} style={{padding:"10px 16px",textAlign:"left",color:C.textDim,fontSize:11,fontWeight:600,letterSpacing:.6,textTransform:"uppercase",borderBottom:`1px solid ${C.border}`}}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tickets.map((t,i)=>(
            <tr key={t.id} style={{borderBottom:i<tickets.length-1?`1px solid ${C.border}`:"none",cursor:"pointer",transition:"background .12s"}}
              onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.025)"}
              onMouseLeave={e=>e.currentTarget.style.background="transparent"}
              onClick={()=>onView(t)}>
              <td style={{padding:"13px 16px",fontFamily:"'DM Mono',monospace",fontSize:12,color:C.accent,fontWeight:700}}>{t.id}</td>
              <td style={{padding:"13px 16px",color:C.text,fontSize:13,fontWeight:600,maxWidth:220}}>
                <div style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.title}</div>
                {showCustomer&&<div style={{color:C.textDim,fontSize:11,marginTop:2}}>{allUsers.find(u=>u.id===t.userId)?.name||"Unknown"}</div>}
              </td>
              <td style={{padding:"13px 16px",color:C.textMid,fontSize:12}}>{t.category}</td>
              <td style={{padding:"13px 16px"}}><Pill label={t.priority} meta={priorityMeta[t.priority]}/></td>
              <td style={{padding:"13px 16px"}}><Pill label={t.status}   meta={statusMeta[t.status]}/></td>
              <td style={{padding:"13px 16px",color:C.textMid,fontSize:12}}>{t.assignedTo||"—"}</td>
              <td style={{padding:"13px 16px",color:C.textDim,fontSize:11,whiteSpace:"nowrap"}}>{fmtShort(t.updatedAt)}</td>
              <td style={{padding:"13px 16px",color:C.accent,fontSize:12}}>View →</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ─────────────────── DETAIL VIEW ─────────────────── */
function DetailView({ticket,user,onBack,onStatusChange,onAssign,replyText,setReplyText,onReply,allTickets,allUsers}) {
  const cu = allUsers.find(u=>u.id===ticket.userId);
  const related = allTickets.filter(t=>t.id!==ticket.id&&t.userId===ticket.userId).slice(0,3);
  const timelineIcon = t=>({created:"🆕",status:"🔄",assigned:"👤",response:"💬"}[t]||"📌");

  return (
    <div>
      <button onClick={onBack} style={{background:"none",border:"none",color:C.accent,cursor:"pointer",fontSize:13,marginBottom:18,display:"flex",alignItems:"center",gap:6,padding:0,fontFamily:"inherit"}}>← Back to Tickets</button>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:18,gap:12,flexWrap:"wrap"}}>
        <div>
          <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:6,flexWrap:"wrap"}}>
            <span style={{color:C.accent,fontFamily:"'DM Mono',monospace",fontWeight:700,fontSize:14}}>{ticket.id}</span>
            <Pill label={ticket.status} meta={statusMeta[ticket.status]}/>
            <Pill label={ticket.priority} meta={priorityMeta[ticket.priority]}/>
          </div>
          <h1 style={{fontSize:20,fontWeight:700,color:C.text,margin:"0 0 4px"}}>{ticket.title}</h1>
          <p style={{color:C.textMid,fontSize:12,margin:0}}>Created {fmtDate(ticket.createdAt)} · Updated {fmtDate(ticket.updatedAt)}</p>
        </div>
        {user.role==="admin" && (
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            <select value={ticket.status} onChange={e=>onStatusChange(ticket.id,e.target.value)}
              style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:8,padding:"8px 12px",color:C.text,fontSize:12,fontFamily:"inherit"}}>
              {STATUSES.map(s=><option key={s}>{s}</option>)}
            </select>
            <select value={ticket.assignedTo||""} onChange={e=>onAssign(ticket.id,e.target.value)}
              style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:8,padding:"8px 12px",color:C.text,fontSize:12,fontFamily:"inherit"}}>
              <option value="">Unassigned</option>
              {AGENTS.map(a=><option key={a}>{a}</option>)}
            </select>
          </div>
        )}
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 300px",gap:18,alignItems:"start"}}>
        <div>
          {/* Description */}
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:24,marginBottom:14}}>
            <h3 style={{color:C.text,fontSize:14,fontWeight:700,margin:"0 0 12px"}}>📝 Description</h3>
            <p style={{color:C.textMid,fontSize:14,lineHeight:1.8,margin:"0 0 14px"}}>{ticket.description}</p>
            {ticket.tags?.length>0&&<div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{ticket.tags.map(t=><Tag key={t} label={t}/>)}</div>}
          </div>

          {/* Responses */}
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:24,marginBottom:14}}>
            <h3 style={{color:C.text,fontSize:15,fontWeight:700,margin:"0 0 18px"}}>💬 Conversation ({ticket.responses.length})</h3>
            {ticket.responses.length===0&&<p style={{color:C.textDim,fontSize:13}}>No responses yet.</p>}
            {ticket.responses.map((r,i)=>{
              const isAdmin=r.role==="admin";
              return (
                <div key={i} style={{display:"flex",gap:12,marginBottom:16,justifyContent:isAdmin?"flex-start":"flex-end"}}>
                  {isAdmin&&<Avatar name={r.by} size={34}/>}
                  <div style={{maxWidth:"78%"}}>
                    <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:5,justifyContent:isAdmin?"flex-start":"flex-end"}}>
                      <span style={{fontSize:12,fontWeight:700,color:isAdmin?"#3B82F6":"#22C55E"}}>{r.by}</span>
                      <span style={{fontSize:10,color:C.textDim}}>{fmtDate(r.at)}</span>
                    </div>
                    <div style={{background:isAdmin?"rgba(59,130,246,0.08)":"rgba(34,197,94,0.06)",border:`1px solid ${isAdmin?"rgba(59,130,246,0.2)":"rgba(34,197,94,0.15)"}`,borderRadius:isAdmin?"4px 14px 14px 14px":"14px 4px 14px 14px",padding:"12px 16px",color:"#CBD5E1",fontSize:13,lineHeight:1.7}}>{r.text}</div>
                  </div>
                  {!isAdmin&&<Avatar name={r.by} size={34}/>}
                </div>
              );
            })}
            {(user.role==="admin"||(user.role==="customer"&&!["Closed","Resolved"].includes(ticket.status)))&&(
              <div style={{marginTop:14,borderTop:`1px solid rgba(255,255,255,0.06)`,paddingTop:14}}>
                <textarea value={replyText} onChange={e=>setReplyText(e.target.value)} rows={3}
                  placeholder={user.role==="admin"?"Add an agent response…":"Reply to support agent…"}
                  style={{width:"100%",background:"rgba(255,255,255,0.03)",border:`1px solid rgba(255,255,255,0.1)`,borderRadius:10,padding:"10px 13px",color:C.text,fontSize:13,boxSizing:"border-box",resize:"vertical",outline:"none",fontFamily:"inherit"}}/>
                <button onClick={()=>onReply(ticket.id)} style={{marginTop:8,background:"linear-gradient(135deg,#3B82F6,#6366F1)",border:"none",padding:"9px 20px",borderRadius:8,color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer"}}>Send Reply</button>
              </div>
            )}
          </div>

          {/* Timeline */}
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:24}}>
            <h3 style={{color:C.text,fontSize:15,fontWeight:700,margin:"0 0 18px"}}>📋 Activity Timeline</h3>
            {[...ticket.timeline].reverse().map((item,i)=>(
              <div key={i} style={{display:"flex",gap:12,marginBottom:14}}>
                <div style={{width:30,height:30,borderRadius:"50%",background:"rgba(59,130,246,0.12)",border:"1px solid rgba(59,130,246,0.2)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,flexShrink:0}}>{timelineIcon(item.type)}</div>
                <div style={{paddingTop:3}}>
                  <p style={{fontSize:13,fontWeight:600,color:"#CBD5E1",margin:"0 0 2px"}}>{item.note}</p>
                  <p style={{fontSize:11,color:C.textDim,margin:0}}>by {item.by} · {fmtDate(item.at)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:20,marginBottom:14}}>
            <h3 style={{color:C.text,fontSize:13,fontWeight:700,margin:"0 0 14px",textTransform:"uppercase",letterSpacing:.6}}>Customer</h3>
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:14}}>
              <Avatar name={cu?.name||"?"} size={44}/>
              <div><div style={{fontWeight:700,fontSize:14,color:C.text}}>{cu?.name}</div><div style={{color:C.textDim,fontSize:12}}>{cu?.email}</div></div>
            </div>
          </div>
          {related.length>0&&(
            <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:20}}>
              <h3 style={{color:C.text,fontSize:13,fontWeight:700,margin:"0 0 14px",textTransform:"uppercase",letterSpacing:.6}}>Related Tickets</h3>
              {related.map(t=>(
                <div key={t.id} style={{padding:"8px 0",borderBottom:`1px solid rgba(255,255,255,0.05)`}}>
                  <div style={{fontSize:11,fontWeight:700,color:C.accent,fontFamily:"'DM Mono',monospace",marginBottom:3}}>{t.id}</div>
                  <div style={{fontSize:12,color:C.textMid,marginBottom:4}}>{t.title}</div>
                  <Pill label={t.status} meta={statusMeta[t.status]}/>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN APP
═══════════════════════════════════════════════════════════ */
export default function App() {
  // ── Auth state ──
  const [screen, setScreen]   = useState("role");   // "role" | "auth" | "app"
  const [roleChoice, setRoleChoice] = useState(null);
  const [user, setUser]       = useState(null);

  // ── App state ──
  const [tickets, setTickets] = useState(SEED_TICKETS);
  const [allUsers, setAllUsers] = useState([]);
  const [view, setView]       = useState("dashboard");
  const [selTicket, setSelTicket] = useState(null);
  const [showForm, setShowForm]   = useState(false);
  const [filterStatus, setFilterStatus]     = useState("All");
  const [filterPriority, setFilterPriority] = useState("All");
  const [searchQ, setSearchQ] = useState("");
  const [toast, setToast]     = useState(null);
  const [newTicket, setNewTicket] = useState({title:"",category:"Technical",priority:"Medium",description:"",tags:""});
  const [replyText, setReplyText] = useState("");
  const [aiChat, setAiChat]   = useState([]);
  const [aiQuery, setAiQuery] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const aiEndRef = useRef(null);

  useEffect(()=>{ if(aiEndRef.current) aiEndRef.current.scrollIntoView({behavior:"smooth"}); },[aiChat]);

  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3200); };

  /* ── Role selection → auth screen ── */
  const handleRoleSelect = (role) => { setRoleChoice(role); setScreen("auth"); };

  /* ── Login success ── */
  const handleLogin = (userData) => {
    setUser(userData);
    setScreen("app");
    // In real app, fetch tickets from backend:
    // fetch(`${API}/tickets`, { headers: { Authorization: `Bearer ${userData.token}` } })
    //   .then(r=>r.json()).then(setTickets);
  };

  /* ── Sign out ── */
  const handleSignOut = () => { setUser(null); setScreen("role"); setRoleChoice(null); setView("dashboard"); setSelTicket(null); };

  /* ── Screens ── */
  if(screen==="role")  return <RoleScreen onSelect={handleRoleSelect}/>;
  if(screen==="auth")  return <AuthScreen role={roleChoice} onLogin={handleLogin} onBack={()=>setScreen("role")}/>;

  /* ── App Logic ── */
  const myTickets = tickets.filter(t=>user?.role==="customer"?t.userId===user.id:true);
  const filtered  = myTickets.filter(t=>{
    const sm = filterStatus==="All"||t.status===filterStatus;
    const pm = filterPriority==="All"||t.priority===filterPriority;
    const qm = !searchQ||[t.id,t.title,t.description,t.category,...(t.tags||[])].join(" ").toLowerCase().includes(searchQ.toLowerCase());
    return sm&&pm&&qm;
  });
  const stats = {
    total:myTickets.length, open:myTickets.filter(t=>t.status==="Open").length,
    inP:myTickets.filter(t=>t.status==="In Progress").length,
    resolved:myTickets.filter(t=>["Resolved","Closed"].includes(t.status)).length,
    critical:myTickets.filter(t=>t.priority==="Critical").length,
  };

  const submitTicket = () => {
    if(!newTicket.title.trim()||!newTicket.description.trim()){showToast("Title and description required","err");return;}
    const idx = tickets.length+1;
    const id  = `TKT-${String(idx).padStart(3,"0")}`;
    const t   = {
      id, userId:user.id, title:newTicket.title, category:newTicket.category,
      priority:newTicket.priority, status:"Open", assignedTo:null,
      description:newTicket.description,
      tags:newTicket.tags.split(",").map(s=>s.trim()).filter(Boolean),
      createdAt:now(), updatedAt:now(),
      timeline:[{type:"created",by:user.name,at:now(),note:"Ticket created"}], responses:[],
    };
    setTickets(p=>[...p,t]);
    setShowForm(false);
    setNewTicket({title:"",category:"Technical",priority:"Medium",description:"",tags:""});
    showToast(`Ticket ${id} created!`);
    setView("tickets");
    // TODO: POST to ${API}/tickets with JWT header
  };

  const updateStatus = (tid,status) => {
    const n=now();
    setTickets(p=>p.map(t=>t.id===tid?{...t,status,updatedAt:n,timeline:[...t.timeline,{type:"status",by:user.name,at:n,note:`Status → ${status}`}]}:t));
    if(selTicket?.id===tid) setSelTicket(p=>({...p,status,updatedAt:n,timeline:[...p.timeline,{type:"status",by:user.name,at:n,note:`Status → ${status}`}]}));
    showToast(`Status → ${status}`);
  };

  const assignTicket = (tid,agent) => {
    const n=now();
    setTickets(p=>p.map(t=>t.id===tid?{...t,assignedTo:agent,updatedAt:n,timeline:[...t.timeline,{type:"assigned",by:user.name,at:n,note:`Assigned to ${agent}`}]}:t));
    if(selTicket?.id===tid) setSelTicket(p=>({...p,assignedTo:agent,updatedAt:n,timeline:[...p.timeline,{type:"assigned",by:user.name,at:n,note:`Assigned to ${agent}`}]}));
    showToast(`Assigned to ${agent}`);
  };

  const sendReply = (tid) => {
    if(!replyText.trim()) return;
    const resp={by:user.name,role:user.role,at:now(),text:replyText.trim()};
    const n=now();
    setTickets(p=>p.map(t=>t.id===tid?{...t,updatedAt:n,responses:[...t.responses,resp],timeline:[...t.timeline,{type:"response",by:user.name,at:n,note:"Response added"}]}:t));
    setSelTicket(p=>({...p,updatedAt:n,responses:[...p.responses,resp],timeline:[...p.timeline,{type:"response",by:user.name,at:n,note:"Response added"}]}));
    setReplyText(""); showToast("Reply sent!");
  };

  const runAISearch = async () => {
    if(!aiQuery.trim()) return;
    const userMsg = aiQuery.trim();
    setAiQuery(""); setAiLoading(true);
    const newHistory = [...aiChat,{role:"user",content:userMsg}];
    setAiChat(newHistory);
    const ticketContext = tickets.map(t=>`ID:${t.id} | Title:"${t.title}" | Category:${t.category} | Priority:${t.priority} | Status:${t.status}`).join("\n");
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,
          system:`You are an AI assistant for SupportDesk. Answer questions about tickets.\n\nTICKETS:\n${ticketContext}`,
          messages:newHistory}),
      });
      const data = await res.json();
      const reply = data.content?.map(b=>b.type==="text"?b.text:"").join("").trim()||"Sorry, couldn't process that.";
      setAiChat(p=>[...p,{role:"assistant",content:reply}]);
    } catch(e){ setAiChat(p=>[...p,{role:"assistant",content:"⚠️ Could not reach AI service."}]); }
    finally{ setAiLoading(false); }
  };

  const navItems = user.role==="admin"
    ? [["dashboard","📊","Dashboard"],["tickets","🎫","All Tickets"],["analytics","📈","Analytics"],["ai","🤖","AI Assistant"]]
    : [["dashboard","📊","Dashboard"],["tickets","🎫","My Tickets"],["new","➕","New Ticket"],["history","🕐","My History"],["ai","🤖","AI Assistant"]];

  /* ═══════════════ LAYOUT ═══════════════ */
  return (
    <div style={{display:"flex",minHeight:"100vh",fontFamily:"'DM Sans',sans-serif",background:C.bg}}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet"/>

      {toast && (
        <div style={{position:"fixed",top:20,right:20,zIndex:9999,background:toast.type==="ok"?"#022C22":"#3B0000",color:toast.type==="ok"?"#4ADE80":"#FCA5A5",border:`1px solid ${toast.type==="ok"?"#166534":"#7F1D1D"}`,padding:"12px 20px",borderRadius:12,fontSize:13,fontWeight:600,boxShadow:"0 8px 32px rgba(0,0,0,.5)",maxWidth:340}}>
          {toast.type==="ok"?"✅":"⚠️"} {toast.msg}
        </div>
      )}

      {/* SIDEBAR */}
      <div style={{width:220,background:C.surface,borderRight:`1px solid ${C.border}`,display:"flex",flexDirection:"column",flexShrink:0,minHeight:"100vh"}}>
        <div style={{padding:"22px 18px 14px",borderBottom:`1px solid ${C.border}`}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:34,height:34,background:"linear-gradient(135deg,#3B82F6,#8B5CF6)",borderRadius:9,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16}}>🎫</div>
            <div><div style={{color:C.text,fontWeight:700,fontSize:14}}>SupportDesk</div><div style={{color:C.textDim,fontSize:10}}>{user.role==="admin"?"Admin Portal":"Customer Portal"}</div></div>
          </div>
        </div>
        <nav style={{padding:"10px",flex:1}}>
          {navItems.map(([key,icon,label])=>(
            <div key={key} onClick={()=>{setView(key);if(key==="new")setShowForm(true);}}
              style={{display:"flex",alignItems:"center",gap:9,padding:"9px 12px",borderRadius:9,marginBottom:2,cursor:"pointer",
                background:view===key?"rgba(59,130,246,0.15)":"transparent",color:view===key?C.accent:C.textMid,
                fontSize:13,fontWeight:view===key?600:400,borderLeft:view===key?"2px solid "+C.accent:"2px solid transparent"}}>
              <span style={{fontSize:15}}>{icon}</span>{label}
              {key==="tickets"&&stats.open>0&&<span style={{marginLeft:"auto",background:C.redDim,color:C.red,fontSize:10,fontWeight:700,padding:"1px 6px",borderRadius:10}}>{stats.open}</span>}
            </div>
          ))}
        </nav>
        <div style={{padding:"12px 10px",borderTop:`1px solid ${C.border}`}}>
          <div style={{display:"flex",alignItems:"center",gap:10,padding:"8px 12px",marginBottom:6}}>
            <Avatar name={user.name} size={32}/>
            <div>
              <div style={{color:C.text,fontSize:12,fontWeight:600}}>{user.name}</div>
              <div style={{color:C.textDim,fontSize:10,textTransform:"capitalize"}}>{user.role}</div>
            </div>
          </div>
          <div onClick={handleSignOut} style={{display:"flex",alignItems:"center",gap:8,padding:"7px 12px",borderRadius:8,cursor:"pointer",color:"rgba(239,68,68,.6)",fontSize:12}}>🚪 Sign Out</div>
        </div>
      </div>

      {/* MAIN */}
      <div style={{flex:1,overflow:"auto",padding:"28px 30px"}}>

        {/* DASHBOARD */}
        {(view==="dashboard"||view==="new") && (
          <div>
            <div style={{marginBottom:26}}>
              <h1 style={{fontSize:22,fontWeight:700,color:C.text,margin:"0 0 4px"}}>Welcome, {user.name.split(" ")[0]} 👋</h1>
              <p style={{color:C.textMid,margin:0,fontSize:13}}>{user.role==="admin"?"Full portal overview":"Your personal support dashboard"}</p>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:12,marginBottom:26}}>
              <StatCard icon="🎫" label="Total"      value={stats.total}    color={C.accent} bg={C.accentDim}/>
              <StatCard icon="🔴" label="Open"       value={stats.open}     color={C.red}    bg={C.redDim}/>
              <StatCard icon="🟡" label="In Progress" value={stats.inP}     color={C.amber}  bg={C.amberDim}/>
              <StatCard icon="✅" label="Resolved"   value={stats.resolved} color={C.green}  bg={C.greenDim}/>
              <StatCard icon="⚡" label="Critical"   value={stats.critical} color="#FF0055"  bg="rgba(255,0,85,0.10)"/>
            </div>
            {user.role==="customer" && showForm && (
              <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:26,marginBottom:24}}>
                <h2 style={{color:C.text,fontSize:16,fontWeight:700,margin:"0 0 20px"}}>🎫 Raise New Support Ticket</h2>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:14,marginBottom:14}}>
                  <div style={{gridColumn:"span 3"}}>
                    <label style={{color:C.textMid,fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:.6,display:"block",marginBottom:6}}>Issue Title *</label>
                    <input value={newTicket.title} onChange={e=>setNewTicket(p=>({...p,title:e.target.value}))} placeholder="Brief, clear description" style={{width:"100%",background:C.surface,border:`1px solid ${C.border}`,borderRadius:9,padding:"10px 13px",color:C.text,fontSize:14,boxSizing:"border-box",outline:"none",fontFamily:"inherit"}}/>
                  </div>
                  <div>
                    <label style={{color:C.textMid,fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:.6,display:"block",marginBottom:6}}>Category</label>
                    <select value={newTicket.category} onChange={e=>setNewTicket(p=>({...p,category:e.target.value}))} style={{width:"100%",background:C.surface,border:`1px solid ${C.border}`,borderRadius:9,padding:"10px 13px",color:C.text,fontSize:14,boxSizing:"border-box",fontFamily:"inherit"}}>
                      {CATEGORIES.map(c=><option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{color:C.textMid,fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:.6,display:"block",marginBottom:6}}>Priority</label>
                    <select value={newTicket.priority} onChange={e=>setNewTicket(p=>({...p,priority:e.target.value}))} style={{width:"100%",background:C.surface,border:`1px solid ${C.border}`,borderRadius:9,padding:"10px 13px",color:C.text,fontSize:14,boxSizing:"border-box",fontFamily:"inherit"}}>
                      {PRIORITIES.map(p=><option key={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{color:C.textMid,fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:.6,display:"block",marginBottom:6}}>Tags (comma-sep)</label>
                    <input value={newTicket.tags} onChange={e=>setNewTicket(p=>({...p,tags:e.target.value}))} placeholder="login, payment, app" style={{width:"100%",background:C.surface,border:`1px solid ${C.border}`,borderRadius:9,padding:"10px 13px",color:C.text,fontSize:14,boxSizing:"border-box",outline:"none",fontFamily:"inherit"}}/>
                  </div>
                  <div style={{gridColumn:"span 3"}}>
                    <label style={{color:C.textMid,fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:.6,display:"block",marginBottom:6}}>Description *</label>
                    <textarea value={newTicket.description} onChange={e=>setNewTicket(p=>({...p,description:e.target.value}))} rows={4} placeholder="Describe your issue in detail…" style={{width:"100%",background:C.surface,border:`1px solid ${C.border}`,borderRadius:9,padding:"10px 13px",color:C.text,fontSize:14,boxSizing:"border-box",resize:"vertical",outline:"none",fontFamily:"inherit"}}/>
                  </div>
                </div>
                <div style={{display:"flex",gap:10}}>
                  <button onClick={submitTicket} style={{background:"linear-gradient(135deg,#3B82F6,#6366F1)",border:"none",padding:"10px 24px",borderRadius:9,color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer"}}>Submit Ticket</button>
                  <button onClick={()=>{setShowForm(false);setView("dashboard");}} style={{background:C.surface,border:`1px solid ${C.border}`,padding:"10px 20px",borderRadius:9,color:C.textMid,fontSize:14,cursor:"pointer"}}>Cancel</button>
                </div>
              </div>
            )}
            {user.role==="customer"&&!showForm&&(
              <button onClick={()=>setShowForm(true)} style={{marginBottom:22,background:"linear-gradient(135deg,#3B82F6,#6366F1)",border:"none",padding:"10px 22px",borderRadius:10,color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer"}}>➕ Raise New Ticket</button>
            )}
            <TicketTable tickets={myTickets.slice().reverse().slice(0,6)} user={user} onView={t=>{setSelTicket(t);setView("detail");}} showCustomer={user.role==="admin"} title="Recent Tickets" subtitle="Last 6 updated" allUsers={allUsers}/>
          </div>
        )}

        {/* TICKETS LIST */}
        {view==="tickets" && (
          <div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
              <div><h1 style={{fontSize:20,fontWeight:700,color:C.text,margin:"0 0 3px"}}>{user.role==="admin"?"All Tickets":"My Tickets"}</h1><p style={{color:C.textMid,margin:0,fontSize:13}}>{filtered.length} ticket{filtered.length!==1?"s":""}</p></div>
              {user.role==="customer"&&<button onClick={()=>{setShowForm(true);setView("dashboard");}} style={{background:"linear-gradient(135deg,#3B82F6,#6366F1)",border:"none",padding:"9px 18px",borderRadius:9,color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer"}}>+ New Ticket</button>}
            </div>
            <div style={{display:"flex",gap:10,marginBottom:18,flexWrap:"wrap"}}>
              <input value={searchQ} onChange={e=>setSearchQ(e.target.value)} placeholder="🔍  Search tickets…" style={{flex:1,minWidth:200,background:C.card,border:`1px solid ${C.border}`,borderRadius:9,padding:"9px 13px",color:C.text,fontSize:13,outline:"none",fontFamily:"inherit"}}/>
              <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:9,padding:"9px 12px",color:C.textMid,fontSize:13,fontFamily:"inherit"}}>
                <option>All</option>{STATUSES.map(s=><option key={s}>{s}</option>)}
              </select>
              <select value={filterPriority} onChange={e=>setFilterPriority(e.target.value)} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:9,padding:"9px 12px",color:C.textMid,fontSize:13,fontFamily:"inherit"}}>
                <option>All</option>{PRIORITIES.map(p=><option key={p}>{p}</option>)}
              </select>
            </div>
            <TicketTable tickets={filtered} user={user} onView={t=>{setSelTicket(t);setView("detail");}} showCustomer={user.role==="admin"} title={null} allUsers={allUsers}/>
          </div>
        )}

        {/* TICKET DETAIL */}
        {view==="detail" && selTicket && (
          <DetailView ticket={selTicket} user={user} allUsers={allUsers}
            onBack={()=>setView("tickets")} onStatusChange={updateStatus} onAssign={assignTicket}
            replyText={replyText} setReplyText={setReplyText} onReply={sendReply} allTickets={tickets}/>
        )}

        {/* MY HISTORY (customer) */}
        {view==="history" && user.role==="customer" && (
          <div>
            <h1 style={{fontSize:20,fontWeight:700,color:C.text,margin:"0 0 4px"}}>My Ticket History</h1>
            <p style={{color:C.textMid,fontSize:13,margin:"0 0 24px"}}>Complete history of all tickets you've raised</p>
            {tickets.filter(t=>t.userId===user.id).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).map(t=>(
              <div key={t.id} onClick={()=>{setSelTicket(t);setView("detail");}} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:"18px 22px",marginBottom:12,cursor:"pointer"}}
                onMouseEnter={e=>e.currentTarget.style.borderColor=C.borderHover} onMouseLeave={e=>e.currentTarget.style.borderColor=C.border}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                  <div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}>
                    <span style={{color:C.accent,fontWeight:700,fontSize:13,fontFamily:"'DM Mono',monospace"}}>{t.id}</span>
                    <Pill label={t.status} meta={statusMeta[t.status]}/>
                    <Pill label={t.priority} meta={priorityMeta[t.priority]}/>
                  </div>
                  <span style={{color:C.textDim,fontSize:11}}>{fmtDate(t.createdAt)}</span>
                </div>
                <div style={{color:C.text,fontSize:14,fontWeight:600,marginBottom:4}}>{t.title}</div>
                <div style={{color:C.textMid,fontSize:12}}>{t.description.slice(0,120)}{t.description.length>120?"…":""}</div>
              </div>
            ))}
          </div>
        )}

        {/* ANALYTICS (admin) */}
        {view==="analytics" && user.role==="admin" && (
          <div>
            <h1 style={{fontSize:20,fontWeight:700,color:C.text,margin:"0 0 4px"}}>Analytics</h1>
            <p style={{color:C.textMid,fontSize:13,margin:"0 0 24px"}}>Ticket metrics and resolution insights</p>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18}}>
              {[
                ["By Status",   STATUSES,   s=>tickets.filter(t=>t.status===s).length,   s=>statusMeta[s].color],
                ["By Priority", PRIORITIES, p=>tickets.filter(t=>t.priority===p).length, p=>priorityMeta[p].color],
                ["By Category", CATEGORIES, c=>tickets.filter(t=>t.category===c).length, ()=>C.accent],
              ].map(([title,items,counter,colorFn])=>{
                const max=Math.max(1,...items.map(counter));
                return (
                  <div key={title} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:22}}>
                    <h3 style={{color:C.text,fontSize:14,fontWeight:700,margin:"0 0 18px"}}>{title}</h3>
                    {items.map(item=>{
                      const count=counter(item); const pct=(count/max)*100;
                      return (
                        <div key={item} style={{marginBottom:12}}>
                          <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                            <span style={{color:C.textMid,fontSize:12}}>{item}</span>
                            <span style={{color:colorFn(item),fontSize:12,fontWeight:700}}>{count}</span>
                          </div>
                          <div style={{background:"rgba(255,255,255,0.04)",borderRadius:4,height:6}}>
                            <div style={{width:`${pct}%`,height:"100%",borderRadius:4,background:colorFn(item),transition:"width .4s"}}/>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* AI ASSISTANT */}
        {view==="ai" && (
          <div style={{display:"flex",flexDirection:"column",height:"calc(100vh - 100px)"}}>
            <div style={{marginBottom:20}}>
              <h1 style={{fontSize:20,fontWeight:700,color:C.text,margin:"0 0 4px"}}>🤖 AI Ticket Assistant</h1>
              <p style={{color:C.textMid,fontSize:13,margin:0}}>Ask in natural language to find, analyse, or summarise tickets</p>
            </div>
            <div style={{flex:1,overflowY:"auto",background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:20,marginBottom:14,minHeight:200}}>
              {aiChat.length===0&&<div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100%",gap:12,opacity:.5}}><div style={{fontSize:40}}>🤖</div><div style={{color:C.textMid,fontSize:14,textAlign:"center"}}>Ask me anything about your tickets.</div></div>}
              {aiChat.map((m,i)=>(
                <div key={i} style={{display:"flex",gap:10,marginBottom:16,justifyContent:m.role==="user"?"flex-end":"flex-start"}}>
                  {m.role==="assistant"&&<div style={{width:30,height:30,borderRadius:"50%",background:"linear-gradient(135deg,#3B82F6,#8B5CF6)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,flexShrink:0}}>🤖</div>}
                  <div style={{maxWidth:"75%",background:m.role==="user"?"linear-gradient(135deg,#3B82F6,#6366F1)":C.surface,color:m.role==="user"?"#fff":C.text,padding:"10px 14px",borderRadius:m.role==="user"?"14px 14px 4px 14px":"14px 14px 14px 4px",fontSize:13,lineHeight:1.7,whiteSpace:"pre-wrap",border:m.role==="assistant"?`1px solid ${C.border}`:"none"}}>{m.content}</div>
                  {m.role==="user"&&<Avatar name={user.name} size={30}/>}
                </div>
              ))}
              {aiLoading&&<div style={{display:"flex",gap:10}}><div style={{width:30,height:30,borderRadius:"50%",background:"linear-gradient(135deg,#3B82F6,#8B5CF6)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>🤖</div><div style={{background:C.surface,border:`1px solid ${C.border}`,padding:"12px 16px",borderRadius:"14px 14px 14px 4px",display:"flex",gap:5,alignItems:"center"}}>{[0,1,2].map(i=><div key={i} style={{width:7,height:7,borderRadius:"50%",background:C.accent,animation:"pulse 1.2s infinite",animationDelay:`${i*0.2}s`}}/>)}</div></div>}
              <div ref={aiEndRef}/>
            </div>
            <style>{`@keyframes pulse{0%,100%{opacity:.3}50%{opacity:1}}`}</style>
            <div style={{display:"flex",gap:10}}>
              <input value={aiQuery} onChange={e=>setAiQuery(e.target.value)} onKeyDown={e=>e.key==="Enter"&&!aiLoading&&runAISearch()} placeholder="Ask about tickets…" style={{flex:1,background:C.card,border:`1px solid ${C.borderHover}`,borderRadius:12,padding:"12px 16px",color:C.text,fontSize:14,outline:"none",fontFamily:"inherit"}}/>
              <button onClick={runAISearch} disabled={aiLoading||!aiQuery.trim()} style={{background:aiLoading||!aiQuery.trim()?"rgba(59,130,246,.3)":"linear-gradient(135deg,#3B82F6,#6366F1)",border:"none",padding:"12px 22px",borderRadius:12,color:"#fff",fontSize:14,fontWeight:700,cursor:aiLoading?"not-allowed":"pointer"}}>
                {aiLoading?"…":"Ask AI"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
