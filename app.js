const SUBJECTS=[
 {id:"frontend",title:"Front End",file:"frontend.json",glyph:"</>",tint:"#edf0ff",color:"#4e63d5"},
 {id:"logic",title:"Lógica e Programação",file:"logic.json",glyph:"{ }",tint:"#f1edff",color:"#785bc7"},
 {id:"physics",title:"Física",file:"physics.json",glyph:"◉",tint:"#eaf6f1",color:"#188568"},
 {id:"math",title:"Matemática",file:"math.json",glyph:"∑",tint:"#fff4e8",color:"#c18237"}
];
const KEY="atlas_study_progress_v1";
const ELIMINATION_KEY="atlas_eliminated_options_v1";
const REVIEW_KEY="atlas_review_questions_v1";
const finalReviewState={sets:{},subjectId:"",index:0,answers:{},selected:null,eliminated:{}};
const FINAL_REVIEW_KEY="atlas_final_review_v1";
const state={banks:{},subject:null,questions:[],index:0,progress:readProgress(),eliminated:readEliminated(),review:readReview(),errorFilter:"all",reviewFilter:"all",selectedChoice:null,optionMaps:{}};
const UI_THEME_KEY="atlas_theme_preference";
const UI_MENU_KEY="atlas_menu_collapsed";
function applyTheme(theme){document.body.dataset.theme=theme;localStorage.setItem(UI_THEME_KEY,theme);const button=$("theme-toggle");if(button){button.innerHTML=theme==="dark"?"☀ <span>Tema</span>":"☾ <span>Tema</span>";button.setAttribute("aria-label",theme==="dark"?"Ativar tema claro":"Ativar tema escuro");}}
function applyMenu(collapsed){document.body.classList.toggle("sidebar-collapsed",collapsed);localStorage.setItem(UI_MENU_KEY,collapsed?"1":"0");const button=$("sidebar-toggle");if(button){button.textContent=collapsed?"☰":"‹";button.title=collapsed?"Expandir menu":"Recolher menu";button.setAttribute("aria-label",button.title);}}

