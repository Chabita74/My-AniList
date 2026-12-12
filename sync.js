/* Sincronización en la nube (GitHub Gist), copias de seguridad y app instalable */
const SYNC_KEY="mi_anime_sync", SYNC_FILE="anime-list.json";
let sync=JSON.parse(localStorage.getItem(SYNC_KEY)||"{}"), syncTimer=null, syncBusy=false;
const saveSync=()=>localStorage.setItem(SYNC_KEY,JSON.stringify(sync));
const syncOn=()=>!!(sync.token&&sync.gistId);
function setSyncStatus(st,msg){const el=$("#syncStatus");if(el){el.textContent=msg;el.dataset.state=st;}}
const gh=(path,opt={})=>fetch("https://api.github.com"+path,{cache:"no-store",...opt,headers:{Authorization:"Bearer "+sync.token,Accept:"application/vnd.github+json","Content-Type":"application/json"}});
const payload=(savedAt)=>JSON.stringify({savedAt,data,monthlyActivity});

async function readRemote(){
  const r=await gh("/gists/"+sync.gistId); if(!r.ok) throw new Error("GitHub "+r.status);
  const f=(await r.json()).files?.[SYNC_FILE]; if(!f) return null;
  return JSON.parse(f.truncated?await (await fetch(f.raw_url,{cache:"no-store"})).text():f.content);
}
async function writeRemote(){
  const savedAt=Date.now();
  const r=await gh("/gists/"+sync.gistId,{method:"PATCH",body:JSON.stringify({files:{[SYNC_FILE]:{content:payload(savedAt)}}})});
  if(!r.ok) throw new Error("GitHub "+r.status);
  sync.remoteAt=savedAt; sync.dirty=false; saveSync();
}
const origSave=save;
save=function(){origSave();if(syncOn()){sync.dirty=true;saveSync();clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,1500);}};
function mergeItems(local,remote){const m=new Map();[...(remote||[]),...local].forEach(x=>{const o=m.get(x.id);if(!o||(x.updated||0)>=(o.updated||0))m.set(x.id,x);});return [...m.values()];}
function applyRemote(list,act){data=(list||[]).map(normalizeItem);monthlyActivity=act||monthlyActivity;origSave();navigate(currentView);}
async function syncNow(){
  if(!syncOn()||syncBusy||document.querySelector("dialog[open]")) return;
  if(!navigator.onLine){setSyncStatus("off","☁ Sin conexión");return;}
  syncBusy=true; setSyncStatus("busy","☁ Sincronizando…");
  try{
    const remote=await readRemote();
    if(remote&&remote.savedAt!==sync.remoteAt){
      if(!sync.dirty){applyRemote(remote.data,remote.monthlyActivity);sync.remoteAt=remote.savedAt;saveSync();}
      else{applyRemote(mergeItems(data,remote.data),{...(remote.monthlyActivity||{}),...monthlyActivity});sync.remoteAt=remote.savedAt;await writeRemote();}
    } else if(sync.dirty||!remote){await writeRemote();}
    setSyncStatus("ok","☁ Sincronizado "+new Date().toLocaleTimeString("es-AR",{hour:"2-digit",minute:"2-digit"}));
  }catch(e){console.error(e);setSyncStatus("err","☁ Error de sincronización");}
  finally{syncBusy=false;}
}
setInterval(()=>{if(!document.hidden)syncNow();},30000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncNow();});
window.addEventListener("online",syncNow);

/* Copias de seguridad en carpeta "Copia de Lista <fecha>" */
const idbOpen=()=>new Promise((ok,no)=>{const r=indexedDB.open("mi_anime_fs",1);r.onupgradeneeded=()=>r.result.createObjectStore("h");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
async function idbGet(k){const d=await idbOpen();return new Promise(ok=>{const q=d.transaction("h").objectStore("h").get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null);});}
async function idbSet(k,v){const d=await idbOpen();return new Promise(ok=>{const t=d.transaction("h","readwrite");t.objectStore("h").put(v,k);t.oncomplete=()=>ok();});}
function stamp(){const d=new Date(),p=n=>String(n).padStart(2,"0");return `${p(d.getDate())}-${p(d.getMonth()+1)}-${d.getFullYear()} ${p(d.getHours())}-${p(d.getMinutes())}`;}
async function exportData(){
  const json=JSON.stringify({version:2,data,monthlyActivity},null,2), folder="Copia de Lista "+stamp(); let where="";
  try{
    const dir=window.showDirectoryPicker?await idbGet("backupDir"):null;
    if(dir&&await dir.requestPermission({mode:"readwrite"})==="granted"){
      const sub=await dir.getDirectoryHandle(folder,{create:true});
      const w=await (await sub.getFileHandle("mi-anime-list.json",{create:true})).createWritable();
      await w.write(json);await w.close();where=dir.name+" / "+folder;
    }
  }catch(e){console.error(e);}
  if(!where){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([json],{type:"application/json"}));a.download=folder+".json";a.click();URL.revokeObjectURL(a.href);where="Descargas (sin carpeta elegida)";}
  localStorage.setItem("mi_anime_last_backup",String(Date.now()));
  showUndo("Copia guardada en: "+where,false);
}

