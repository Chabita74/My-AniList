const KEY = "mi_anime_list_v1";
const THEME_KEY = "mi_anime_theme_v1";
const ACTIVITY_KEY = "mi_anime_monthly_activity_v1";
const ACTIVITY_START = "2026-11";

const defaultData = [
  {id:1,name:"Frieren",type:"Anime",status:"Completado",genre:"Fantasía",chapters:28,initial:9.0,current:9.5,watched:28,image:"",notes:"Una obra de arte.",episodeScores:[9,9.5,9,9.5],aspects:{premisa:9.2,historia:9.5,personajes:9.4,musica:9.0,animacion:9.7}},
  {id:2,name:"Jujutsu Kaisen",type:"Anime",status:"Completado",genre:"Acción",chapters:47,initial:8.2,current:9.2,watched:47,image:"",notes:"Muy buena animación."},
  {id:3,name:"Toradora!",type:"Anime",status:"Completado",genre:"Romance",chapters:25,initial:8.5,current:9.0,watched:25,image:"",notes:"Hermoso final."},
  {id:4,name:"Steins;Gate",type:"Anime",status:"Completado",genre:"Ciencia Ficción",chapters:24,initial:9.2,current:9.8,watched:24,image:"",notes:"Una locura."},
  {id:5,name:"Berserk (1997)",type:"Anime",status:"Dropeado",genre:"Acción",chapters:25,initial:7.2,current:"",watched:3,image:"",notes:"No me enganchó."},
  {id:6,name:"Kimi ni Todoke",type:"Anime",status:"Pausado",genre:"Romance",chapters:25,initial:8.0,current:"",watched:8,image:"",notes:"Lo retomaré."},
  {id:7,name:"Haikyuu!!",type:"Anime",status:"Viendo",genre:"Spokon",chapters:85,initial:8.8,current:"",watched:32,image:"",notes:"",episodeScores:Array(32).fill(""),aspects:{}},
  {id:8,name:"Death Note",type:"Anime",status:"Completado",genre:"Drama / Misterio",chapters:37,initial:8.4,current:9.0,watched:37,image:"",notes:"Un clásico."},
  {id:9,name:"Kaguya-sama",type:"Anime",status:"Completado",genre:"Comedia / Slice of Life",chapters:36,initial:8.1,current:8.9,watched:36,image:"",notes:"Risas aseguradas."},
  {id:10,name:"86",type:"Anime",status:"Completado",genre:"Ciencia Ficción",chapters:23,initial:8.6,current:9.1,watched:23,image:"",notes:"Muy épico."},
  {id:11,name:"Your Lie in April",type:"Anime",status:"Completado",genre:"Romance",chapters:22,initial:8.8,current:9.6,watched:22,image:"",notes:"Me hizo llorar.",aspects:{premisa:8.5,historia:9.5,personajes:9.2,musica:10,animacion:9.2}},
  {id:12,name:"Made in Abyss",type:"Anime",status:"Pausado",genre:"Fantasía",chapters:26,initial:8.7,current:"",watched:7,image:"",notes:"Muy pesado emocionalmente."}
];

const defaultTheme = {
  preset: "dark",
  accent: "#6ea8ff",
  accent2: "#9d7cff",
  bg: "#07101f",
  panel: "#0c182b",
  fontSize: "17px"
};

let data = JSON.parse(localStorage.getItem(KEY) || "null") || defaultData;
let monthlyActivity = JSON.parse(localStorage.getItem(ACTIVITY_KEY) || "null") || {};
let theme = JSON.parse(localStorage.getItem(THEME_KEY) || "null") || defaultTheme;
let currentView = localStorage.getItem("mi_anime_last_view") || "inicio";
let lastSnapshot = null;
let lastActionLabel = "";

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));

function applyTheme(){
  document.documentElement.className="theme-"+(theme.preset||"dark");
  document.documentElement.style.setProperty("--accent", theme.accent || "#6ea8ff");
  document.documentElement.style.setProperty("--accent2", theme.accent2 || "#9d7cff");
  document.documentElement.style.setProperty("--bg", theme.bg || "#07101f");
  document.documentElement.style.setProperty("--panel", theme.panel || "#0c182b");
  document.documentElement.style.setProperty("--base-font-size", theme.fontSize || "17px");
  localStorage.setItem(THEME_KEY, JSON.stringify(theme));
}
applyTheme();

function save(){
  localStorage.setItem(KEY, JSON.stringify(data));
  localStorage.setItem(ACTIVITY_KEY, JSON.stringify(monthlyActivity));
}
function monthKey(date=new Date()){
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;
}
function recordWatchedActivity(amount,type="Anime"){
  const delta=Math.max(0,Math.floor(Number(amount)||0));
  if(type!=="Anime" || delta===0) return;
  const key=monthKey();
  if(key<ACTIVITY_START) return;
  monthlyActivity[key]=(Number(monthlyActivity[key])||0)+delta;
}
function monthlyActivityRows(){
  const [startYear,startMonth]=ACTIVITY_START.split("-").map(Number);
  const now=new Date(), endYear=now.getFullYear(), endMonth=now.getMonth()+1;
  const rows=[]; let y=startYear, m=startMonth;
  while(y<endYear || (y===endYear && m<=endMonth)){
    const key=`${y}-${String(m).padStart(2,"0")}`;
    const label=new Date(y,m-1,1).toLocaleDateString("es-AR",{month:"long",year:"numeric"}).replace(" de "," ");
    rows.push({key,label:label.charAt(0).toLocaleUpperCase("es-AR")+label.slice(1),value:Number(monthlyActivity[key])||0});
    if(++m>12){m=1;y++;}
  }
  return rows;
}

function avg(arr){ const n=arr.filter(x=>typeof x==="number"&&!Number.isNaN(x)); return n.length ? n.reduce((a,b)=>a+b,0)/n.length : 0; }
function scoredValue(v){
  if(v==="" || v===null || v===undefined) return null;
  const n=Number(v);
  return Number.isFinite(n)?n:null;
}
function aspectKeysFor(x){
  return x?.type === "Manga" ? ["premisa","historia","personajes","animacion"] : ["premisa","historia","personajes","musica","animacion"];
}
function aspectName(k,x){ return {premisa:"Premisa",historia:"Historia",personajes:"Personajes",musica:"Música",animacion:x?.type==="Manga"?"Art work":"Animación",capitulo:"Capítulo"}[k]||k; }
function aspectLabelsFor(x){
  return x.type==="Manga"
    ? {premisa:"Premisa",historia:"Historia (desarrollo)",personajes:"Personajes",animacion:"Art work"}
    : {premisa:"Premisa",historia:"Historia (desarrollo)",personajes:"Personajes",musica:"Música",animacion:"Animación"};
}
function finalScore(x){
  const aspectKeys=aspectKeysFor(x);
  const aspectScores=aspectKeys.map(k=>scoredValue(x.aspects?.[k])).filter(v=>v!==null);
  const chapterScores=(x.episodeScores||[]).map(scoredValue).filter(v=>v!==null);
  const components=[...aspectScores];
  if(chapterScores.length) components.push(avg(chapterScores));
  return components.length ? avg(components) : null;
}
function canAutoFinalize(x){
  const aspectKeys=aspectKeysFor(x);
  const allAspects=aspectKeys.every(k=>scoredValue(x.aspects?.[k])!==null);
  const chapterScores=(x.episodeScores||[]).map(scoredValue).filter(v=>v!==null);
  return allAspects && chapterScores.length>0;
}
function autoSetFinalScore(x){
  if(!isCompletedStatus(x.status)||!canAutoFinalize(x)) return false;
  const score=finalScore(x); if(score===null) return false;
  x.score=Number(score.toFixed(1)); return true;
}
function isCompletedStatus(status){ return status === "Completado" || status === "Completado (Rewatch)"; }
function isWatchingStatus(status){ return status === "Viendo" || status === "Viendo (Rewatch)"; }
function scoreClass(n){ return n>=8 ? "high" : n>=6 ? "mid" : "low"; }

