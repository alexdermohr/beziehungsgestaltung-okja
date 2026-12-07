import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {questions,cases} from "../data/learning.mjs";
import {fresh,normalize,rate,eligible,counts,DAY} from "../learning-engine.mjs";
const root=new URL("../",import.meta.url);
const sources=JSON.parse(readFileSync(new URL("data/sources.json",root),"utf8")).sources;
const allTopics=["okja","beziehung","beduerfnisse","kommunikation","konzept","praevention","schutz","pruefung"];
assert.equal(new Set(questions.map(q=>q.id)).size,questions.length);
assert.deepEqual([...new Set(questions.map(q=>q.topic))].sort(),allTopics.sort());
assert.deepEqual([...new Set(questions.flatMap(q=>q.sources))].sort(),sources.map(s=>s.id).sort());
for(const q of questions)for(const key of ["prompt","answer","criteria","operator"])assert.ok(q[key].trim());
const supplement=questions.filter(q=>q.basis==="Klausurblatt LF2/LF6");
assert.equal(supplement.length,24);
assert.deepEqual(eligible(questions,fresh(),{basis:"worksheet",mode:"all"}).map(q=>q.id),supplement.map(q=>q.id));
assert.equal(eligible(questions,fresh(),{basis:"reader",mode:"all"}).length,questions.filter(q=>!q.basis).length);
assert.ok(eligible(questions,fresh(),{basis:"worksheet",topic:"beduerfnisse",mode:"all"}).every(q=>q.basis&&q.topic==="beduerfnisse"));
const knowledge=readFileSync(new URL("analyse.html",root),"utf8");
for(const q of supplement){assert.ok(knowledge.includes('id="'+q.anchor+'"'));assert.deepEqual(q.sources,[])}
assert.ok(cases.some(c=>c.id==="kb-settings"));
assert.ok(cases.length>=3);
for(const c of cases){assert.equal(c.tasks.length,c.duration?4:5);for(const task of c.tasks)assert.ok(task.every(x=>typeof x==="string"&&x.length>0))}
const focus=questions.filter(q=>q.basis==="Klausurfokus LF2/LF6");
assert.equal(focus.length,18);
const focusAll=questions.filter(q=>q.klausurFocus===true||q.basis==="Klausurfokus LF2/LF6");
assert.equal(focusAll.length,44);
assert.deepEqual(eligible(questions,fresh(),{basis:"klausur",mode:"all"}).map(q=>q.id),focusAll.map(q=>q.id));
const klausur=readFileSync(new URL("klausur.html",root),"utf8");
for(const q of focus){assert.ok(klausur.includes('id="'+q.anchor+'"'));assert.deepEqual(q.sources,[])}
const mockExam=cases.find(c=>c.id==="case-probeklausur-180");
assert.equal(mockExam.duration,180);
assert.equal(mockExam.taskMinutes.length,mockExam.tasks.length);
assert.equal(mockExam.taskMinutes.reduce((a,b)=>a+b,25),180);
for(const name of ["index.html","analyse.html","mindmap.html","fallwerkstatt.html"])assert.ok(readFileSync(new URL(name,root),"utf8").includes('href="lernen.html"'));
const now=12345678,s=fresh(),q=questions[0];
assert.equal(counts(questions,s,now).due,questions.length);
s.ratings[q.id]=rate(undefined,"sure",now);
assert.equal(s.ratings[q.id].due,now+2*DAY);
assert.equal(rate(s.ratings[q.id],"sure",now).due,now+4*DAY);
assert.equal(rate(s.ratings[q.id],"again",now).due,now);
assert.equal(rate(s.ratings[q.id],"partial",now).due,now+DAY);
assert.equal(eligible(questions,s,{now}).some(x=>x.id===q.id),false);
assert.equal(eligible(questions,s,{now:now+2*DAY}).some(x=>x.id===q.id),true);
assert.equal(eligible(questions,s,{now,mode:"all"}).length,questions.length);
assert.ok(eligible(questions,s,{now,topic:"schutz",level:"Transfer"}).every(x=>x.topic==="schutz"&&x.level==="Transfer"));
assert.deepEqual(normalize(null),fresh());assert.deepEqual(normalize(JSON.parse(JSON.stringify(s))),s);
console.log("OK Fragenkatalog, alle Quellen, Navigation, Bewertungslogik, Filter und Wiederholungszeitpunkte");
class Node{
  constructor(tag="div"){this.tag=tag;this.children=[];this.listeners={};this.dataset={};this.attrs={};this.hidden=false;this.disabled=false;this.value="";this.textContent=""}
  append(...c){this.children.push(...c);if(this.tag==="select"&&!this.children.slice(0,-c.length).length&&c[0]?.value!==undefined)this.value=c[0].value}
  replaceChildren(...c){this.children=[...c]}
  addEventListener(event,fn){this.listeners[event]=fn}
  setAttribute(k,v){this.attrs[k]=v}
  focus(){}
  querySelector(tag){return descendants(this).find(n=>n.tag===tag)}
  fire(event){this.listeners[event]?.({target:this})}
}
function descendants(n){return n.children.filter(c=>c instanceof Node).flatMap(c=>[c,...descendants(c)])}
const html=readFileSync(new URL("lernen.html",root),"utf8");
const ids=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Node(m[1]==="topic"||m[1]==="level"||m[1]==="basis"||m[1]==="case-select"?"select":"div")]));
for(const id of ["topic","level","basis"]) {const o=new Node("option");o.value="all";ids[id].append(o)}
const modes=["review","all","exam"].map(mode=>{const n=new Node("button");n.dataset.mode=mode;return n});
globalThis.document={getElementById:id=>ids[id],createElement:t=>new Node(t),querySelectorAll:s=>s==="[data-mode]"?modes:[]};
const mem=new Map();Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v)}});globalThis.confirm=()=>true;
const stored=()=>JSON.parse(mem.get("okja-pt2-learning-v1"));
const find=(root,txt)=>descendants(root).find(n=>n.textContent===txt);
await import("../lernen.mjs?first");
assert.equal(ids["exam-panel"].hidden,true);
let input=ids.practice.querySelector("textarea");input.value="Eigene Antwort";input.fire("input");
assert.equal(stored().drafts[q.id],"Eigene Antwort");
await import("../lernen.mjs?reload");
assert.equal(ids.practice.querySelector("textarea").value,"Eigene Antwort");
const feedback=descendants(ids.practice).find(n=>n.className==="learning-answer");assert.equal(feedback.hidden,true);
find(ids.practice,"Musterantwort und Kriterien zeigen").fire("click");assert.equal(feedback.hidden,false);
find(ids.practice,"Noch unsicher").fire("click");assert.equal(stored().ratings[q.id].rating,"again");assert.equal(stored().drafts[q.id],undefined);
modes[1].fire("click");ids.topic.value="okja";ids.topic.fire("change");assert.ok(descendants(ids.practice).some(n=>n.className==="learning-meta"&&n.textContent.startsWith("OKJA ·")));
ids.topic.value="all";ids.basis.value="worksheet";ids.basis.fire("change");assert.ok(descendants(ids.practice).some(n=>n.textContent===supplement[0].prompt));
ids.basis.value="all";ids.basis.fire("change");
modes[2].fire("click");assert.equal(ids["exam-panel"].hidden,false);assert.equal(ids["practice-panel"].hidden,true);
assert.equal(descendants(ids.exam).filter(n=>n.tag==="textarea").length,5);
const firstCase=cases[0].id;
input=ids.exam.querySelector("textarea");input.value="Fallanalyse";input.fire("input");
assert.equal(stored().exams[firstCase].drafts[0],"Fallanalyse");
find(ids.exam,"Lösung vergleichen").fire("click");
const select=ids.exam.querySelector("select");select.value="sure";select.fire("change");
assert.equal(stored().exams[firstCase].checked[0],"sure");
input.value="Überarbeitete Analyse";input.fire("input");assert.equal(stored().exams[firstCase].checked[0],undefined);
ids["case-select"].value=cases[1].id;ids["case-select"].fire("change");
assert.ok(find(ids.exam,cases[1].title));assert.equal(ids.exam.querySelector("textarea").value,"");
ids["case-select"].value=firstCase;ids["case-select"].fire("change");assert.equal(ids.exam.querySelector("textarea").value,"Überarbeitete Analyse");
ids.reset.fire("click");assert.deepEqual(stored().ratings,{});assert.deepEqual(stored().drafts,{});
console.log("OK Interaktionssimulation: Abruf, Speichern, Neuladen, Lösung, Selbstbewertung, Filter, Fallwechsel und Reset");

