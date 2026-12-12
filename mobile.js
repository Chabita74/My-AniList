/* Interfaz para celular: barra inferior, botón + y menú "Más" */
const _setActive=setActive;
setActive=function(v){
  _setActive(v);
  document.querySelectorAll("#tabbar [data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===v));
};
$("#fabAdd").onclick=()=>$("#addBtn").click();
$("#tabMore").onclick=e=>{e.stopPropagation();$("#sidebar").classList.add("open");};
setActive(currentView);
