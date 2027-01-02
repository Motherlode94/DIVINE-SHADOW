/* DIVINE SHADOW — simulation narrative pilote v2.
 * Scènes causales, initiative des PNJ, pression temporelle et combats tactiques.
 * Partie exploratoire distincte du canon officiel.
 */
(() => {
"use strict";
const C=window.DS_CAMPAIGN;if(!C)return;
const KEY="divine-shadow-campaign-v8", $=id=>document.getElementById(id);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const initialResources=()=>Object.fromEntries(Object.entries(C.roster||{}).map(([id,actor])=>[id,actor.initial]));
const fresh=mode=>({version:8,mode,introDone:false,introFrame:0,index:0,tick:0,health:100,energy:100,resources:initialResources(),city:70,defense:35,intel:0,
 trust:0,maileiz:0,aether:0,council:0,civiliansSaved:0,injuries:0,enemyAdvance:0,
 flags:[],log:[],battle:null,finished:false,ending:null,spent:0,injuryLevel:0,injuryNotes:[],battleTone:'idle',fallen:[],grief:0,fury:0,defianceCount:0,cityStates:Object.fromEntries(Object.entries(C.war?.cities||{}).map(([id,c])=>[id,{trust:c.trust,threat:c.threat,security:c.strength,alignment:c.alignment}])),aidDecisions:{},troops:8,warInfluence:0,provenPatrons:0,lastDefiance:"",maileizStatus:"saine",maileizFate:null,beat:"La réception est encore paisible. Dehors, les premières inquiétudes n’ont pas atteint les invités.",
 npc:{general:"mobilise la garde",eleaonor:"prépare le Conseil",selma:"ouvre le dispensaire",miren:"accueille des réfugiés",tomas:"livre des nouvelles",aether:"examine les archives"}});
let S;try{S=JSON.parse(localStorage.getItem(KEY)||"null")}catch{S=null}
if(!S||S.version!==8||!C.scenes[S.index]||!S.npc||!S.resources)S=fresh(null);
const has=f=>S.flags.includes(f),flag=f=>{if(!has(f))S.flags.push(f)};

/* RPG — données additives à la sauvegarde v8, jamais de réécriture du canon. */
function ensureRPG(){
 if(!S.rpg||typeof S.rpg!=="object")S.rpg={reputation:{},tracked:"evacuer",inspected:null,visits:{},version:1};
 if(!S.rpg.reputation||typeof S.rpg.reputation!=="object")S.rpg.reputation={};
 if(!S.rpg.visits||typeof S.rpg.visits!=="object")S.rpg.visits={};
 if(typeof S.rpg.tracked!=="string")S.rpg.tracked="evacuer";
 return S.rpg;
}
function rpgItems(){
 const visits=ensureWorldState().events||{};
 return (C.rpg?.items||[]).filter(item=>
  (item.source&&has(item.source))||(item.visit&&visits[item.visit])
 );
}
function rpgQuestProgress(quest){
 const ep=C.scenes[S.index]?.episode||1,world=ensureWorldState();
 let current=0,total=quest.total||1,failed=false;
 if(quest.flag){current=has(quest.flag)?1:0;failed=!current&&ep>quest.start&&ep>10&&["evacuer","conseil"].includes(quest.id);}
 else if(quest.target==="combatHistory")current=(S.combatHistory||[]).filter(x=>["win","parley"].includes(x.result)).length;
 else if(quest.target==="aidDecisions")current=Object.keys(S.aidDecisions||{}).length;
 else if(quest.target==="cities")current=1+(C.world?.cities||[]).filter(c=>c.id!=="valedor"&&(world.visits?.["region:"+c.id]||0)>0).length;
 else if(quest.target==="sites")current=Object.values(world.events||{}).filter(Boolean).length;
 current=Math.min(current,total);
 const unlocked=ep>=quest.start||current>0;
 return {current,total,unlocked,done:current>=total,failed:failed&&current<total};
}
function updateRPGQuests(){
 const rpg=ensureRPG(), quests=C.rpg?.quests||[];
 if(!quests.some(q=>q.id===rpg.tracked))rpg.tracked=quests[0]?.id||"";
 const current=quests.find(q=>q.id===rpg.tracked);
 const s=current?rpgQuestProgress(current):null;
 const tracker=$("quest-tracker");
 if(tracker)tracker.hidden=!current||!s||!s.unlocked;
 if(tracker&&!tracker.hidden){
  $("quest-tracker-name").textContent=current.title;
  $("quest-tracker-progress").textContent=s.done?"ACCOMPLIE":s.failed?"MANQUÉE":s.current+" / "+s.total+" · "+current.objective;
 }
 const list=$("rpg-quests");if(!list)return;
 list.replaceChildren();
 for(const q of quests){
  const progress=rpgQuestProgress(q),wrap=document.createElement("article");wrap.className="rpg-card";
  if(q.id===rpg.tracked)wrap.classList.add("rpg-card-selected");
  const header=document.createElement("div");header.className="rpg-card-head";
  const title=document.createElement("strong");title.textContent=q.title;
  const status=document.createElement("small");status.textContent=!progress.unlocked?"À DÉCOUVRIR":progress.done?"ACCOMPLIE":progress.failed?"MANQUÉE":"EN COURS";
  header.append(title,status);
  const desc=document.createElement("p");desc.textContent=q.objective;
  const meter=document.createElement("div");meter.className="rpg-meter";
  const filled=document.createElement("i");filled.style.width=(100*progress.current/progress.total)+"%";meter.append(filled);
  const footer=document.createElement("div");footer.className="rpg-card-footer";
  const count=document.createElement("span");count.textContent=q.kind+" · "+progress.current+" / "+progress.total;
  const track=document.createElement("button");track.type="button";track.textContent=q.id===rpg.tracked?"SUIVIE":"ÉPINGLER";track.disabled=q.id===rpg.tracked||!progress.unlocked;
  track.addEventListener("click",()=>{ensureRPG().tracked=q.id;render();switchInfo("quests")});
  footer.append(count,track);wrap.append(header,desc,meter,footer);list.append(wrap);
 }
}
function renderRPG(){
 const rpg=ensureRPG(),items=rpgItems(),inventory=$("rpg-inventory");
 if(inventory){
  inventory.replaceChildren();
  if(!items.length){const p=document.createElement("p");p.textContent="Aucun document acquis. Les preuves et notes apparaîtront après les actions correspondantes.";inventory.append(p)}
  for(const item of items){
   const b=document.createElement("button");b.type="button";b.className="rpg-item";
   b.innerHTML="";
   const title=document.createElement("strong");title.textContent=item.name;
   const type=document.createElement("small");type.textContent=item.type+" · EXAMINER";
   b.append(title,type);b.addEventListener("click",()=>{rpg.inspected=item.id;$("rpg-item-detail").textContent=item.name+" — "+item.description;save()});
   inventory.append(b);
  }
  const selected=items.find(x=>x.id===rpg.inspected);
  $("rpg-item-detail").textContent=selected?selected.name+" — "+selected.description:"Sélectionne un document pour l'examiner.";
 }
 const reput=$("rpg-reputation");if(reput){
  reput.replaceChildren();
  for(const city of C.world?.cities||[]){
   const diplomatic=S.cityStates?.[city.id]?.trust??0,local=rpg.reputation[city.id]||0;
   const value=clamp(diplomatic+local,-10,10);
   const level=value>=6?"RESPECTÉ":value>=2?"ESTIMÉ":value<=-5?"HOSTILE":value<=-2?"MÉFIANT":"RÉSERVÉ";
   const wrap=document.createElement("article");wrap.className="rpg-card";
   const header=document.createElement("div");header.className="rpg-card-head";
   const name=document.createElement("strong");name.textContent=city.name;
   const rank=document.createElement("small");rank.textContent=level+" · "+(value>0?"+":"")+value+" / 10";
   header.append(name,rank);
   const desc=document.createElement("p");desc.textContent="Confiance diplomatique : "+diplomatic+" · Reconnaissance des habitants : "+local+".";
   const track=document.createElement("div");track.className="rpg-meter";
   const fill=document.createElement("i");fill.style.width=((value+10)/20*100)+"%";track.append(fill);
   wrap.append(header,desc,track);reput.append(wrap);
  }
 }
 updateRPGQuests();
 renderRPGJournal();
}
let journalFilter="all";
function renderRPGJournal(){
 const list=$("adventure-journal");if(!list)return;
 const entries=Array.isArray(S.log)?S.log:[];
 const filtered=entries.filter(entry=>{
  const line=String(entry);
  if(journalFilter==="choice")return /CHAYAH :|CHAYAH agit|CHOIX|DÉSOBÉISSANCE/.test(line);
  if(journalFilter==="travel")return /VOYAGE|EXCURSION|REVISITE/.test(line);
  if(journalFilter==="combat")return /COMBAT|PHASE 2|BLESSURE|L'ennemi|FORMATION|RETRAITE|RAGE/.test(line);
  return true;
 });
 list.replaceChildren();
 const rows=filtered.slice(0,35);
 if(!rows.length){const li=document.createElement("li");li.textContent="Aucune entrée dans cette catégorie pour le moment.";list.append(li)}
 for(const line of rows){const li=document.createElement("li");li.textContent=line;list.append(li)}
 document.querySelectorAll("[data-journal-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.journalFilter===journalFilter)));
}
function log(text){S.log.unshift("T+"+S.tick+" • "+text);S.log=S.log.slice(0,70)}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}}
const button=(title,subtitle,onClick,disabled=false)=>{
 const b=document.createElement("button");b.type="button";b.className="adventure-action";
 const strong=document.createElement("strong");strong.textContent=title;b.append(strong);
 if(subtitle){const small=document.createElement("small");small.textContent=subtitle;b.append(small)}
 b.disabled=disabled;b.addEventListener("click",onClick);return b;
};
function newGame(mode){S=fresh(mode);log("La réception commence. Les habitants n'ont aucune idée de l'attaque.");render()}
function advanceClock(n=1){
 for(let i=0;i<n;i++){
  S.tick++;
  if(S.tick%5===0&&S.maileizStatus!=="morte")restoreForce("maileiz",6);
  if(S.tick%4===0)restoreForce("general",4);
  // La ville vit avant le conflit. L'attrition ne commence PAS au prologue.
  const ep=C.scenes[S.index]?.episode||1;
  if(ep<8){
   if(S.tick%4===0){S.npc.miren="accueille les voyageurs";S.npc.tomas="transmet les nouvelles des routes";log("Dans la ville encore paisible, les artisans ouvrent leurs échoppes et les messagers circulent.");}
  }else if(ep<=19){
   if(S.tick%3===0){S.enemyAdvance++;S.city=clamp(S.city-(has("evacuation")?1:3),0,100);log("Les assaillants cherchent un passage ; les secouristes poursuivent l'évacuation.")}
   if(ep>=12&&!has("militiaDeployed")){flag("militiaDeployed");S.npc.general=has("alertePrecoce")?"les barricades sont prêtes":"la garnison arrive en retard";log("Le Général redéploie ses compagnies dans la ville.")}
   if(ep>=10&&!has("refugeesArrived")){flag("refugeesArrived");S.npc.miren="les réfugiés remplissent l'auberge";S.civiliansSaved+=has("evacuation")?12:5;log("MIREN accueille des familles dans son auberge.")}
  }else{
   if(S.tick%4===0){
    S.enemyAdvance++;S.city=clamp(S.city-2,0,100);
    if(ep>=28){
      for(const [id,c] of Object.entries(S.cityStates)){
       if(c.alignment!=="enemy"){
        c.threat=clamp(c.threat+2,0,100);
        if(c.threat>65)c.security=clamp(c.security-2,0,100);
       }
      }
    }
    log("Des messagers signalent de nouveaux mouvements ennemis aux frontières.");
   }
   if(S.tick%5===0){S.npc.eleaonor="organise la réparation du marché";S.city=clamp(S.city+1,0,100);log("ÉLÉAONOR réunit des artisans pour réparer les rues sinistrées.")}
  }
  stepLivingWorld();
 }
}
function spendForce(id,amount){
 const actor=C.roster?.[id];if(!actor||actor.resource!=="force")return;
 S.resources[id]=clamp((S.resources[id]??actor.initial)-amount,0,100);
}
function restoreForce(id,amount){
 const actor=C.roster?.[id];if(!actor||actor.resource!=="force")return;
 S.resources[id]=clamp((S.resources[id]??actor.initial)+amount,0,100);
}
function applyDelta(delta={}){
 for(const [k,v] of Object.entries(delta)){
  if(k==="clock"){advanceClock(Math.max(0,v));continue}
  if(Object.hasOwn(S,k)&&typeof S[k]==="number"){S[k]=clamp(S[k]+v,k==="city"||k==="health"||k==="energy"?0:-10,k==="city"||k==="health"||k==="energy"?100:k==="intel"?30:k==="defense"?30:10)}
 }
}
function reaction(){
 const id=C.scenes[S.index].id;
 if(id==="s03" && !has("evacuation"))return " Sans escorte, plusieurs familles restent bloquées derrière les étals ; SELMA exige une voie de sortie.";
 if(id==="s04" && has("alertePrecoce"))return " Grâce à l'alerte, une compagnie était déjà en position avant l'arrivée du Général.";
 if(id==="s06")return S.city<55?" Des maisons brûlent encore et les ambulances manquent de places.":" Le quartier tient debout ; les habitants commencent déjà à organiser des secours.";
 if(id==="s07" && S.maileizStatus==="blessee")return " La blessure subie pendant le siège la fait souffrir. Elle refuse qu'on décide pour elle de sa convalescence.";
 if(id==="s07")return has("couloir")?" Le couloir protégé a permis à SELMA de sauver d'autres blessés.":" Les soignants s'épuisent et des familles attendent des nouvelles.";
 if(id==="s09")return has("dossier")?" NADIR a produit des copies du registre : le Conseil peut vérifier plusieurs éléments.":" Le dossier reste incomplet ; certaines accusations reposent sur des suppositions.";
 if(id==="s11")return S.city<52?" Des nouvelles arrivent : la reconstruction ralentit, faute de personnel et de provisions.":" TOMAS transmet une lettre : la ville reprend prudemment ses activités.";
 if(id==="s14")return has("sabotage")?" Les réserves ennemies ont été détournées, leurs soldats sont désorganisés.":" Les archers tiennent leurs positions, mais l'encerclement n'est pas parfait.";
 if(id==="s16")return has("sceauBrise")?" Le sceau brisé a élargi la faille ; l'énergie qui s'en échappe devient incontrôlable.":" Le passage est instable, sans être complètement ouvert.";
 if(id==="s17" && S.maileizStatus==="morte")return " Le nom de MAILEIZ figure parmi les morts. SELMA exige que cette perte soit reconnue sans instrumentalisation.";
 if(id==="s17")return S.city<50?" Les commerçants réclament des comptes pour les morts et les disparitions.":" Les marchands demandent une aide durable, pas un récit héroïque.";
 return "";
}
const choiceBeats={"s01":["MAILEIZ suit CHAYAH de son propre gré. Elle veut aider, pas se faire protéger de force.","L'alerte parvient au Général avant les premières flèches. MAILEIZ sort tout de même pour aider les blessés."],"s02":["MIREN ouvre son auberge. TOMAS guide les familles dans les ruelles. Plusieurs commerçants refusent d'abandonner leurs voisins.","Des silhouettes approchent des remparts tandis que le marché manque de bras pour évacuer les familles."],"s03":["SELMA fait traverser les blessés sous le passage protégé. Elle remercie CHAYAH, sans cacher ceux qu'elle n'a pas encore sauvés.","Le mur protège la voie principale, mais les secours cherchent encore un chemin vers les maisons basses."],"s04":["Le Général répartit ses escouades et fait dégager un corridor pour les civils.","Les réserves se cachent dans les ruelles. Le quartier avancé devra tenir avec moins de gardes."],"s06":["NADIR recevra le brassard sous scellés. Les témoignages sont recueillis séparément.","CHAYAH aide SELMA aux brancards. Les familles retiennent davantage ses actes que son rang."],"s07":["MAILEIZ décide de poursuivre malgré la douleur. CHAYAH la laisse maître de son choix.","MAILEIZ se raidit : « Je ne suis pas ton sujet, CHAYAH. » Elle quitte l'entretien sans renoncer aux secours."],"s08":["AETHER vérifie les sceaux avec NADIR. Une piste se dessine, pas encore une condamnation.","AETHER ferme le registre : « Un symbole ne remplace pas une preuve. »"],"s09":["ÉLÉAONOR approuve l'enquête et confie la reconstruction des quartiers au Général.","Le Général ne peut quitter les remparts sans relève. Le Conseil considère la décision trop risquée."],"s11":["Les voyageurs reprennent la route, mais la colonne ennemie gagne du temps.","AETHER relève les marques des roues. Une famille reste derrière eux, exposée."],"s12":["ORVANN accepte l'examen. Ses réponses soulèvent de nouvelles questions.","ORVANN proteste et demande un témoin. La méfiance entravera ses prochaines négociations.","La maison de soins accueille les survivants du convoi avant toute accusation."],"s13":["Les réserves ennemies sont dispersées et les sentinelles se retirent pour les récupérer.","AETHER repère les positions des archers. L'encerclement sera moins improvisé."],"s15":["Le frère détourne les yeux. La présence derrière la pierre semble réagir.","AETHER évacue les personnes à proximité tandis que CHAYAH sécurise le seuil.","Le sceau éclate et une onde traverse le sanctuaire."],"s17":["Le Conseil publie les faits vérifiés et reconnaît les zones d'ombre.","ÉLÉAONOR accepte les scellés, mais la population réclame des réponses.","Les matériaux sont affectés aux quartiers détruits avant les monuments."]};
function criticalMaileiz(choice){
 // Unique event, rolled once and saved. MAILEIZ is mortal and not resurrected by a UI choice.
 if(S.maileizFate)return;
 const kind=choice.critical;
 const force=S.resources.maileiz??100;
 // Sprinting through flames consumes the mortal character's physical strength.
 spendForce("maileiz",28);
 const outcome={choice:kind,result:"",roll:null};
 if(kind==="interpose"){
   S.health=clamp(S.health-42,1,100);
   S.energy=clamp(S.energy-12,0,100);
   S.maileizStatus="saine";outcome.result="protegee";
   S.maileiz=clamp(S.maileiz+2,-10,10);
   S.beat="CHAYAH surgit devant MAILEIZ et reçoit la lance en pleine poitrine. Le pavé se fend sous ses pieds ; elle reste vivante. MAILEIZ le retient lorsqu'il vacille : « Je t'avais dit que je pouvais choisir aussi... Tu aurais pu être blessé ! » Les soldats la conduisent vers le dispensaire, elle le regarde partir sans cacher sa peur.";
   flag("protectionDirecte");S.injuries+=1;
 } else if(kind==="shield"){
   const enough=S.energy>=33;
   S.energy=clamp(S.energy-33,0,100);
   S.health=clamp(S.health-(enough?27:48),1,100);
   if(enough){
     S.maileizStatus="saine";outcome.result="protegee";
     S.beat="À distance, CHAYAH ouvre la main. Un bouclier se referme sur MAILEIZ au moment où la lance frappe. Le choc traverse le lien divin et le projette contre les pierres. MAILEIZ se retourne et vient vers lui, colère et inquiétude mêlées. L'enfant secourue court vers les gardes.";
     S.maileiz=clamp(S.maileiz+1,-10,10);flag("bouclierProjete");
   }else{
     S.maileizStatus="blessee";outcome.result="blessee";
     S.injuries+=2;flag("bouclierInstable");
     S.beat="CHAYAH projette son bouclier, mais l'énergie manque pour absorber tout l'impact. Le choc le frappe et l'onde brûle MAILEIZ à l'épaule. SELMA exige une évacuation immédiate. Le bouclier l'a sauvée, sans annuler la blessure.";
   }
 } else {
   // The chance is influenced by earlier protection, not by arbitrary dialogue affinity.
   const protectedRoute=has("evacuation")||has("couloir");
   const fatalChance=clamp((protectedRoute?.36:.68)+(force<50?.12:0),0,.9);
   outcome.roll=Math.random();
   if(S.mode==="ruthless"&&outcome.roll<fatalChance){
     S.maileizStatus="morte";outcome.result="morte";
     flag("maileizMorte");S.city=clamp(S.city-7,0,100);S.injuries+=3;
     S.beat="CHAYAH ne bouge pas. MAILEIZ repousse la fillette jusqu'à l'abri, mais la lance la frappe. SELMA accourt, cherche un pouls, puis baisse la tête. MAILEIZ est morte. Sa disparition n'est pas un effet temporaire : la ville devra lui rendre hommage et CHAYAH vivre avec son choix.";
   } else {
     S.maileizStatus="blessee";outcome.result="blessee";
     flag("maileizBlessee");S.injuries+=2;
     S.beat="CHAYAH reste en retrait. MAILEIZ écarte l'enfant et tente d'esquiver ; la lance explose contre la charrette, la projetant au sol. Elle respire encore, mais SELMA diagnostique une blessure profonde qui changera sa vie. Personne ne peut prétendre qu'elle en est sortie indemne.";
   }
   S.maileiz=clamp(S.maileiz-3,-10,10);
 }
 S.maileizFate=outcome;
 log("CHOIX CRITIQUE — MAILEIZ : "+outcome.result+".");
}
function honorFallen(id){
 if(!C.allies?.[id]||S.fallen.includes(id))return;
 S.fallen.push(id);S.grief++;
 S.fury=clamp(S.fury+18,0,100);
 S.city=clamp(S.city-2,0,100);
 S.npc[id]="tombé au cours du conflit";
 log("DEUIL : "+C.allies[id].name+" a perdu la vie. Sa disparition est définitive dans cette continuité.");
}
function canDefy(scene,choice){
 // CHAYAH ne désobéit pas arbitrairement : seulement quand le deuil a ébranlé sa maîtrise.
 if(S.grief<3||S.fury<36||!scene.choices||scene.loss)return false;
 return choice.defianceRisk===true || (S.grief>=7&&scene.id==="s15"&&choice.flags?.includes("ecouteFrere"));
}
function defyPlayer(scene,choice){
 S.defianceCount++;
 const original=choice.label;
 const ex="CHAYAH refuse : « Non. Plus cette fois. » La mémoire de "+S.fallen.slice(-2).map(id=>C.allies[id]?.name).filter(Boolean).join(" et ")+" l'emporte sur son hésitation. Il agit seul, contre la décision proposée.";
 S.lastDefiance=ex;
 S.beat=ex+" Une vague écarlate fend la pierre ; les troupes ennemies reculent devant cette force déchaînée. AETHER tente de lui rappeler qu'une victoire sans limites n'est pas une justice.";
 S.fury=clamp(S.fury-28,0,100);S.energy=clamp(S.energy-27,0,100);
 S.trust=clamp(S.trust-2,-10,10);S.city=clamp(S.city-3,0,100);
 S.intel=clamp(S.intel+2,0,30);
 flag("chayahDefiance");
 log("RUPTURE DE VOLONTÉ : CHAYAH a refusé le choix « "+original+" ». L'ennemi a subi sa fureur, mais la ville en paye le prix.");
}
function respondToCity(reqId,accept){
 const r=C.war.requests.find(x=>x.id===reqId);if(!r||S.aidDecisions[r.id])return;
 const target=S.cityStates[r.city],city=C.war.cities[r.city];
 const cost=Math.min(S.troops,r.units);
 S.aidDecisions[r.id]=accept?(cost>=r.units?"accepted":"partial"):"refused";
 if(accept){
   const adequate=cost>=r.units,shortfall=r.units-cost;
   S.troops=clamp(S.troops-cost,0,16);
   target.trust=clamp(target.trust+(adequate?3:cost>0?1:-2),-10,10);
   target.threat=clamp(target.threat-(adequate?17:cost>0?6:-1),0,100);
   target.security=clamp(target.security+(adequate?8:cost>0?3:-2),0,100);
   S.defense=clamp(S.defense-(cost>0?2:0),0,30);
   S.trust=clamp(S.trust+(adequate?1:0),-10,10);
   S.warInfluence+=adequate?1:0;
   S.beat=adequate?
    "CHAYAH accepte l'appel de "+city.name+". "+cost+" unités partent réellement et les habitants saluent leur arrivée. Leurs propres frontières restent moins protégées.":
    "CHAYAH accepte l'appel de "+city.name+", mais ses réserves sont insuffisantes : "+cost+" unités partent, "+shortfall+" manquent. Cette promesse incomplète ne suffit pas à briser le siège, et la cité s'en souviendra.";
   log("RENFORTS À "+city.name+": "+cost+"/"+r.units+" unités disponibles. "+(adequate?"Secours complet.":"Secours insuffisant."));
 }else{
   target.trust=clamp(target.trust-4,-10,10);
   target.threat=clamp(target.threat+24,0,100);
   target.security=clamp(target.security-14,0,100);
   S.troops=clamp(S.troops+1,0,16);
   S.warInfluence--;
   S.beat="CHAYAH refuse la demande de "+city.name+". Les gardes locaux restent disponibles, mais la cité assiégée doit lutter seule. Les émissaires repartent sans cacher leur colère. La Coalition apprend qu'elle est isolée.";
   log("SECOURS REFUSÉS À "+city.name+": confiance effondrée, menace accrue, ressources locales préservées.");
 }
 advanceClock(2);
 const current=C.scenes[S.index];go(current.choices?.[0]?.next);
}
// Confort de lecture stocké séparément de la sauvegarde narrative.
const READER_KEY="divine-shadow-reader-v1";
const readerDefault={font:16,image:true};
let readerSettings={...readerDefault};
try{
 const stored=JSON.parse(localStorage.getItem(READER_KEY)||"null");
 if(stored&&typeof stored==="object"){
  readerSettings.font=clamp(Number(stored.font)||16,14,22);
  readerSettings.image=stored.image!==false;
 }
}catch{}
function applyReaderSettings(){
 const root=$("game-root");if(!root)return;
 root.style.setProperty("--reader-font-size",readerSettings.font+"px");
 root.classList.toggle("reader-image-off",!readerSettings.image);
 $("reader-image").textContent=readerSettings.image?"IMAGE : OUI":"IMAGE : NON";
 $("reader-image").setAttribute("aria-pressed",String(!readerSettings.image));
 $("reader-smaller").disabled=readerSettings.font<=14;
 $("reader-larger").disabled=readerSettings.font>=22;
}
function changeReaderSetting(setting){
 if(setting==="larger")readerSettings.font=clamp(readerSettings.font+1,14,22);
 if(setting==="smaller")readerSettings.font=clamp(readerSettings.font-1,14,22);
 if(setting==="image")readerSettings.image=!readerSettings.image;
 applyReaderSettings();
 try{localStorage.setItem(READER_KEY,JSON.stringify(readerSettings))}catch{}
}
function renderDecisionMemory(){
 const last=Array.isArray(S.choiceHistory)?S.choiceHistory[0]:null;
 $("decision-memory").hidden=!last;
 $("decision-memory-text").textContent=last?("Épisode "+last.episode+" · "+last.label):"";
}
function recordChoice(label){
 if(!Array.isArray(S.choiceHistory))S.choiceHistory=[];
 const scene=C.scenes[S.index];
 S.choiceHistory.unshift({episode:scene?.episode||1,sceneId:scene?.id||"",label:String(label).slice(0,240)});
 S.choiceHistory=S.choiceHistory.slice(0,20);
}
function focusCurrentScene(){
 const current=$("novela-reading");
 if(!current||!S.introDone)return;
 current.scrollIntoView({block:"start",behavior:window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches?"instant":"smooth"});
}
function choose(choice){
 if(S.battle||S.finished)return;
 if(choice.requires&&!has(choice.requires))return;
 const current=C.scenes[S.index];const number=current.choices.indexOf(choice);
 const override=canDefy(current,choice);
 S.beat=choice.after||choiceBeats[current.id]?.[number]||"Ce choix modifiera les réactions des autres personnages.";
 if(current.loss)honorFallen(current.loss);
 if(override)defyPlayer(current,choice);
 if(choice.critical)criticalMaileiz(choice);
 if(!override){applyDelta(choice.delta);(choice.flags||[]).forEach(flag);}else{flag("choiceOverridden"+current.id)}
 // En combat ou en secours, l'effort des mortels réduit leur Force.
 if(current.id==="s01"&&number===0)spendForce("maileiz",8);
 if(current.id==="s03")spendForce("maileiz",number===0?18:26);
 if(current.id==="s04")spendForce("general",12);
 if(current.id==="s07"&&S.maileizStatus!=="morte")restoreForce("maileiz",12);
 advanceClock(1);
 log(override?"CHAYAH agit selon sa propre volonté.":"CHAYAH : "+choice.label);
 recordChoice(choice.label);
 if(has("evacuation")&&current.id==="s02")S.civiliansSaved+=20;
 if(has("couloir")&&current.id==="s03")S.civiliansSaved+=12;
 if(has("barricades")&&current.id==="s04")S.npc.general="défend la porte avec les gardes";
 if(has("respect")&&current.id==="s07")S.npc.selma="coordonne les soins avec MAILEIZ";
 if(has("dossier")&&current.id==="s08")S.npc.aether="consolide les témoignages";
 if(has("mandat")&&current.id==="s09")S.npc.eleaonor="approuve une opération ciblée";
 if(current.id==="s07" && S.maileizStatus==="morte"){go("s08");return}
 go(choice.next);
}
function go(id){
 const fromDecision=Boolean(document.activeElement?.closest?.("#world-actions"));
 const idx=C.scenes.findIndex(x=>x.id===id);if(idx<0)return;
 // Never make a deceased mortal speak in later scenes.
 if(id==="s07"&&S.maileizStatus==="morte"){go("s08");return}
 S.index=idx;const scene=C.scenes[idx];S.battle=null;
 log("Nouveau lieu : "+scene.place+".");
 if(scene.battle)startBattle(scene.battle);
 render();
 // Conserver le HUD visible et recentrer sur la nouvelle scène après un choix.
 if(fromDecision)focusCurrentScene();
}

const COMBAT_STANCES={
 balanced:{name:"ÉQUILIBRÉE",desc:"Sans modificateur."},
 offensive:{name:"OFFENSIVE",desc:"+20 % dégâts physiques ; +25 % riposte."},
 defensive:{name:"DÉFENSIVE",desc:"−20 % dégâts physiques ; −30 % riposte."},
 mobile:{name:"MOBILE",desc:"−3 dégâts de riposte ; entrée : 3 énergie."}
};
function setCombatStance(next){
 const b=S.battle;if(!b||S.finished||!COMBAT_STANCES[next]||b.stance===next||b.stanceChangedTurn===b.turn)return;
 if(next==="mobile"&&S.energy<3)return;
 if(next==="mobile")S.energy=clamp(S.energy-3,0,100);
 b.stance=next;b.stanceChangedTurn=b.turn;
 log("POSTURE — "+COMBAT_STANCES[next].name);
 render();
}
function registerBattleResult(b,kind){
 if(!Array.isArray(S.combatHistory))S.combatHistory=[];
 S.combatHistory.unshift({enemy:b.enemy,result:kind,episode:C.scenes[S.index]?.episode||1,turns:b.turn,stance:b.stance||"balanced"});
 S.combatHistory=S.combatHistory.slice(0,30);
 log("BILAN TACTIQUE — "+kind+" contre "+b.enemy+" · "+b.turn+" tours.");
 const region=S.living?.regions?.[S.world?.city];
 if(region){
  region.pressure=clamp(region.pressure+(kind==="retreat"?3:-1),0,100);
  region.morale=clamp(region.morale+(kind==="win"?1:kind==="retreat"?-2:0),0,100);
 }
}

function startBattle(config){
 const enemy=C.enemies[config.enemy];
 S.battle={enemy:config.enemy,hp:enemy.hp+(config.enemy==="captain"&&!has("sabotage")?12:0),max:enemy.hp+(config.enemy==="captain"&&!has("sabotage")?12:0),force:enemy.resource==="force"?enemy.force:null,turn:1,weak:0,guard:false,dodge:false,
 objective:C.war?.armies?.[config.enemy]?"AFFRONTER "+C.war.armies[config.enemy].groups+" GROUPES SOUS LES ORDRES DE "+C.war.armies[config.enemy].general:config.enemy==="raider"?"DÉFENDRE LA PORTE ET COUVRIR L'ÉVACUATION":config.enemy==="captain"?"EMPÊCHER UNE DEUXIÈME OFFENSIVE":"CONFINER LA BRÈCHE",limit:config.turnLimit,
 phase:1,stagger:0,combo:0,stance:"balanced",stanceChangedTurn:-1,lastAction:"",lastDamage:0,lastImpact:0,actionSerial:0,last:"PHASE 1 — Combat à distance et pouvoirs. La phase 2 rapprochée commence quand l’ennemi perd la moitié de sa vitalité."};
}
function outcome(kind){
 const battle=S.battle;if(!battle)return;
 registerBattleResult(battle,kind);
 S.battle=null;S.beat=kind==="win"?"La victoire ne met pas fin aux secours. Les gardes cherchent les personnes isolées.":kind==="parley"?"L’adversaire se retire mais ne devient pas un allié.":"Le repli laisse des blessés et un passage vulnérable.";
 if(kind==="win"){S.city=clamp(S.city+3,0,100);log("L'ennemi recule après avoir été vaincu.")}
 if(kind==="parley"){S.trust=clamp(S.trust+1,-10,10);log("L'adversaire accepte de se retirer, sans devenir l'allié de CHAYAH.")}
 if(kind==="retreat"){S.city=clamp(S.city-12,0,100);S.injuries+=3;log("La retraite laisse des blessés et un passage fragilisé.")}
 if(C.war?.armies?.[battle.enemy]){
   if(kind==="win"||kind==="parley"){S.warInfluence+=2;S.provenPatrons+=1;log("Formation ennemie dispersée, ordre mystique récupéré et chaîne de commandement mieux connue.");}
   if(kind==="retreat"){S.warInfluence-=2;S.troops=clamp(S.troops-1,0,16);log("Les escouades adverses maintiennent leur position après le repli.");}
 }
 const chapterBattle=C.scenes[S.index].battle;
 if(chapterBattle)go(chapterBattle.next);else render();
}
function battleTurn(action){
 const b=S.battle;if(!b||S.finished)return;
 const e=C.enemies[b.enemy];let damage=0,guard=false,dodge=false,recoil=0,cost=0;
 const stance=COMBAT_STANCES[b.stance]?b.stance:"balanced";
 const fatigue=Math.min(12,S.injuryLevel*2);
 const melee=b.phase===2;
 if(["jab","sweep","grapple","breakGuard","feint","riposte"].includes(action)&&!melee)return;
 const narrative={
 feint:"CHAYAH trompe la garde par un faux départ et se dérobe à la riposte.",
 riposte:"CHAYAH dévie le bras adverse et contre sur une ouverture, sans recourir à un pouvoir.",
 jab:"CHAYAH entre à portée, enchaîne deux coups courts et teste la garde ennemie.",
 sweep:"CHAYAH pivote, balaie les appuis ennemis et crée une ouverture sans employer de magie.",
 grapple:"CHAYAH contrôle le bras adverse et tente de le déséquilibrer, au risque de s’exposer.",
 breakGuard:"CHAYAH engage son épaule puis frappe la garde fragilisée. L’impact secoue ses anciennes blessures.",
 strike:"CHAYAH glisse au ras des pavés. Ses talons arrachent des étincelles et sa frappe percute la ligne des boucliers. Le choc traverse la place comme un coup de tonnerre.",
 void:"Le monde semble perdre une image. CHAYAH réapparaît derrière les lances, mais le déplacement laisse un goût de sang au fond de sa gorge.",
 guard:"Il se campe devant ses alliés. Des impacts font trembler ses épaules ; protéger n'a jamais voulu dire ne rien ressentir.",
 seal:"Des glyphes s'enroulent autour de son avant-bras et ralentissent la charge. La chaleur surnaturelle lui déchire la peau.",
 counter:"Il attend le dernier instant, détourne la lame et frappe en retour. L'élan ennemi lui tord le poignet.",
 ward:"Un rempart translucide jaillit entre la colonne et les habitants. La surface résiste ; l'onde de retour traverse les côtes de CHAYAH.",
 fury:"Sa colère fend la poussière en une onde écarlate contrôlée. Le sol vibre, les ennemis reculent, mais CHAYAH refuse de libérer ce qui sommeille en lui.",
 energyConstruct:"AETHER observe la forme du choc, puis matérialise une structure d’énergie devant les assaillants. Des lignes lumineuses s’assemblent et se referment sur leur formation.",
 lawAnalysis:"Le regard d’AETHER suit les lignes du phénomène. Il repère une faille dans la loi qui soutient la défense ennemie et transmet son analyse à CHAYAH.",
 pyroGenesis:"MAILEIZ avance et fait jaillir des flammes de ses paumes. La chaleur repousse la première ligne. Elle halète : sa puissance ne lui accorde aucune immortalité.",
  parley:"Sa sommation domine un instant le tumulte. Les adversaires hésitent, puis certains resserrent leurs rangs."
 };
 if(action==="feint"){damage=4-fatigue/2;b.stagger=2;b.combo=clamp((b.combo||0)+1,0,4);dodge=true}
 if(action==="riposte"){cost=8;if(S.energy<cost)return;damage=13+(b.stagger>0?8:0)-fatigue;guard=true;recoil=2;b.combo=clamp((b.combo||0)+1,0,4)}
 if(action==="jab"){damage=12-fatigue/2;b.combo=clamp((b.combo||0)+1,0,4);S.energy=clamp(S.energy+3,0,100)}
 if(action==="sweep"){damage=9-fatigue/2;b.stagger=2;b.combo=clamp((b.combo||0)+1,0,4)}
 if(action==="grapple"){damage=8-fatigue/2;guard=true;b.stagger=2;b.combo=clamp((b.combo||0)+1,0,4);recoil=3}
 if(action==="breakGuard"){cost=11;if(S.energy<cost)return;damage=19+Math.min(12,(b.combo||0)*3)+((b.stagger||0)>0?8:0)-fatigue;recoil=4;b.combo=0;b.stagger=0}
 if(action==="strike"){damage=22-fatigue;S.energy=clamp(S.energy+4,0,100)}
 if(action==="void"){cost=19;if(S.energy<cost)return;damage=27-fatigue;dodge=true;recoil=3}
 if(action==="seal"){cost=26;if(S.energy<cost)return;damage=17-fatigue;b.weak=2;recoil=5}
 if(action==="guard"){guard=true;S.energy=clamp(S.energy+8,0,100)}
 if(action==="counter"){cost=9;if(S.energy<cost)return;damage=24-fatigue;guard=true;recoil=5}
 if(action==="ward"){cost=23;if(S.energy<cost)return;damage=6;guard=true;recoil=7;S.city=clamp(S.city+1,0,100)}
 if(action==="fury"){
  if(S.grief<3||S.fury<32||S.energy<29)return;
  cost=29;damage=Math.max(10,Math.min(38,29+S.grief)-fatigue);recoil=13;
  S.fury=clamp(S.fury-32,0,100);S.trust=clamp(S.trust-1,-10,10);
  log("RAGE CONTENUE : puissance non révélée ; dégâts et contrecoup physiques.");
 }
 if(action==="energyConstruct"){
  if((S.resources.aether??0)<24)return;
  S.resources.aether=clamp(S.resources.aether-24,0,100);
  damage=Math.max(4,15-fatigue);b.weak=2;
  S.aether=clamp(S.aether+1,-10,10);
  log("AETHER — CONSTRUCTION ÉNERGÉTIQUE : -24 PM, impact et entrave de formation.");
 }
 if(action==="lawAnalysis"){
  if((S.resources.aether??0)<15)return;
  S.resources.aether=clamp(S.resources.aether-15,0,100);
  b.weak=2;S.intel=clamp(S.intel+1,0,30);
  log("AETHER — ANALYSE DES LOIS : -15 PM, faiblesse révélée et renseignement supplémentaire.");
 }
 if(action==="pyroGenesis"){
  if(S.maileizStatus==="morte"||(S.resources.maileiz??0)<28)return;
  S.resources.maileiz=clamp(S.resources.maileiz-28,0,100);
  damage=18;b.weak=1;
  S.maileiz=clamp(S.maileiz+1,-10,10);
  // Le coût de Pyro-Genesis concerne une mortelle : sa fatigue et son corps.
  S.health=clamp(S.health,0,100);
  log("MAILEIZ — PYRO-GENESIS : -28 Force. Elle canalise les flammes malgré son épuisement physique.");
 }
 if(action==="retreat"){outcome("retreat");return}
 if(action==="parley"&&b.enemy!=="shade"&&(b.hp<b.max*.53||has("barricades")&&b.enemy==="raider")){outcome("parley");return}
 S.energy=clamp(S.energy-cost,0,100);
 if(["jab","sweep","grapple","breakGuard","feint","riposte","strike","counter"].includes(action))damage*=stance==="offensive"?1.2:stance==="defensive"?.8:1;
 damage=Math.max(0,damage);
 const hpBefore=b.hp;
 b.hp=clamp(b.hp-Math.max(0,Math.floor(damage)-e.armor),0,b.max);
 const phaseShift=(b.phase||1)===1&&b.hp>0&&b.hp<=b.max*.5;
 if(phaseShift){b.phase=2;b.combo=0;b.stagger=0;log("PHASE 2 — CORPS À CORPS : l’adversaire franchit la distance.");}
 let blow=0;
 if(b.hp>0){
  if(e.resource==="force")b.force=clamp((b.force??100)-12,0,100);
  blow=e.damage+(b.turn%2?2:0);
  if(e.resource==="force"&&b.force<30)blow=Math.max(3,blow-5);
  if(b.weak>0){blow=Math.max(3,blow-6);b.weak--}
  if(b.stagger>0){blow=Math.max(2,blow-5);b.stagger--}
  if(stance==="offensive")blow=Math.ceil(blow*1.25);
  if(stance==="defensive")blow=Math.ceil(blow*.7);
  if(stance==="mobile")blow=Math.max(0,blow-3);
  if(dodge)blow=0;
  if(guard)blow=Math.ceil(blow*(action==="ward"?.18:action==="counter"?.45:.27));
 }
 const physical=blow+recoil;S.health=clamp(S.health-physical,0,100);
 b.lastAction=action;b.lastStance=stance;b.lastDamage=hpBefore-b.hp;b.lastImpact=physical;b.actionSerial=(b.actionSerial||0)+1;

 if(physical>=11){
  S.injuryLevel=clamp(S.injuryLevel+(physical>=25?2:1),0,8);
  S.injuryNotes.unshift((physical>=25?"Fracture et tissu déchiré":"Contusion profonde")+" — "+(action==="ward"?"contrecoup du rempart":action==="seal"?"sceau divin":"attaque ennemie"));
  S.injuryNotes=S.injuryNotes.slice(0,8);
  log("BLESSURE : le corps immortel de CHAYAH conserve ses lésions.");
 }
 b.last=(phaseShift?"⚔ PHASE 2 DÉCLENCHÉE — L’adversaire rompt la distance. ":"")+((b.phase||1)===2?"[CORPS À CORPS] ":"")+ (narrative[action]||"Les deux camps hésitent.")+" "+(physical>0?"La riposte frappe son corps. Immortel, il saigne et vacille sans mourir.":"L'adversaire manque sa cible.")+" "+(S.injuryLevel>=3?"Ses anciennes blessures limitent désormais sa vitesse.":"");
 S.beat=b.last;S.battleTone=action==="ward"?"defense":action==="fury"?"fury":action==="void"?"speed":physical>=15?"impact":"attack";
 S.spent++;advanceClock(1);
 if(b.hp<=0){outcome("win");return}
 const prepared=S.defense+(has("barricades")?5:0);
 const attrition=Math.max(0,Math.ceil((b.turn+S.enemyAdvance)/3)-(prepared>=5?2:0));
 if(b.enemy==="raider"){S.city=clamp(S.city-attrition,0,100);if(attrition>=2)S.injuries++}
 if(b.enemy==="shade")S.energy=clamp(S.energy-3,0,100);
 b.turn++;
 if(b.turn>b.limit){S.city=clamp(S.city-8,0,100);S.injuries+=2;log("L'ennemi gagne du terrain ; les défenseurs doivent décrocher.");outcome("retreat");return}
 if(S.health===0){
  if(S.mode==="ruthless"){S.finished=true;S.ending="defeat";S.injuries+=6;S.battle=null;log("CHAYAH EST NEUTRALISÉ, NON MORT. La cité perd son défenseur.");render();return}
  S.health=30;S.energy=Math.min(S.energy,30);S.injuryLevel=clamp(S.injuryLevel+2,0,8);flag("blessureDurable");log("Ses compagnons évacuent CHAYAH inconscient. Ses blessures ne disparaissent pas.");outcome("retreat");return
 }
 render();
}
function finish(){
 S.finished=true;
 let title,text;
 const priorTruth=has("samaConnaîtMaileiz");
 const powerRevealed=has("pouvoirRevele150");
 const rescued=Object.values(S.aidDecisions).filter(v=>v==="accepted").length;
 const refused=Object.values(S.aidDecisions).filter(v=>v==="refused").length;
 const neutralTrust=["brumelac","asterne"].reduce((total,id)=>total+(S.cityStates[id]?.trust||0),0);
 if(S.maileizStatus==="morte"&&S.fury>=40){title="LES CENDRES DE LA VENGEANCE";text="CHAYAH a écrasé ses ennemis, mais la disparition de MAILEIZ et la rage ont brisé plusieurs alliances. Les cités redoutent désormais celui qui prétendait les protéger.";}
 else if(rescued>=5&&S.trust>=0&&has("trial")&&S.provenPatrons>=2){title="LA LIGUE DES CITÉS LIBRES";text="CHAYAH a aidé la plupart des cités, et des preuves ont conduit les commanditaires devant la justice. Les alliances restent indépendantes, mais un ordre nouveau se dessine.";}
 else if(refused>=4){title="LES PORTES CLOSES";text="CHAYAH a privilégié la défense de sa ville. Les voisins abandonnés ferment leurs routes et de nouveaux ennemis encerclent ses frontières.";}
 else if(neutralTrust<=-5){title="LA PAIX SANS LES NEUTRES";text="La guerre s'apaise, mais les villes neutres refusent la protection de CHAYAH après les décisions qui les ont laissées seules.";}
 else if(S.provenPatrons>=3&&S.intel>=12){title="LES MASQUES TOMBENT";text="Les ordres mystiques et les financiers cachés sont révélés. La victoire appartient aux témoins autant qu'aux armes.";}
 else if(S.cityStates.valedor.security<=30||S.cityStates.solenne.security<=30){title="LE PRIX DES FRONTIÈRES";text="Des villes alliées ont été ravagées. La victoire militaire n'efface pas les familles perdues ni la confiance trahie.";}
 else if(S.maileizStatus==="morte"){title="LE PRIX DU SILENCE";text="La cité survit, mais MAILEIZ est morte en sauvant une enfant. Son absence pèse sur le Conseil, les secours et CHAYAH. La mort de cette mortelle reste définitive dans cette continuité.";}
 else if(S.city<=38||S.injuries>=12){title="UNE VICTOIRE AMÈRE";text="La ville survit, mais le prix humain est lourd. Les civils exigent des comptes et le Conseil n'accorde aucune absolution.";}
 else if(has("transparence")&&S.trust>=3&&S.city>=58){title="LA VILLE SE RELÈVE";text="Les habitants voient une alliance entre preuves, secours et responsabilité. Le mystère du pacte demeure, mais la cité peut envisager demain.";}
 else if(has("sceauBrise")||has("secret")){title="LES SERMENTS INACHEVÉS";text="La cité est sauvée pour l'heure, mais les secrets et les blessures nourrissent de nouvelles tensions.";}
 else {title="LA TRÊVE FRAGILE";text="La bataille s'achève sans effacer les contradictions. La ville a besoin de soins, d'enquête et de choix futurs.";}
 if(priorTruth)text+=" SAMA connaît désormais la vérité; elle conserve le droit de s'éloigner, de pardonner ou de refuser ce qui lui a été caché.";
 else text+=" SAMA n'a jamais reçu de révélation sur les sentiments entre CHAYAH et MAILEIZ dans ce parcours; le silence reste une responsabilité non résolue.";
 if(powerRevealed)text+=" Lors de l'affrontement à l'épisode 150, CHAYAH a dévoilé une partie de sa puissance réelle. Cette intervention laisse des cicatrices sur son corps immortel et dans le monde.";
 else text+=" CHAYAH a retenu sa véritable puissance devant l'Ancien, et des innocents en ont payé le prix.";
 text+=" MARIN, père adoptif de CHAYAH et légataire de la Mère, retourne à la terre. Le destin des cités appartient à leurs habitants.";
 S.ending={title,text};
 log("Fin de la saison de "+(C.season?.totalEpisodes||25)+" épisodes : "+title+".");render();
}
const introArt={
 chayah:"chayah_hd_candidate.jpg",
 aether:"aether_hd_candidate.jpg",
 maileiz:"Guerrière de feu dans les ruines en flammes.png",
 vaelkor:"vaelkor_clean.png"
};
function showCinematic(){
 const frames=C.season?.cinematic||[];const i=Math.min(S.introFrame||0,frames.length-1),frame=frames[i];
 if(!frame){S.introDone=true;render();return}
 $("cinematic-kicker").textContent=frame.eyebrow;
 $("cinematic-title").textContent=frame.title;
 $("cinematic-narration").textContent=frame.text;
 $("cinematic-count").textContent=String(i+1).padStart(2,"0")+" / "+String(frames.length).padStart(2,"0");
 $("cinematic-next").textContent=i===frames.length-1?"COMMENCER L'ÉPISODE 01 →":"SUIVANT →";
 const image=introArt[frame.art]||introArt.chayah;
 $("cinematic-backdrop").style.backgroundImage="linear-gradient(90deg,#090911d9,#130914b3),url('./assets/"+encodeURIComponent(image)+"')";
 save();
}
function endCinematic(){S.introDone=true;S.introFrame=C.season.cinematic.length;render();$("adventure-game").scrollIntoView({block:"start",behavior:"smooth"});}
$("cinematic-next").addEventListener("click",()=>{
 if(S.introFrame>=C.season.cinematic.length-1){endCinematic();return}
 S.introFrame++;showCinematic();
});
$("cinematic-skip").addEventListener("click",endCinematic);

// Illustrations déjà présentes dans le dépôt : aucun personnage sans portrait validé
// ne reçoit l'image d'un autre. La scène conserve une ambiance visuelle distincte.
const SCENE_CAST_IMAGES={
 "ISHA N'DALA":"cast/hd/isha.webp",
 "LUCIEN MOREAU":"cast/hd/lucien.webp",
 "SAMIRA EL-KHOURY":"cast/hd/samira.webp",
 "REN TAKEDA":"cast/hd/ren.webp",
 "AMAKA OKON":"cast/hd/amaka.webp",
 "DIEGO VARELA":"cast/hd/diego.webp",
 "HANA SEO":"cast/hd/hana.webp",
 "YOUSSEF BENALI":"cast/hd/youssef.webp",
 "ALINA PETROVA":"cast/hd/alina.webp",
 "KWAME BOATENG":"cast/hd/kwame.webp",
 "LE GÉNÉRAL":"cast/hd/general.webp","LE GENERAL":"cast/hd/general.webp",
 "ÉLÉAONOR":"cast/hd/eleaonor.webp","ELEAONOR":"cast/hd/eleaonor.webp",
 "LE FRÈRE AUX PACTES":"cast/hd/brother.webp",
 "MIREN":"cast/hd/miren.webp","SELMA":"cast/hd/selma.webp","TOMAS":"cast/hd/tomas.webp","NADIR":"cast/hd/nadir.webp",

 "CHAYAH":"chayah_hd_candidate.jpg","CHAYAH VEHUHIA":"chayah_hd_candidate.jpg",
 "AETHER":"aether_hd_candidate.jpg","AMARA":"cast/amara.webp",
 "ARJUN":"cast/arjun.webp","ÉLIAS":"cast/elias.webp","ELIAS":"cast/elias.webp",
 "FREYA":"cast/freya.webp","INÈS":"cast/ines.webp","INES":"cast/ines.webp",
 "LIVIA":"cast/livia.webp","MEILIN":"cast/meilin.webp","NADIA":"cast/nadia.webp",
 "SOLÈNE":"cast/solene.webp","SOLENE":"cast/solene.webp","SOREN":"cast/soren.webp",
 "NYSSARA":"nyssara_clean.png","ORVANN":"orvann_clean.png","VAELKOR":"vaelkor_clean.png"
};
const SCENE_BACKDROPS={
 divine:"chayah_hd_candidate.jpg",archives:"aether_hd_candidate.jpg",
 combat:"Guerrière de feu dans les ruines en flammes.png",
 village:"population/population-atlas.webp"
};

/* Sous-système cinématique. Répliques validées ou résumé narratif, jamais de portrait attribué au hasard. */
function validDialogueLines(scene,sceneText){
 const lines=(C.cinematicDialogue?.[scene.id]||[]).filter(line=>
   line&&typeof line.text==="string"&&line.text.trim()&&
   !(line.requireAlive==="MAILEIZ"&&S.maileizStatus==="morte")
 );
 if(lines.length)return lines;
 // Aucune réplique attribuée : la narration complète est déjà dans le panneau de lecture.
 // Ne jamais dupliquer ni couper le récit pour créer un faux dialogue.
 return [];
}
function ensureDialogue(scene,sceneText){
 if(!S.dialogue||S.dialogue.sceneId!==scene.id){
   S.dialogue={sceneId:scene.id,index:0,finished:false};
 }
 const lines=validDialogueLines(scene,sceneText);
 if(S.dialogue.index>lines.length)S.dialogue.index=lines.length;
 return lines;
}
function renderDialogue(scene,sceneText){
 const shell=$("cinematic-dialogue");if(!shell)return;
 const lines=validDialogueLines(scene,sceneText);
 const enabled=!S.battle&&!S.finished&&lines.length>0;
 shell.hidden=!enabled;
 const sceneView=shell.closest(".scene-view");
 if(sceneView)sceneView.dataset.hasDialogue=enabled?"true":"false";
 if(!enabled)return;
 ensureDialogue(scene,sceneText);
 const state=S.dialogue;
 shell.dataset.finished=state.finished?"true":"false";
 const line=lines[Math.min(state.index,lines.length-1)];
 const speaker=(line.speaker||"NARRATION").toUpperCase();
 const portraitKey=SCENE_CAST_IMAGES[speaker]||({
  "MAILEIZ":"Guerrière de feu dans les ruines en flammes.png",
  "SERAPHYRA":"Image ChatGPT 5 nov. 2026, 17_14_06.png"
 })[speaker];
 const img=$("dialogue-portrait"),placeholder=$("dialogue-placeholder");
 const verified=Boolean(portraitKey&&speaker!=="NARRATION");
 img.hidden=!verified;placeholder.hidden=verified;img.onerror=()=>{if(portraitKey?.startsWith("cast/hd/")&&!img.dataset.fallback){img.dataset.fallback="true";img.src=img.src.replace("/cast/hd/","/cast/");return;}img.hidden=true;placeholder.hidden=false;placeholder.textContent=speaker.slice(0,2)};img.dataset.fallback="";
 if(verified){
  const path="./assets/"+portraitKey.split("/").map(encodeURIComponent).join("/");
  if(img.getAttribute("src")!==path)img.src=path;
  img.alt="Portrait de "+speaker;placeholder.textContent="";
 }else{
  img.removeAttribute("src");img.alt="";
  placeholder.textContent=speaker==="NARRATION"?"✦":speaker.split(" ").map(t=>t.charAt(0)).join("").slice(0,3);
 }
 const mood=String(line.mood||"atmosphere");
 shell.dataset.mood=mood;
 $("dialogue-speaker").textContent=speaker==="NARRATION"?"NARRATEUR":speaker;
 const moods={tension:"TENSION",determination:"DÉTERMINATION",urgence:"URGENCE",gravite:"GRAVITÉ",reflexion:"RÉFLEXION",atmosphere:"ATMOSPHÈRE"};
 $("dialogue-expression").textContent=moods[mood]||"ATMOSPHÈRE";
 $("dialogue-text").textContent=(line.kind==="speech"?"« ":"")+line.text+(line.kind==="speech"?" »":"");
 $("dialogue-counter").textContent=(state.index+1)+" / "+lines.length;
 $("dialogue-next").textContent=state.index>=lines.length-1?"AFFICHER LES CHOIX ↗":"RÉPLIQUE SUIVANTE →";
 $("dialogue-next").hidden=state.finished;
 $("dialogue-skip").textContent=state.finished?"REVOIR LE DIALOGUE":"LIRE LE TEXTE COMPLET";
}
function advanceDialogue(skip=false){
 const scene=C.scenes[S.index];if(!scene||S.battle)return;
 const lines=validDialogueLines(scene,scene.text);
 if(!lines.length)return;
 ensureDialogue(scene,scene.text);
 const state=S.dialogue;
 if(state.finished){
   state.index=0;state.finished=false;
 }else if(skip||state.index>=lines.length-1){
   state.finished=true;
   $("scene-reading-body")?.focus({preventScroll:true});
 }else{
   state.index++;
 }
 renderDialogue(scene,scene.text);
 save();
}

const CANON_FACE_KEY=(name)=>String(name||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9]/g,"").toUpperCase();
function conceptIllustrationFor(name){
 const findName=CANON_FACE_KEY(name);
 for(const [category,items] of Object.entries(window.DS_CAST||{})){
  const item=(Array.isArray(items)?items:[]).find(x=>CANON_FACE_KEY(x.name)===findName);
  if(item)return {item,category};
 }
 return null;
}
function renderSceneArt(scene){
 const key=String(scene.who||"").trim().toUpperCase();
 const portrait=SCENE_CAST_IMAGES[key];
 const loc=(scene.place||"").toLowerCase();
 const arc=(scene.arc||"").toLowerCase();
 const combat=Boolean(scene.battle)||/combat|bataille|attaque|affrontement|ruines|guerre/.test(loc);
 const archive=/archive|observatoire|biblioth|sanctuaire|sceau|recherche|académie|registre|étude/.test(loc);
 const rural=/ferme|champ|village|marché|grenier|récolte|jardin|paysan/.test(loc);
 const kind=combat?"combat":archive?"archives":rural?"village":"divine";
 const art=portrait||SCENE_BACKDROPS[kind];
 const imageUrl="./assets/"+art.split("/").map(encodeURIComponent).join("/");
 const stage=$("scene-illustration"),img=$("scene-portrait"),concept=$("scene-concept-art");
 const matching=!portrait&&typeof window.DS_renderPose==="function"?conceptIllustrationFor(key):null;
 const hasConcept=Boolean(matching);
 // Ne pas agrandir la planche de 40 civils dans une scène : source trop faible.
 const scenery=kind==="village"&&!portrait;
 stage.style.backgroundImage=scenery?
  "radial-gradient(ellipse at 42% 31%,#765443,#312833 57%,#0d131c 100%)":
  "linear-gradient(90deg,rgba(6,7,13,.12),rgba(6,7,13,.7)),url('"+imageUrl+"')";
 stage.dataset.kind=kind;
 img.hidden=!portrait;
 if(portrait){
  img.onerror=()=>{if(portrait.startsWith("cast/hd/")&&!img.dataset.fallback){img.dataset.fallback="true";img.src=img.src.replace("/cast/hd/","/cast/");return;}img.hidden=true;};
  img.dataset.fallback="";
  img.src="./assets/"+portrait.split("/").map(encodeURIComponent).join("/");
  img.alt="Portrait illustratif de "+key;
 }else{img.removeAttribute("src");img.alt="";}
 concept.replaceChildren();concept.hidden=!hasConcept;
 if(hasConcept){
  concept.innerHTML=window.DS_renderPose(matching.item,matching.category);
  concept.setAttribute("aria-label","Illustration 2D conceptuelle de "+matching.item.name+" en posture de "+matching.item.role);
 }
 $("scene-visual-type").textContent=portrait?"PORTRAIT DU PERSONNAGE":hasConcept?"CONCEPT 2D — POSTURE / MÉTIER":"ILLUSTRATION D’AMBIANCE";
 $("scene-visual-speaker").textContent=portrait||hasConcept?key:(scene.episodeTitle||scene.place||"DIVINE SHADOW");
 stage.setAttribute("aria-label",portrait?"Illustration du personnage "+key:hasConcept?"Illustration conceptuelle non canonique de "+key:"Illustration d’ambiance, non spécifique au lieu");
}


