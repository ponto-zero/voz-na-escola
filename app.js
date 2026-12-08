
const pageTabs=[...document.querySelectorAll("[data-page-tab]")],pagePanels=[...document.querySelectorAll(".tab-panel")];
function openPageTab(name){pageTabs.forEach(tab=>{const active=tab.dataset.pageTab===name;tab.classList.toggle("active",active);tab.setAttribute("aria-selected",String(active));});pagePanels.forEach(panel=>panel.classList.toggle("active",panel.id==="tab-"+name));}
pageTabs.forEach(tab=>tab.addEventListener("click",()=>openPageTab(tab.dataset.pageTab)));
document.querySelectorAll("[data-open-tab]").forEach(button=>button.addEventListener("click",()=>{openPageTab(button.dataset.openTab);document.querySelector(".main-tabs")?.scrollIntoView({behavior:"smooth",block:"start"});}));

const URL="https://rigwsunmsigsdheblffj.supabase.co",KEY="sb_publishable_P0MDf0eRNVeocjHxAnfL6w_ZGWpSQ4q";
async function invoke(name,body){const r=await fetch(URL+"/functions/v1/"+name,{method:"POST",headers:{"Content-Type":"application/json",apikey:KEY},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Não foi possível concluir.");return d;}
const form=document.querySelector("#report-form"),anon=document.querySelector("#anonymous"),identified=document.querySelector("#identified"),role=form.querySelector('[name="reporter_role"]');
const categorySelect=form.querySelector('[name="category"]'),categoryTabs=[...form.querySelectorAll(".category-tab")];
const incidentDate=form.querySelector('[name="incident_date"]'),incidentTime=form.querySelector('[name="incident_time"]'),dateSummary=document.querySelector("#date-summary"),timeSummary=document.querySelector("#time-summary"),changeWhen=document.querySelector("#change-when"),incidentEdit=document.querySelector("#incident-edit");
function updateIncidentSummary(){if(incidentDate.value){const [y,m,d]=incidentDate.value.split("-");dateSummary.textContent=[d,m,y.slice(-2)].join("/");}else dateSummary.textContent="—";timeSummary.textContent=incidentTime.value||"—";}
function setCurrentIncidentDateTime(){const now=new Date(),localDate=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);incidentDate.value=localDate;incidentTime.value=now.toTimeString().slice(0,5);updateIncidentSummary();}
changeWhen.addEventListener("click",()=>{const opening=incidentEdit.classList.contains("hidden");incidentEdit.classList.toggle("hidden",!opening);changeWhen.textContent=opening?"Fechar":"Mudar?";if(opening)incidentDate.focus();});
incidentDate.addEventListener("change",updateIncidentSummary);incidentTime.addEventListener("change",updateIncidentSummary);incidentDate.addEventListener("input",updateIncidentSummary);incidentTime.addEventListener("input",updateIncidentSummary);setCurrentIncidentDateTime();
function chooseCategory(value){categorySelect.value=value;categoryTabs.forEach(tab=>{const active=tab.dataset.category===value;tab.classList.toggle("active",active);tab.setAttribute("aria-pressed",String(active));});const hint=form.querySelector(".category-hint");if(hint)hint.textContent=categoryTabs.find(t=>t.dataset.category===value)?.textContent+" selecionado. Agora conte o que aconteceu."||"Selecione uma aba para começar sua denúncia.";}
form.addEventListener("click",e=>{const tab=e.target.closest(".category-tab");if(!tab||!form.contains(tab))return;e.preventDefault();chooseCategory(tab.dataset.category);});
function toggleIdentified(){identified.classList.toggle("hidden",anon.checked);role.required=!anon.checked;role.disabled=anon.checked;if(anon.checked)role.value="";}
anon.addEventListener("change",toggleIdentified);toggleIdentified();
form.addEventListener("submit",async e=>{e.preventDefault();const btn=document.querySelector("#submit-report-button"),status=document.querySelector("#submit-status"),receipt=document.querySelector("#receipt");if(!document.querySelector("#consent").checked)return;if(!categorySelect.value){status.textContent="Escolha uma aba com o tipo de denúncia antes de enviar.";categoryTabs[0]?.focus();return;}btn.disabled=true;status.textContent="Enviando...";const f=new FormData(form),selectedRole=anon.checked?null:role.value.trim();if(!anon.checked&&!["student","staff"].includes(selectedRole)){status.textContent="Selecione seu vínculo com a escola antes de enviar.";role.focus();btn.disabled=false;return;}try{const d=await invoke("submit-report",{category:f.get("category"),description:f.get("description"),location:f.get("location"),incident_date:f.get("incident_date")||null,incident_time:f.get("incident_time")||null,anonymous:anon.checked,reporter_role:selectedRole,reporter_name:f.get("reporter_name"),reporter_email:f.get("reporter_email"),website:f.get("website")});receipt.innerHTML='<h3>Denúncia recebida!</h3><p class="important-note"><strong>IMPORTANTE: anote e guarde seu protocolo e sua chave privada agora!</strong><br>Você vai precisar dos dois para acompanhar a denúncia. A chave privada só aparece nesta tela e não poderá ser recuperada depois.</p><b>Protocolo</b><p class="secret" id="protocol"></p><b>Chave privada</b><p class="secret" id="token"></p><button type="button" class="btn" id="copy">Copiar dados</button>';receipt.querySelector("#protocol").textContent=d.protocol;receipt.querySelector("#token").textContent=d.access_token;receipt.querySelector("#copy").onclick=async()=>{const text="Protocolo: "+d.protocol+"\nChave privada: "+d.access_token;try{await navigator.clipboard.writeText(text);status.textContent="Protocolo e chave copiados! Guarde-os em local seguro.";}catch{status.textContent="Não foi possível copiar automaticamente. Anote os dados exibidos acima.";}};receipt.classList.remove("hidden");status.textContent="Enviado. Guarde os dados acima.";form.reset();setCurrentIncidentDateTime();incidentEdit.classList.add("hidden");changeWhen.textContent="Mudar?";chooseCategory("");anon.checked=true;toggleIdentified();receipt.scrollIntoView({behavior:"smooth"});}catch(err){status.textContent=err.message;}finally{btn.disabled=false;}});
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));