const SCORE_DESCRIPTIONS={
  premisa:["Ridícula","Insufrible","Cliché total","Flojo concepto","Simple","Pasable","Disfrutable","Muy sólida","Excelente","Pionera"],
  historia:["Llena de huecos argumentales","Forzada","Genérica y predecible","Pierde a mitad de camino","Meh","Lineal y funcional","Bien construida y buen ritmo","Atrapante","Gran producción e impacto","Narrativamente perfecta"],
  personajes:["Insoportables","Totalmente planos","Arquetipos sin evolución","Fuerzan la trama","Sin más","Cumplen","Buenas dinámicas","Memorables y buen desarrollo","Icónicos y profundos","Inolvidables"],
  musica:["Inescuchable","Mala","Sin impacto","No acompaña","Meh","Cumple","Escuchable","Muy buena","Excelente","Impecable"],
  animacion:["Deforme y PNG en exceso","Pobre","Muy mala","Mala","Mínimo aceptable","Fluida pero con planos dudosos","Cumple con creces","Muy buena calidad","Arte","Cine"],
  capitulo:["Absoluto relleno","Desastroso","Paja total","Malo","No genera nada","Se deja ver","Bueno","Muy bueno","Genial","Histórico"]
};
function scoreDescription(key,value){
  const n=Number(value);
  if(!Number.isFinite(n) || n<1 || n>10) return "";
  const index=n===10?9:Math.floor(n)-1;
  return SCORE_DESCRIPTIONS[key]?.[index]||"";
}
function scoreTooltip(key,value,type){
  const desc=scoreDescription(key,value);
  if(!desc) return "";
  const n=Number(value);
  const shown=Number.isInteger(n)?String(n):n.toFixed(1).replace(".",",");
  const labels={premisa:"Premisa",historia:"Historia",personajes:"Personajes",musica:"Música",animacion:type==="Manga"?"Art work":"Animación",capitulo:"Capítulo"};
  return `${shown}: ${labels[key]||key} ${desc}`;
}
function preliminaryScore(x){ return finalScore(x); }
function preliminaryMarkup(x){
  const score=preliminaryScore(x);
  if(score===null) return `<span class="preliminary-score empty"><span class="preliminary-label">Nota preliminar</span>—</span>`;
  return `<span class="preliminary-score"><span class="preliminary-label">Nota preliminar</span><b>${score.toFixed(1)}</b><span>/ 10</span></span>`;
}
function cover(item){ return item.image ? `<img src="${esc(item.image)}" alt="">` : `<div class="placeholder">✦</div>`; }

function counts(){
  const completados=data.filter(x=>isCompletedStatus(x.status)).length;
  const dropeados=data.filter(x=>x.status==="Dropeado").length;
  const pausados=data.filter(x=>x.status==="Pausado").length;
  const viendo=data.filter(x=>isWatchingStatus(x.status)).length;
  const pendientes=data.filter(x=>x.status==="Pendiente").length;
  const vistos=completados+dropeados+pausados;
  const dropRate = vistos > 0 ? ((dropeados / vistos) * 100).toFixed(1) : "0.0";
  return {Vistos:vistos,Completado:completados,Dropeado:dropeados,Pausado:pausados,Viendo:viendo,Pendiente:pendientes,DropRate:dropRate};
}
function genreList(x){return x.genres&&x.genres.length?x.genres:[x.genre].filter(Boolean);}
function genres(){ return ["Acción","Romance","Spokon","Comedia / Slice of Life","Ciencia Ficción","Drama / Misterio","Fantasía","Ecchi"]; }
function normalizeItem(x){
  if(!Array.isArray(x.episodeScores)) x.episodeScores=[];
  if(!x.aspects) x.aspects={};
  const m=String(x.status||"").match(/^(.*) \(Rewatch\)$/);
  if(m){x.status=m[1];x.rewatches=Math.max(1,Number(x.rewatches)||0);}
  x.rewatches=Number(x.rewatches)||0;
  if(!Array.isArray(x.genres)) x.genres=x.genre?[x.genre]:[];
  if(x.score===undefined){const v=(x.current!==""&&x.current!=null)?x.current:x.initial;x.score=(v===""||v==null)?"":Number(v);}
  delete x.initial;delete x.current;
  return x;
}
data=data.map(normalizeItem);
save();

function renderGenreNav(){
  $("#genreNav").innerHTML=genres().map(g=>`<button class="nav-btn" data-genre="${esc(g)}">• <span>${esc(g)}</span></button>`).join("");
  document.querySelectorAll("[data-genre]").forEach(b=>b.onclick=()=>renderGenre(b.dataset.genre));
}
function setActive(view){ document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.view===view)); }
function bindNav(){ document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>navigate(b.dataset.view)); }
function navigate(view){
  currentView=view; localStorage.setItem("mi_anime_last_view",view); setActive(view); window.scrollTo({top:0,behavior:"smooth"});
  const titles={inicio:"Mi colección",todos:"Todos los registros",completados:"Completados",dropeados:"Dropeados",viendo:"Viendo",pausados:"Pausados",pendientes:"Pendientes",desglose:"Desglose de capítulos",configuracion:"Configuración Estética",notas:"Notas de apartados"};
  $("#pageTitle").textContent=titles[view]||"Mi colección";
  if(view==="inicio") renderHome(); 
  else if(view==="configuracion") renderConfigView();
  else if(view==="notas") renderNotes(); 
  else if(view==="desglose") renderBreakdownIndex(); 
  else renderList(view);
}