/* Exploration secondaire : aucun saut d'épisode, aucun changement de scène principale. */
function ensureWorldState(){
 if(!S.world||typeof S.world!=="object")S.world={city:"valedor",site:null,visits:{},events:{},npc:{},notice:""};
 if(!C.world?.cities.some(c=>c.id===S.world.city))S.world.city="valedor";
 for(const key of ["visits","events","npc"])if(!S.world[key]||typeof S.world[key]!=="object")S.world[key]={};
 if(typeof S.world.notice!=="string")S.world.notice="";
 return S.world;
}

/* Monde vivant — simulation par phase, sans temps réel et sans réécriture du canon. */
const LIVING_PHASES=["AUBE","JOUR","CRÉPUSCULE","NUIT"];
function ensureLiving(){
 if(!S.living||typeof S.living!=="object")S.living={version:1,lastTick:S.tick,regions:{},history:[]};
 if(!S.living.regions||typeof S.living.regions!=="object")S.living.regions={};
 if(!Array.isArray(S.living.history))S.living.history=[];
 if(!Number.isFinite(S.living.lastTick))S.living.lastTick=S.tick;
 for(const city of C.world?.cities||[]){
  if(!S.living.regions[city.id]||typeof S.living.regions[city.id]!=="object"){
   S.living.regions[city.id]={morale:50,pressure:city.id==="karthos"||city.id==="neralis"?55:25,lastCycle:-1,pending:null,outcome:"",actions:0};
  }
  const reg=S.living.regions[city.id];
  reg.morale=clamp(Number(reg.morale)||0,0,100);
  reg.pressure=clamp(Number(reg.pressure)||0,0,100);
  if(!Number.isFinite(reg.lastCycle))reg.lastCycle=-1;
 }
 return S.living;
}
function livingResidents(city,tick=S.tick){
 const shift=(tick%4+4)%4;
 return (city?.sites||[]).map((site,i)=>{
  const npc=site.npc;
  // Un emploi du temps de quartier, non un déplacement canonique du protagoniste.
  const activities=[
   ["ouvre son activité","travaille avec les habitants","prend des nouvelles du quartier","termine ses obligations"],
   ["prépare les lieux","reçoit les visiteurs","échange avec ses voisins","ferme les installations"],
   ["surveille le passage","organise les approvisionnements","vérifie les nouvelles","se repose ou maintient une veille"]
  ];
  const siteActivity=activities[i%activities.length][shift];
  return {name:npc,place:site.name,activity:siteActivity};
 });
}
function livingRecord(cityId,title,result){
 const living=ensureLiving();
 living.history.unshift({city:cityId,tick:S.tick,title,result});
 living.history=living.history.slice(0,36);
 const reg=living.regions[cityId];if(reg)reg.outcome=result;
 log("MONDE VIVANT — "+title+" : "+result);
}
function stepLivingWorld(){
 const living=ensureLiving();
 if(living.lastTick>=S.tick)return;
 const ep=C.scenes[S.index]?.episode||1;
 for(let t=living.lastTick+1;t<=S.tick;t++){
  for(const city of C.world?.cities||[]){
   if(ep<city.unlock)continue;
   const reg=living.regions[city.id];
   if(t%4===0){
    const cityPressure=S.cityStates?.[city.id]?.threat??0;
    const trend=cityPressure>60?2:cityPressure<25?-1:0;
    reg.pressure=clamp(reg.pressure+trend,0,100);
   }
   if(reg.pending&&t>=reg.pending.expires){
    const def=(C.livingWorld?.[city.id]?.events||[]).find(e=>e.id===reg.pending.eventId);
    reg.pending=null;
    reg.morale=clamp(reg.morale+1,0,100);
    // L'initiative des habitants demeure possible sans intervention de CHAYAH.
    livingRecord(city.id,def?.title||"Incident régional","Les habitants ont organisé une réponse locale sans intervention du joueur.");
   }
   // Un incident par cycle : événements déterministes, pas de tirage aléatoire au chargement.
   if(t>0&&t%8===0&&!reg.pending){
    const cycle=Math.floor(t/8),options=C.livingWorld?.[city.id]?.events||[];
    if(options.length&&reg.lastCycle<cycle){
     const incident=options[(cycle+city.name.length)%options.length];
     reg.pending={eventId:incident.id,started:t,expires:t+8};
     reg.lastCycle=cycle;
     if(ensureWorldState().city===city.id)log("ALERTE LOCALE — "+city.name+" : "+incident.title);
    }
   }
  }
 }
 living.lastTick=S.tick;
}
function resolveLivingEvent(cityId,action){
 const world=ensureWorldState(),living=ensureLiving(),city=C.world?.cities.find(c=>c.id===cityId);
 const reg=living.regions[cityId],pending=reg?.pending;
 const event=C.livingWorld?.[cityId]?.events.find(e=>e.id===pending?.eventId);
 if(!city||!event||world.city!==cityId||S.battle||S.finished)return;
 if(action==="help"&&S.energy<5){world.notice="Il faut au moins 5 points d'énergie pour cette intervention.";render();return}
 // Fermer avant l'avancée du temps : interdit une deuxième récompense.
 reg.pending=null;reg.actions++;
 let result;
 if(action==="help"){
  S.energy=clamp(S.energy-5,0,100);
  reg.morale=clamp(reg.morale+3,0,100);
  reg.pressure=clamp(reg.pressure-2,0,100);
  const rpg=ensureRPG();
  rpg.reputation[cityId]=clamp((rpg.reputation[cityId]||0)+1,0,4);
  result=event.helpResult+" Énergie -5.";
 }else{
  S.intel=clamp(S.intel+1,0,30);
  reg.morale=clamp(reg.morale+1,0,100);
  result=event.observeResult+" Renseignement +1.";
 }
 livingRecord(cityId,event.title,result);
 advanceClock(1);
 world.notice=result;
 S.beat="Événement local : "+result;
 render();
}
function makeLivingCard(city){
 const living=ensureLiving(),reg=living.regions[city.id];
 const wrap=document.createElement("article");wrap.className="living-npc-card";
 const heading=document.createElement("strong");heading.textContent=city.name+" · "+LIVING_PHASES[S.tick%4];
 const summary=document.createElement("p");summary.textContent="Entraide : "+reg.morale+"/100 · Tension : "+reg.pressure+"/100";
 wrap.append(heading,summary);
 const people=livingResidents(city);
 for(const npc of people){
  const p=document.createElement("p");p.className="living-person";
  const bold=document.createElement("b");bold.textContent=npc.name+" · ";
  p.append(bold,document.createTextNode(npc.place+" — "+npc.activity));wrap.append(p);
 }
 const incident=reg.pending;
 const def=(C.livingWorld?.[city.id]?.events||[]).find(e=>e.id===incident?.eventId);
 const note=document.createElement("p");note.className="living-news";
 note.textContent=def?"ÉVÉNEMENT : "+def.title+" · encore "+Math.max(0,incident.expires-S.tick)+" phase(s)":"Aucun événement urgent. "+(reg.outcome||"Les habitants poursuivent leurs activités.");
 wrap.append(note);
 return wrap;
}
function renderLiving(){
 const world=ensureWorldState(),living=ensureLiving();
 const city=C.world?.cities.find(c=>c.id===world.city);
 const list=$("living-residents"),eventPanel=$("living-event"),overview=$("living-overview");
 if(list){
  list.replaceChildren();
  if(city)list.append(makeLivingCard(city));
 }
 if(eventPanel){
  eventPanel.replaceChildren();
  const reg=city&&living.regions[city.id],pending=reg?.pending;
  const event=(C.livingWorld?.[city?.id]?.events||[]).find(e=>e.id===pending?.eventId);
  if(event){
   const title=document.createElement("h5");title.textContent=event.title;
   const text=document.createElement("p");text.textContent=event.text;
   const actions=document.createElement("div");actions.className="living-actions";
   actions.append(button(event.help,"Coût : 5 énergie · entraide et reconnaissance locale",()=>resolveLivingEvent(city.id,"help"),S.energy<5||S.battle||S.finished));
   actions.append(button(event.observe,"Consigner les faits · renseignement +1",()=>resolveLivingEvent(city.id,"observe"),Boolean(S.battle||S.finished)));
   eventPanel.append(title,text,actions);
  }else{
   const note=document.createElement("p");
   note.textContent=reg?.outcome||"Les prochains événements surviennent avec l'avancée du temps dans la campagne.";
   eventPanel.append(note);
  }
 }
 if(overview){
  overview.replaceChildren();
  for(const zone of C.world?.cities||[]){
   const ep=C.scenes[S.index]?.episode||1;
   if(ep<zone.unlock)continue;
   overview.append(makeLivingCard(zone));
  }
 }
 const history=$("living-history");
 if(history){
  history.replaceChildren();
  if(!living.history.length){const li=document.createElement("li");li.textContent="Pas encore de résolution d'événement régional.";history.append(li)}
  for(const item of living.history.slice(0,12)){
   const li=document.createElement("li");
   const place=C.world.cities.find(c=>c.id===item.city)?.name||item.city;
   li.textContent="T+"+item.tick+" · "+place+" · "+item.title+" : "+item.result;history.append(li);
  }
 }
 const status=$("living-cycle");if(status)status.textContent="PHASE "+S.tick+" · "+LIVING_PHASES[S.tick%4]+" · changement d'activité à chaque phase";
}