ids["case-select"].value=mockExam.id;ids["case-select"].fire("change");
assert.equal(descendants(ids.exam).filter(n=>n.tag==="textarea").length,4);
assert.ok(descendants(ids.exam).some(n=>n.textContent.includes("Übungszeit: 180 Minuten")));
assert.ok(descendants(ids.exam).some(n=>n.textContent.includes("45 Min.")));
ids.topic.value="all";ids.level.value="all";ids.basis.value="klausur";modes[1].fire("click");
assert.ok(find(ids.practice,focusAll[0].prompt));
for(let i=0;i<focusAll.indexOf(focus[0]);i++)find(ids.practice,"Überspringen").fire("click");
assert.ok(find(ids.practice,focus[0].prompt));
find(ids.practice,"Musterantwort und Kriterien zeigen").fire("click");
assert.ok(descendants(ids.practice).some(n=>n.href==="klausur.html#entwicklung"));
globalThis.location={search:"?case=case-probeklausur-180"};
await import("../lernen.mjs?directExam");
assert.equal(ids["exam-panel"].hidden,false);
assert.equal(ids["case-select"].value,mockExam.id);
assert.equal(descendants(ids.exam).filter(n=>n.tag==="textarea").length,4);
globalThis.location={search:"?basis=klausur"};
await import("../lernen.mjs?directFocus");
assert.equal(ids["practice-panel"].hidden,false);
assert.equal(ids.basis.value,"klausur");
assert.ok(find(ids.practice,focusAll[0].prompt));
delete globalThis.location;
console.log("OK Klausurfokus: 44 Aufgaben (18 neu), Lernlinks, direkter Einstieg und 180-Minuten-Probeklausur");
