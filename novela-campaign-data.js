/* DIVINE SHADOW — campagne narrative pilote. Continuité exploratoire. */
window.DS_CAMPAIGN={
 // Ressources distinctes selon la nature du personnage, jamais partagées.
 // Les valeurs sont des paramètres de simulation, pas une échelle canonique.
 roster:{
 chayah:{name:"CHAYAH VEHUHIA",nature:"immortal",resource:"energy",resourceLabel:"Puissance divine",initial:100},
 aether:{name:"AETHER",nature:"immortal",resource:"energy",resourceLabel:"Puissance divine",initial:100},
 seraphyra:{name:"SERAPHYRA",nature:"immortal",resource:"energy",resourceLabel:"Puissance divine",initial:100},
 maileiz:{name:"MAILEIZ",nature:"human",resource:"force",resourceLabel:"Force",initial:100},
 general:{name:"LE GÉNÉRAL",nature:"unspecified",resource:null,resourceLabel:"Nature à confirmer",initial:null},
 eleaonor:{name:"ÉLÉAONOR",nature:"unspecified",resource:null,resourceLabel:"Nature à confirmer",initial:null},
 miren:{name:"MIREN",nature:"human",resource:"force",resourceLabel:"Force",initial:100},
 selma:{name:"SELMA",nature:"human",resource:"force",resourceLabel:"Force",initial:100},
 tomas:{name:"TOMAS",nature:"human",resource:"force",resourceLabel:"Force",initial:100},
 nadir:{name:"NADIR",nature:"human",resource:"force",resourceLabel:"Force",initial:100},
 brother:{name:"LE FRÈRE AUX PACTES",nature:"unspecified",resource:null,resourceLabel:"Nature à confirmer",initial:null}
 },
  chapters:[{title:"I — LA NUIT DES PORTES",goal:"Sortir du palais, protéger le marché, résister au siège et enquêter sur le but de l'attaque."},{title:"II — LA ROUTE DES CENDRES",goal:"Suivre les indices, éviter une seconde offensive, puis décider ce que la ville apprendra."}],
 characters:{
  general:{name:"LE GÉNÉRAL",role:"Commandant de la garde",confirmed:false},
  eleaonor:{name:"ÉLÉAONOR",role:"Figure du Conseil — fonction exacte à valider",confirmed:false},
  brother:{name:"LE FRÈRE AUX PACTES",role:"Frère de CHAYAH, identité à confirmer",confirmed:false},
  miren:{name:"MIREN",role:"Aubergiste, civile proposée",confirmed:false},
  selma:{name:"SELMA",role:"Médecin de la ville, civile proposée",confirmed:false},
  tomas:{name:"TOMAS",role:"Messager, civil proposé",confirmed:false},
  nadir:{name:"NADIR",role:"Archiviste municipal, civil proposé",confirmed:false}
 },
 enemies:{raider:{name:"ÉCLAIREUR DES CENDRES",nature:"human",resource:"force",hp:58,force:100,damage:12,armor:2},captain:{name:"CAPITAINE DES CENDRES",nature:"human",resource:"force",hp:95,force:100,damage:16,armor:4},shade:{name:"OMBRE DU SERMENT",nature:"entity",resource:null,hp:80,damage:14,armor:1}},
 scenes:[
 {id:"s01",chapter:0,place:"Réception du Palais",who:"NARRATION",text:"La musique s'interrompt lorsque TOMAS, un jeune messager, traverse les portes de la réception, la manche déchirée. Les charrettes qui descendaient vers le marché ont été arrêtées. Dans la galerie, SERAPHYRA a déjà remarqué l'absence d'un sceau au registre des invités. MAILEIZ approche de CHAYAH : « Si des gens sont dehors, allons voir. »",choices:[
  {label:"Partir au marché avec MAILEIZ.",hint:"CHAYAH accepte son aide sans lui imposer de protection.",delta:{maileiz:2},flags:["avecMaileiz"],next:"s02"},
  {label:"Prévenir la garnison avant de partir.",hint:"Défense plus rapide, mais MAILEIZ se sent écartée.",delta:{defense:2,maileiz:-1},flags:["alertePrecoce"],next:"s02"}]},
 {id:"s02",chapter:0,place:"Place du Marché",who:"TOMAS",text:"Les commerçants ferment leurs étals. MIREN ouvre son auberge pour accueillir ceux qui n'ont nulle part où courir. TOMAS pointe une fumée au nord : « La rue des Tisserands est pleine de familles. La porte ouest est encore ouverte ! » Un marchand supplie CHAYAH de retrouver son fils.",choices:[
  {label:"Organiser l'évacuation avec MIREN et TOMAS.",hint:"Les familles seront plus nombreuses à atteindre un abri.",delta:{city:3,clock:2},flags:["evacuation"],next:"s03"},
  {label:"Courir reconnaître les silhouettes aux remparts.",hint:"Repérage utile, mais les civils manquent d'escorte.",delta:{intel:2,city:-2},flags:["recon"],next:"s03"}]},
 {id:"s03",chapter:0,place:"Rue des Tisserands",who:"SELMA",text:"Une pluie de carreaux frappe les pavés. SELMA, médecin de quartier, refuse de quitter une vieille femme qui ne peut plus marcher. MAILEIZ se précipite pour repousser les flammes. La ville n'est plus un décor : elle souffre et chacun agit pour survivre.",choices:[
  {label:"Maintenir un passage protégé jusqu'au dispensaire.",hint:"Protège les blessés ; CHAYAH dépense de l'énergie.",delta:{city:3,energy:-16},flags:["couloir"],next:"s03_critical"},
  {label:"Barrer la rue d'un mur de réalité et poursuivre les assaillants.",hint:"Retarde l'ennemi, mais laisse les secours sous pression.",delta:{defense:2,energy:-25,city:-1},flags:["mur"],next:"s03_critical"}]},
 {id:"s03_critical",chapter:0,place:"Rue des Tisserands — l'impact",who:"MAILEIZ / CHAYAH",critical:true,
 text:"MAILEIZ aperçoit une fillette coincée derrière une charrette renversée. Sans demander l'autorisation de CHAYAH, elle s'élance la tête la première, traverse les flammes et pousse l'enfant hors du passage. À l'autre bout de la rue, un engin ennemi se déploie. Une lance de rupture divine part droit vers elle. L'impact tuerait probablement une mortelle. CHAYAH est à plusieurs mètres : il n'a que le temps d'une décision.",
 choices:[
 {label:"Bondir devant MAILEIZ et encaisser l'impact à sa place.",hint:"Protection directe, CHAYAH reçoit une frappe redoutable. Blessure grave et perte d'énergie garanties.",critical:"interpose",next:"s04"},
 {label:"Projeter un bouclier de réalité jusqu'à elle, puis absorber le choc à distance.",hint:"CHAYAH prend le contrecoup du bouclier. Coût divin élevé ; l'énergie disponible compte.",critical:"shield",next:"s04"},
 {label:"Ne pas intervenir et la laisser tenter de survivre.",hint:"MAILEIZ garde son initiative ; blessure grave possible. En mode Impitoyable, sa mort est possible et permanente.",critical:"leave",next:"s04"}
 ]},
 {id:"s04",chapter:0,place:"Rempart occidental",who:"LE GÉNÉRAL",text:"Le Général pointe deux cartes tachées de cendre. « La garnison peut tenir le centre, mais pas le passage du marché et les maisons basses ensemble. Vos pouvoirs ne remplaceront pas des médecins, des sentinelles et des itinéraires. Décidez où envoyer les réserves. » Ses officiers n'attendent pas une longue conversation : la porte tremble déjà.",choices:[
  {label:"Former deux lignes de défense et protéger les voies d'évacuation.",hint:"Plus de défense, couverture des civils.",delta:{defense:3,city:1,clock:1},flags:["barricades"],next:"s05"},
  {label:"Garder l'unité de réserve pour surprendre l'assaillant.",hint:"Plus de puissance offensive, un quartier reste fragile.",delta:{intel:2,defense:-1},flags:["reserve"],next:"s05"}]},
 {id:"s05",chapter:0,place:"BATAILLE — Porte Ouest",who:"NARRATION",text:"Des combattants aux couleurs des Cendres avancent à couvert. Les gardes ripostent, un porteur tombe et les assaillants tentent de s'emparer d'une caisse d'archives. Ce n'est pas une simple bataille pour gagner des points de vie : derrière CHAYAH, les citoyens continuent de fuir.",battle:{enemy:"raider",turnLimit:7,next:"s06"}},
 {id:"s06",chapter:0,place:"Après l'assaut",who:"LE GÉNÉRAL",text:"Le Général rassemble ses blessés. « Leur chef n'a pas cherché le palais. Il cherchait un coffre. » Un brassard abandonné montre un sceau qui ressemble à celui des archives. Le quartier est sauf pour l'instant, mais le bilan dépend des décisions prises avant la bataille.",choices:[
  {label:"Faire consigner les traces et préserver la chaîne de preuves.",hint:"L'enquête pourra s'appuyer sur des éléments vérifiables.",delta:{intel:2,trust:1},flags:["brassard"],next:"s07"},
  {label:"Rester pour aider SELMA et chercher les disparus.",hint:"La ville se souviendra de cette priorité.",delta:{city:2,maileiz:1},flags:["dispensaire"],next:"s07"}]},
 {id:"s07",chapter:0,place:"Dispensaire",who:"MAILEIZ",text:"MAILEIZ soigne sa main brûlée. « Tu pourrais effacer cette cicatrice, peut-être. Mais je veux savoir ce que nous avons fait de cette nuit. » SELMA demande des bandages plutôt qu'un miracle qui rendrait les témoins dépendants du bon vouloir d'un dieu.",choices:[
  {label:"Respecter la décision de MAILEIZ et soutenir l'équipe de SELMA.",hint:"Sincérité, autonomie et soutien aux blessés.",delta:{maileiz:3,city:1,energy:-8},flags:["respect"],next:"s08"},
  {label:"Tenter de convaincre MAILEIZ de renoncer aux sorties dangereuses.",hint:"Son libre arbitre peut conduire au désaccord.",delta:{maileiz:-2,trust:-1},flags:["surprotection"],next:"s08"}]},
 {id:"s08",chapter:0,place:"Archives d'AETHER",who:"AETHER",text:"AETHER a laissé les registres ouverts sur une table. « J'ai comparé les caisses du convoi. L'une d'elles transportait la transcription d'un pacte ancien. L'attaque visait cette page, pas les bijoux des invités. » NADIR, archiviste civil, a vu une signature effacée. Aucun des deux ne sait encore qui l'a falsifiée.",choices:[
  {label:"Comparer les témoignages de NADIR et TOMAS.",hint:"Méthode rigoureuse ; AETHER partage ses découvertes.",delta:{intel:3,aether:2,trust:2},flags:["dossier"],next:"s09"},
  {label:"Accuser VAELKOR à partir de l'emblème des attaquants.",hint:"Piste plausible, accusation encore fragile.",delta:{trust:-2,aether:-1,council:2},flags:["accusation"],next:"s09"}]},
 {id:"s09",chapter:0,place:"Conseil de crise",who:"ÉLÉAONOR",text:"ÉLÉAONOR écoute le Général, SELMA et les commerçants. « Je n'ai pas besoin d'un récit glorieux. Je dois pouvoir rouvrir le marché demain. » SERAPHYRA ne commente pas les liens entre CHAYAH et MAILEIZ : ses sentiments ne sont pas des preuves. Le Conseil exige une décision sur la suite.",choices:[
  {label:"Demander une enquête indépendante et préparer une sortie ciblée.",hint:"Le Conseil soutient une contre-opération documentée.",delta:{council:3,trust:1},flags:["mandat"],next:"s10"},
  {label:"Partir immédiatement traquer les Cendres.",hint:"Rapide, mais sans plan d'aide aux familles.",delta:{council:-2,city:-1,intel:1},flags:["departPrecipite"],next:"s10"}]},
 {id:"s10",chapter:0,place:"Portes à l'aube",who:"NARRATION",text:"Le jour se lève sur les toits brûlés. MIREN distribue du pain, TOMAS repart sur la route, SELMA rouvre son dispensaire. Le Général réorganise les sentinelles. AETHER monte à cheval près de CHAYAH. L'enquête conduit vers un ancien dépôt des Cendres ; la ville ne peut pas les accompagner.",choices:[
  {label:"Quitter la ville avec AETHER et suivre la piste.",hint:"Ouvre l'acte II ; les décisions du siège restent enregistrées.",delta:{aether:1,clock:2},flags:["sortie"],next:"s11"}]},
 {id:"s11",chapter:1,place:"Route des Cendres",who:"AETHER",text:"À mi-chemin, un chariot renversé bloque la route. Une famille demande de l'aide. AETHER repère des empreintes fraîches, mais aussi une colonne armée qui tente de contourner la cité par les collines. « Nous ne pouvons pas protéger tout le monde en un instant. Nous pouvons choisir avec lucidité. »",choices:[
  {label:"Secourir les voyageurs et escorter le chariot.",hint:"Ils pourront témoigner, mais la colonne gagne du temps.",delta:{city:2,intel:1,clock:2},flags:["voyageurs"],next:"s12"},
  {label:"Pister la colonne avant qu'elle ne se disperse.",hint:"Informations stratégiques supplémentaires, survivants moins protégés.",delta:{intel:3,city:-1},flags:["filature"],next:"s12"}]},
 {id:"s12",chapter:1,place:"Laboratoire abandonné",who:"ORVANN",text:"Dans une ancienne maison de soins, ORVANN achève de recoudre un soldat blessé. Ses flacons ressemblent à ceux transportés par le convoi attaqué. « Vous pouvez me condamner sans m'entendre. Ou vérifier ce que j'ai réellement fait. » Son intérêt pour la conscience humaine est inquiétant, sans suffire à prouver un crime.",choices:[
  {label:"Examiner les registres médicaux avec AETHER.",hint:"Une preuve supplémentaire, sans accusation automatique.",delta:{intel:2,trust:2},flags:["analyse"],next:"s13"},
  {label:"Réquisitionner les instruments sans son accord.",hint:"Du matériel récupéré, mais une violation qui aura des conséquences.",delta:{intel:1,trust:-2},flags:["requisition"],next:"s13"},
  {label:"Exiger qu'ORVANN soigne les voyageurs avant de parler.",hint:"Soutien humain et récupération.",delta:{city:2,health:15,clock:1},flags:["soinsVoyageurs"],next:"s13"}]},
 {id:"s13",chapter:1,place:"Hauteurs des ruines",who:"NARRATION",text:"Les ruines dominent une ancienne route commerciale. Sous les bannières des Cendres, un capitaine rassemble les caisses du convoi. Des archers gardent les hauteurs ; des mulets portent des vivres. Une bataille directe serait possible, mais le terrain permet aussi une approche plus subtile.",choices:[
  {label:"Saboter le ravitaillement sans attaquer les prisonniers.",hint:"Affaiblit le capitaine au combat.",delta:{defense:2,clock:1},flags:["sabotage"],next:"s14"},
  {label:"Observer les sentinelles et préparer un encerclement.",hint:"Meilleure lecture des positions, mais exposition plus longue.",delta:{intel:2,clock:1},flags:["encerclement"],next:"s14"}]},
 {id:"s14",chapter:1,place:"BATAILLE — Col des Ruines",who:"CAPITAINE DES CENDRES",text:"« Écartez-vous du passage. Nous avons des ordres, et les miens ne mourront pas pour une querelle de dieux. » Les archers prennent position derrière les pierres. AETHER prévient CHAYAH qu'un chef encerclé peut encore négocier, ou ordonner une fuite.",battle:{enemy:"captain",turnLimit:9,next:"s15"}},
 {id:"s15",chapter:1,place:"Sanctuaire fracturé",who:"LE FRÈRE AUX PACTES",text:"Au fond du sanctuaire se tient l'un des frères de CHAYAH, dont l'identité demeure à confirmer. Il a tracé des signes autour d'une pierre vivante. Une présence étrangère répond à ses mots. « J'ai écouté des voix que le Conseil refuse d'entendre. Ce n'est pas encore une raison de leur obéir. »",choices:[
  {label:"Écouter son explication sans accepter de pacte.",hint:"Comprendre avant de juger ; la brèche reste instable.",delta:{intel:2,trust:1},flags:["ecouteFrere"],next:"s16"},
  {label:"Refuser tout accord et sécuriser les accès.",hint:"Ralentit la manifestation et protège les personnes dehors.",delta:{defense:2,energy:-10},flags:["sceauSecurise"],next:"s16"},
  {label:"Briser immédiatement le sceau rituel.",hint:"Une décision irréversible aux effets mal connus.",delta:{energy:-23,defense:-2},flags:["sceauBrise"],next:"s16"}]},
 {id:"s16",chapter:1,place:"BATAILLE — Brèche du Sanctuaire",who:"NARRATION",text:"Une ombre surgit de la pierre, se déployant comme une blessure dans l'air. Elle attaque quiconque s'approche. Son existence ne révèle ni son maître ni les intentions du frère. CHAYAH doit la contenir pendant qu'AETHER maintient le passage extérieur.",battle:{enemy:"shade",turnLimit:8,next:"s17"}},
 {id:"s17",chapter:1,place:"Retour devant le Conseil",who:"ÉLÉAONOR",text:"Les familles retrouvent leur ville. SELMA lit les noms des blessés, TOMAS remet ses notes, MIREN raconte comment l'auberge a servi d'abri. Le Général réclame des fortifications et ÉLÉAONOR demande ce que CHAYAH compte rendre public. AETHER refuse d'appeler certitude ce qui n'est encore qu'une piste.",choices:[
  {label:"Publier les faits établis et poursuivre l'enquête.",hint:"Renforce la confiance des civils et des institutions.",delta:{council:2,trust:2},flags:["transparence"],next:"s18"},
  {label:"Garder les preuves sous scellés pour protéger une piste.",hint:"Protège une enquête, mais la cité réclame des réponses.",delta:{intel:1,council:-2},flags:["secret"],next:"s18"},
  {label:"Prioriser la reconstruction et la sécurité des quartiers.",hint:"Répond aux besoins des habitants avant le prestige.",delta:{city:3,council:1},flags:["reconstruction"],next:"s18"}]},
 {id:"s18",chapter:1,place:"Épilogue — Les Non-Dits",who:"NARRATION",text:"Les ruelles rouvrent, mais les maisons détruites ne sont pas oubliées. MAILEIZ ne renonce pas à sa liberté, AETHER reste un ami capable de contradiction, SERAPHYRA n'a pas livré tous ses secrets, et les coupables véritables ne sont pas tous identifiés. Une ville vivante se souvient des choix de CHAYAH.",ending:true}
 ]};