function worldEvent(city,site){
 const w=ensureWorldState(),key=city.id+"-"+site.id;
 if(S.battle||S.finished)return;
 if(w.city!==city.id){w.notice="Rends-toi d'abord dans cette cité.";render();return}
 const first=!w.events[key];
 if(first){
  w.events[key]=true;
  const rpg=ensureRPG();
  rpg.reputation[city.id]=clamp((rpg.reputation[city.id]||0)+1,0,4);

  for(const [resource,delta]of Object.entries(site.effect||{})){
   if(typeof S[resource]==="number")S[resource]=clamp(S[resource]+delta,resource==="trust"||resource==="council"?-10:0,resource==="intel"?30:100);
  }
  flag("monde:"+key);
  w.npc[key]=site.npc+" — mission locale accomplie";
  log("EXCURSION — "+site.name+" : "+site.result);
 }else{
  w.npc[key]=site.npc+" — déjà rencontré";
  log("REVISITE — "+site.name+" : les habitants se souviennent de l'aide reçue.");
 }
 advanceClock(1);
 w.visits[key]=(w.visits[key]||0)+1;
 w.site=site.id;
 w.notice=(first?site.result:"Ce lieu a déjà été visité; les conséquences sont conservées.")+" Temps +1.";
 S.beat="Excursion à "+site.name+". "+w.notice;
 render();
}
function worldTravel(id){
 const w=ensureWorldState(),city=C.world?.cities.find(c=>c.id===id);
 if(!city||S.battle||S.finished)return;
 if((C.scenes[S.index]?.episode||1)<city.unlock){w.notice="Région accessible à partir de l'épisode "+city.unlock+".";render();return}
 if(w.city===id){w.notice="Tu es déjà dans cette région.";render();return}
 const before=w.city,from=C.world.cities.find(c=>c.id===before);
 w.city=id;w.site=null;w.visits["region:"+id]=(w.visits["region:"+id]||0)+1;
 const risky=S.cityStates[id]?.alignment==="enemy";
 advanceClock(risky?2:1);
 if(risky)S.energy=clamp(S.energy-5,0,100);
 w.notice="Voyage "+(from?.name||"") +" → "+city.name+". "+(risky?"Frontière hostile : traversée discrète, -5 énergie et 2 phases.":"1 phase écoulée.");
 log("VOYAGE CONTINENTAL — "+w.notice);
 S.beat=w.notice;
 render();
}
function renderWorld(){
 const root=$("continent-explorer");if(!root||!C.world)return;
 const w=ensureWorldState(),ep=C.scenes[S.index]?.episode||1;
 const current=C.world.cities.find(c=>c.id===w.city)||C.world.cities[0];
 const blocked=Boolean(S.battle||S.finished),all=C.world.cities;
 const map=$("continent-map"),regions=$("continent-regions"),sites=$("continent-sites");
 // Les marqueurs dépendent des alliances, de la position et des accès.
 const mapKey=JSON.stringify([ep,w.city,blocked,all.map(c=>S.cityStates[c.id]?.alignment)]);
 if(map.dataset.renderKey!==mapKey||!map.childElementCount){
 map.dataset.renderKey=mapKey;
 map.replaceChildren();regions.replaceChildren();
 for(const city of all){
  const unlocked=ep>=city.unlock,here=city.id===w.city,enemy=S.cityStates[city.id]?.alignment==="enemy";
  const pin=document.createElement("button");pin.type="button";pin.className="continent-pin";
  pin.style.left=city.x+"%";pin.style.top=city.y+"%";
  pin.dataset.alignment=enemy?"enemy":S.cityStates[city.id]?.alignment||"neutral";
  pin.setAttribute("aria-label",city.name+(here?", position actuelle":unlocked?", voyager":" — verrouillée"));
  pin.setAttribute("aria-current",here?"location":"false");
  pin.textContent=city.name;pin.title=unlocked?city.description:"Débloquée à l'épisode "+city.unlock;
  pin.classList.toggle("continent-current",here);
  pin.disabled=!unlocked||blocked;pin.addEventListener("click",()=>worldTravel(city.id));map.append(pin);
  const item=button((here?"● ":unlocked?"↗ ":"🔒 ")+city.name,unlocked?city.description:"Accès à l'épisode "+city.unlock,()=>worldTravel(city.id),!unlocked||blocked);
  if(here)item.classList.add("continent-selected");
  regions.append(item);
 }
 }
 sites.replaceChildren();
 $("continent-status").textContent="POSITION : "+current.name+" · ÉPISODE "+ep+" · "+(blocked?"VOYAGE INDISPONIBLE":"Voyages accessibles selon l'avancement");
 $("continent-local-title").textContent=current.name+" — LIEUX ET HABITANTS";
 $("continent-local-text").textContent=current.description+" Les visites n'altèrent pas la progression narrative.";
 for(const site of current.sites){
  const key=current.id+"-"+site.id,completed=Boolean(w.events[key]),visits=w.visits[key]||0;
  const entry=document.createElement("article");entry.className="continent-site";
  const head=document.createElement("strong");head.textContent=site.name+" "+(completed?"✓":"");
  const npc=document.createElement("small");npc.textContent=site.npc+" · "+(visits?visits+" visite(s)":"non visité");
  const description=document.createElement("p");description.textContent=site.text;
  const action=button(completed?"REVISITER":"INTERVENIR — "+site.action,completed?"Cette rencontre a déjà modifié le monde.":"Conséquences persistantes et temps +1",()=>worldEvent(current,site),blocked);
  entry.append(head,npc,description,action);sites.append(entry);
 }
 $("continent-encounter").textContent=w.notice||"Choisis un lieu pour découvrir un événement local.";
 renderLiving();
}


