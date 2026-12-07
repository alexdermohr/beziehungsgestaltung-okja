export const DAY = 86400000;
export function fresh(){return {version:1, ratings:{}, drafts:{}, exams:{}}}
export function normalize(raw){
  const valid = raw && raw.version===1;
  const obj = x => x && typeof x==="object" && !Array.isArray(x) ? x : {};
  if(!valid) return fresh();
  const ratings=Object.fromEntries(Object.entries(obj(raw.ratings)).filter(([,v])=>v && ["again","partial","sure"].includes(v.rating)&&Number.isFinite(v.due)&&Number.isInteger(v.streak)&&v.streak>=0));
  const drafts=Object.fromEntries(Object.entries(obj(raw.drafts)).filter(([,v])=>typeof v==="string"));
  return {version:1,ratings,drafts,exams:obj(raw.exams)};
}
export function rate(previous, rating, now=Date.now()){
  if(!["again","partial","sure"].includes(rating))throw new Error("Unbekannte Bewertung");
  const streak=rating==="sure"?(previous?.streak||0)+1:0;
  const days=rating==="again"?0:rating==="partial"?1:Math.min(30,2**Math.min(streak,5));
  return {rating,streak,due:now+days*DAY};
}
export function eligible(questions,state,{topic="all",level="all",basis="all",mode="review",now=Date.now()}={}){
  return questions.filter(q=>(topic==="all"||q.topic===topic)&&(level==="all"||q.level===level)&&(basis==="all"||(basis==="worksheet"&&q.basis==="Klausurblatt LF2/LF6")||(basis==="reader"&&!q.basis)||(basis==="klausur"&&(q.klausurFocus===true||q.basis==="Klausurfokus LF2/LF6")))&&(mode!=="review"||!state.ratings[q.id]||state.ratings[q.id].due<=now))
    .sort((a,b)=>(state.ratings[a.id]?.due??0)-(state.ratings[b.id]?.due??0));
}
export function counts(questions,state,now=Date.now()){
  return {total:questions.length,rated:questions.filter(q=>state.ratings[q.id]).length,sure:questions.filter(q=>state.ratings[q.id]?.rating==="sure").length,due:eligible(questions,state,{now}).length};
}