function readEliminated(){try{return JSON.parse(localStorage.getItem(ELIMINATION_KEY)||"{}")}catch{return {}}}
function writeEliminated(){localStorage.setItem(ELIMINATION_KEY,JSON.stringify(state.eliminated))}
function readReview(){try{return JSON.parse(localStorage.getItem(REVIEW_KEY)||"{}")}catch{return {}}}
function writeReview(){localStorage.setItem(REVIEW_KEY,JSON.stringify(state.review))}
function reviewKey(subjectId,questionId){return `${subjectId}:${questionId}`}
function isMarkedForReview(subjectId,questionId){return !!state.review[reviewKey(subjectId,questionId)]}
function toggleReviewMark(){
 const q=state.questions[state.index],key=reviewKey(state.subject.id,q.id),wasMarked=!!state.review[key];
 if(wasMarked)delete state.review[key];else state.review[key]={subjectId:state.subject.id,questionId:q.id,markedAt:new Date().toISOString()};
 writeReview();renderQuestion();updateReviewCount();
 notify(wasMarked?"Marcação removida.":"Questão marcada para revisão.");
}
function updateReviewCount(){const badge=$("nav-review-count");if(!badge)return;const count=Object.keys(state.review).length;badge.textContent=count;badge.classList.toggle("has-errors",count>0)}
function eliminatedFor(question){return state.eliminated[`${state.subject.id}:${question.id}`]||[]}
function toggleEliminated(question,letter){
 const key=`${state.subject.id}:${question.id}`;
 const current=state.eliminated[key]||[];
 state.eliminated[key]=current.includes(letter)?current.filter(item=>item!==letter):[...current,letter];
 if(!state.eliminated[key].length)delete state.eliminated[key];
 writeEliminated();renderQuestion();
}
const $=id=>document.getElementById(id);
function readProgress(){try{return JSON.parse(localStorage.getItem(KEY)||"{}")}catch{return {}}}
function writeProgress(){localStorage.setItem(KEY,JSON.stringify(state.progress))}
function escapeHTML(value){return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]))}
function notify(message){const el=$("toast");el.textContent=message;el.classList.add("show");window.setTimeout(()=>el.classList.remove("show"),2600)}
function savedFor(subjectId){return state.progress[subjectId]||{}}
function currentAnswer(question){return savedFor(state.subject.id)[question.id]||null}
function subjectAnsweredCount(subjectId){return Object.keys(savedFor(subjectId)).filter(key=>key!=="_completedAll").length}
function canRetrySubject(subjectId){return !!savedFor(subjectId)._completedAll || subjectAnsweredCount(subjectId)>=100}
function subjectIsComplete(){return Object.keys(savedFor(state.subject.id)).length>=state.questions.length}
function calculate(){
 let answered=0,correct=0;const subjects={};
 for(const subject of SUBJECTS){
  const records=savedFor(subject.id),questions=state.banks[subject.id]?.questions||[],modules={};
  let subjectAnswered=0,subjectCorrect=0;
  for(const q of questions){const record=records[q.id];if(!record)continue;subjectAnswered++;if(record.correct)subjectCorrect++;
   const module=q.module||"Geral";if(!modules[module])modules[module]={answered:0,correct:0};
   modules[module].answered++;if(record.correct)modules[module].correct++;
  }
  subjects[subject.id]={title:subject.title,answered:subjectAnswered,correct:subjectCorrect,modules};
  answered+=subjectAnswered;correct+=subjectCorrect;
 }
 return {answered,correct,accuracy:answered?Math.round(correct/answered*100):0,subjects};
}
async function start(){
 try{
  const loaded=await Promise.all(SUBJECTS.map(async s=>{const response=await fetch(s.file);if(!response.ok)throw new Error(`Não foi possível abrir ${s.file}`);return [s.id,await response.json()]}));
  loaded.forEach(([id,data])=>state.banks[id]=data);
  const finalResponse=await fetch("final-review.json");
  if(!finalResponse.ok)throw new Error("Não foi possível abrir final-review.json");
  finalReviewState.sets=await finalResponse.json();
  try{finalReviewState.answers=JSON.parse(localStorage.getItem(FINAL_REVIEW_KEY)||"{}")}catch{finalReviewState.answers={}}
  buildNavigation();renderDashboard();updateErrorCount(collectErrors().length);updateReviewCount();
 }catch(error){
  document.querySelector(".app").innerHTML=`<div style="max-width:650px;margin:12vh auto;padding:30px;font:16px Arial;color:#26334b"><h1>Não foi possível carregar o Atlas</h1><p>${escapeHTML(error.message)}</p><p>Abra a pasta pelo VS Code com a extensão Live Server e acesse pelo endereço local. Os arquivos JSON precisam ser carregados por um servidor local.</p></div>`;
 }
}
function buildNavigation(){
 const nav=$("subject-nav");nav.innerHTML="";
 for(const subject of SUBJECTS){
  const button=document.createElement("button");button.className="side-link";button.innerHTML=`<span class="nav-glyph" style="background:${subject.tint};color:${subject.color}">${subject.glyph}</span>${escapeHTML(subject.title)}`;
  button.addEventListener("click",()=>openSubject(subject.id));nav.append(button);
 }
 const grid=$("subject-grid");grid.innerHTML="";
 for(const subject of SUBJECTS){
  const button=document.createElement("button");button.className="subject-card";
  button.innerHTML=`<span class="subject-glyph" style="background:${subject.tint};color:${subject.color}">${subject.glyph}</span><h3>${escapeHTML(subject.title)}</h3><p>100 questões disponíveis</p><span class="subject-bottom"><span>Começar a estudar</span><b>→</b></span>`;
  button.addEventListener("click",()=>openSubject(subject.id));grid.append(button);
 }
}
function renderDashboard(){
 const stats=calculate();
 $("global-accuracy").innerHTML=`${stats.accuracy}<small>%</small>`;
 $("global-answered").innerHTML=`${stats.answered}<small> / 400</small>`;
 $("global-correct").textContent=stats.correct;
 $("global-description").textContent=stats.answered?`${stats.correct} acertos em ${stats.answered} questões respondidas.`:"Responda às primeiras questões para começar a medir seu desempenho.";
 $("global-progress").style.width=stats.accuracy+"%";
 const analysis=$("analysis-grid");analysis.innerHTML="";
 const ranked=Object.entries(stats.subjects).filter(([,s])=>s.answered>0).sort((a,b)=>(a[1].correct/a[1].answered)-(b[1].correct/b[1].answered));
 for(const subject of SUBJECTS){
  const s=stats.subjects[subject.id],percentage=s.answered?Math.round(s.correct/s.answered*100):0;
  const modules=Object.entries(s.modules).filter(([,m])=>m.answered>0).sort((a,b)=>(a[1].correct/a[1].answered)-(b[1].correct/b[1].answered));
  const weak=modules[0];
  const card=document.createElement("article");card.className="analysis-card";
  card.innerHTML=`<div class="analysis-top"><span>${escapeHTML(s.title)}</span><strong>${s.answered?percentage+"%":"—"}</strong></div><div class="analysis-sub">${s.answered?`${s.correct} acertos de ${s.answered} respondidas`:"Nenhuma questão respondida ainda"}</div><div class="analysis-bar"><i style="width:${percentage}%"></i></div>${weak?`<div class="weak-topic">Menor desempenho: <b>${escapeHTML(weak[0])}</b> · ${Math.round(weak[1].correct/weak[1].answered*100)}%</div>`:""}`;
  analysis.append(card);
 }
 const focus=ranked[0];
 $("global-description").textContent=stats.answered?`${stats.correct} acertos em ${stats.answered} questões respondidas.`:"Responda às primeiras questões para começar a medir seu desempenho.";
 const tableBody=$("performance-table-body"),tableFoot=$("performance-table-foot");
 tableBody.innerHTML="";
 for(const subject of SUBJECTS){
  const s=stats.subjects[subject.id],percentage=s.answered?Math.round(s.correct/s.answered*100):0;
  const row=document.createElement("tr");
  row.innerHTML=`<td>${escapeHTML(s.title)}</td><td>${s.answered}</td><td>${s.correct}</td><td><span class="table-average">${s.answered?percentage+"%":"—"}</span></td>`;
  tableBody.append(row);
 }
 tableFoot.innerHTML=`<tr><th>Geral</th><th>${stats.answered}</th><th>${stats.correct}</th><th><span class="table-average">${stats.accuracy}%</span></th></tr>`;
}
function collectErrors(){
 const errors=[];
 for(const subject of SUBJECTS){
  const records=savedFor(subject.id),questions=state.banks[subject.id]?.questions||[];
  for(const q of questions){const record=records[q.id];if(record&&!record.correct)errors.push({subject,q,record})}
 }
 return errors;
}
function showErrors(filter="all"){
 state.errorFilter=filter;
 $("dashboard").classList.add("hidden");$("study-page").classList.add("hidden");$("study-review-page").classList.add("hidden");$("review-page").classList.add("hidden");$("errors-page").classList.remove("hidden");$("written-page").classList.add("hidden");$("top-title").textContent="Meus erros";
 const errors=collectErrors();$("errors-total").textContent=`${errors.length} ${errors.length===1?"erro":"erros"}`;
 const filters=$("error-filters");filters.innerHTML="";
 const choices=[{id:"all",label:"Todas" },...SUBJECTS.map(s=>({id:s.id,label:s.title}))];
 choices.forEach(item=>{const button=document.createElement("button");button.className="error-filter"+(filter===item.id?" active":"");button.textContent=item.label;button.addEventListener("click",()=>showErrors(item.id));filters.append(button)});
 const list=$("errors-list");list.innerHTML="";
 const selected=filter==="all"?errors:errors.filter(e=>e.subject.id===filter);
 if(!selected.length){list.innerHTML=`<div class="errors-empty"><div class="empty-mark">✓</div><h3>${errors.length?"Nenhum erro nesta matéria":"Nenhum erro registrado"}</h3><p>${errors.length?"Você não errou questões desta matéria até agora.":"Quando errar uma questão, ela aparecerá aqui para revisão."}</p></div>`;updateErrorCount(errors.length);return}
 SUBJECTS.filter(s=>filter==="all"||s.id===filter).forEach(subject=>{
  const items=selected.filter(e=>e.subject.id===subject.id);if(!items.length)return;
  const group=document.createElement("section");group.className="error-group";
  const heading=document.createElement("div");heading.className="error-group-heading";heading.innerHTML=`<h3>${escapeHTML(subject.title)}</h3><span>${items.length} ${items.length===1?"questão":"questões"}</span>`;group.append(heading);
  items.forEach(({q,record})=>{
   const card=document.createElement("article");card.className="error-card";
   const chosen=q.options[record.choice]??"Alternativa não disponível",correct=q.options[q.correct]??"";
   card.innerHTML=`<div class="error-card-meta"><span>${escapeHTML(q.module||"Geral")}</span><b>Questão ${String(q.number).padStart(2,"0")}</b></div><h4>${escapeHTML(q.title)}</h4><p class="error-statement">${escapeHTML(q.statement)}</p><div class="answer-review wrong-review"><b>Sua resposta (${escapeHTML(record.choice)}):</b> ${escapeHTML(chosen)}</div><div class="answer-review right-review"><b>Resposta correta (${escapeHTML(q.correct)}):</b> ${escapeHTML(correct)}</div><div class="error-explanation"><b>Explicação</b><p>${escapeHTML(q.explanation||"Não há explicação cadastrada.")}</p></div><button class="review-question-button">Abrir questão <span>→</span></button>`;
   card.querySelector(".review-question-button").addEventListener("click",()=>{openSubject(subject.id);const index=state.questions.findIndex(item=>item.id===q.id);if(index>=0){state.index=index;renderQuestion()}});
   group.append(card);
  });
  list.append(group);
 });
 updateErrorCount(errors.length);
}
function showReview(filter=state.reviewFilter){
 state.reviewFilter=filter;
 const subjectFilter=$("review-subject-filter");if(subjectFilter&&subjectFilter.value!==filter)subjectFilter.value=filter;
 $("final-review-page").classList.add("hidden");$("dashboard").classList.add("hidden");$("study-page").classList.add("hidden");$("study-review-page").classList.add("hidden");$("errors-page").classList.add("hidden");$("review-page").classList.remove("hidden");$("written-page").classList.add("hidden");$("top-title").textContent="Questões marcadas para revisão";
 const allEntries=Object.values(state.review),entries=filter==="all"?allEntries:allEntries.filter(entry=>entry.subjectId===filter),list=$("review-list");list.innerHTML="";
 $("review-total").textContent=`${entries.length} ${entries.length===1?"questão marcada":"questões marcadas"}`;
 if(!entries.length){list.innerHTML=`<div class="errors-empty"><div class="empty-mark">☆</div><h3>${allEntries.length?"Nenhuma questão marcada nesta matéria":"Nenhuma questão marcada"}</h3><p>${allEntries.length?"Escolha outra matéria ou selecione Todas as matérias.":"Use “Marcar para revisão” durante os estudos para guardar questões que deseja rever depois."}</p></div>`;return}
 SUBJECTS.forEach(subject=>{
  const questions=state.banks[subject.id]?.questions||[];
  const items=entries.filter(entry=>entry.subjectId===subject.id).map(entry=>({entry,q:questions.find(q=>q.id===entry.questionId)})).filter(item=>item.q);
  if(!items.length)return;
  const group=document.createElement("section");group.className="error-group";
  const heading=document.createElement("div");heading.className="error-group-heading";heading.innerHTML=`<h3>${escapeHTML(subject.title)}</h3><span>${items.length} ${items.length===1?"questão":"questões"}</span>`;group.append(heading);
  items.forEach(({entry,q})=>{
   const card=document.createElement("article");card.className="error-card review-card";
   card.innerHTML=`<div class="error-card-meta"><span>${escapeHTML(q.module||"Geral")}</span><b>Questão ${String(q.number).padStart(2,"0")}</b></div><h4>${escapeHTML(q.title)}</h4><p class="error-statement">${escapeHTML(q.statement)}</p><div class="review-card-actions"><button class="review-question-button">Abrir questão <span>→</span></button><button class="unmark-question-button">Remover marcação</button></div>`;
   card.querySelector(".review-question-button").addEventListener("click",()=>{openSubject(subject.id);const index=state.questions.findIndex(item=>item.id===q.id);if(index>=0){state.index=index;renderQuestion()}});
   card.querySelector(".unmark-question-button").addEventListener("click",()=>{delete state.review[reviewKey(entry.subjectId,entry.questionId)];writeReview();showReview();updateReviewCount()});
   group.append(card);
  });
  list.append(group);
 });
}