function renderCharacterArcs(){
 const container=$("character-arcs-list");if(!container)return;
 const ep=C.scenes[S.index]?.episode||1;
 // Les fiches ne changent que lors du passage à un autre épisode ou statut.
 const key=ep+":"+S.maileizStatus;
 if(container.dataset.arcKey===key&&container.childElementCount)return;
 container.dataset.arcKey=key;
 container.replaceChildren();
 for(const arc of C.storyArcs||[]){
  if(ep<arc.intro)continue;
  const phase=arc.stages.filter(n=>n<=ep).length;
  const card=document.createElement("article");card.className="character-arc-card";
  const header=document.createElement("div");header.className="character-arc-heading";
  const name=document.createElement("strong");name.textContent=arc.name;
  const step=document.createElement("span");step.textContent="PHASE "+phase+" / "+arc.stages.length;
  header.append(name,step);
  function entry(label,detail){const p=document.createElement("p");const b=document.createElement("b");b.textContent=label+" — ";p.append(b,document.createTextNode(detail));return p}
  card.append(header,entry("DÉSIR",arc.desire),entry("CONTRADICTION",arc.contradiction));
  // Ne pas raconter une évolution à venir comme si elle avait déjà eu lieu.
  if(ep>=arc.stages[arc.stages.length-1])card.append(entry("ÉVOLUTION",arc.evolution));
  else card.append(entry("ÉVOLUTION","Le parcours n'est pas terminé. Les conséquences restent à découvrir."));
  if(arc.aliveOnly&&S.maileizStatus==="morte"){
    card.append(entry("CONTINUITÉ","Décédée dans cette partie. Son histoire ne reprend pas sans événement explicite."));
  }
  container.append(card);
 }
}

