const fs=require("fs");
const c=fs.readFileSync(process.argv[2]||__dirname+"/index.html","utf8");
const a=c.indexOf("async function B1"), b=c.indexOf("async function E1()");
const helpers=c.slice(a,b);
// environnement simulé
const store={}; global.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)}};
global.setTimeout=(f)=>f();                       // pas d'attente reelle
let serveur;                                       // etat simule de la feuille Google
let mode="ok";                                     // ok | erreur | texte | coupure | recu_sans_reponse
global.je=async(action,data)=>{
  if(mode==="coupure")return{error:"Failed to fetch"};
  if(action==="getEntries")return{entries:serveur.entries};
  if(action==="getConfig")return{config:serveur.config};
  if(action==="saveEntry"){
    if(mode==="erreur")return{error:"quota"};
    if(mode==="texte"){upsert(data);return{error:"Unexpected token O in JSON"}}   // serveur a enregistre mais reponse illisible
    if(mode==="recu_sans_reponse"){upsert(data);return{error:"timeout"}}
    upsert(data);return{success:true}}
  if(action==="deleteEntry"){ if(mode==="erreur")return{error:"x"}; serveur.entries=serveur.entries.filter(x=>String(x.id)!==String(data)); return{success:true}}
  if(action==="saveConfig"){ if(mode==="erreur")return{error:"x"}; serveur.config=data; return{success:true}}
};
const upsert=e=>{serveur.entries=serveur.entries.filter(x=>String(x.id)!==String(e.id)).concat([e])};
eval(helpers+";global.H={nsSaveEntry,nsFlush,nsDelete,nsSaveConfig,nsPendGet,nsBanner}");
const inv=(id,p="DUPONT")=>({id:String(id),patient:p,totalConsult:130,totalActes:0});
let ko=0; const t=(nom,cond)=>{console.log((cond?"OK   ":"ECHEC")+" "+nom); if(!cond)ko++};
(async()=>{
 serveur={entries:[],config:{medecins:[{id:"m1"}],autresActes:[]}};
 mode="ok";       t("serveur OK -> confirmé, rien en attente", await H.nsSaveEntry(inv(1))===true && H.nsPendGet().length===0 && serveur.entries.length===1);
 mode="texte";    t("serveur a enregistré mais réponse illisible -> confirmé par relecture (pas de fausse alerte)", await H.nsSaveEntry(inv(2))===true && H.nsPendGet().length===0);
 mode="recu_sans_reponse"; t("délai dépassé mais facture bien reçue -> confirmé, sans doublon", await H.nsSaveEntry(inv(3))===true && serveur.entries.filter(x=>x.id==="3").length===1);
 mode="erreur";   t("serveur en erreur -> NON confirmé, facture gardée en attente", await H.nsSaveEntry(inv(4))===false && H.nsPendGet().length===1 && !serveur.entries.some(x=>x.id==="4"));
 mode="coupure";  t("réseau coupé -> NON confirmé, toujours 1 en attente (pas de doublon)", await H.nsSaveEntry(inv(4))===false && H.nsPendGet().length===1);
 mode="coupure";  t("renvoi pendant la coupure -> reste en attente (1 échec)", await H.nsFlush()===1 && H.nsPendGet().length===1);
 mode="ok";       t("réseau revenu -> renvoi OK, file vidée, facture sur le serveur", await H.nsFlush()===0 && H.nsPendGet().length===0 && serveur.entries.some(x=>x.id==="4"));
 mode="ok";       t("modification d'une facture existante -> mise à jour, pas de doublon", await H.nsSaveEntry(Object.assign(inv(4),{totalConsult:260}))===true && serveur.entries.filter(x=>x.id==="4").length===1 && serveur.entries.find(x=>x.id==="4").totalConsult===260);
 mode="ok";       t("suppression OK", await H.nsDelete("4")===true && !serveur.entries.some(x=>x.id==="4"));
 mode="erreur";   t("suppression en échec -> signalée", await H.nsDelete("1")===false && serveur.entries.some(x=>x.id==="1"));
 mode="ok";       t("config OK", await H.nsSaveConfig({medecins:[{id:"m1"},{id:"m9"}],autresActes:[]})===true && serveur.config.medecins.length===2);
 mode="erreur";   t("config en échec -> signalée (médecin ajouté mais non enregistré)", await H.nsSaveConfig({medecins:[{id:"m1"},{id:"m9"},{id:"m10"}],autresActes:[]})===false);
 t("texte du bandeau (1 facture)", H.nsBanner(1).includes("1 facture NON enregistrée sur le serveur Google. Elle reste"));
 t("texte du bandeau (2 factures)", H.nsBanner(2).includes("2 factures NON enregistrées") && H.nsBanner(2).includes("Elles restent"));
 console.log(ko?("\n"+ko+" ECHEC(S)"):"\nTOUS LES TESTS PASSENT"); process.exit(ko?1:0);
})();