function renderHome(){
  const c=counts();
  const sc=data.map(x=>Number(x.score)).filter(n=>n>0);
  const avgScore=sc.length?(sc.reduce((a,b)=>a+b,0)/sc.length).toFixed(1):"—";
  const totalEps=data.filter(x=>x.type==="Anime").reduce((n,x)=>n+(Number(x.watched)||0),0);
  const watching=data.filter(x=>isWatchingStatus(x.status)).sort((a,b)=>(b.updated||b.id)-(a.updated||a.id)).slice(0,4);
  const watchingPanel=watching.length?`<div class="panel"><div class="panel-head"><div class="panel-title">▶ Continuar viendo</div><span class="muted">${watching.length} en curso</span></div><div class="cards">${watching.map(card).join("")}</div></div>`:"";
  const recent=[...data].sort((a,b)=>b.id-a.id).slice(0,4);
  const completedRows=data.filter(x=>isCompletedStatus(x.status));
  const totalCompleted=completedRows.length;
  const gs=genres().map(g=>({g,n:completedRows.filter(x=>genreList(x).includes(g)).length})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n);
  
  const quick=[
    ["todos","▦","Todos",data.length],
    ["completados","✓","Completados",c.Completado],
    ["dropeados","×","Dropeados",c.Dropeado],
    ["viendo","▶","Viendo",c.Viendo],
    ["pausados","Ⅱ","Pausados",c.Pausado],
    ["pendientes","◷","Pendientes",c.Pendiente],
    ["desglose","▤","Desglose",data.filter(hasBreakdown).length]
  ];
  const quickHtml=quick.map(([view,icon,label,count])=>`<button class="quick-access" data-quick-view="${view}"><span class="quick-icon">${icon}</span><span><b>${label}</b><small>${count}</small></span></button>`).join('');
  const cards=recent.length?recent.map(card).join(""):`<div class="empty">Todavía no tenés registros.</div>`;

  // Ritmo mensual real: capítulos de anime registrados como vistos.
  const monthData = monthlyActivityRows();
  const maxM = Math.max(1,...monthData.map(x=>x.value));
  const trackerHtml = `
    <div class="panel tracker-widget">
      <div class="panel-head">
        <div>
          <div class="panel-title">📊 Ritmo de Visualización Mensual</div>
          <div class="muted">Capítulos de anime registrados como vistos desde noviembre de 2026.</div>
        </div>
      </div>
      <div class="tracker-months">
        ${monthData.map(d=>`
          <div class="month-col" title="${d.value} capítulos vistos en ${d.label}">
            <div class="month-bar-wrap">
              <div class="month-bar-fill" style="height:${d.value===0?0:Math.max(4,(d.value/maxM)*100)}%"></div>
            </div>
            <span class="month-val">${d.value}</span>
            <span class="month-name">${esc(d.label)}</span>
          </div>
        `).join('')}
      </div>
    </div>`;

  $("#content").innerHTML=`
    <div class="hero">
      <div class="statbar">
        ${stat("◉","Vistos",c.Vistos,"cyan")}
        ${stat("✓","Completados",c.Completado,"green")}
        ${stat("×","Dropeados",c.Dropeado,"red")}
        ${stat("%","Tasa Drop",c.DropRate + "%","red")}
        ${stat("Ⅱ","Pausados",c.Pausado,"purple")}
        ${stat("▶","Viendo",c.Viendo,"blue")}
        ${stat("◷","Pendientes",c.Pendiente,"yellow")}
        ${stat("★","Nota media",avgScore,"yellow")}
        ${stat("▤","Caps. vistos",totalEps,"cyan")}
      </div>
    </div>

    ${trackerHtml}

    <div class="home-lobby-layout">
      <div class="lobby-left-col">${watchingPanel}
        <div class="panel">
          <div class="panel-head"><div class="panel-title">Últimos Registros Guardados</div><span class="muted">${data.length} obras</span></div>
          <div class="cards">${cards}</div>
        </div>
      </div>
      <div class="lobby-right-col">
        <div class="panel genre-chart-panel">
          <div class="panel-head"><div><div class="panel-title">Géneros de tus Completados</div><div class="muted">Distribución sobre ${totalCompleted} completados</div></div></div>
          ${genrePieMarkup(gs,gs.reduce((a,r)=>a+r.n,0))}
        </div>
      </div>
    </div>`;

  document.querySelectorAll("[data-quick-view]").forEach(b=>b.onclick=()=>navigate(b.dataset.quickView));
  bindPieInteractions();
  bindRows();
}

function renderConfigView(){
  $("#content").innerHTML = `
    <div class="panel">
      <div class="panel-title">⚙ Personalización de la Interfaz</div>
      <p class="muted">Elegí el color de acento y ajustá la fuente general para dejar la app a tu gusto exacto.</p>

      <div class="config-grid">
        <div class="config-card">
          <b style="font-size:1.05rem">Colores Principales</b>
          <div class="color-picker-row"><label>Tema</label><select id="presetSelect"><option value="dark" ${(theme.preset||"dark")==="dark"?"selected":""}>Oscuro</option><option value="amoled" ${theme.preset==="amoled"?"selected":""}>AMOLED (negro)</option><option value="light" ${theme.preset==="light"?"selected":""}>Claro</option></select></div>
          <div class="color-picker-row">
            <label>Color Primario / Acento</label>
            <div class="color-input-wrap">
              <input type="color" id="accentColorPicker" value="${theme.accent || '#6ea8ff'}">
            </div>
          </div>
          <div class="color-picker-row">
            <label>Color Secundario / Gradiente</label>
            <div class="color-input-wrap">
              <input type="color" id="accent2ColorPicker" value="${theme.accent2 || '#9d7cff'}">
            </div>
          </div>
          <div class="color-picker-row">
            <label>Fondo de la App</label>
            <div class="color-input-wrap">
              <input type="color" id="bgColorPicker" value="${theme.bg || '#07101f'}">
            </div>
          </div>
        </div>

        <div class="config-card">
          <b style="font-size:1.05rem">Tamaño de Fuente General</b>
          <p class="muted">Ajustá la escala del texto si usás zoom de navegador al 80% o preferís fuentes más grandes.</p>
          <div class="color-picker-row">
            <label>Tamaño de Texto</label>
            <select id="fontSizeSelect">
              <option value="15px" ${theme.fontSize === '15px' ? 'selected' : ''}>Normal (15px)</option>
              <option value="17px" ${theme.fontSize === '17px' || !theme.fontSize ? 'selected' : ''}>Grande (17px) - Recomendado</option>
              <option value="19px" ${theme.fontSize === '19px' ? 'selected' : ''}>Muy Grande (19px)</option>
            </select>
          </div>
          <button class="primary" id="resetThemeBtn" style="margin-top:10px">Restablecer Tema Original</button>
        </div>
      </div>
    </div>${cloudPanelHtml()}`;

  bindCloudPanel();
  $("#accentColorPicker").oninput = (e) => { theme.accent = e.target.value; applyTheme(); };
  $("#accent2ColorPicker").oninput = (e) => { theme.accent2 = e.target.value; applyTheme(); };
  $("#bgColorPicker").oninput = (e) => { theme.bg = e.target.value; applyTheme(); };
  $("#fontSizeSelect").onchange = (e) => { theme.fontSize = e.target.value; applyTheme(); };
  $("#presetSelect").onchange = (e) => { theme.preset = e.target.value; applyTheme(); };

  $("#resetThemeBtn").onclick = () => {
    theme = {...defaultTheme};
    applyTheme();
    renderConfigView();
  };
}

