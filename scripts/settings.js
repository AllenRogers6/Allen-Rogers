(() => {
"use strict";
const root=document.documentElement;
const store={get(key,fallback=null){try{return localStorage.getItem(key)??fallback}catch{return fallback}},set(key,value){try{localStorage.setItem(key,value)}catch{/* Keep current-page preference. */}}};
function setTheme(value){
 const theme=value==="dark"?"dark":"light";root.dataset.theme=theme;store.set("theme",theme);
 const toggle=document.getElementById("enDark");if(toggle)toggle.checked=theme==="dark";
 const icon=document.getElementById("theFaviCon")||document.getElementById("mainFaviCon");
 if(icon)icon.href=window.location.pathname.includes("/html/")?`../assets/favicon${theme==="dark"?"2":"1"}.png`:`assets/favicon${theme==="dark"?"2":"1"}.png`;
}
function setCopying(enabled){root.classList.toggle("copy-disabled",!enabled);store.set("copyState",enabled?"on":"off");const toggle=document.getElementById("enCopy");if(toggle)toggle.checked=enabled}
function initializeMusic(){
 const toggle=document.getElementById("music"),audio=document.getElementById("mainAudio"),slider=document.getElementById("volSet"),value=document.getElementById("setVal"),
 volumeRow=document.getElementById("volume"),fileRow=document.getElementById("selectMusic"),fileInput=document.getElementById("musicInput"),play=document.getElementById("playMusicBut");
 if(!toggle||!audio)return;let selectedUrl=null;const show=enabled=>{if(volumeRow)volumeRow.hidden=!enabled;if(fileRow)fileRow.hidden=!enabled};
 const saved=Number(store.get("volume","0.5"));audio.volume=Number.isFinite(saved)?Math.min(1,Math.max(0,saved)):.5;
 if(slider)slider.value=String(Math.round(audio.volume*100));if(value)value.textContent=Math.round(audio.volume*100)+"%";
 toggle.checked=store.get("musicState","not")==="working";show(toggle.checked);if(toggle.checked)audio.play().catch(()=>{});
 toggle.addEventListener("change",()=>{show(toggle.checked);store.set("musicState",toggle.checked?"working":"not");if(toggle.checked)audio.play().catch(()=>{toggle.checked=false;show(false);store.set("musicState","not")});else{audio.pause();audio.currentTime=0}});
 slider?.addEventListener("input",()=>{audio.volume=Number(slider.value)/100;store.set("volume",String(audio.volume));if(value)value.textContent=slider.value+"%"});
 fileInput?.addEventListener("change",()=>{const file=fileInput.files?.[0];if(!file)return;if(selectedUrl)URL.revokeObjectURL(selectedUrl);selectedUrl=URL.createObjectURL(file);audio.src=selectedUrl});
 play?.addEventListener("click",()=>audio.play().catch(()=>{}));window.addEventListener("pagehide",()=>{if(selectedUrl)URL.revokeObjectURL(selectedUrl)},{once:true});
}
function initialize(){
 setTheme(store.get("theme","light"));setCopying(store.get("copyState","off")==="on");
 document.getElementById("enDark")?.addEventListener("change",event=>setTheme(event.currentTarget.checked?"dark":"light"));
 document.getElementById("enCopy")?.addEventListener("change",event=>setCopying(event.currentTarget.checked));
 const fonts=["Inter","Arial","Georgia","Helvetica","Tahoma","Times New Roman"],selector=document.getElementById("fontSelector"),saved=store.get("font","Inter"),selected=fonts.includes(saved)?saved:"Inter";
 root.style.setProperty("--site-font",`"${selected}",ui-sans-serif,system-ui,sans-serif`);
 if(selector){selector.value=selected;selector.addEventListener("change",()=>{const font=fonts.includes(selector.value)?selector.value:"Inter";root.style.setProperty("--site-font",`"${font}",ui-sans-serif,system-ui,sans-serif`);store.set("font",font)})}
 initializeMusic();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initialize,{once:true});else initialize();
})();