/* Consulta de protocolo, mensagens e avaliação */
const trackForm=document.querySelector("#track-form");
if(trackForm){
  const trackStatus=document.querySelector("#track-status");
  const trackResult=document.querySelector("#track-result");
  const trackButton=trackForm.querySelector('button[type="submit"],button:not([type])');
  const escapeText=value=>String(value??"");
  const dateLabel=value=>{if(!value)return "";const d=new Date(value);return Number.isNaN(d.getTime())?escapeText(value):d.toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"});};
  function node(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;}
  function renderTracking(data,protocol,token){
    trackResult.replaceChildren();
    const heading=node("h3","", "Andamento da denúncia");
    const summary=node("div","detail-panel");
    summary.append(heading,node("p","", "Protocolo: "+data.protocol),node("p","", "Situação: "+(data.status_label||"Em atualização")),node("p","", "Última atualização: "+dateLabel(data.updated_at)));
    trackResult.append(summary);
    const timelineTitle=node("h3","","Histórico");
    const timeline=node("ol","timeline");
    (data.timeline||[]).forEach(item=>{
      const li=node("li");
      li.append(node("strong","",escapeText(({received:"Denúncia recebida",reviewing:"Em análise",resolved:"Denúncia finalizada",message_received:"Mensagem recebida",message_sent:"Mensagem enviada"}[item.event_type]||item.event_type||"Atualização"))));
      if(item.details)li.append(node("p","",item.details));
      if(item.created_at)li.append(node("small","",dateLabel(item.created_at)));
      timeline.append(li);
    });
    if(!(data.timeline||[]).length)timeline.append(node("li","","Nenhuma atualização registrada ainda."));
    trackResult.append(timelineTitle,timeline);
    const messagesTitle=node("h3","","Mensagens com a equipe");
    const thread=node("div","message-thread");
    (data.messages||[]).forEach(item=>{
      const box=node("article","message "+(item.sender==="staff"?"from-staff":"from-reporter"));
      box.append(node("small","",item.sender==="staff"?"Equipe da escola":"Você"),node("p","",item.message),node("small","",dateLabel(item.created_at)));
      thread.append(box);
    });
    if(!(data.messages||[]).length)thread.append(node("p","muted","Ainda não há mensagens nesta conversa."));
    trackResult.append(messagesTitle,thread);
    const compose=node("form","message-compose");
    const msgLabel=node("label","","Enviar mensagem à equipe");
    const msg=node("textarea");msg.name="message";msg.maxLength=3000;msg.required=true;msg.rows=3;msg.placeholder="Escreva uma mensagem ou informação complementar...";
    msgLabel.append(msg);
    const send=node("button","btn","Enviar mensagem");send.type="submit";
    const msgStatus=node("p","status");
    compose.append(msgLabel,send,msgStatus);
    compose.addEventListener("submit",async e=>{
      e.preventDefault();send.disabled=true;msgStatus.textContent="Enviando...";
      try{await invoke("check-report",{protocol,access_token:token,action:"send_message",message:msg.value});msg.value="";msgStatus.textContent="Mensagem enviada.";await loadTracking(protocol,token);}
      catch(err){msgStatus.textContent=err.message;}finally{send.disabled=false;}
    });
    trackResult.append(compose);
    if(data.status==="resolved"&&data.satisfaction_rating==null){
      const feedback=node("form","feedback-box");
      feedback.append(node("h3","","Como foi o atendimento?"),node("p","","Sua avaliação é opcional e ajuda a melhorar o canal."));
      const ratingLabel=node("label","","Nota de 1 a 5");
      const rating=node("select");rating.name="rating";rating.required=true;
      [["","Escolha uma nota"],["5","5 — Muito bom"],["4","4 — Bom"],["3","3 — Regular"],["2","2 — Ruim"],["1","1 — Muito ruim"]].forEach(([v,t])=>{const o=node("option","",t);o.value=v;rating.append(o);});
      ratingLabel.append(rating);
      const commentLabel=node("label","","Comentário (opcional)");
      const comment=node("textarea");comment.name="comment";comment.maxLength=1000;comment.rows=3;commentLabel.append(comment);
      const submit=node("button","btn","Enviar avaliação");submit.type="submit";
      const feedbackStatus=node("p","status");
      feedback.append(ratingLabel,commentLabel,submit,feedbackStatus);
      feedback.addEventListener("submit",async e=>{e.preventDefault();submit.disabled=true;feedbackStatus.textContent="Enviando avaliação...";try{await invoke("check-report",{protocol,access_token:token,action:"send_feedback",rating:Number(rating.value),comment:comment.value});feedback.replaceChildren(node("p","feedback-result","Obrigado! Sua avaliação foi registrada."));}catch(err){feedbackStatus.textContent=err.message;submit.disabled=false;}});
      trackResult.append(feedback);
    }else if(data.status==="resolved"){
      trackResult.append(node("p","feedback-result","Esta denúncia foi finalizada. Obrigado por acompanhar."));
    }
  }
  async function loadTracking(protocol,token){
    const data=await invoke("check-report",{protocol,access_token:token});
    renderTracking(data,protocol,token);
  }
  trackForm.addEventListener("submit",async e=>{
    e.preventDefault();const submit=trackForm.querySelector("button");const fd=new FormData(trackForm);
    const protocol=String(fd.get("protocol")||"").trim().toUpperCase();
    const token=String(fd.get("access_token")||"").trim();
    submit.disabled=true;trackStatus.textContent="Consultando protocolo...";trackResult.replaceChildren();
    try{await loadTracking(protocol,token);trackStatus.textContent="Consulta concluída.";}
    catch(err){trackStatus.textContent=err.message;}
    finally{submit.disabled=false;}
  });
}