function genrePieMarkup(rows,total){
  if(!total) return `<div class="pie-empty">Todavía no hay obras completadas para mostrar.</div>`;
  const cx=170, cy=170, r=135; let angle=-90;
  const colors=['#5e9cf7','#9a76f5','#5ed9b5','#ffcf66','#ff8299','#6fc8ff','#b39cff','#ff9f5e'];
  const slices=rows.map((row,i)=>{
    const pct=row.n/total*100, start=angle, end=angle+pct*3.6; angle=end;
    const a1=start*Math.PI/180, a2=end*Math.PI/180;
    const x1=cx+r*Math.cos(a1), y1=cy+r*Math.sin(a1), x2=cx+r*Math.cos(a2), y2=cy+r*Math.sin(a2);
    const large=(end-start)>180?1:0;
    const path=`M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
    const mid=((start+end)/2)*Math.PI/180, lx=cx+(r*.58)*Math.cos(mid), ly=cy+(r*.58)*Math.sin(mid);
    const label=pct>=6?`<text x="${lx.toFixed(1)}" y="${(ly+3).toFixed(1)}" class="pie-label">${pct.toFixed(0)}%</text>`:'';
    return {path,label,color:colors[i%colors.length],name:row.g,pct,count:row.n};
  });
  return `
    <div class="pie-layout">
      <div class="pie-wrap">
        <svg viewBox="0 0 340 340" role="img" aria-label="Distribución porcentual de géneros">
          ${slices.map((s,i)=>`<g class="pie-slice" data-index="${i}" data-name="${esc(s.name)}" data-pct="${s.pct.toFixed(1)}" data-count="${s.count}"><path d="${s.path}" fill="${s.color}" stroke="#0a1525" stroke-width="2.5"></path>${s.label}</g>`).join('')}
        </svg>
        <div class="pie-tooltip" aria-hidden="true"></div>
      </div>
      <div class="pie-legend">
        ${slices.map((s,i)=>`
          <div class="pie-legend-row" data-index="${i}">
            <span class="pie-dot" style="background:${s.color}"></span>
            <span class="pie-name">${esc(s.name)}</span>
            <b>${s.pct.toFixed(1)}%</b>
            <span class="pie-count-tag">(${s.count})</span>
          </div>`).join('')}
      </div>
    </div>`;
}

function bindPieInteractions(){
  const wrap=document.querySelector('.pie-wrap'); if(!wrap) return;
  const slices=[...wrap.querySelectorAll('.pie-slice')], legend=[...document.querySelectorAll('.pie-legend-row')], tooltip=wrap.querySelector('.pie-tooltip');
  const activate=(i)=>{
    slices.forEach((s,n)=>s.classList.toggle('dimmed',n!==i));
    legend.forEach((l,n)=>l.classList.toggle('active',n===i));
    const s=slices[i];
    if(tooltip&&s){
      tooltip.innerHTML=`<b>${esc(s.dataset.name)}</b><strong>${s.dataset.pct}%</strong><span>${s.dataset.count} ${s.dataset.count===1?'anime':'animes'}</span>`;
      tooltip.classList.add('show');
    }
  };
  const clear=()=>{
    slices.forEach(s=>s.classList.remove('dimmed'));
    legend.forEach(l=>l.classList.remove('active'));
    if(tooltip)tooltip.classList.remove('show');
  };
  slices.forEach((s,i)=>{
    s.addEventListener('mouseenter',()=>activate(i));
    s.addEventListener('mousemove',e=>{
      if(tooltip){
        const r=wrap.getBoundingClientRect();
        tooltip.style.left=`${e.clientX-r.left+12}px`;
        tooltip.style.top=`${e.clientY-r.top-8}px`;
      }
    });
    s.addEventListener('mouseleave',clear);
  });
  legend.forEach((l,i)=>{
    l.addEventListener('mouseenter',()=>activate(i));
    l.addEventListener('mouseleave',clear);
  });
}

const STAT_VIEWS={Vistos:"todos",Completados:"completados",Dropeados:"dropeados",Pausados:"pausados",Viendo:"viendo",Pendientes:"pendientes"};
function progressBar(x){const t=Number(x.chapters)||0;if(!t)return"";const p=Math.min(100,Math.round((Number(x.watched)||0)/t*100));return `<div class="progress" title="${x.watched||0}/${t}"><i style="width:${p}%"></i></div>`}
function stat(icon,label,num,cls){const v=STAT_VIEWS[label];return `<div class="stat${v?" clickable":""}"${v?` data-quick-view="${v}"`:""}><div class="num ${cls}">${icon} ${num}</div><div class="lab">${label}</div></div>`}
function card(x){
  return `<div class="card" data-id="${x.id}" draggable="true" title="Clic para ver la ficha"><div class="cover">${cover(x)}</div><div class="card-body"><div class="card-title">${esc(x.name)}</div>${progressBar(x)}<div class="card-meta"><span class="badge ${String(x.status).split(" ")[0]}">${esc(x.status)}</span><span class="rating">★ ${Number(x.score||0).toFixed(1)}</span></div><div class="card-quick-actions"><button class="mini-action plus-episode" data-id="${x.id}" title="+1 capítulo">+1 cap</button><button class="mini-action copy-ficha" data-id="${x.id}" title="Copiar ficha">Copiar</button></div></div></div>`
}
function renderGenre(g){ $("#pageTitle").textContent=g; setActive(""); renderTable(data.filter(x=>genreList(x).includes(g)), "genre:"+g); }
function hasBreakdown(x){ return (x.episodeScores||[]).some(v=>v!==""&&v!==null&&v!==undefined) || Object.values(x.aspects||{}).some(v=>v!==""&&v!==null&&v!==undefined); }

function renderTable(rows, viewKey=currentView){
  const saved=JSON.parse(localStorage.getItem("mi_anime_table_prefs")||"{}");
  const pref={q:"",sort:(saved[viewKey]||{}).sort||"name"};
  const showPreliminary=currentView==="viendo";
  $("#content").innerHTML=`<div class="table-wrap"><div class="toolbar"><input id="search" value="${esc(pref.q||"")}" placeholder="Buscar por nombre, género o estado..."><select id="sort"><option value="name">Nombre</option><option value="score">Nota</option><option value="status">Estado</option><option value="genre">Género</option><option value="watched">Vistos</option></select><select id="typeFilter"><option value="">Todos los tipos</option><option>Anime</option><option>Manga</option><option>Novela ligera</option></select><button class="ghost" id="viewToggle" type="button"></button><span class="muted" id="rowCount">${rows.length} registros</span></div>
    <table><thead><tr><th>Portada</th><th>Anime / Manga</th><th>Género</th><th>Estado</th><th>Caps / Tomos</th><th>Nota</th>${showPreliminary?"<th>Preliminar</th>":""}<th>Vistos</th><th>Desglose</th><th>Observaciones</th><th></th></tr></thead><tbody id="tbody"></tbody></table><div id="gridBox" class="cards grid-box"></div></div>`;
  $("#sort").value=pref.sort||"name";
  const apply=()=>{ const q=$("#search").value; const sort=$("#sort").value; saveTablePref(viewKey,q,sort); const tf=$("#typeFilter").value; let filtered=rows.filter(x=>(!tf||x.type===tf)&&`${x.name} ${genreList(x).join(" ")} ${x.status}`.toLowerCase().includes(q.toLowerCase())); filtered.sort(sortComparator(sort));
    const grid=(localStorage.getItem("mi_anime_view_mode")||(innerWidth<800?"grid":"table"))==="grid";
    $("#viewToggle").textContent=grid?"☰ Ver tabla":"▦ Ver grilla";
    document.querySelector(".table-wrap table").style.display=grid?"none":"";
    $("#gridBox").style.display=grid?"grid":"none";
    $("#tbody").innerHTML=grid?"":filtered.map(row).join("");
    $("#gridBox").innerHTML=grid?(filtered.map(card).join("")||'<div class="empty">Sin resultados</div>'):"";
    $("#rowCount").textContent=filtered.length+" registros"; bindRows(); };
  $("#typeFilter").onchange=apply;
  $("#viewToggle").onclick=()=>{localStorage.setItem("mi_anime_view_mode",$("#gridBox").style.display==="none"?"grid":"table");apply();};
  $("#search").oninput=apply; $("#sort").onchange=apply; apply();
}
function saveTablePref(viewKey,q,sort){const prefs=JSON.parse(localStorage.getItem("mi_anime_table_prefs")||"{}");prefs[viewKey]={q,sort};localStorage.setItem("mi_anime_table_prefs",JSON.stringify(prefs));}
function sortComparator(sort){return (a,b)=>{if(sort==="score")return Number(b.score||0)-Number(a.score||0);if(sort==="status")return a.status.localeCompare(b.status)||a.name.localeCompare(b.name);if(sort==="genre")return a.genre.localeCompare(b.genre)||a.name.localeCompare(b.name);if(sort==="watched")return Number(b.watched||0)-Number(a.watched||0);return a.name.localeCompare(b.name);};}

function renderList(view){
  const map={todos:()=>data,completados:()=>data.filter(x=>isCompletedStatus(x.status)),dropeados:()=>data.filter(x=>x.status==="Dropeado"),viendo:()=>data.filter(x=>isWatchingStatus(x.status)),pausados:()=>data.filter(x=>x.status==="Pausado"),pendientes:()=>data.filter(x=>x.status==="Pendiente")};
  renderTable((map[view]||map.todos)(),view);
}

function row(x){
  const n=Number(x.score||0);
  const preliminary=currentView==="viendo" ? `<td class="preliminary-table">${preliminaryScore(x)===null?"—":preliminaryScore(x).toFixed(1)}</td>` : "";
  return `<tr data-id="${x.id}" draggable="true"><td><img class="thumb" src="${x.image?esc(x.image):'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2232%22 height=%2244%22%3E%3Crect width=%22100%25%22 height=%22100%25%22 rx=%224%22 fill=%22%2314263f%22/%3E%3Ctext x=%2250%25%22 y=%2258%25%22 text-anchor=%22middle%22 fill=%22%237ea7df%22 font-size=%2214%22%3E✦%3C/text%3E%3C/svg%3E'}" class="thumb"></td>
    <td><b>${esc(x.name)}</b><div class="muted">${esc(x.type)}</div></td><td>${esc(genreList(x).join(", "))}</td><td><span class="badge ${String(x.status).split(" ")[0]}">${esc(x.status)}</span></td><td>${x.chapters||"-"}</td><td class="score ${scoreClass(n)}">${x.score||"-"}${x.rewatches?` <small class="muted">↻${x.rewatches}</small>`:""}</td>${preliminary}<td>${x.watched||0}/${x.chapters||"?"}</td>
    <td>${hasBreakdown(x)?`<button class="small-action breakdown" data-id="${x.id}">Abrir</button>`:`<button class="small-action breakdown" data-id="${x.id}">Crear</button>`}</td><td>${esc(x.notes||"")}</td><td><div class="actions"><button class="icon-btn plus-episode" data-id="${x.id}">+1</button><button class="icon-btn copy-ficha" data-id="${x.id}">⧉</button><button class="icon-btn edit" data-id="${x.id}">✎</button><button class="icon-btn del" data-id="${x.id}">×</button></div></td></tr>`;
}

function bindRows(){
  document.querySelectorAll(".edit").forEach(b=>b.onclick=(e)=>{e.stopPropagation(); openEdit(Number(b.dataset.id));});
  document.querySelectorAll(".del").forEach(b=>b.onclick=(e)=>{e.stopPropagation(); deleteItem(Number(b.dataset.id));});
  document.querySelectorAll(".breakdown").forEach(b=>b.onclick=(e)=>{e.stopPropagation(); openBreakdown(Number(b.dataset.id));});
  document.querySelectorAll(".plus-episode").forEach(b=>b.onclick=(e)=>{e.stopPropagation(); quickAddEpisode(Number(b.dataset.id));});
  document.querySelectorAll(".copy-ficha").forEach(b=>b.onclick=(e)=>{e.stopPropagation(); copyFicha(Number(b.dataset.id));});
  document.querySelectorAll(".quick-status").forEach(b=>b.onclick=(e)=>{e.stopPropagation();quickStatus(Number(b.dataset.id));});
  document.querySelectorAll(".quick-note").forEach(b=>b.onclick=(e)=>{e.stopPropagation();quickNote(Number(b.dataset.id));});
}

function snapshot(){return JSON.stringify({data,monthlyActivity});}
function restoreSnapshot(label){
  if(!lastSnapshot)return;
  const restored=JSON.parse(lastSnapshot);
  if(Array.isArray(restored)){data=restored;}
  else {data=restored.data||[];monthlyActivity=restored.monthlyActivity||{};}
  save();lastSnapshot=null;showUndo("Deshecho: "+label,false);navigate(currentView);
}
function showUndo(label,canUndo=true){lastActionLabel=label;const bar=$("#undoBar");if(!bar)return;$("#undoText").textContent=label;bar.hidden=false;$("#undoBtn").disabled=!canUndo;$("#undoBtn").style.display=canUndo?"":"none";clearTimeout(window.__undoTimer);window.__undoTimer=setTimeout(()=>{bar.hidden=true;},6000);}
function deleteItem(id){const x=data.find(a=>a.id===id);if(!x)return;lastSnapshot=snapshot();data=data.filter(a=>a.id!==id);save();showUndo(`Eliminado: ${x.name}`);navigate(currentView);}
function quickAddEpisode(id){
  const x=data.find(a=>a.id===id);if(!x)return;
  const before=Number(x.watched)||0;
  const next=Math.min(before+1,Number(x.chapters)||Infinity);
  if(next===before){showUndo("La obra ya llegó al máximo de capítulos",false);return;}
  lastSnapshot=snapshot();
  x.watched=next;x.updated=Date.now();
  if(x.status==="Pendiente"){x.status="Viendo";x.started=x.started||new Date().toISOString().slice(0,10);}
  recordWatchedActivity(next-before,x.type);
  save();showUndo(`+1 capítulo: ${x.name}`);navigate(currentView);
}
function quickStatus(id){const x=data.find(a=>a.id===id);if(!x)return;openEdit(id);setTimeout(()=>$("#status")?.focus(),0);}
function quickNote(id){const x=data.find(a=>a.id===id);if(!x)return;openEdit(id);setTimeout(()=>$("#notes")?.focus(),0);}
function copyFicha(id){const x=data.find(a=>a.id===id);if(!x)return;const text=`${x.name}
Tipo: ${x.type}
Estado: ${x.status}
Género: ${genreList(x).join(", ")}
Nota: ${x.score||"—"}
Progreso: ${x.watched||0}/${x.chapters||"?"}
${x.notes||""}`;navigator.clipboard?.writeText(text).then(()=>showUndo("Ficha copiada",false)).catch(()=>alert(text));}

function renderBreakdownIndex(){
  const rows=data.filter(x=>x.type==="Anime" || x.type==="Manga").sort((a,b)=>a.name.localeCompare(b.name));
  $("#content").innerHTML=`<div class="panel"><div class="panel-head"><div><div class="panel-title">Desglose guardado</div><div class="muted">Cada anime conserva sus notas de capítulos y apartados aunque pase a Completado, Pausado o Dropeado.</div></div><span class="muted">${rows.filter(hasBreakdown).length} con datos</span></div>
  <div class="breakdown-list">${rows.length?rows.map(x=>`<div class="breakdown-card" data-id="${x.id}" title="Clic para ver la ficha"><div class="mini-cover">${cover(x)}</div><div class="breakdown-info"><b>${esc(x.name)}</b><span class="muted">${esc(x.status)} · ${x.watched||0}/${x.chapters||"?"} ${x.type==="Manga"?"capítulos/tomos":"capítulos"}</span><span class="breakdown-summary">${breakdownSummary(x)}</span></div><button class="small-action breakdown" data-id="${x.id}">Abrir desglose</button></div>`).join(""):`<div class="empty">Todavía no tenés animes o mangas cargados.</div>`}</div></div>`;
  document.querySelectorAll(".breakdown").forEach(b=>b.onclick=(e)=>{e.stopPropagation(); openBreakdown(Number(b.dataset.id));});
}

function breakdownSummary(x){
  const scores=(x.episodeScores||[]).filter(v=>v!==""&&v!==null&&v!==undefined).map(Number).filter(Number.isFinite); const a=avg(scores);
  return `${scores.length} capítulos puntuados${scores.length?` · promedio ${a.toFixed(1)}`:""}`;
}

function openBreakdown(id){
  const x=data.find(a=>a.id===id); if(!x)return; normalizeItem(x);
  const total=Math.max(Number(x.chapters)||0, Number(x.watched)||0, x.episodeScores.length, 1);
  while(x.episodeScores.length<total) x.episodeScores.push("");
  const aspects=aspectLabelsFor(x); window.__bdItem=x;
  const unit=x.type==="Manga"?"capítulos/tomos":"capítulos";
  $("#breakdownModal").innerHTML=`<div class="breakdown-modal"><div class="modal-head"><div><div class="eyebrow">DESGLOSE DE ${x.type==="Manga"?"MANGA":"CAPS"}</div><h2>${esc(x.name)}</h2><div class="muted">${esc(x.status)} · ${x.watched||0}/${x.chapters||"?"} ${unit} vistos${x.started?` · Inicio ${esc(x.started)}`:""}${x.finished?` · Fin ${esc(x.finished)}`:""}</div>${x.synopsis?`<p class="muted syn">${esc(x.synopsis)}</p>`:""}</div><button type="button" class="close" id="closeBreakdown">×</button></div>
    <div class="breakdown-grid"><section class="panel inner-panel"><div class="panel-head"><div class="panel-title">Notas de apartados</div><span class="muted">1 a 10</span></div><div class="aspect-form">${Object.entries(aspects).map(([key,label])=>`<label>${label}<span class="score-tip-wrap" data-tooltip="${esc(scoreTooltip(key,x.aspects[key],x.type))}"><input class="aspect-input" data-aspect="${key}" type="number" min="0" max="10" step="0.1" value="${x.aspects[key]??""}" placeholder="—"></span></label>`).join("")}</div></section>
    <section class="panel inner-panel"><div class="panel-head"><div><div class="panel-title">Capítulos</div><div class="muted">Puntuá cada capítulo por separado. Los vacíos quedan pendientes.</div></div><button type="button" class="ghost" id="addChapterBtn">+ Capítulo</button></div><div class="chapter-list" id="chapterList">${renderChapterRows(x)}</div></section></div>
    <div class="panel preliminary-panel" style="margin-top:14px"><div id="preliminaryScoreBox">${preliminaryMarkup(x)}</div><div class="preliminary-note">Se calcula con todos los apartados y capítulos que ya tengan una puntuación. Es la nota que tendría el anime si lo completaras o lo dropearas ahora.</div></div>
    ${scoreGuide(x)}<div class="breakdown-footer"><div class="muted" id="breakdownAverage">${breakdownSummary(x)}</div><div class="form-actions"><button type="button" class="ghost" id="cancelBreakdown">Cerrar sin cambios</button><button type="button" class="primary" id="saveBreakdown">Guardar desglose</button></div></div></div>`;
  $("#breakdownModal").showModal();
  $("#closeBreakdown").onclick=()=>$("#breakdownModal").close();
  $("#cancelBreakdown").onclick=()=>$("#breakdownModal").close();
  $("#addChapterBtn").onclick=()=>{ x.episodeScores.push(""); $("#chapterList").insertAdjacentHTML("beforeend", chapterRow(x.episodeScores.length,"")); bindChapterInputs(x); updateBreakdownAverage(); };
  document.querySelectorAll(".aspect-input").forEach(input=>input.oninput=()=>{});
  bindChapterInputs(x); updateBreakdownAverage();
  $("#saveBreakdown").onclick=()=>saveBreakdown(x.id);
}
function chapterRow(i,value){ return `<div class="chapter-row"><span class="chapter-num">${i}</span><span class="score-tip-wrap" data-tooltip="${esc(scoreTooltip("capitulo",value))}"><input class="chapter-score" data-episode="${i}" type="number" min="0" max="10" step="0.1" value="${value??""}" placeholder="—"></span><span class="chapter-status">${value!==""&&value!==null&&value!==undefined?"Puntuado":"Pendiente"}</span></div>`; }
function renderChapterRows(x){ return Array.from({length:Math.max(Number(x.chapters)||0,Number(x.watched)||0,x.episodeScores.length,1)},(_,i)=>chapterRow(i+1,x.episodeScores[i]??"")).join(""); }
function bindChapterInputs(x){
  document.querySelectorAll(".chapter-score").forEach(input=>{input.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();const all=[...document.querySelectorAll(".chapter-score")];all[all.indexOf(input)+1]?.focus();}};});
  document.querySelectorAll(".chapter-score").forEach(input=>input.oninput=()=>{ const i=Number(input.dataset.episode)-1; while(x.episodeScores.length<=i)x.episodeScores.push(""); x.episodeScores[i]=input.value===""?"":Number(input.value); input.parentElement.parentElement.querySelector(".chapter-status").textContent=input.value===""?"Pendiente":"Puntuado"; input.parentElement.dataset.tooltip=scoreTooltip("capitulo",input.value); updateBreakdownAverage(); });
  document.querySelectorAll(".aspect-input").forEach(input=>input.oninput=()=>{ input.parentElement.dataset.tooltip=scoreTooltip(input.dataset.aspect,input.value,x.type); updatePreliminaryPreview(); });
}
function updatePreliminaryPreview(){
  const vals={};
  document.querySelectorAll(".aspect-input").forEach(i=>vals[i.dataset.aspect]=i.value===""?"":Number(i.value));
  const chapters=[...document.querySelectorAll(".chapter-score")].map(i=>i.value===""?"":Number(i.value));
  const b=window.__bdItem||{}; const preview={type:b.type,genres:b.genres,genre:b.genre,aspects:vals,episodeScores:chapters};
  const el=$("#preliminaryScoreBox"); if(el)el.innerHTML=preliminaryMarkup(preview);
}
function updateBreakdownAverage(){ const vals=[...document.querySelectorAll(".chapter-score")].map(i=>i.value===""?null:Number(i.value)).filter(Number.isFinite); const el=$("#breakdownAverage"); if(el)el.textContent=`${vals.length} capítulos puntuados${vals.length ? ` · promedio ${avg(vals).toFixed(1)}` : ""}`; updatePreliminaryPreview(); }
function saveBreakdown(id){
  const x=data.find(a=>a.id===id); if(!x)return;
  x.aspects={...(x.aspects||{})}; document.querySelectorAll(".aspect-input").forEach(i=>{x.aspects[i.dataset.aspect]=i.value===""?"":Number(i.value)});
  x.episodeScores=[...document.querySelectorAll(".chapter-score")].map(i=>i.value===""?"":Number(i.value));
  const scoredCount=x.episodeScores.reduce((n,v)=>n+(v!==""?1:0),0);
  const lastScored=x.episodeScores.reduce((m,v,i)=>v!==""?i+1:m,0); if(lastScored>(Number(x.watched)||0)){recordWatchedActivity(lastScored-(Number(x.watched)||0),x.type); x.watched=lastScored;}
  autoSetFinalScore(x);x.updated=Date.now();
  save(); $("#breakdownModal").close(); if(currentView==="desglose")renderBreakdownIndex(); else navigate(currentView);
}

function scoreGuide(x){
  const keys=aspectKeysFor(x).concat("capitulo");
  return `<details class="guide"><summary>Guía de notas (qué significa cada número)</summary><div class="reference-grid">${keys.map(k=>`<div class="reference-column"><div class="reference-column-title">${aspectName(k,x)}</div>${SCORE_DESCRIPTIONS[k].map((v,i)=>`<div class="reference-score"><b>${i+1}</b><span>${esc(v)}</span></div>`).join("")}</div>`).join("")}</div></details>`;
}
function renderNotes(){
  const cols=[
    ['Premisa',SCORE_DESCRIPTIONS.premisa],['Historia',SCORE_DESCRIPTIONS.historia],['Personajes',SCORE_DESCRIPTIONS.personajes],['Música',SCORE_DESCRIPTIONS.musica],['Animación / Art work',SCORE_DESCRIPTIONS.animacion],['Capítulo',SCORE_DESCRIPTIONS.capitulo]
  ];
  $("#content").innerHTML=`<div class="panel references-panel"><div class="panel-title">Notas por apartado</div><p class="muted">Referencia real para interpretar cada calificación de 1 a 10.</p><div class="reference-grid">${cols.map(([title,vals])=>`<div class="reference-column"><div class="reference-column-title">${title}</div>${vals.map((v,i)=>`<div class="reference-score"><b>${i+1}</b><span>${esc(v)}</span></div>`).join('')}</div>`).join('')}</div><div class="reference-note"><b>Para manga:</b><span>se usa Art work en lugar de Animación y no se utiliza Música.</span></div></div>`;
}


// ==================== BÚSQUEDA AUTOMÁTICA EN ANILIST ====================
let anilistController = null;
const ANILIST_QUERY = `query ($search:String,$type:MediaType){
  Page(page:1,perPage:12){
    media(search:$search,type:$type,sort:SEARCH_MATCH){
      id type format title{romaji english native} description(asHtml:false)
      episodes chapters genres startDate{year} coverImage{medium large}
    }
  }
}`;
function anilistTypeFor(value){
  if(value === "Manga") return "MANGA";
  if(value === "Novela ligera") return "NOVEL";
  return "ANIME";
}
function localGenresFromAnilist(genres){
  const g=(genres||[]).map(x=>String(x).toLowerCase()),out=[];
  if(g.includes("action")||g.includes("adventure"))out.push("Acción");
  if(g.includes("sports"))out.push("Spokon");
  if(g.includes("romance"))out.push("Romance");
  if(g.includes("fantasy"))out.push("Fantasía");
  if(g.includes("sci-fi"))out.push("Ciencia Ficción");
  if(["mystery","thriller","drama","psychological"].some(k=>g.includes(k)))out.push("Drama / Misterio");
  if(g.includes("comedy")||g.includes("slice of life"))out.push("Comedia / Slice of Life");
  if(g.includes("ecchi"))out.push("Ecchi");
  return out.length?out:["Acción"];
}
function renderGenreChecks(){$("#genreChecks").innerHTML=genres().map(g=>`<label class="chip"><input type="checkbox" value="${esc(g)}"><span>${esc(g)}</span></label>`).join("");}
function setGenreChecks(arr){document.querySelectorAll("#genreChecks input").forEach(i=>i.checked=arr.includes(i.value));}
function getGenreChecks(){return [...document.querySelectorAll("#genreChecks input:checked")].map(i=>i.value);}
function preferredTitle(title){ return title?.english || title?.romaji || title?.native || ""; }
function anilistResultMarkup(item){
  const title=preferredTitle(item.title);
  const extra=[item.format,item.startDate?.year].filter(Boolean).join(" · ");
  const count=item.type==="ANIME" ? (item.episodes ? `${item.episodes} eps.` : "") : (item.chapters ? `${item.chapters} caps.` : "");
  return `<button type="button" class="api-result" data-anilist-id="${item.id}">
    <span class="api-result-cover">${item.coverImage?.medium ? `<img src="${esc(item.coverImage.medium)}" alt="">` : "✦"}</span>
    <span class="api-result-main"><b>${esc(title)}</b><small>${esc([extra,count].filter(Boolean).join(" · "))}</small></span>
  </button>`;
}
function selectAniListResult(item){
  const title=preferredTitle(item.title);
  $("#anilistId").value=item.id;
  $("#name").value=title;
  $("#type").value=item.type==="MANGA" ? "Manga" : item.type==="NOVEL" ? "Novela ligera" : "Anime";
  $("#chapters").value=item.type==="ANIME" ? (item.episodes || "") : (item.chapters || "");
  setGenreChecks(localGenresFromAnilist(item.genres));
  $("#image").value=item.coverImage?.large || item.coverImage?.medium || "";
  $("#synopsis").value=(item.description || "").replace(/\s+/g," ").trim();
  updateTypeDependentForm();
  $("#apiResults").innerHTML=`<div class="api-selected">✓ Seleccionado: <b>${esc(title)}</b>. Los datos fueron cargados en el formulario.</div>`;
}
async function searchAniList(){
  const input=$("#name"), results=$("#apiResults"), search=input?.value.trim();
  if(!search){
    results.innerHTML=`<div class="api-message">Escribí al menos una letra para buscar.</div>`;
    input?.focus(); return;
  }
  if(anilistController) anilistController.abort();
  anilistController=new AbortController();
  results.innerHTML=`<div class="api-message">Buscando “${esc(search)}”…</div>`;
  try{
    const response=await fetch("https://graphql.anilist.co",{
      method:"POST",
      headers:{"Content-Type":"application/json","Accept":"application/json"},
      body:JSON.stringify({query:ANILIST_QUERY,variables:{search,type:anilistTypeFor($("#type").value)}}),
      signal:anilistController.signal
    });
    if(!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload=await response.json();
    if(payload.errors?.length) throw new Error(payload.errors[0].message || "AniList devolvió un error.");
    const items=payload.data?.Page?.media || [];
    if(!items.length){
      results.innerHTML=`<div class="api-message">No encontré resultados para “${esc(search)}”. Probá con otro nombre.</div>`;
      return;
    }
    results.innerHTML=items.map(anilistResultMarkup).join("");
    results.querySelectorAll(".api-result").forEach(btn=>{
      btn.onclick=()=>{
        const item=items.find(x=>String(x.id)===btn.dataset.anilistId);
        if(item) selectAniListResult(item);
      };
    });
  }catch(error){
    if(error.name==="AbortError") return;
    console.error("AniList:",error);
    results.innerHTML=`<div class="api-error">No se pudo conectar con AniList. Revisá tu conexión a Internet y volvé a intentar.</div>`;
  }
}
function bindAniListSearch(){
  const btn=$("#apiSearchBtn"), input=$("#name");
  if(!btn || !input) return;
  btn.onclick=searchAniList;
  input.addEventListener("keydown",e=>{
    if(e.key==="Enter"){ e.preventDefault(); searchAniList(); }
  });
}

function updateTypeDependentForm(){
  const isManga = $("#type").value === "Manga";
  const label = $("#chapters").closest("label");
  if(label) label.firstChild.textContent = isManga ? "Capítulos / Tomos" : "Capítulos";
}

$("#type").addEventListener("change",updateTypeDependentForm);
function refreshTitleSuggestions(){const dl=$("#animeTitles");if(dl)dl.innerHTML=data.map(x=>`<option value="${esc(x.name)}"></option>`).join("");}
function openAdd(){ $("#modalTitle").textContent="Añadir obra";$("#entryForm").reset();$("#entryId").value="";$("#anilistId").value="";$("#apiResults").innerHTML="";refreshTitleSuggestions();updateTypeDependentForm();$("#modal").showModal(); }
function openEdit(id){const x=data.find(a=>a.id===id);if(!x)return;refreshTitleSuggestions();$("#modalTitle").textContent="Editar registro";for(const [k,v] of Object.entries({entryId:x.id,anilistId:x.anilistId||"",name:x.name,type:x.type,status:x.status,genre:x.genre,chapters:x.chapters,score:x.score,rewatches:x.rewatches||0,watched:x.watched,started:x.started||"",finished:x.finished||"",image:x.image,synopsis:x.synopsis||"",notes:x.notes||""})){const el=$("#"+k);if(el)el.value=v??"";}setGenreChecks(genreList(x));updateTypeDependentForm();$("#modal").showModal();}

$("#entryForm").onsubmit=e=>{
  e.preventDefault();
  const id=Number($("#entryId").value)||Date.now();
  const old=data.find(x=>x.id===id)||{};
  const name=$("#name").value.trim(), type=$("#type").value;
  const duplicate=data.find(x=>x.id!==id && x.name.trim().toLowerCase()===name.toLowerCase() && x.type===type);
  if(duplicate && !confirm(`Ya existe “${duplicate.name}” como ${type}. ¿Querés guardar otro registro igual?`)) return;
  const obj={...old,id,name,type,status:$("#status").value,genres:getGenreChecks(),genre:getGenreChecks()[0]||"Acción",chapters:Number($("#chapters").value)||0,score:$("#score").value===""?"":Number($("#score").value),rewatches:Number($("#rewatches").value)||0,watched:Number($("#watched").value)||0,image:$("#image").value.trim(),started:$("#started").value,finished:$("#finished").value,updated:Date.now(),synopsis:$("#synopsis").value.trim(),notes:$("#notes").value.trim(),anilistId:$("#anilistId").value||old.anilistId||"",episodeScores:old.episodeScores||[],aspects:old.aspects||{}};
  autoSetFinalScore(obj);
  const today=new Date().toISOString().slice(0,10);
  if(isCompletedStatus(obj.status)&&!obj.finished)obj.finished=today;
  if(isWatchingStatus(obj.status)&&!obj.started)obj.started=today;
  const idx=data.findIndex(x=>x.id===id);
  if(idx>=0){
    const increase=Math.max(0,(Number(obj.watched)||0)-(Number(old.watched)||0));
    if(old.type==="Anime" && obj.type==="Anime") recordWatchedActivity(increase,"Anime");
    data[idx]=obj;
  } else data.push(obj);
  save(); refreshTitleSuggestions(); $("#modal").close(); navigate(currentView);
};

$("#addBtn").onclick=openAdd;$("#closeModal").onclick=()=>$("#modal").close();$("#cancelModal").onclick=()=>$("#modal").close();

function exportData(){const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`mi-anime-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(a.href);}
function openImportPreview(parsed){
  const arr=Array.isArray(parsed)?parsed:parsed?.data; const valid=Array.isArray(arr)?arr.map(normalizeItem):null; window.__pendingActivity=Array.isArray(parsed)?null:(parsed?.monthlyActivity||null);
  if(!valid){alert("El archivo no parece ser una lista JSON válida.");return;}
  window.__pendingImport=valid;
  $("#importSummary").textContent=`Se encontraron ${valid.length} registros. La importación reemplazará la lista actual.`;
  $("#importPreviewList").innerHTML=valid.slice(0,12).map(x=>`<div class="import-preview-row"><span>${esc(x.name||"Sin nombre")}</span><small>${esc(x.status||"Sin estado")}</small></div>`).join('')+(valid.length>12?`<div class="muted">… y ${valid.length-12} más</div>`:'');
  $("#importPreviewModal").showModal();
}
$("#confirmImportBtn").onclick=()=>{if(!window.__pendingImport)return;lastSnapshot=snapshot();data=window.__pendingImport;window.__pendingImport=null;if(window.__pendingActivity){monthlyActivity=window.__pendingActivity;window.__pendingActivity=null;}save();$("#importPreviewModal").close();showUndo("Lista importada",true);navigate(currentView);};
$("#cancelImportBtn").onclick=()=>$("#importPreviewModal").close();
$("#cancelImportBtn2").onclick=()=>$("#importPreviewModal").close();

$("#fileInput").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{openImportPreview(JSON.parse(r.result));}catch{alert("El archivo no parece ser una lista JSON válida.");}};r.readAsText(f);e.target.value="";};