/* Panel de Configuración */
function cloudPanelHtml(){
  const last=Number(localStorage.getItem("mi_anime_last_backup"))||0;
  const days=Math.floor((Date.now()-last)/864e5);
  const warn=(!last||days>=7)?`<p class="backup-warn">⚠ ${last?`Hace ${days} días que no exportás una copia.`:"Todavía no hiciste una copia de seguridad."}</p>`:"";
  return `<div class="panel" style="margin-top:16px"><div class="panel-title">☁ Sincronización y copias</div>
  <p class="muted">${syncOn()?"Conectada: los cambios se suben solos y se traen cada 30 segundos.":"Conectá una nube privada para ver y editar tu lista en la PC y en el celular."}</p>
  <div class="config-grid"><div class="config-card"><b style="font-size:1.05rem">Nube (GitHub Gist)</b>
    <label>Token de GitHub<input id="syncToken" type="password" value="${esc(sync.token||"")}" placeholder="ghp_…"></label>
    <label>ID de la nube<input id="syncGist" value="${esc(sync.gistId||"")}" placeholder="Se crea solo en la PC"></label>
    <div class="form-actions" style="flex-wrap:wrap"><button class="primary" id="syncCreate">Crear nube y subir mi lista</button><button class="ghost" id="syncPull">Traer lista de la nube</button><button class="ghost" id="syncOff">Desconectar</button></div>
    <p class="muted" id="syncMsg"></p></div>
  <div class="config-card"><b style="font-size:1.05rem">Copias de seguridad</b>
    ${warn}<p class="muted">Última copia: ${last?new Date(last).toLocaleString("es-AR"):"nunca"}<br>Carpeta: <span id="bkName">${esc(localStorage.getItem("mi_anime_backup_dir_name")||"no elegida (se descarga el archivo)")}</span></p>
    <div class="form-actions" style="flex-wrap:wrap"><button class="ghost" id="pickBackupDir">Elegir carpeta</button><button class="primary" id="backupNow">Exportar copia</button><button class="ghost" id="importNow">Importar lista</button></div></div>${activityCard()}</div></div>`;
}
function activityCard(){
  const [y0,m0]=ACTIVITY_START.split("-").map(Number), now=new Date(), keys=[]; let y=y0,m=m0;
  while(y<now.getFullYear()||(y===now.getFullYear()&&m<=now.getMonth()+1)){keys.push(`${y}-${String(m).padStart(2,"0")}`);m++;if(m>12){m=1;y++;}}
  return `<div class="config-card"><b style="font-size:1.05rem">Capítulos vistos por mes</b>
    <p class="muted">Si el registro se perdió, cargalo a mano acá.</p>
    ${keys.map(k=>`<label>${k}<input type="number" min="0" class="actInput" data-month="${k}" value="${Number(monthlyActivity[k])||0}"></label>`).join("")}
    <button class="primary" id="actSave">Guardar registro</button></div>`;
}
function bindCloudPanel(){
  const msg=t=>{const el=$("#syncMsg");if(el)el.textContent=t;};
  const read=()=>{sync.token=$("#syncToken").value.trim();sync.gistId=$("#syncGist").value.trim();saveSync();};
  $("#syncCreate").onclick=async()=>{
    read(); if(!sync.token){msg("Pegá primero tu token de GitHub.");return;}
    if(!confirm("Se creará una nube privada con la lista de este dispositivo. ¿Seguir?")) return;
    try{
      const savedAt=Date.now();
      const r=await gh("/gists",{method:"POST",body:JSON.stringify({description:"Mi Anime List (sincronización)",public:false,files:{[SYNC_FILE]:{content:payload(savedAt)}}})});
      if(!r.ok) throw new Error(r.status);
      sync.gistId=(await r.json()).id;sync.remoteAt=savedAt;sync.dirty=false;saveSync();
      $("#syncGist").value=sync.gistId;msg("Listo. Usá este ID en el celular.");setSyncStatus("ok","☁ Sincronizado");
    }catch(e){msg("No se pudo crear la nube ("+e.message+"). Revisá el token y que tenga el permiso gist.");}
  };
  $("#syncPull").onclick=async()=>{
    read(); if(!syncOn()){msg("Completá el token y el ID de la nube.");return;}
    if(!confirm("Esto reemplaza la lista de este dispositivo por la de la nube. ¿Seguir?")) return;
    try{const r=await readRemote();if(!r)throw new Error("la nube está vacía");applyRemote(r.data,r.monthlyActivity);sync.remoteAt=r.savedAt;sync.dirty=false;saveSync();setSyncStatus("ok","☁ Sincronizado");}
    catch(e){msg("No se pudo traer la lista ("+e.message+").");}
  };
  $("#syncOff").onclick=()=>{sync={};saveSync();setSyncStatus("off","");renderConfigView();};
  $("#pickBackupDir").onclick=async()=>{
    if(!window.showDirectoryPicker){alert("Este navegador no permite elegir carpetas. Usá Chrome o Edge en la PC.");return;}
    try{const d=await showDirectoryPicker({mode:"readwrite"});await idbSet("backupDir",d);localStorage.setItem("mi_anime_backup_dir_name",d.name);$("#bkName").textContent=d.name;}catch(e){}
  };
  $("#actSave").onclick=()=>{document.querySelectorAll(".actInput").forEach(i=>{monthlyActivity[i.dataset.month]=Math.max(0,Math.floor(Number(i.value)||0));});save();showUndo("Registro mensual guardado",false);};
  $("#backupNow").onclick=exportData;
  $("#importNow").onclick=()=>$("#fileInput").click();
}

/* App instalable */
if("serviceWorker" in navigator&&location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js");
if(syncOn()) syncNow();