async function openFinalReview(){
 $("dashboard").classList.add("hidden");$("study-page").classList.add("hidden");$("study-review-page").classList.add("hidden");$("errors-page").classList.add("hidden");$("review-page").classList.add("hidden");$("written-page").classList.add("hidden");$("final-review-page").classList.remove("hidden");
 $("top-title").textContent="Revisão FINAL";
 if(!finalReviewState.answers||!Object.keys(finalReviewState.answers).length){try{finalReviewState.answers=JSON.parse(localStorage.getItem(FINAL_REVIEW_KEY)||"{}")}catch{finalReviewState.answers={}}}
 document.querySelectorAll("[data-final-subject]").forEach(button=>button.classList.toggle("active",button.dataset.finalSubject===finalReviewState.subjectId));
 if(finalReviewState.subjectId)renderFinalReview(finalReviewState.subjectId);
}
function saveFinalReview(){localStorage.setItem(FINAL_REVIEW_KEY,JSON.stringify(finalReviewState.answers))}
function finalQuestionStatement(q){
 let statement=escapeHTML(q.statement||"");
 // Highlight inline C#/JavaScript code and move longer code fragments to a readable block.
 const markers=["public bool ","let a = ","const ","function "];
 let splitAt=-1;
 markers.forEach(marker=>{const at=(q.statement||"").indexOf(marker);if(at>=0&&(splitAt<0||at<splitAt))splitAt=at});
 if(splitAt>0){
  const before=escapeHTML(q.statement.slice(0,splitAt).trim());
  const code=escapeHTML(q.statement.slice(splitAt).trim());
  statement=`${before}<pre class="final-code"><code>${code}</code></pre>`;
 }else{
  statement=statement.replace(/(public bool|return|let |const |console\.log|new |class )/g,'<code class="final-inline-code">$1</code>');
 }
 return statement;
}
function renderFinalReview(subjectId){
 finalReviewState.subjectId=subjectId;
 const box=$("final-review-content");
 if(!subjectId){box.innerHTML=`<div class="errors-empty"><div class="empty-mark">⚑</div><h3>Prepare sua revisão</h3><p>Selecione uma matéria para começar o simulado de revisão final.</p></div>`;return}
 const set=finalReviewState.sets[subjectId];
 if(!set){box.innerHTML=`<div class="errors-empty"><h3>Carregando questões...</h3></div>`;return}
 const records=finalReviewState.answers[subjectId]||{};
 const answered=Object.keys(records).length;
 const correct=Object.values(records).filter(r=>r.correct).length;
 if(answered>=set.questions.length){
  box.innerHTML=`<div class="final-review-result"><div class="eyebrow">SIMULADO CONCLUÍDO</div><h3>${escapeHTML(set.title)}</h3><div class="final-review-score">${correct}<small> / ${set.questions.length} acertos</small></div><p>Seu aproveitamento foi de ${Math.round(correct/set.questions.length*100)}%.</p><button class="review-question-button" id="final-review-restart">Refazer esta matéria</button></div>`;
  $("final-review-restart").addEventListener("click",()=>{delete finalReviewState.answers[subjectId];saveFinalReview();finalReviewState.index=0;renderFinalReview(subjectId)});return;
 }
 let index=Math.min(finalReviewState.index||0,set.questions.findIndex(q=>!records[q.id]));
 if(index<0)index=0;
 while(records[set.questions[index]?.id]&&index<set.questions.length-1)index++;
 finalReviewState.index=index;
 const q=set.questions[index],record=records[q.id];
 const eliminated=finalReviewState.eliminated[q.id]||[];
 const options=Object.entries(q.options).map(([letter,value])=>`<div class="final-option-wrap"><button class="final-option ${record?(letter===q.correct?"correct":letter===record.choice?"incorrect":""):""} ${eliminated.includes(letter)?"eliminated":""}" data-letter="${letter}" ${record||eliminated.includes(letter)?"disabled":""}><b>${letter}</b><span>${escapeHTML(value)}</span></button>${!record?`<button class="final-eliminate" type="button" data-eliminate="${letter}" aria-label="Eliminar alternativa ${letter}" title="Eliminar alternativa">${eliminated.includes(letter)?"↶":"×"}</button>`:""}</div>`).join("");
 const difficulty=q.difficulty||"Médio";
 box.innerHTML=`<div class="final-review-progress"><div><span>${escapeHTML(set.title)}</span><b>Questão ${index+1} de ${set.questions.length}</b></div><div class="progress-track"><span style="width:${answered/set.questions.length*100}%"></span></div><small>${answered} respondidas · ${correct} acertos</small></div>
 <article class="final-question-card"><div class="final-question-meta"><span>QUESTÃO ${String(q.number).padStart(2,"0")}</span><span class="final-difficulty ${difficulty.toLowerCase().replaceAll(" ","-")}">${escapeHTML(difficulty.toUpperCase())}</span></div><h3>${finalQuestionStatement(q)}</h3><div class="final-options">${options}</div>
 ${record?`<div class="final-feedback ${record.correct?"good":"bad"}"><strong>${record.correct?"Resposta correta.":"Resposta incorreta. Alternativa correta: "+q.correct}</strong><p>${escapeHTML(q.explanation||"")}</p></div>`:""}
 <div class="final-question-actions">${record?`<button class="review-question-button" id="final-next">${index===set.questions.length-1?"Finalizar revisão":"Próxima questão"} <span>→</span></button>`:`<span class="final-hint">Use o X para eliminar alternativas que considerar incorretas.</span>`}</div></article>`;
 if(!record){
  box.querySelectorAll(".final-option").forEach(button=>button.addEventListener("click",()=>{
   const choice=button.dataset.letter;
   if((finalReviewState.eliminated[q.id]||[]).includes(choice))return;
   if(!finalReviewState.answers[subjectId])finalReviewState.answers[subjectId]={};
   finalReviewState.answers[subjectId][q.id]={choice,correct:choice===q.correct,answeredAt:new Date().toISOString()};
   saveFinalReview();renderFinalReview(subjectId);
  }));
  box.querySelectorAll("[data-eliminate]").forEach(button=>button.addEventListener("click",()=>{
   const letter=button.dataset.eliminate;
   const list=finalReviewState.eliminated[q.id]||[];
   finalReviewState.eliminated[q.id]=list.includes(letter)?list.filter(x=>x!==letter):[...list,letter];
   renderFinalReview(subjectId);
  }));
 }else{
  $("final-next").addEventListener("click",()=>{finalReviewState.index=index+1;renderFinalReview(subjectId)});
 }
}
function updateErrorCount(count){$("nav-error-count").textContent=count;$("nav-error-count").classList.toggle("has-errors",count>0)}
function renderSubjectStats(){
 const panel=$("subject-stats");
 if(!state.subject||subjectAnsweredCount(state.subject.id)<state.questions.length){panel.classList.add("hidden");return}
 const records=savedFor(state.subject.id),total=state.questions.length;
 const correct=state.questions.filter(q=>records[q.id]?.correct).length;
 const wrong=total-correct,accuracy=Math.round(correct/total*100);
 $("subject-stats-summary").innerHTML=`
  <div class="subject-stat"><span>Questões concluídas</span><strong>${total} / ${total}</strong></div>
  <div class="subject-stat"><span>Acertos</span><strong class="stat-good">${correct}</strong></div>
  <div class="subject-stat"><span>Erros</span><strong class="stat-bad">${wrong}</strong></div>
  <div class="subject-stat"><span>Aproveitamento</span><strong>${accuracy}%</strong></div>`;
 $("subject-result-chart").innerHTML=`<div class="result-donut" style="--good:${accuracy}%"><div><strong>${accuracy}%</strong><span>de acertos</span></div></div>
  <div class="result-legend"><span><i class="legend-right"></i>Acertos <b>${correct}</b></span><span><i class="legend-wrong"></i>Erros <b>${wrong}</b></span></div>`;
 const modules={};
 state.questions.forEach(q=>{const name=q.module||"Geral";if(!modules[name])modules[name]={total:0,correct:0};modules[name].total++;if(records[q.id]?.correct)modules[name].correct++});
 const chart=$("subject-module-chart");chart.innerHTML="";
 Object.entries(modules).forEach(([name,data])=>{
  const pct=Math.round(data.correct/data.total*100),row=document.createElement("div");row.className="module-stat-row";
  row.innerHTML=`<div class="module-stat-label"><span>${escapeHTML(name)}</span><b>${pct}%</b></div><div class="module-stat-track"><i style="width:${pct}%"></i></div><small>${data.correct} acertos de ${data.total} questões</small>`;
  chart.append(row);
 });
 panel.classList.remove("hidden");
}
function showStudyReview(){
 $("final-review-page").classList.add("hidden");$("dashboard").classList.add("hidden");$("study-page").classList.add("hidden");$("errors-page").classList.add("hidden");$("review-page").classList.add("hidden");$("study-review-page").classList.remove("hidden");$("written-page").classList.add("hidden");
 $("top-title").textContent="Revisão";
 const selector=$("study-review-subject");
 if(!selector.value){$("study-review-output").innerHTML=`<div class="errors-empty"><div class="empty-mark">▤</div><h3>Escolha uma matéria</h3><p>O Atlas vai montar uma revisão com os conteúdos e explicações do material de cada matéria.</p></div>`}
 else renderStudyReview(selector.value);
}
function renderStudyReview(subjectId){
 const subject=SUBJECTS.find(item=>item.id===subjectId),questions=state.banks[subjectId]?.questions||[],output=$("study-review-output");
 if(!subject||!questions.length){output.innerHTML=`<div class="errors-empty"><h3>Conteúdo indisponível</h3><p>Não foi possível carregar a revisão desta matéria.</p></div>`;return}
 const modules=new Map();
 questions.forEach(q=>{const name=q.module||"Conteúdos gerais";if(!modules.has(name))modules.set(name,[]);modules.get(name).push(q)});
 output.innerHTML=`<div class="study-review-heading"><div><span class="eyebrow">${escapeHTML(subject.title.toUpperCase())}</span><h2>Guia de revisão</h2><p>${questions.length} tópicos organizados a partir das questões e explicações desta matéria.</p></div><span class="errors-total">${modules.size} módulos</span></div>`;
 for(const [module,items] of modules){
  const section=document.createElement("details");section.className="study-review-module";section.open=modules.size===1;
  const summary=document.createElement("summary");summary.innerHTML=`<span>${escapeHTML(module)}</span><small>${items.length} tópicos</small>`;section.append(summary);
  const list=document.createElement("div");list.className="study-review-topics";
  items.forEach((q,index)=>{
   const card=document.createElement("article");card.className="study-review-topic";
   card.innerHTML=`<div class="study-review-topic-meta">TÓPICO ${String(q.number).padStart(2,"0")}</div><h3>${escapeHTML(q.title)}</h3><p class="study-review-question">${escapeHTML(q.statement)}</p><div class="study-review-key"><b>Para lembrar</b><p>${escapeHTML(q.explanation||"Consulte o enunciado e as alternativas desta questão para revisar o conceito.")}</p></div>`;
   list.append(card);
  });
  section.append(list);output.append(section);
 }
}
const WRITTEN_ANSWERS_KEY="atlas_written_answers_v1";
function readWrittenAnswers(){try{return JSON.parse(localStorage.getItem(WRITTEN_ANSWERS_KEY)||"{}")}catch{return {}}}
function saveWrittenAnswer(key,value){const all=readWrittenAnswers();all[key]=value;localStorage.setItem(WRITTEN_ANSWERS_KEY,JSON.stringify(all))}
function showWrittenPage(){
 ["dashboard","study-page","errors-page","review-page","study-review-page"].forEach(id=>$(id).classList.add("hidden"));
 $("written-page").classList.remove("hidden");$("top-title").textContent="Questões escritas";
 if($("written-subject").value)renderWrittenQuestions($("written-subject").value);
}
async function renderWrittenQuestions(subjectId){
 const output=$("written-output");
 if(!subjectId){output.innerHTML=`<div class="errors-empty"><h3>Escolha uma matéria</h3><p>Selecione uma matéria para carregar os desafios de programação.</p></div>`;return}
 try{
  const response=await fetch("written.json");if(!response.ok)throw new Error("written.json não encontrado");
  const banks=await response.json(),bank=banks[subjectId];
  if(!bank){output.textContent="Matéria não encontrada.";return}
  const answers=readWrittenAnswers();
  output.innerHTML=`<div class="written-heading"><div><span class="eyebrow">${escapeHTML(bank.title.toUpperCase())}</span><h2>Desafios de código</h2><p>${bank.questions.length} exercícios. Escreva seu código e clique em Corrigir código.</p></div><span class="errors-total">${bank.questions.length} desafios</span></div>`;
  const list=document.createElement("div");list.className="written-list";
  bank.questions.forEach(q=>{
   const key=`${subjectId}:${q.id}`,saved=answers[key]||"",card=document.createElement("article");card.className="written-question-card coding-card";
   card.innerHTML=`<div class="study-review-topic-meta">DESAFIO ${String(q.number).padStart(2,"0")} · ${escapeHTML(q.language.toUpperCase())}</div><h3>${escapeHTML(q.title)}</h3><p class="written-prompt">${escapeHTML(q.prompt)}</p><label for="code-${q.id}">Seu código</label><textarea class="code-editor" id="code-${q.id}" rows="9" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Digite seu código aqui...">${escapeHTML(saved)}</textarea><div class="written-actions"><span class="written-save-status">${saved?"Código salvo":"Salvamento automático"}</span><button type="button" class="button-primary grade-code-button">Corrigir código</button></div><div class="code-feedback hidden" aria-live="polite"></div>`;
   const editor=card.querySelector("textarea"),status=card.querySelector(".written-save-status"),feedback=card.querySelector(".code-feedback");
   editor.addEventListener("input",()=>{saveWrittenAnswer(key,editor.value);status.textContent="Código salvo automaticamente";feedback.classList.add("hidden")});
   card.querySelector(".grade-code-button").addEventListener("click",()=>{
    const code=editor.value.trim();if(!code){feedback.className="code-feedback bad";feedback.textContent="Escreva uma solução antes de corrigir.";return}
    const checks=q.checks||[],passed=checks.filter(pattern=>{try{return new RegExp(pattern,"i").test(code)}catch{return false}}),missing=checks.filter(pattern=>{try{return !new RegExp(pattern,"i").test(code)}catch{return true}}),score=Math.round(passed.length/Math.max(checks.length,1)*100);
    feedback.className="code-feedback "+(score===100?"good":"bad");
    feedback.innerHTML=`<strong>${score===100?"Desafio concluído!":"Correção: "+score+"% dos critérios identificados"}</strong><p>${passed.length} de ${checks.length} critérios encontrados.</p>${missing.length?`<p>Revise estes pontos do enunciado: ${missing.map((_,i)=>`critério ${checks.indexOf(missing[i])+1}`).join(", ")}.</p>`:"<p>Todos os critérios essenciais foram encontrados no seu código.</p>"}<small>Correção automática por análise da estrutura do código; confira também se a solução funciona ao executar.</small>`;
   });
   list.append(card);
  });
  output.append(list);
 }catch(error){output.innerHTML=`<div class="errors-empty"><h3>Não foi possível carregar os desafios</h3><p>Verifique se written.json está na raiz do projeto junto com os demais arquivos.</p></div>`}
}
function openSubject(id){
 $("final-review-page").classList.add("hidden");
 state.subject=SUBJECTS.find(s=>s.id===id);state.questions=state.banks[id].questions;state.index=0;
 state.optionMaps={};
 state.questions.forEach(q=>{
  const originals=Object.keys(q.options),shuffled=[...originals];
  for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
  state.optionMaps[q.id]=Object.fromEntries(shuffled.map((original,index)=>[String.fromCharCode(65+index),original]));
 });
 $("dashboard").classList.add("hidden");$("errors-page").classList.add("hidden");$("review-page").classList.add("hidden");$("study-review-page").classList.add("hidden");$("written-page").classList.add("hidden");$("study-page").classList.remove("hidden");$("top-title").textContent=state.subject.title;
 $("study-course").textContent=state.subject.title.toUpperCase();$("study-eyebrow").textContent="SUA SESSÃO DE ESTUDO";$("study-name").textContent=state.subject.title;$("study-desc").textContent="Responda com calma. Seu progresso é salvo automaticamente.";
 buildQuestionIndex();renderQuestion();
 window.scrollTo({top:0,behavior:"smooth"});
}
function buildQuestionIndex(){
 const container=$("question-index-list");container.innerHTML="";
 state.questions.forEach((q,index)=>{const button=document.createElement("button");button.className="index-button";button.textContent=String(q.number).padStart(2,"0");button.id=`index-${index}`;button.addEventListener("click",()=>{state.index=index;renderQuestion()});container.append(button)});
}
function renderQuestion(){
 const q=state.questions[state.index],record=currentAnswer(q);state.selectedChoice=null;
 const completed=subjectAnsweredCount(state.subject.id);
 $("index-count").textContent=`${completed} / ${state.questions.length}`;$("completion-value").textContent=Math.round(completed/state.questions.length*100)+"%";
 $("module-label").textContent=q.module||"GERAL";$("question-label").textContent=`QUESTÃO ${String(q.number).padStart(2,"0")}`;
 $("question-heading").textContent=q.title;$("question-prompt").textContent=q.statement;
  const marked=isMarkedForReview(state.subject.id,q.id);
  $("review-mark-button").classList.toggle("marked",marked);
  $("review-mark-button").textContent=marked?"★ Marcada para revisão · Remover":"☆ Marcar para revisão";
 const options=$("answer-list");options.innerHTML="";
 const optionMap=state.optionMaps[q.id]||Object.fromEntries(Object.keys(q.options).map(k=>[k,k]));
 Object.entries(optionMap).forEach(([letter,originalLetter])=>{
  const text=q.options[originalLetter];
  const button=document.createElement("button");
  const isEliminated=eliminatedFor(q).includes(originalLetter);
  button.className="answer-option"+(isEliminated?" eliminated":"");
  button.innerHTML=`<span class="answer-letter">${letter}</span><span class="answer-text">${escapeHTML(text)}</span><span class="eliminate-option" role="button" tabindex="0" aria-label="${isEliminated?"Restaurar":"Eliminar"} alternativa ${letter}" title="${isEliminated?"Restaurar alternativa":"Marcar como eliminada"}">${isEliminated?"×":"X"}</span>`;
  button.addEventListener("click",()=>selectAnswer(letter));
  const eliminate=button.querySelector(".eliminate-option");
  eliminate.addEventListener("click",event=>{event.stopPropagation();if(!record)toggleEliminated(q,originalLetter)});
  eliminate.addEventListener("keydown",event=>{if((event.key==="Enter"||event.key===" ")&&!record){event.preventDefault();event.stopPropagation();toggleEliminated(q,originalLetter)}});
  if(record)eliminate.style.display="none";
  options.append(button);
 });
 $("confirm-answer").disabled=true;
 $("confirm-answer").classList.toggle("hidden",!!record);
 $("answer-feedback").className="answer-feedback hidden";$("answer-feedback").innerHTML="";
 $("retry-button").classList.toggle("hidden",!(record&&subjectIsComplete()));
 if(record){displayResult(q,record);$("continue-button").disabled=false;$("save-message").textContent="Resposta recuperada do armazenamento local."}
 else{$("continue-button").disabled=true;$("save-message").textContent="Sua resposta será salva automaticamente."}
 $("continue-button").innerHTML=state.index===state.questions.length-1?'Finalizar matéria <span>✓</span>':'Próxima questão <span>→</span>';
 document.querySelectorAll(".index-button").forEach((button,index)=>{
  const saved=currentAnswer(state.questions[index]);
  button.classList.toggle("current",index===state.index);
  button.classList.toggle("done",!!saved);
  button.classList.toggle("right",!!saved&&saved.correct);
  button.classList.toggle("wrong",!!saved&&!saved.correct);
 });
 $("index-"+state.index)?.scrollIntoView({block:"nearest",inline:"nearest"});
}
function selectAnswer(choice){
 const q=state.questions[state.index];
 if(currentAnswer(q))return;
 const originalChoice=(state.optionMaps[q.id]||{})[choice]||choice;
 if(eliminatedFor(q).includes(originalChoice)){notify("Essa alternativa foi eliminada. Restaure-a pelo X para selecioná-la.");return}
 state.selectedChoice=originalChoice;
 document.querySelectorAll(".answer-option").forEach(button=>{
  button.classList.toggle("selected",button.querySelector(".answer-letter")?.textContent===choice);
 });
 $("confirm-answer").disabled=false;
}
$("confirm-answer").addEventListener("click",()=>{
 if(!state.selectedChoice)return;
 answer(state.selectedChoice);
 $("confirm-answer").classList.add("hidden");
});
function displayResult(q,record){
 const optionMap=state.optionMaps[q.id]||Object.fromEntries(Object.keys(q.options).map(k=>[k,k]));
 const visibleForOriginal=Object.fromEntries(Object.entries(optionMap).map(([visible,original])=>[original,visible]));
 document.querySelectorAll(".answer-option").forEach(button=>{
  button.disabled=true;
  const visibleLetter=button.querySelector(".answer-letter")?.textContent;
  const originalLetter=optionMap[visibleLetter];
  if(originalLetter===q.correct)button.classList.add("correct");
  if(originalLetter===record.choice&&!record.correct)button.classList.add("incorrect");
 });
 const correctVisible=visibleForOriginal[q.correct]||q.correct;
 const feedback=$("answer-feedback");feedback.className="answer-feedback "+(record.correct?"good":"bad");
 feedback.innerHTML=`<strong>${record.correct?"Resposta correta.":"Resposta incorreta. Alternativa correta: "+correctVisible}</strong>${escapeHTML(q.explanation||"Não há explicação cadastrada para esta questão.")}`;
}
function answer(choice){
 const q=state.questions[state.index];if(currentAnswer(q))return;
 const record={choice,correct:choice===q.correct,answeredAt:new Date().toISOString()};state.selectedChoice=null;
 if(!state.progress[state.subject.id])state.progress[state.subject.id]={};
 state.progress[state.subject.id][q.id]=record;writeProgress();displayResult(q,record);
 $("retry-button").classList.toggle("hidden",!subjectIsComplete());$("continue-button").disabled=false;$("save-message").textContent="✓ Resposta salva neste navegador.";
 $("index-"+state.index)?.classList.add("done");$("index-count").textContent=`${subjectAnsweredCount(state.subject.id)} / ${state.questions.length}`;
 $("completion-value").textContent=Math.round(subjectAnsweredCount(state.subject.id)/state.questions.length*100)+"%";
 renderDashboard();
}
$("retry-button").addEventListener("click",()=>{if(!canRetrySubject(state.subject.id)){notify("Você só poderá refazer questões depois de responder às 100 questões desta matéria.");return}const q=state.questions[state.index];delete state.progress[state.subject.id][q.id];writeProgress();renderQuestion();renderDashboard();notify("Questão liberada para uma nova tentativa.")});
$("continue-button").addEventListener("click",()=>{if(state.index<state.questions.length-1){state.index++;renderQuestion()}else{goHome();notify("Sessão concluída. Seu progresso está salvo.")}});
function goHome(){$("final-review-page").classList.add("hidden");$("study-page").classList.add("hidden");$("errors-page").classList.add("hidden");$("review-page").classList.add("hidden");$("study-review-page").classList.add("hidden");$("written-page").classList.add("hidden");$("dashboard").classList.remove("hidden");$("top-title").textContent="Visão geral";renderDashboard();window.scrollTo({top:0,behavior:"smooth"})}
$("back-home").addEventListener("click",goHome);$("home-link").addEventListener("click",goHome);$("errors-link").addEventListener("click",()=>showErrors("all"));$("review-link").addEventListener("click",showReview);$("study-review-link").addEventListener("click",showStudyReview);$("written-link").addEventListener("click",showWrittenPage);$("final-review-link").addEventListener("click",openFinalReview);document.querySelectorAll("[data-final-subject]").forEach(button=>button.addEventListener("click",()=>{finalReviewState.index=0;document.querySelectorAll("[data-final-subject]").forEach(item=>item.classList.toggle("active",item===button));renderFinalReview(button.dataset.finalSubject)}));$("written-subject").addEventListener("change",event=>renderWrittenQuestions(event.target.value));$("study-review-subject").addEventListener("change",event=>renderStudyReview(event.target.value));$("review-mark-button").addEventListener("click",toggleReviewMark);$("go-home").addEventListener("click",event=>{event.preventDefault();goHome()});
$("reset-open").addEventListener("click",()=>$("reset-modal").classList.remove("hidden"));
$("reset-open-dashboard").addEventListener("click",()=>$("reset-modal").classList.remove("hidden"));
$("reset-cancel").addEventListener("click",()=>$("reset-modal").classList.add("hidden"));
$("reset-confirm").addEventListener("click",()=>{
 const subjectId=$("reset-subject").value;
 const subject=SUBJECTS.find(item=>item.id===subjectId);
 if(!subject)return;
 // Apaga somente os registros da matéria escolhida; preserva as demais.
 delete state.progress[subjectId];
 for(const key of Object.keys(state.eliminated))if(key.startsWith(subjectId+":"))delete state.eliminated[key];
 for(const key of Object.keys(state.review))if(key.startsWith(subjectId+":"))delete state.review[key];
 writeProgress();writeEliminated();writeReview();
 $("reset-modal").classList.add("hidden");
 renderDashboard();updateErrorCount(collectErrors().length);updateReviewCount();
 if(state.subject?.id===subjectId){state.index=0;state.selectedChoice=null;buildQuestionIndex();renderQuestion()}
 notify("Progresso de "+subject.title+" zerado. As outras matérias foram preservadas.");
});
$("backup-export").addEventListener("click",()=>{const payload={app:"Atlas",version:1,exportedAt:new Date().toISOString(),progress:state.progress};const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="atlas-backup.json";a.click();URL.revokeObjectURL(url);notify("Backup exportado.")});
$("backup-import").addEventListener("change",async event=>{const file=event.target.files?.[0];if(!file)return;try{const payload=JSON.parse(await file.text());if(!payload.progress||typeof payload.progress!=="object")throw new Error("Arquivo de backup inválido.");state.progress=payload.progress;writeProgress();renderDashboard();updateErrorCount(collectErrors().length);updateReviewCount();if(state.subject){buildQuestionIndex();renderQuestion()}notify("Backup restaurado.")}catch(error){notify(error.message)}event.target.value=""});
$("reset-modal").addEventListener("click",event=>{if(event.target===$("reset-modal"))$("reset-modal").classList.add("hidden")});
applyTheme(localStorage.getItem(UI_THEME_KEY)||"light");
applyMenu(localStorage.getItem(UI_MENU_KEY)==="1");
$("theme-toggle").addEventListener("click",()=>applyTheme(document.body.dataset.theme==="dark"?"light":"dark"));
$("sidebar-toggle").addEventListener("click",()=>applyMenu(!document.body.classList.contains("sidebar-collapsed")));
$("review-subject-filter").addEventListener("change",event=>showReview(event.target.value));
start();