function render(){
 if(S.mode&&!S.introDone){
  $("mode-setup").hidden=true;$("game-root").hidden=true;
  $("opening-cinematic").hidden=false;showCinematic();return;
 }
 $("opening-cinematic").hidden=true;
 if(!S.mode){$("mode-setup").hidden=false;$("game-root").hidden=true;save();return}
 $("mode-setup").hidden=true;$("game-root").hidden=false;
 applyReaderSettings();
 renderDecisionMemory();
 renderRPG();
 renderCharacterArcs();
 const n=C.scenes[S.index],chapter=C.chapters[n.chapter];
 renderWorld();
 const episode=C.season?.episodes[n.episode-1];
 $("episode-label").textContent="ÉPISODE "+String(n.episode).padStart(2,"0")+" / "+(C.season?.totalEpisodes||25);
 $("episode-name").textContent=episode?.title||"LA NUIT DES SERMENTS";
 $("episode-arc").textContent=episode?.arc||"SAISON I";
 const totalEpisodes=C.season?.totalEpisodes||225;
 const trajectory=$("episode-trajectory");
 trajectory.setAttribute("aria-valuemax",String(totalEpisodes));
 trajectory.setAttribute("aria-valuenow",String(n.episode));
 $("episode-trajectory-fill").style.width=Math.min(100,100*n.episode/totalEpisodes)+"%";

 $("chapter-title").textContent="SAISON I — "+(C.season?.title||"LES SERMENTS");
 $("chapter-desc").textContent=n.episode<8?
  "Avant les batailles, découvre les habitants, leurs liens et les choix qui rendront chaque perte importante.":
  n.episode<20?
  "Les premières attaques bouleversent la vie des quartiers. CHAYAH protège, enquête et découvre le prix des décisions.":
  n.episode<28?
  "Les conséquences des combats, le deuil et les secrets des pactes modifient l'avenir de la ville.":
  n.episode<41?"La guerre gagne les cités voisines. Chaque demande d'aide a des conséquences durables.":
 n.episode<86?"Reconstruction, diplomatie et faux bienfaiteurs: chaque victime et chaque témoin comptent.":
 n.episode<116?"CHAYAH affronte ses silences envers SAMA, l'autonomie de MAILEIZ et les pactes de son frère.":
 n.episode<146?"Le continent se déchire tandis qu'AETHER analyse des phénomènes plus anciens que les lois connues.":
 n.episode<161?"Face à une présence antérieure à CHAYAH, sa puissance profonde ne peut se révéler sans blessures.":
 "Les survivants, les proches et les cités décident de ce qu'ils feront de la paix.";
 renderSceneArt(n);
 $("current-place").textContent=n.place;
 let sceneText=n.text;
 if(n.textIfSamaAware&&has("samaConnaîtMaileiz"))sceneText=n.textIfSamaAware;
 else if(n.textIfSamaUnaware&&!has("samaConnaîtMaileiz"))sceneText=n.textIfSamaUnaware;
 if(n.textIfPowerRevealed&&has("pouvoirRevele150"))sceneText=n.textIfPowerRevealed;
 else if(n.textIfPowerHidden&&has("pouvoirRetenu150"))sceneText=n.textIfPowerHidden;
 if(n.textIfMaileizDead&&S.maileizStatus==="morte")sceneText=n.textIfMaileizDead;
 else if(n.textIfMaileizAlive&&S.maileizStatus!=="morte")sceneText=n.textIfMaileizAlive;
 if(n.id==="s18"&&S.maileizStatus==="morte")sceneText="La ville enterre ses morts, dont MAILEIZ, tombée en sauvant une enfant. CHAYAH ne peut pas effacer les décisions de cette route. AETHER l'accompagne sans le décharger de sa responsabilité. Les quartiers cherchent comment vivre après la bataille.";
 else if(n.id==="s18"&&S.maileizStatus==="blessee")sceneText+=" MAILEIZ est vivante mais blessée. Sa convalescence et ses choix futurs lui appartiennent.";
 const echoes=C.storyEchoes?.[n.id]||[];
 for(const echo of echoes)if(has(echo.flag))sceneText+="\n\n"+echo.text;
 $("place-desc").textContent=sceneText+reaction();
 renderDialogue(n,sceneText);
 // La nouvelle scène s'ouvre toujours au début de son propre panneau de lecture.
 const reading=$("scene-reading-body");
 if(reading&&reading.dataset.sceneId!==n.id){
  reading.dataset.sceneId=n.id;
  reading.scrollTop=0;
 }

 $("story-event").textContent=(S.beat||"")+"\n\nSITUATION • "+n.who+" • "+S.tick+" phases écoulées.";
 $("mode-name").textContent=S.mode==="ruthless"?"IMPITOYABLE":"HISTOIRE";
 $("hp").textContent=S.health;$("energy").textContent=S.energy;$("hp-fill").style.width=S.health+"%";$("energy-fill").style.width=S.energy+"%";
 $("city-state").textContent=S.city+" / 100";
 $("evidence-count").textContent="Renseignement "+S.intel;
 const path=$("world-locations");path.replaceChildren();
 const available=C.season?.episodes||[];
 available.forEach((item,i)=>{
  const first=C.scenes.findIndex(x=>x.episode===i+1);
  const done=first<S.index,active=i+1===n.episode;
  path.append(button((active?"● ":done?"✓ ":"○ ")+String(i+1).padStart(2,"0")+" — "+item.title,
   active?"EN COURS":done?"TERMINÉ":"À DÉCOUVRIR",()=>{},true));
 });
 $("game-root").classList.toggle("critical-moment",Boolean(n.critical));
 const actions=$("world-actions");actions.replaceChildren();
 if(n.request&&!S.battle&&!S.finished){
  const r=C.war.requests.find(x=>x.id===n.request);
  const city=r&&C.war.cities[r.city];const cstate=r&&S.cityStates[r.city];
  if(r&&city){
    actions.append(button("OUI — ENVOYER DES RENFORTS À "+city.name,
       "Coût : "+r.units+" unités de garde. Menace réduite, confiance renforcée, mais une autre frontière devient vulnérable.",
       ()=>respondToCity(r.id,true)));
    actions.append(button("NON — REFUSER L'APPEL DE "+city.name,
       "Conserve tes troupes. Cette ville risque de perdre ses défenses et de se détourner de CHAYAH.",
       ()=>respondToCity(r.id,false)));
  }
 }else if(n.choices&&!S.battle&&!S.finished)n.choices.forEach((c,i)=>actions.append(button((i+1)+". "+c.label,c.hint,()=>choose(c),Boolean(c.requires&&!has(c.requires)))));
 if(n.ending&&!S.finished)actions.append(button("CONCLURE CETTE CAMPAGNE","Le bilan tient compte des blessures, du temps et de l'état de la ville.",finish));
 $("exploration-panel").hidden=Boolean(S.battle)||Boolean(S.finished);
 const combat=$("combat-panel");combat.hidden=!S.battle;
 if(S.battle){
  const b=S.battle,e=C.enemies[b.enemy];
  $("enemy-name").textContent=e.name;
  const enemyArts={raider:"raider",captain:"captain",shade:"shade",legion:"legion",beasts:"beasts",cursed:"cursed",ancien:"ancien"};
  const portraitKey=enemyArts[b.enemy]||"shade";
  const portrait=$("battle-opponent-image");
  const portraitUrl="./assets/enemies/"+portraitKey+".svg";
  if(portrait.getAttribute("src")!==portraitUrl)portrait.setAttribute("src",portraitUrl);
  portrait.alt="Illustration stylisée : "+e.name;
  const battleStage=$("battle-stage");
  battleStage.dataset.enemy=portraitKey;
  const labels={jab:"JAB — COUPS RAPIDES",sweep:"BALAYAGE",grapple:"SAISIE",breakGuard:"BRISE-GARDE",strike:"FRAPPE CIBLÉE",void:"VOID STEP",guard:"GARDE",counter:"CONTRE D'APPUI",ward:"REMPART DIVIN",seal:"SCEAU DU RÉEL",fury:"RAGE CONTENUE",energyConstruct:"CONSTRUCTION D'ÉNERGIE",lawAnalysis:"ANALYSE DES LOIS",pyroGenesis:"PYRO-GENESIS",parley:"SOMMATION"};
  $("battle-move-name").textContent=labels[b.lastAction]||"POSITION DE COMBAT";
  $("battle-damage-value").textContent="DÉGÂTS : "+(b.lastAction?b.lastDamage||0:"—");
  $("battle-player-impact").textContent="IMPACT SUBI : "+(b.lastAction?b.lastImpact||0:"—");
  // Web Animations API redémarre à chaque tour, même si la même technique est répétée.
  if(b.actionSerial && battleStage.dataset.actionSerial!==String(b.actionSerial)){
    battleStage.dataset.actionSerial=String(b.actionSerial);
    const fighter=battleStage.querySelector(".battle-fighter");
    const opponent=battleStage.querySelector(".battle-opponent-art");
    const meleeMove=["jab","sweep","grapple","breakGuard","feint","riposte","strike","counter"].includes(b.lastAction);
    const amplitude=meleeMove?26:12;
    const reduceMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if(!reduceMotion&&fighter?.animate)fighter.animate([{transform:"translateX(0)"},{transform:"translateX("+amplitude+"px) rotate(-2deg)",offset:.42},{transform:"translateX(0)"}],{duration:meleeMove?430:560,easing:"ease-out"});
    if(!reduceMotion&&opponent?.animate&&b.lastDamage>0)opponent.animate([{transform:"translateX(0)",filter:"brightness(1)"},{transform:"translateX(13px)",filter:"brightness(2.1)",offset:.48},{transform:"translateX(0)",filter:"brightness(1)"}],{duration:480,easing:"ease-out"});
    battleStage.dataset.move=b.lastAction||"idle";
    battleStage.dataset.stance=b.lastStance||"balanced";
  }


  const activeStance=COMBAT_STANCES[b.stance]?b.stance:"balanced";
  $("combat-stance-description").textContent=COMBAT_STANCES[activeStance].desc;
  document.querySelectorAll("[data-stance]").forEach(ctl=>{const current=ctl.dataset.stance===activeStance;ctl.setAttribute("aria-pressed",String(current));ctl.disabled=current||b.stanceChangedTurn===b.turn||(ctl.dataset.stance==="mobile"&&S.energy<3)});
  $("enemy-desc").textContent=b.objective+" · Les ennemis conservent leur initiative.";
  $("enemy-hp").textContent=b.hp+" / "+b.max;
  $("enemy-hp-fill").style.width=100*b.hp/b.max+"%";
  $("enemy-force-panel").hidden=e.resource!=="force";
  if(e.resource==="force"){$("enemy-force").textContent=b.force??100;$("enemy-force-fill").style.width=(b.force??100)+"%"}
  $("combat-turn").textContent="PHASE "+(b.phase||1)+" · TOUR "+b.turn+" / "+b.limit;
  combat.dataset.phase=String(b.phase||1);
  const phaseBanner=$("combat-phase-banner"),comboStatus=$("melee-combo-status");
  phaseBanner.textContent=(b.phase||1)===2?"PHASE 2 — CORPS À CORPS":"PHASE 1 — POUVOIRS ET DISTANCE";
  comboStatus.hidden=(b.phase||1)!==2;
  comboStatus.textContent="COMBO : "+(b.combo||0)+"/4 · GARDE ADVERSE : "+(b.stagger>0?"DÉSÉQUILIBRÉE":"STABLE");
  $("combat-phase-help").textContent=(b.phase||1)===2?"Corps à corps : prépare un combo puis utilise Brise-garde. Actions rapides : touches 1 à 4.":"Phase 2 au-dessous de 50 % de PV, si l’adversaire survit. Garde et pouvoirs restent disponibles.";
  $("enemy-halfway").style.left="50%";

  $("combat-log").textContent=b.last;
  $("combat-panel").dataset.impact=S.battleTone||"idle";
  const wounds=$("combat-wounds");if(wounds)wounds.textContent="LÉSIONS : "+S.injuryLevel+"/8 — "+(S.injuryNotes[0]||"Aucune blessure durable");
  const skills=$("combat-actions");skills.replaceChildren(
   ...((b.phase||1)===2?[
    button("FEINTE — OUVERTURE","Esquive et prépare une ouverture.",()=>battleTurn("feint")),
    button("RIPOSTE","8 énergie : contre renforcé sur adversaire déséquilibré.",()=>battleTurn("riposte"),S.energy<8),
    button("JAB — COMBO","Coups rapides : accumule des ouvertures, récupère 3 énergie.",()=>battleTurn("jab")),
    button("BALAYAGE","Déséquilibre et ralentit la riposte adverse.",()=>battleTurn("sweep")),
    button("SAISIE","Contrôle au contact, réduit la riposte mais provoque un contrecoup.",()=>battleTurn("grapple")),
    button("BRISE-GARDE","Consomme 11 énergie; dégâts renforcés par les combos et le déséquilibre.",()=>battleTurn("breakGuard"),S.energy<11)
   ]:[]),
   button("FRAPPE CIBLÉE","Dégâts stables ; récupère un peu d'énergie.",()=>battleTurn("strike")),
   button("VOID STEP","Esquive et contre, 19 énergie, 3 vitalité de contrecoup.",()=>battleTurn("void"),S.energy<19),
   button("GARDE","Réduit la prochaine attaque ; récupère de l'énergie.",()=>battleTurn("guard")),
   button("CONTRE D'APPUI","Dévier et frapper. Coût 9 : contrecoup physique.",()=>battleTurn("counter"),S.energy<9),
   button("REMPART DIVIN","Protéger les civils. Coût 23 : choc absorbé par CHAYAH.",()=>battleTurn("ward"),S.energy<23),
   button("SCEAU DU RÉEL","Sceau de ralentissement : 26 énergie et 5 vitalité.",()=>battleTurn("seal"),S.energy<26),
   button("SOMMATION","Possible pour un ennemi humain en position faible.",()=>battleTurn("parley")),
   ...(n.episode>=14&&S.resources.aether!==undefined?[
    button("AETHER — CONSTRUCTION D'ÉNERGIE","Structure énergétique : dégâts et entrave. -24 PM d’AETHER.",()=>battleTurn("energyConstruct"),(S.resources.aether??0)<24),
    button("AETHER — ANALYSE DES LOIS","Identifie la faiblesse ennemie. -15 PM d’AETHER.",()=>battleTurn("lawAnalysis"),(S.resources.aether??0)<15)
   ]:[]),
   ...(n.episode>=14&&n.episode<=19&&S.maileizStatus!=="morte"?[
    button("MAILEIZ — PYRO-GENESIS","Flammes et suppression. Consomme 28 Force de MAILEIZ.",()=>battleTurn("pyroGenesis"),(S.resources.maileiz??0)<28)
   ]:[]),
   button("REPLI TACTIQUE","Met les civils et les soldats en danger, puis poursuit la continuité.",()=>battleTurn("retreat")),
   ...(S.grief>=3?[button("RAGE CONTENUE","Frappe violente mais limitée ; blessures et énergie consommée.",()=>battleTurn("fury"),S.fury<32||S.energy<29)]:[])
  );
  // Les quatre premières commandes du corps à corps sont utilisables au clavier.
  const quickKeys=(b.phase||1)===2?["1","2","3","4","5","6"]:[];
  [...skills.children].forEach((actionButton,i)=>{
    if(i<quickKeys.length){
      actionButton.dataset.hotkey=quickKeys[i];
      actionButton.setAttribute("aria-keyshortcuts",quickKeys[i]);
    }
  });
 }
 const objectives=$("chapter-objectives");objectives.replaceChildren();
 const objectivesText=[
 "Situation : "+(S.index+1)+" / "+C.scenes.length,
 "Civils évacués : "+S.civiliansSaved,
 "MAILEIZ : "+(S.maileizStatus==="morte"?"DÉCÉDÉE":S.maileizStatus==="blessee"?"BLESSÉE":"EN VIE"),
 "Blessures civiles recensées : "+S.injuries,
 "Progression des assaillants : "+S.enemyAdvance,
 "Alliés tombés : "+S.fallen.length+" / 15",
 "Lésions de CHAYAH : "+S.injuryLevel+" / 8",
 "Renforts disponibles : "+S.troops,
 "Renforts complets : "+Object.values(S.aidDecisions).filter(x=>x==="accepted").length+" / "+(C.war?.requests?.length||0)+", partiels : "+Object.values(S.aidDecisions).filter(x=>x==="partial").length
 ];objectivesText.forEach(x=>{const li=document.createElement("li");li.textContent=x;objectives.append(li)});
 const clues=$("clue-list");clues.replaceChildren();const points=[
 "Porte : "+(has("barricades")?"fortifiée":has("alertePrecoce")?"alerte avancée":"vulnérable"),
 "NADIR / archives : "+(has("dossier")?"registre recoupé":"enquête en cours"),
 "ORVANN : "+(has("analyse")?"documents vérifiés":"position non établie"),
 "Frère aux pactes : "+(has("ecouteFrere")?"entendu":has("sceauBrise")?"sceau brisé":"mystère ouvert")
 ];points.forEach(x=>{const li=document.createElement("li");li.textContent=x;clues.append(li)});
 const relations=$("relation-list");relations.replaceChildren();
 const stats={"BLESSURES DE CHAYAH":S.injuryLevel,MAILEIZ:S.maileiz,AETHER:S.aether,CONSEIL:S.council,CONFIANCE:S.trust,DÉFENSE:S.defense,DEUIL:S.grief,FUREUR:S.fury,DÉSOBÉISSANCES:S.defianceCount};
 Object.entries(stats).forEach(([k,v])=>{const li=document.createElement("li");li.textContent=k+" : "+(v>0?"+":"")+v;relations.append(li)});
 const statusPanel=$("divinity-status-list");
 if(statusPanel){
  statusPanel.replaceChildren();
  for(const [id,d] of Object.entries(C.divinities||{})){
   const wrap=document.createElement("section");wrap.className="isekai-status";
   const header=document.createElement("div");header.className="isekai-status-header";
   const name=document.createElement("strong");name.textContent=d.name;
   const level=document.createElement("span");level.textContent="LVL "+(d.level??"???")+" · RANG "+(d.rank??"???");
   header.append(name,level);wrap.append(header);
   const details=document.createElement("p");details.textContent="CLASSE : "+d.className+" · TITRE : "+d.title+" · APTITUDE : "+(d.power||"NON RÉVÉLÉE");
   wrap.append(details);
   const resource=document.createElement("p");resource.textContent="PV : "+(id==="chayah"?S.health:"???")+" · PM : "+(id==="chayah"?S.energy:S.resources[id]??"???");
   wrap.append(resource);
   const attrs=document.createElement("p");attrs.textContent=C.statusSystem.stats.map(key=>key+" "+(d.knownStats[key]??"???")).join("  •  ");
   attrs.className="isekai-attributes";wrap.append(attrs);
   const skills=document.createElement("p");skills.textContent="COMPÉTENCES : "+(d.skills.length?d.skills.map(x=>x.name).join(" / "):"Non validées — aucune capacité inventée");
   wrap.append(skills);statusPanel.append(wrap);
  }
 }
 const list=$("character-list");if(list){
  list.replaceChildren();
  const discovered=["chayah","maileiz","aether","seraphyra","general","eleaonor","miren","selma","tomas","nadir","brother"].filter(id=>{
    if(["chayah","maileiz","aether"].includes(id))return true;
    if(id==="seraphyra")return S.index>=1;
    if(id==="general")return S.index>=4;
    if(id==="eleaonor")return S.index>=9;
    if(["miren","selma","tomas"].includes(id))return S.index>=2;
    if(id==="nadir")return S.index>=8;
    if(id==="brother")return S.index>=15;
    return false;
  });
  for(const id of discovered){
   const actor=C.roster[id];if(!actor)continue;
   const item=document.createElement("div");item.className="resource-character";
   const top=document.createElement("div");top.className="resource-character-head";
   const name=document.createElement("strong");name.textContent=actor.name;
   const category=document.createElement("span");category.textContent=actor.nature==="immortal"?"IMMORTEL":actor.nature==="human"?"MORTEL":"NON CONFIRMÉ";top.append(name,category);item.append(top);
   const detail=document.createElement("p");
   const value=actor.resource==="energy"?(id==="chayah"?S.energy:S.resources[id]):S.resources[id];
   detail.textContent=actor.resource?actor.resourceLabel+" : "+value+" / 100":actor.resourceLabel;
   item.append(detail);
   if(actor.resource){const track=document.createElement("div");track.className="progress-track "+(actor.resource==="energy"?"energy":"force");const bar=document.createElement("i");bar.style.width=value+"%";track.append(bar);item.append(track)}
   if(id==="maileiz"&&S.maileizStatus!=="saine"){const health=document.createElement("small");health.textContent="État : "+(S.maileizStatus==="morte"?"décédée":"blessée");item.append(health)}
   list.append(item);
  }
 }
 const alliesPanel=$("allies-list");
 if(alliesPanel){
  alliesPanel.replaceChildren();
  const members=Object.values(C.allies||{}).filter(a=>a.entry<=n.episode);
  for(const a of members){
   const row=document.createElement("div");row.className="ally-record"+(S.fallen.includes(a.id)?" fallen":"");
   const title=document.createElement("strong");title.textContent=a.name;
   const meta=document.createElement("span");meta.textContent=a.role+" • "+(S.fallen.includes(a.id)?"TOMBÉ AU COMBAT":"EN VIE");
   const story=document.createElement("p");story.textContent=a.personality;
   row.append(title,meta,story);
   alliesPanel.append(row);
  }
  const count=$("allies-counter");if(count)count.textContent=members.length+" / 20 connus • "+S.fallen.length+" disparus";
 }
 const cityList=$("city-diplomacy-list");
 if(cityList&&C.war){
  cityList.replaceChildren();
  for(const [id,city] of Object.entries(C.war.cities)){
   const state=S.cityStates[id];
   const item=document.createElement("div");item.className="city-record";
   const title=document.createElement("strong");title.textContent=city.name+" · "+(state.alignment==="allied"?"ALLIÉE":state.alignment==="neutral"?"NEUTRE":"ENNEMIE");
   const detail=document.createElement("p");detail.textContent="Défense "+state.security+"/100 · Menace "+state.threat+"/100 · Confiance "+state.trust;
   item.append(title,detail);cityList.append(item);
  }
 }
 const npcList=$("npc-status-list");if(npcList){npcList.replaceChildren();Object.entries(S.npc).forEach(([name,activity])=>{const li=document.createElement("li");li.textContent=name.toUpperCase()+" : "+activity;npcList.append(li)})}
 renderRPGJournal();
 const ending=$("adventure-ending");ending.hidden=!S.finished;
 if(S.finished){$("ending-title").textContent=S.ending==="defeat"?"LA VILLE SANS SON PROTECTEUR":S.ending.title;$("ending-text").textContent=S.ending==="defeat"?"CHAYAH a été neutralisé. Dans cette continuité impitoyable, les survivants poursuivent sans lui.":S.ending.text;}
 save();
}
$("history-mode").addEventListener("click",()=>newGame("story"));
$("ruthless-mode").addEventListener("click",()=>newGame("ruthless"));
$("reset-adventure").addEventListener("click",()=>{if(confirm("Recommencer la campagne et ses conséquences ?")){S=fresh(null);render()}});
const drawer=$("info-drawer"),menuToggle=$("info-menu-toggle"),menuClose=$("info-menu-close");
function openInfo(open){
 drawer.hidden=!open;
 menuToggle.setAttribute("aria-expanded",String(open));
 $("info-menu-indicator").textContent=open?"FERMER":"OUVRIR";
}
menuToggle.addEventListener("click",()=>openInfo(drawer.hidden));
menuClose.addEventListener("click",()=>openInfo(false));
const tabs=[...document.querySelectorAll("[data-info-tab]")];
function switchInfo(id){
 tabs.forEach(t=>{const selected=t.dataset.infoTab===id;t.setAttribute("aria-selected",String(selected));t.tabIndex=selected?0:-1});
 document.querySelectorAll(".info-tab-panel").forEach(p=>p.hidden=p.id!=="info-"+id);
}
tabs.forEach(t=>t.addEventListener("click",()=>switchInfo(t.dataset.infoTab)));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!drawer.hidden)openInfo(false)});
document.addEventListener("keydown",e=>{
 if(!S?.battle||S.finished||S.mode===null||!S.introDone||!["1","2","3","4","5","6"].includes(e.key))return;
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
 if(e.target?.closest?.("input, textarea, select, [contenteditable=true], [role=dialog]"))return;
 const btn=$("combat-actions")?.querySelector('[data-hotkey="'+e.key+'"]');
 if(btn&&!btn.disabled){e.preventDefault();btn.click();}
});