$("#undoBtn").onclick=()=>restoreSnapshot(lastActionLabel);
$("#globalSearch").oninput=e=>{const q=e.target.value.trim().toLowerCase();if(!q){$("#globalResults").hidden=true;return;}const found=data.filter(x=>`${x.name} ${genreList(x).join(" ")} ${x.status}`.toLowerCase().includes(q));$("#globalResults").innerHTML=found.slice(0,8).map(x=>`<button class="global-result" data-id="${x.id}">${esc(x.name)}<small>${esc(x.status)}</small></button>`).join('');$("#globalResults").hidden=!found.length;};
document.addEventListener("click",e=>{if(!e.target.closest(".global-search-wrap"))$("#globalResults").hidden=true;const r=e.target.closest(".global-result");if(r){openEdit(Number(r.dataset.id));$("#globalResults").hidden=true;$("#globalSearch").value="";}});

// Abrir Sidebar por Botón de 3 Rayitas y Proximidad
const sidebar = $("#sidebar");
const menuToggleBtn = $("#menuToggleBtn");

if(menuToggleBtn){
  menuToggleBtn.onclick = (e) => {
    e.stopPropagation();
    sidebar.classList.toggle("open");
  };
}


document.addEventListener("click", (e) => {
  if (sidebar && !sidebar.contains(e.target) && menuToggleBtn && !menuToggleBtn.contains(e.target)) {
    sidebar.classList.remove("open");
  }
});


