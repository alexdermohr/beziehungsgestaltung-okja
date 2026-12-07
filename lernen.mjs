import {questions,cases} from "./data/learning.mjs";
import {fresh,normalize,rate,eligible,counts} from "./learning-engine.mjs";
const KEY="okja-pt2-learning-v1";
const topics={okja:"OKJA",beziehung:"Beziehung",beduerfnisse:"Bedürfnisse und Entwicklung",kommunikation:"Kommunikation",konzept:"Konzeptentwicklung",praevention:"Prävention",schutz:"Kinderschutz",pruefung:"Prüfungstechnik"};
const sourceNames={operatorenliste:"PT2-Operatorenliste", "pt2-basiskompetenzen":"PT2-Basiskompetenzen", "borg-laufs":"Borg-Laufs", "simon-beziehungsarbeit":"Simon", "schroeder-beziehungsarbeit":"Schröder", "dialogische-haltung":"Dialogische Haltung", "aktives-zuhoeren":"Aktives Zuhören", "sturzenhecker-konzepte":"Sturzenhecker/Deinet und Breede", "agjf-okja":"AGJF", "kvjs-kinderschutz":"KVJS", "pjw-schutzkonzepte":"PJW NRW", "lvr-wissen-was-wirkt":"LVR", "outlaw-okja":"Outlaw", "kinderschutz-krisenintervention":"Kinderschutz und Krisenintervention", "paritaetische-kinder-jugendschutz-2022":"Paritätischer Gesamtverband"};
const $=id=>document.getElementById(id);
const element=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n};
const button=(txt,fn,cls)=>{const n=element("button",txt,cls);n.type="button";n.addEventListener("click",fn);return n};
const link=(txt,href)=>{const a=element("a",txt);a.href=href;return a};
const option=(label,value)=>{const o=element("option",label);o.value=value;return o};
let state=fresh(),persist=true;
try{state=normalize(JSON.parse(localStorage.getItem(KEY)||"null"))}catch{persist=false}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(state));persist=true}catch{persist=false}
  $("storage-note").textContent=persist?"Fortschritt und Entwürfe bleiben in diesem Browser. Freitext wird nicht automatisch bewertet.":"Browser-Speicher nicht verfügbar. Fortschritt bleibt nur bis zum Schließen dieser Seite erhalten.";
}
let mode="review",queue=[],cursor=0,selectedCase=cases[0].id;
const topicsSelect=$("topic"), levelSelect=$("level"), basisSelect=$("basis");
const params=new URLSearchParams(globalThis.location?.search||"");
const initialBasis=params.get("basis"), initialCase=params.get("case");
if(["worksheet","reader","klausur"].includes(initialBasis))basisSelect.value=initialBasis;
if(cases.some(c=>c.id===initialCase))selectedCase=initialCase;
for(const [id,name] of Object.entries(topics))topicsSelect.append(option(name,id));
for(const c of cases)$("case-select").append(option(c.title,c.id));
$("case-select").value=selectedCase;
function refreshStats(){
  const c=counts(questions,state); const box=$("stats");box.replaceChildren();
  for(const [v,label] of [[c.rated+" / "+c.total,"selbst bewertet"],[c.sure+" / "+c.total,"zuletzt sicher"],[c.due,"jetzt fällig"]]){
    const d=element("div");d.append(element("strong",v),element("span",label));box.append(d);
  }
}
function sourceLine(q){
  const p=element("p",undefined,"learning-source");if(q.basis==="Klausurfokus LF2/LF6"){p.append("Vertiefen: ",link(q.basis,"klausur.html#"+q.anchor));return p}p.append("Vertiefen: ",link(topics[q.topic],"analyse.html#"+(q.anchor||q.topic)));if(q.basis){p.append(" · Grundlage: ",link(q.basis,"analyse.html#klausurblatt"));return p}p.append(" · Quellen: ");
  q.sources.forEach((s,i)=>{if(i)p.append(" · ");p.append(link(sourceNames[s]||s,"analyse.html#quelle-"+s))});return p;
}
function makeQueue(){
  queue=eligible(questions,state,{mode,topic:topicsSelect.value,level:levelSelect.value,basis:basisSelect.value});cursor=0;renderPractice();
}
function renderPractice(){
  refreshStats();const panel=$("practice");panel.replaceChildren();
  const q=queue[cursor];
  if(!q){
    panel.append(element("h2",mode==="review"?"Keine weiteren fälligen Aufgaben in dieser Runde":"Trainingsrunde abgeschlossen"),element("p","Du kannst eine neue Runde beginnen oder weitere Themen auswählen."));
    const controls=element("div",undefined,"learning-actions");
    controls.append(button("Neue Runde",makeQueue,"learning-primary"),button("Alle Themen trainieren",()=>setMode("all")));panel.append(controls);return;
  }
  panel.append(element("p",topics[q.topic]+" · "+q.level+" · "+q.operator+" · "+(cursor+1)+" von "+queue.length,"learning-meta"),element("h2",q.prompt));
  const label=element("label","Deine Antwort (frei formuliert)");
  const input=element("textarea");input.value=state.drafts[q.id]||"";input.placeholder="Antworte zunächst aus dem Gedächtnis. Du kannst auch laut antworten.";
  input.addEventListener("input",()=>{state.drafts[q.id]=input.value;save()});label.append(input);panel.append(label);
  const actions=element("div",undefined,"learning-actions");panel.append(actions);
  const reveal=button("Musterantwort und Kriterien zeigen",()=>{answer.hidden=false;reveal.disabled=true;answer.querySelector("h3").focus();},"learning-primary");
  actions.append(reveal,button("Überspringen",()=>{cursor++;renderPractice()}));
  const answer=element("div",undefined,"learning-answer");answer.hidden=true;
  const heading=element("h3","Musterantwort");heading.tabIndex=-1;
  answer.append(heading,element("p",q.answer),element("h3","Darauf kommt es an"),element("p",q.criteria),sourceLine(q),element("p","Wie vollständig war deine eigene Antwort?"));
  const ratings=element("div",undefined,"learning-actions");
  for(const [id,name] of [["again","Noch unsicher"],["partial","Teilweise"],["sure","Sicher"]]){
    ratings.append(button(name,()=>{state.ratings[q.id]=rate(state.ratings[q.id],id);delete state.drafts[q.id];save();cursor++;renderPractice();}));
  }
  answer.append(ratings);panel.append(answer);
}
function setMode(m){
  mode=m;document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===m)));
  $("practice-panel").hidden=m==="exam";$("exam-panel").hidden=m!=="exam";
  if(m==="exam")renderExam();else makeQueue();
}
function examState(id){
  const x=state.exams[id];if(!x||typeof x!=="object"||Array.isArray(x))state.exams[id]={drafts:{},checked:{}};
  const e=state.exams[id];if(!e.drafts||typeof e.drafts!=="object"||Array.isArray(e.drafts))e.drafts={};
  if(!e.checked||typeof e.checked!=="object"||Array.isArray(e.checked))e.checked={};return e;
}
function renderExam(){
  refreshStats();const c=cases.find(x=>x.id===selectedCase)||cases[0];const e=examState(c.id),root=$("exam");root.replaceChildren();
  root.append(element("h2",c.title),element("p",c.story,"learning-case"),element("p","Bearbeite die "+c.tasks.length+" Aufgaben in eigenen Worten. Lösungsvorschläge sind zunächst verborgen. Die Operatoren orientieren sich an der PT2-Liste; die Fallaufgaben sind selbst entwickelt.","learning-note"));
  if(c.duration)root.append(element("p","Übungszeit: "+c.duration+" Minuten (15 Min. Lesen, 10 Min. Abschlusskontrolle, übrige Zeit bei den Aufgaben). Zeiten und Kriterien sind Lernvorschläge, kein amtlicher Erwartungshorizont.","learning-note"));
  c.tasks.forEach(([op,prompt,answer,criteria],i)=>{
    const task=element("section",undefined,"learning-task");
    const meta=c.taskMinutes?op+" · "+c.taskMinutes[i]+" Min.":op;
    task.append(element("p",meta,"learning-meta"),element("h3",(i+1)+". "+prompt));
    const label=element("label","Deine Antwort");
    const input=element("textarea");input.value=typeof e.drafts[i]==="string"?e.drafts[i]:"";
    input.addEventListener("input",()=>{e.drafts[i]=input.value;delete e.checked[i];select.value="";save();updateStatus();});label.append(input);task.append(label);
    const feedback=element("div",undefined,"learning-answer");feedback.hidden=true;
    const h=element("h3","Mögliche Lösung");h.tabIndex=-1;feedback.append(h,element("p",answer),element("h3","Selbstkontrolle"),element("p",criteria));
    const self=element("label","Eigene Einschätzung");
    const select=element("select");for(const [v,t] of [["","Noch nicht bewertet"],["again","Noch unsicher"],["partial","Teilweise"],["sure","Sicher"]])select.append(option(t,v));
    select.value=["again","partial","sure"].includes(e.checked[i])?e.checked[i]:"";select.addEventListener("change",()=>{if(select.value)e.checked[i]=select.value;else delete e.checked[i];save();updateStatus()});self.append(select);feedback.append(self);
    const reveal=button("Lösung vergleichen",()=>{feedback.hidden=false;reveal.disabled=true;h.focus()},"learning-primary");const row=element("div",undefined,"learning-actions");row.append(reveal);task.append(row,feedback);root.append(task);
  });
  const status=element("p",undefined,"learning-status");status.setAttribute("aria-live","polite");root.append(status);
  function updateStatus(){status.textContent=c.tasks.filter((_,i)=>["again","partial","sure"].includes(e.checked[i])).length+" von "+c.tasks.length+" Teilaufgaben selbst bewertet."}
  updateStatus();
  const refs=element("p",undefined,"learning-source");refs.append("Nachlesen: ",link("Prüfungsstruktur","analyse.html#pruefung")," · ",link("Kinderschutz","analyse.html#schutz")," · ",link("Konzeptentwicklung","analyse.html#konzept")," · ",link("Beziehungsarbeit","analyse.html#beziehung"));root.append(refs);
}
document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>setMode(b.dataset.mode)));
topicsSelect.addEventListener("change",makeQueue);levelSelect.addEventListener("change",makeQueue);basisSelect.addEventListener("change",makeQueue);
$("case-select").addEventListener("change",e=>{selectedCase=e.target.value;renderExam()});
$("reset").addEventListener("click",()=>{if(confirm("Alle Lernbewertungen und Texte dieses Lernmodus in diesem Browser löschen?")){state=fresh();save();setMode(mode)}});
save();setMode(cases.some(c=>c.id===initialCase)?"exam":["worksheet","reader","klausur"].includes(initialBasis)?"all":"review");