$("reader-smaller").addEventListener("click",()=>changeReaderSetting("smaller"));
$("reader-larger").addEventListener("click",()=>changeReaderSetting("larger"));
$("reader-image").addEventListener("click",()=>changeReaderSetting("image"));
$("quest-tracker-open").addEventListener("click",()=>{openInfo(true);switchInfo("quests")});
document.querySelectorAll("[data-journal-filter]").forEach(b=>b.addEventListener("click",()=>{journalFilter=b.dataset.journalFilter;renderRPGJournal()}));
document.querySelectorAll("[data-stance]").forEach(control=>control.addEventListener("click",()=>setCombatStance(control.dataset.stance)));
$("dialogue-next").addEventListener("click",()=>advanceDialogue(false));
$("dialogue-skip").addEventListener("click",()=>advanceDialogue(true));
switchInfo("city");
$("continent-toggle").addEventListener("click",()=>{
 const panel=$("continent-content"),toggle=$("continent-toggle");panel.hidden=!panel.hidden;
 toggle.setAttribute("aria-expanded",String(!panel.hidden));toggle.textContent=panel.hidden?"OUVRIR LA CARTE":"FERMER LA CARTE";
 if(!panel.hidden)renderWorld();
});
$("menu").addEventListener("click",()=>{const links=$("links");const open=links.classList.toggle("open");$("menu").setAttribute("aria-expanded",String(open))});
render();
})();