renderGenreNav();renderGenreChecks();bindNav();bindAniListSearch();navigate(currentView);

// Arrastrar una obra al menú lateral para cambiar su estado
let dragId=null;
document.addEventListener("dragstart",e=>{const t=e.target.closest?.("[data-id][draggable]");if(t){dragId=Number(t.dataset.id);sidebar.classList.add("open");}});
document.addEventListener("dragend",()=>{dragId=null;});
document.addEventListener("dragover",e=>{if(dragId&&e.target.closest?.("[data-drop-status]"))e.preventDefault();});
document.addEventListener("drop",e=>{
  const b=e.target.closest?.("[data-drop-status]");if(!b||!dragId)return;e.preventDefault();
  const x=data.find(a=>a.id===dragId);if(!x)return;
  lastSnapshot=snapshot();x.status=b.dataset.dropStatus;x.updated=Date.now();save();
  showUndo(`${x.name} → ${x.status}`);navigate(currentView);
});

// Ficha de detalle: clic en una tarjeta o fila
function openDetail(id){
  const x=data.find(a=>a.id===id); if(!x) return;
  const unit=x.type==="Manga"?"capítulos/tomos":"capítulos";
  const labels=new Proxy({},{get:(_,k)=>aspectName(k,x)});
  const asp=aspectKeysFor(x).map(k=>[k,x.aspects?.[k]]).filter(([,v])=>v!==""&&v!=null&&v!==undefined);
  const hasScore=x.score!==""&&x.score!=null;
  const d=$("#detailModal");
  d.innerHTML=`<div class="detail"><button type="button" class="close detail-close" id="detailClose">×</button>
    <div class="detail-top"><div class="detail-cover">${cover(x)}</div><div class="detail-info">
      <div class="eyebrow">${esc(x.type)}</div><h2>${esc(x.name)}</h2>
      <div class="detail-badges"><span class="badge ${String(x.status).split(" ")[0]}">${esc(x.status)}</span>${hasScore?`<span class="rating">★ ${Number(x.score).toFixed(1)}</span>`:""}${x.rewatches?`<span class="muted">↻ ${x.rewatches} revisionado${x.rewatches>1?"s":""}</span>`:""}</div>
      <div class="muted">${esc(genreList(x).join(" · "))}</div>
      <div class="muted">${x.watched||0}/${x.chapters||"?"} ${unit}</div>${progressBar(x)}
      <div class="muted">${x.started?`Inicio ${esc(x.started)}`:""}${x.finished?` · Fin ${esc(x.finished)}`:""}</div></div></div>
    ${x.synopsis?`<h3>Sinopsis</h3><p class="muted">${esc(x.synopsis)}</p>`:""}
    ${x.notes?`<h3>Mi observación</h3><p>${esc(x.notes)}</p>`:""}
    ${asp.length?`<h3>Apartados</h3><div class="detail-aspects">${asp.map(([k,v])=>`<div><b>${v}</b><span class="muted">${labels[k]||k}</span></div>`).join("")}</div>`:""}
    <div class="form-actions"><button class="ghost" id="dDel">Eliminar</button><button class="ghost" id="dRew">↻ +1 revisionado</button><button class="ghost" id="dPlus">+1 cap</button><button class="ghost" id="dBreak">Desglose</button><button class="primary" id="dEdit">Editar</button></div></div>`;
  d.showModal();
  $("#detailClose").onclick=()=>d.close();
  $("#dEdit").onclick=()=>{d.close();openEdit(id);};
  $("#dBreak").onclick=()=>{d.close();openBreakdown(id);};
  $("#dPlus").onclick=()=>{d.close();quickAddEpisode(id);};
  $("#dDel").onclick=()=>{d.close();deleteItem(id);};
  $("#dRew").onclick=()=>{lastSnapshot=snapshot();x.rewatches=(x.rewatches||0)+1;x.updated=Date.now();save();d.close();showUndo("Revisionado +1: "+x.name);navigate(currentView);};
}
document.addEventListener("click",e=>{
  if(e.target.closest("button,a,input,select,textarea,dialog,.global-result")) return;
  const item=e.target.closest(".card[data-id],tr[data-id],.breakdown-card[data-id]");
  if(item) openDetail(Number(item.dataset.id));
});
