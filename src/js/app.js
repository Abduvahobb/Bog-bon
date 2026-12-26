// Bog'bon: tomorqa holati, ob-havo, sug'orish hisobi, UI, ovoz va matn animatsiyasi.
// 3D maket alohida modulda (scene.js) va shu yerdagi window.APP orqali ulanadi.
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const MON=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];
const MS=['Yan','Fev','Mar','Apr','May','Iyn','Iyl','Avg','Sen','Okt','Noy','Dek'];
const WD=['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'];
const CROPS={
 pomidor:{n:'Pomidor',c:'#d9412b',kc:1.15,thr:42,tmin:10,frost:1,sp:.55,win:[[1.5,2.6,'Koʻchatga urugʻ'],[3.35,4.32,'Ochiq yerga']],tip:'Ildiz ostidan sugʻoring, bargni hoʻllamang: fitoftora xavfi kamayadi.'},
 kartoshka:{n:'Kartoshka',c:'#a77b3f',kc:1.15,thr:21,tmin:7,frost:-1,sp:.38,win:[[1.32,2.48,'Erta'],[6.3,7.2,'Takroriy']],tip:'Gullash davrida tuproq qurimasin: tuganak shu paytda bogʻlanadi.'},
 bodring:{n:'Bodring',c:'#3d9a4a',kc:1,thr:53,tmin:12,frost:2,sp:.38,win:[[3.65,5,'Ekish'],[6.5,7.3,'Takroriy']],tip:'Kechqurun iliq suv bilan sugʻoring; sovuq suv ildizga yomon.'},
 qalampir:{n:'Qalampir',c:'#a82a1f',kc:1.05,thr:23,tmin:12,frost:1,sp:.45,win:[[1.6,2.6,'Koʻchatga urugʻ'],[3.8,4.8,'Ochiq yerga']],tip:'Jaziramada qatorni mulchalang, ildiz qizib ketmasin.'},
 piyoz:{n:'Piyoz',c:'#c9a227',kc:1.05,thr:14,tmin:3,frost:-8,sp:.3,win:[[2.3,3.48,'Bahorgi'],[7.48,8.48,'Kuzgi']],tip:'Yigʻishdan 2–3 hafta oldin sugʻorishni toʻxtating: piyoz yaxshi saqlanadi.'},
 sarimsoq:{n:'Sarimsoq',c:'#b9ad8f',kc:1,thr:14,tmin:0,frost:-15,sp:.26,win:[[1.8,2.6,'Bahorgi'],[8,8.97,'Kuzgi']],tip:'Qishda qatorni 5 sm somon bilan mulchalang.'},
 sabzi:{n:'Sabzi',c:'#f07c1b',kc:1.05,thr:26,tmin:4,frost:-6,sp:.3,win:[[2.3,3.32,'Bahorgi'],[6.3,7.48,'Yozgi']],tip:'Namlik bir tekis boʻlsin: qurib-hoʻllanish sabzini yoradi.'},
 karam:{n:'Karam',c:'#7fb85a',kc:1.05,thr:34,tmin:5,frost:-6,sp:.55,win:[[2.63,3.3,'Erta koʻchat'],[6.2,7.2,'Kechki']],tip:'Bosh oʻrash davrida suvni koʻpaytiring.'},
 lavlagi:{n:'Lavlagi',c:'#8e2a4a',kc:1.05,thr:45,tmin:5,frost:-3,sp:.32,win:[[2.3,3.32,'Bahorgi'],[6.3,7,'Yozgi']],tip:'Bir tekis sugʻoring: ildizmeva yorilmaydi.'},
 makka:{n:'Makkajoʻxori',c:'#d9a52e',kc:1.15,thr:60,tmin:10,frost:0,sp:.5,win:[[3.6,4.6,'Ekish'],[5.8,6.6,'Takroriy']],tip:'Roʻvak chiqarish va gullash davrida suv eng zarur.'},
 tarvuz:{n:'Tarvuz',c:'#2e7d4f',kc:1,thr:48,tmin:15,frost:1,sp:1,win:[[3.8,4.8,'Ekish']],tip:'Pishishdan 1–2 hafta oldin sugʻorishni kamaytiring: shirinroq boʻladi.'},
 qovoq:{n:'Qovoq',c:'#e6862a',kc:1,thr:53,tmin:12,frost:1,sp:1,win:[[3.8,5,'Ekish']],tip:'Barg ostidan, ildizga sugʻoring; bargni hoʻllamang.'}
};
const KEYS=Object.keys(CROPS);
/* barcha viloyat, shahar va tumanlar: [viloyat, [[id, nom, kenglik, uzunlik, harorat farqi], ...]] */
const REGIONS=[["Toshkent shahri",[["tas","Toshkent (markaz)",41.31,69.28,0],["r0_bektemirtumani","Bektemir tumani",41.21,69.33,0],["r0_chilonzortuman","Chilonzor tumani",41.27,69.2,0],["r0_mirobodtumani","Mirobod tumani",41.29,69.28,0],["r0_mirzoulugbektu","Mirzo Ulugʻbek tumani",41.33,69.33,0],["r0_olmazortumani","Olmazor tumani",41.35,69.22,0],["r0_sergelitumani","Sergeli tumani",41.22,69.22,0],["r0_shayxontohurtu","Shayxontohur tumani",41.32,69.24,0],["r0_uchtepatumani","Uchtepa tumani",41.29,69.17,0],["r0_yakkasaroytuma","Yakkasaroy tumani",41.28,69.26,0],["r0_yashnobodtuman","Yashnobod tumani",41.29,69.34,0],["r0_yunusobodtuman","Yunusobod tumani",41.36,69.29,0],["r0_yangihayottuma","Yangihayot tumani",41.2,69.15,0]]],["Toshkent viloyati",[["nur","Nurafshon shahri",41.04,69.36,0],["chi","Chirchiq shahri",41.47,69.58,-0.8],["ang","Angren shahri",41.02,70.14,-1.5],["olm","Olmaliq shahri",40.84,69.6,-0.3],["bek","Bekobod shahri",40.22,69.27,0.5],["r1_ohangaronshahr","Ohangaron shahri",40.91,69.64,-0.6],["yyo","Yangiyoʻl shahri",41.11,69.05,0],["r1_bekobodtumani","Bekobod tumani",40.23,69.22,0.4],["gaz","Boʻstonliq tumani (Gʻazalkent)",41.56,69.77,-1.2],["r1_bokatumani","Boʻka tumani",40.81,69.2,0],["r1_chinoztumani","Chinoz tumani",40.94,68.77,0.2],["r1_qibraytumani","Qibray tumani",41.39,69.46,-0.2],["r1_ohangarontuman","Ohangaron tumani",40.91,69.64,-0.6],["r1_oqqorgontumani","Oqqoʻrgʻon tumani",40.88,69.05,0.1],["par","Parkent tumani",41.29,69.68,-1],["r1_piskenttumani","Piskent tumani",40.9,69.35,0],["r1_quyichirchiqtu","Quyi Chirchiq tumani (Doʻstobod)",40.77,69.0,0.2],["r1_ortachirchiqtu","Oʻrta Chirchiq tumani (Toʻytepa)",41.08,69.33,0],["r1_yangiyoltumani","Yangiyoʻl tumani",41.11,69.05,0],["r1_yuqorichirchiq","Yuqori Chirchiq tumani (Yangibozor)",41.23,69.6,-0.4],["r1_zangiotatumani","Zangiota tumani (Eshonguzar)",41.26,69.05,0],["r1_toshkenttumani","Toshkent tumani (Keles)",41.4,69.2,0]]],["Andijon viloyati",[["and","Andijon shahri",40.78,72.34,-0.2],["asa","Asaka shahri",40.64,72.24,-0.2],["xon","Xonobod shahri",40.8,73.0,-1.2],["qrs","Qorasuv shahri",40.72,72.88,-0.6],["r2_andijontumanik","Andijon tumani (Kuyganyor)",40.82,72.3,-0.2],["r2_asakatumani","Asaka tumani",40.64,72.24,-0.2],["r2_baliqchitumani","Baliqchi tumani",40.89,71.86,-0.2],["r2_bostontumanibo","Boʻston tumani (Boʻz)",40.68,71.91,-0.2],["r2_buloqboshituma","Buloqboshi tumani",40.62,72.5,-0.5],["r2_izboskantumani","Izboskan tumani (Poytugʻ)",40.9,72.24,-0.2],["r2_jalaquduqtuman","Jalaquduq tumani",40.72,72.65,-0.4],["r2_xojaobodtumani","Xoʻjaobod tumani",40.67,72.56,-0.5],["r2_qorgontepatuma","Qoʻrgʻontepa tumani",40.73,72.76,-0.6],["r2_marhamattumani","Marhamat tumani",40.5,72.33,-0.5],["r2_oltinkoltumani","Oltinkoʻl tumani",40.8,72.17,-0.2],["r2_paxtaobodtuman","Paxtaobod tumani",40.93,72.49,-0.2],["shx","Shahrixon tumani",40.71,72.06,-0.2],["r2_ulugnortumanio","Ulugʻnor tumani (Oqoltin)",40.78,71.67,-0.2]]],["Namangan viloyati",[["nam","Namangan shahri",41.0,71.67,-0.4],["r3_davlatobodtuma","Davlatobod tumani",40.97,71.62,-0.4],["cho","Chortoq tumani",41.07,71.82,-0.8],["chu","Chust tumani",41.0,71.24,-0.6],["r3_kosonsoytumani","Kosonsoy tumani",41.25,71.55,-1],["r3_mingbuloqtuman","Mingbuloq tumani (Jomashoʻy)",40.89,71.33,-0.2],["r3_namangantumani","Namangan tumani (Toshbuloq)",40.95,71.57,-0.4],["r3_norintumanihaq","Norin tumani (Haqqulobod)",40.9,72.1,-0.3],["pop","Pop tumani",40.87,71.11,0],["r3_toraqorgontuma","Toʻraqoʻrgʻon tumani",41.0,71.51,-0.4],["r3_uychitumani","Uychi tumani",41.08,71.92,-0.4],["uch","Uchqoʻrgʻon tumani",41.11,72.08,-0.6],["r3_yangiqorgontum","Yangiqoʻrgʻon tumani",41.19,71.73,-1]]],["Fargʻona viloyati",[["far","Fargʻona shahri",40.39,71.79,-0.3],["qoq","Qoʻqon shahri",40.53,70.94,0],["mar","Margʻilon shahri",40.47,71.72,-0.3],["quv","Quvasoy shahri",40.3,71.98,-0.8],["r4_oltiariqtumani","Oltiariq tumani",40.39,71.48,-0.2],["r4_bagdodtumani","Bagʻdod tumani",40.46,71.21,-0.2],["bes","Beshariq tumani",40.44,70.61,0],["r4_buvaydatumanii","Buvayda tumani (Ibrat)",40.6,71.05,-0.2],["r4_dangaratumani","Dangʻara tumani",40.58,70.91,-0.2],["r4_fargonatumaniv","Fargʻona tumani (Vodil)",40.18,71.73,-0.6],["r4_furqattumanina","Furqat tumani (Navbahor)",40.52,70.75,-0.2],["r4_qoshtepatumani","Qoʻshtepa tumani (Langar)",40.52,71.6,-0.2],["r4_quvatumani","Quva tumani",40.52,72.07,-0.2],["ris","Rishton tumani",40.36,71.28,0],["r4_soxtumani","Soʻx tumani",39.96,71.13,-2],["r4_toshloqtumani","Toshloq tumani",40.48,71.77,-0.2],["r4_uchkopriktuman","Uchkoʻprik tumani",40.53,71.05,-0.2],["r4_ozbekistontuma","Oʻzbekiston tumani (Yaypan)",40.37,70.82,-0.2],["r4_yozyovontumani","Yozyovon tumani",40.66,71.73,-0.2]]],["Sirdaryo viloyati",[["gul","Guliston shahri",40.49,68.78,0.3],["yan","Yangiyer shahri",40.27,68.82,0.5],["shi","Shirin shahri",40.23,69.12,0.3],["r5_oqoltintumani","Oqoltin tumani",40.6,68.35,0.3],["bay","Boyovut tumani",40.37,69.01,0.3],["r5_gulistontumani","Guliston tumani",40.49,68.78,0.3],["r5_xovostumani","Xovos tumani",40.23,68.83,0.5],["r5_mirzaobodtuman","Mirzaobod tumani (Navroʻz)",40.42,68.55,0.3],["r5_sayxunobodtuma","Sayxunobod tumani",40.65,68.79,0.3],["r5_sardobatumanip","Sardoba tumani (Paxtaobod)",40.35,68.2,0.3],["sir","Sirdaryo tumani",40.84,68.66,0.2]]],["Jizzax viloyati",[["jiz","Jizzax shahri",40.12,67.84,0],["r6_arnasoytumanig","Arnasoy tumani (Goʻliston)",40.55,67.95,0.3],["r6_baxmaltumanius","Baxmal tumani (Usmat)",39.72,67.65,-2],["dus","Doʻstlik tumani",40.52,68.03,0.4],["r6_forishtumaniya","Forish tumani (Yangiqishloq)",40.57,66.88,0],["gal","Gʻallaorol tumani",40.03,67.6,-0.6],["r6_sharofrashidov","Sharof Rashidov tumani (Uchtepa)",40.17,67.95,0.1],["r6_mirzacholtuman","Mirzachoʻl tumani (Gagarin)",40.66,68.17,0.4],["pax","Paxtakor tumani",40.32,67.95,0.3],["r6_yangiobodtuman","Yangiobod tumani",39.98,68.83,-3],["zom","Zomin tumani",39.96,68.4,-2.5],["r6_zafarobodtuman","Zafarobod tumani",40.38,67.85,0.3],["r6_zarbdortumani","Zarbdor tumani",40.08,68.18,0.2]]],["Samarqand viloyati",[["sam","Samarqand shahri",39.65,66.96,-0.8],["kat","Kattaqoʻrgʻon shahri",39.9,66.26,0],["bul","Bulungʻur tumani",39.76,67.27,-0.6],["ish","Ishtixon tumani",39.97,66.49,-0.3],["r7_jomboytumani","Jomboy tumani",39.7,67.09,-0.6],["r7_kattaqorgontum","Kattaqoʻrgʻon tumani (Payshanba)",40.02,66.23,-0.1],["r7_qoshrabottuman","Qoʻshrabot tumani",40.27,66.66,-1],["r7_narpaytumanioq","Narpay tumani (Oqtosh)",39.9,65.95,0],["r7_nurobodtumani","Nurobod tumani",39.62,66.28,-0.5],["r7_oqdaryotumanil","Oqdaryo tumani (Loyish)",39.97,66.75,-0.3],["r7_pastdargomtuma","Pastdargʻom tumani (Juma)",39.71,66.66,-0.4],["r7_paxtachitumani","Paxtachi tumani (Ziyovuddin)",40.0,65.65,0.2],["pay","Payariq tumani",39.94,66.88,-0.3],["r7_samarqandtuman","Samarqand tumani (Gulobod)",39.6,67.0,-0.8],["r7_tayloqtumani","Tayloq tumani",39.69,67.1,-0.7],["urt","Urgut tumani",39.4,67.24,-1.6]]],["Navoiy viloyati",[["nav","Navoiy shahri",40.1,65.38,0.5],["zar","Zarafshon shahri",41.57,64.2,0.5],["kar","Karmana tumani",40.13,65.37,0.5],["r8_konimextumani","Konimex tumani",40.28,65.15,0.5],["r8_navbahortumani","Navbahor tumani (Beshrabot)",40.07,65.65,0.5],["nru","Nurota tumani",40.56,65.69,0],["qiz","Qiziltepa tumani",40.03,64.85,0.6],["r8_tomditumanitom","Tomdi tumani (Tomdibuloq)",41.73,64.62,-0.5],["ucq","Uchquduq tumani",42.16,63.55,-0.5],["r8_xatirchitumani","Xatirchi tumani (Yangirabot)",40.06,65.96,0.2]]],["Buxoro viloyati",[["bux","Buxoro shahri",39.77,64.42,0.8],["kog","Kogon shahri",39.72,64.55,0.8],["olt","Olot tumani",39.42,63.8,1],["r9_buxorotumaniga","Buxoro tumani (Galaosiyo)",39.85,64.45,0.8],["gij","Gʻijduvon tumani",40.1,64.68,0.4],["r9_jondortumani","Jondor tumani",39.73,64.18,0.9],["r9_kogontumani","Kogon tumani",39.72,64.55,0.8],["qko","Qorakoʻl tumani",39.5,63.85,1],["r9_qorovulbozortu","Qorovulbozor tumani",39.5,64.8,1],["r9_peshkutumaniya","Peshku tumani (Yangibozor)",40.08,64.27,0.5],["r9_romitantumani","Romitan tumani",39.93,64.38,0.6],["r9_shofirkontuman","Shofirkon tumani",40.12,64.5,0.4],["vob","Vobkent tumani",40.03,64.52,0.6]]],["Qashqadaryo viloyati",[["qar","Qarshi shahri",38.86,65.79,1.5],["shs","Shahrisabz shahri",39.06,66.83,0],["r10_chiroqchituman","Chiroqchi tumani",39.03,66.57,0.4],["r10_dehqonobodtuma","Dehqonobod tumani (Qorashina)",38.35,66.5,-0.5],["guz","Gʻuzor tumani",38.62,66.25,1.2],["r10_qamashitumani","Qamashi tumani",38.82,66.46,0.6],["r10_qarshitumanibe","Qarshi tumani (Beshkent)",38.82,65.65,1.4],["kas","Koson tumani",39.04,65.58,1.3],["r10_kasbitumanimug","Kasbi tumani (Mugʻlon)",38.95,65.4,1.4],["kit","Kitob tumani",39.12,66.88,-0.2],["r10_kokdalatumani","Koʻkdala tumani",38.7,65.95,1.3],["r10_mirishkortuman","Mirishkor tumani",38.92,65.2,1.4],["mub","Muborak tumani",39.26,65.15,1.2],["r10_nishontumaniya","Nishon tumani (Yangi Nishon)",38.6,65.67,1.5],["r10_shahrisabztuma","Shahrisabz tumani",39.06,66.83,0],["r10_yakkabogtumani","Yakkabogʻ tumani",38.98,66.68,-0.3]]],["Surxondaryo viloyati",[["ter","Termiz shahri",37.22,67.28,3],["r11_angortumani","Angor tumani",37.47,67.15,2.8],["r11_bandixontumani","Bandixon tumani",37.9,67.4,2.2],["boy","Boysun tumani",38.2,67.2,-1.5],["den","Denov tumani",38.27,67.9,1.2],["jar","Jarqoʻrgʻon tumani",37.5,67.41,2.6],["r11_qiziriqtumanis","Qiziriq tumani (Sariq)",37.7,67.25,2.6],["r11_qumqorgontuman","Qumqoʻrgʻon tumani",37.83,67.6,2.2],["r11_muzrabottumani","Muzrabot tumani (Xalqobod)",37.45,66.92,2.8],["r11_oltinsoytumani","Oltinsoy tumani (Qarluq)",38.15,67.75,1.2],["r11_sariosiyotuman","Sariosiyo tumani",38.41,67.96,0.6],["she","Sherobod tumani",37.67,67.0,2.8],["shr","Shoʻrchi tumani",38.0,67.79,1.8],["r11_termiztumaniuc","Termiz tumani (Uchqizil)",37.33,67.25,2.9],["r11_uzuntumani","Uzun tumani",38.35,68.0,0.9]]],["Xorazm viloyati",[["urg","Urganch shahri",41.55,60.63,-2],["xiv","Xiva shahri",41.38,60.36,-1.8],["r12_bogottumani","Bogʻot tumani",41.33,60.83,-1.8],["gur","Gurlan tumani",41.84,60.39,-2.3],["xnq","Xonqa tumani",41.47,60.79,-2],["haz","Hazorasp tumani",41.32,61.07,-1.8],["r12_xivatumani","Xiva tumani",41.38,60.36,-1.8],["r12_qoshkopirtuman","Qoʻshkoʻpir tumani",41.53,60.35,-2],["shv","Shovot tumani",41.65,60.3,-2.1],["r12_urganchtumani","Urganch tumani",41.5,60.62,-2],["r12_yangiariqtuman","Yangiariq tumani",41.35,60.58,-1.9],["r12_yangibozortuma","Yangibozor tumani",41.73,60.6,-2.2],["r12_tuproqqalatuma","Tuproqqalʼa tumani (Pitnak)",41.18,61.33,-1.7]]],["Qoraqalpogʻiston Respublikasi",[["nuk","Nukus shahri",42.46,59.6,-3],["r13_amudaryotumani","Amudaryo tumani (Mangʻit)",42.12,60.06,-2.7],["ber","Beruniy tumani",41.69,60.75,-2.3],["r13_bozatovtumani","Boʻzatov tumani",43.1,59.6,-4],["chm","Chimboy tumani",42.94,59.77,-3.5],["r13_ellikqalatuman","Ellikqalʼa tumani (Boʻston)",41.88,60.97,-2.4],["r13_kegeylitumani","Kegeyli tumani",42.78,59.6,-3.4],["moy","Moʻynoq tumani",43.77,59.02,-4.5],["r13_nukustumanioqm","Nukus tumani (Oqmangʻit)",42.6,59.8,-3.1],["r13_qanlikoltumani","Qanlikoʻl tumani",42.84,59.0,-3.6],["r13_qoraozaktumani","Qoraoʻzak tumani",43.04,60.02,-3.8],["qng","Qoʻngʻirot tumani",43.07,58.9,-4],["r13_shumanaytumani","Shumanay tumani",42.71,58.92,-3.4],["r13_taxtakopirtuma","Taxtakoʻpir tumani",43.0,60.3,-3.8],["tor","Toʻrtkoʻl tumani",41.55,61.0,-2.2],["xoj","Xoʻjayli tumani",42.4,59.45,-3],["r13_taxiatoshtuman","Taxiatosh tumani",42.32,59.58,-3]]]];
const CITIES=REGIONS.flatMap(([rn,cs],ri)=>cs.map(([id,n,lat,lon,dt])=>({id,n,lat,lon,dt,r:ri,rn})));
const GEO=/^g([0-9a-z]{3})_([0-9a-z]{3})$/;
/* joy: tuman id yoki GPS kodi g<kenglik*100 b36>_<uzunlik*100 b36> (eng yaqin tuman iqlimi bilan) */
function cityById(id){const c=CITIES.find(c=>c.id===id);if(c)return c;const m=GEO.exec(id||'');if(!m)return null;
 const lat=parseInt(m[1],36)/100,lon=parseInt(m[2],36)/100;if(!(lat>36&&lat<46.5&&lon>55&&lon<74))return null;
 let best=CITIES[0],bd=1e9;for(const c of CITIES){const d=(c.lat-lat)**2+((c.lon-lon)*Math.cos(lat*Math.PI/180))**2;if(d<bd){bd=d;best=c}}
 return{id,n:'Mening joyim',lat,lon,dt:best.dt,r:best.r,rn:best.rn,near:best.n,geo:1}}
const stOf=c=>c.st!==undefined?c.st:(c.st=AGRO.station(c.lat,c.lon));
const geoId=(lat,lon)=>'g'+Math.round(lat*100).toString(36)+'_'+Math.round(lon*100).toString(36);
const RA=[6,8,10.9,13.7,15.9,16.9,16.4,14.7,12.1,9.1,6.6,5.4];

const today=new Date();today.setHours(0,0,0,0);
const dnOfD=d=>AGRO.dnOf(d.getFullYear(),d.getMonth(),d.getDate()),TODAY=dnOfD(today);
const isoDn=dn=>AGRO.dDate(dn).toISOString().slice(0,10);
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const ymd=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
const fd=d=>d.getDate()+'-'+MON[d.getMonth()];
const r1=v=>Math.round(v*10)/10;
const deg=v=>{const r=Math.round(v);return(r>0?'+':r<0?'−':'')+Math.abs(r)+'°'};

/* namuna reja joriy faslga qarab tuziladi: qishda pomidor koʻrsatilmaydi */
const DEMO_ROWS=(m=>m===11||m<=1?['sarimsoq','sarimsoq','piyoz','piyoz','','']:m<=3?['kartoshka','kartoshka','piyoz','sabzi','karam','']:m<=7?['pomidor','bodring','pomidor','kartoshka','qalampir','sabzi']:['sarimsoq','piyoz','karam','sabzi','',''])(new Date().getMonth());
const DEMO={n:6,len:10,ew:.7,cnt:[1,1,1,1,1,1],rows:DEMO_ROWS,city:'tas',last:4,demo:true};
let S=JSON.parse(JSON.stringify(DEMO));
/* «Mening dalalarim»: bir nechta yer telefonda (localStorage) saqlanadi; ro'yxatdan o'tish yo'q */
let FL={cur:'f1',list:[{id:'f1',name:'Tomorqam'}]};
try{const f=JSON.parse(localStorage.getItem('bogbon.fields')||'null');if(f&&Array.isArray(f.list)&&f.list.length)FL=f}catch(e){}
const fKey=id=>'bogbon.f.'+id;
try{const s=JSON.parse(localStorage.getItem(fKey(FL.cur))||localStorage.getItem('bogbon.v1')||'null');if(s&&Array.isArray(s.rows))S={...S,...s}}catch(e){}
const LT={suv:'Sugʻorish',ogit:'Oʻgʻit',dori:'Dorilash',hosil:'Hosil',ekish:'Ekish',xarajat:'Xarajat',daromad:'Daromad',izoh:'Izoh'},LU={suv:'litr',hosil:'kg',xarajat:'soʻm',daromad:'soʻm'};
/* fayldan kelgan reja buzuq boʻlishi mumkin: ekin nomi va sana faqat mumkin boʻlgan qiymatlarda qoladi */
const isC=k=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(CROPS,k),okDn=d=>d!=null&&d!==''&&isFinite(+d)&&Math.abs(+d-TODAY)<=3660;
const fix=()=>{S.n=clamp(Math.round(+S.n)||6,1,12);S.len=clamp(Math.round(+S.len)||10,2,1200);S.ew=clamp(Math.round((+S.ew||.7)*100)/100,.4,2);
 S.rows=Array.from({length:S.n},(_,i)=>isC(S.rows[i])?S.rows[i]:'');
 const c0=Array.isArray(S.cnt)?S.cnt:[];S.cnt=S.rows.map((_,i)=>clamp(Math.round(+c0[i])||1,1,1200));
 const pd0=Array.isArray(S.pd)?S.pd:[];S.pd=S.rows.map((k,i)=>k?(okDn(pd0[i])?Math.round(+pd0[i]):AGRO.defaultPd(k,CROPS[k],TODAY)):null);
 if(!cityById(S.city))S.city='tas';
 /* oxirgi sugʻorish SANA sifatida saqlanadi (har qatorga alohida): «N kun oldin» soni kunlar oʻtishi bilan eskirib qolmaydi */
 if(S.demo){S.last=4;S.wd=null}
 const w0=Array.isArray(S.wd)?S.wd:[],lw=TODAY-clamp(Math.round(+S.last)||0,0,14);
 S.wd=S.rows.map((_,i)=>okDn(w0[i])?Math.min(Math.round(+w0[i]),TODAY):lw);
 S.last=clamp(TODAY-Math.max(...S.wd),0,14);
 S.done=(Array.isArray(S.done)?S.done:[]).filter(x=>x&&typeof x.k==='string'&&okDn(x.dn)&&TODAY-x.dn<=14);
 S.log=(Array.isArray(S.log)?S.log:[]).filter(x=>x&&typeof x==='object'&&okDn(x.dn)).slice(-5000);for(const x of S.log){x.dn=Math.round(+x.dn);if(x.c&&!isC(x.c)){delete x.c;delete x.r}if(x.t&&!Object.prototype.hasOwnProperty.call(LT,x.t))x.t='izoh'}
 if(S.oc){const o={};for(const k of ['suv','ish','ijara','boshqa'])if(S.oc[k]!=null&&isFinite(+S.oc[k]))o[k]=Math.max(0,+S.oc[k]);S.oc=o}};
fix();
/* oʻlchamlar: boʻlak maydoni, jami egat, birlik nomi */
const AR=i=>S.len*S.ew*(S.cnt[i]||1),EG=()=>S.cnt.reduce((a,b)=>a+b,0),AREA=()=>S.len*S.ew*EG();
const UN=()=>S.cnt.some(c=>c>1)?'boʻlak':'qator';
const nf=(v,d)=>{const x=d?Math.round(v*10**d)/10**d:Math.round(v);return x.toLocaleString('ru-RU').replace(/\u00a0/g,' ').replace('.',',')};
const sotix=m2=>m2>=10000?nf(m2/10000,2)+' ga':nf(m2/100,m2<1000?1:0)+' sotix';
/* reja kodi: sayt <-> Telegram bot (t.me/TomorqaUzBot?start=KOD, sayt ?p=KOD); bot/core.mjs bilan bir xil */
const BOT='TomorqaUzBot';
const b36=(v,w)=>Math.round(v).toString(36).padStart(w,'0');
/* qatorlar har xil kuni sugʻorilgan boʻlsa, kod oxiriga -w<har qatorga 1 belgi, 0..35 kun oldin> qoʻshiladi */
const wTail=()=>{const d=S.rows.map((k,i)=>k?clamp(TODAY-S.wd[i],0,35):S.last);return d.some(x=>x!==S.last)?'-w'+d.map(x=>x.toString(36)).join(''):''};
const encodePlan=()=>{const rw=S.rows.map(k=>k?(KEYS.indexOf(k)+1).toString(36):'0').join(''),dt=S.rows.map((k,i)=>AGRO.encD(k?S.pd[i]:TODAY)).join('');
 if(S.len>=3&&S.len<=20&&Math.abs(S.ew-.7)<.001&&S.cnt.every(c=>c===1))return S.city+'-'+S.len.toString(36)+S.last.toString(36)+'-'+rw+'-'+dt+wTail();
 return S.city+'-z'+b36(Math.min(S.len,1295),2)+S.last.toString(36)+b36(S.ew*20,1)+'-'+rw+'-'+dt+'-'+S.cnt.map(c=>b36(Math.min(c,1295),2)).join('')+wTail()};
let fromLink=false,linkMsg='',linkW=false;
const wOf=(s,n)=>(linkW=!!s&&s.length===n)?{wd:[...s].map(ch=>TODAY-parseInt(ch,36))}:{};
const mk=p=>({...JSON.parse(JSON.stringify(DEMO)),demo:false,...p});
/* botdan kelgan reja: shu reja bor boʻlsa oʻsha dala ochiladi, boʻlmasa yangi dala qoʻshiladi. Mavjud reja oʻchmaydi */
function adopt(N){const sig=()=>JSON.stringify([S.city,S.len,S.ew,S.rows,S.pd,S.cnt]),cur=S;
 S=N;fix();N=S;const want=sig();
 for(const f of FL.list){let q=null;if(f.id===FL.cur)q=cur;else try{q=JSON.parse(localStorage.getItem(fKey(f.id))||'null')}catch(e){}
  if(!q||!Array.isArray(q.rows)||q.demo)continue;S=mk(q);fix();
  if(sig()===want){if(linkW){S.wd=S.wd.map((w,i)=>Math.max(w,N.wd[i]));fix();FL.cur=f.id;return}const nl=Math.max(...N.wd);if(nl>Math.max(...S.wd))S.wd=S.wd.map(()=>nl);fix();FL.cur=f.id;return}}
 S=N;if(cur.demo||!cur.rows.some(Boolean)&&!(cur.log&&cur.log.length))return;
 const id='f'+Date.now().toString(36);FL.list.push({id,name:'Botdagi reja'});FL.cur=id;
 linkMsg='<b>Botdagi reja yangi dala boʻlib qoʻshildi.</b> Oldingi rejangiz «Mening dalalarim» roʻyxatida turibdi.'}
try{const q=new URLSearchParams(location.search).get('p'),z=q&&/^([a-z0-9_]+)-z([0-9a-z]{2})([0-9a-z])([0-9a-z])-([0-9a-z]{1,12})-([0-9a-z]{2,24})-([0-9a-z]{2,24})(?:-w([0-9a-z]{1,12}))?$/.exec(q);
 if(z&&cityById(z[1])){const n=z[5].length;adopt(mk({city:z[1],len:parseInt(z[2],36),last:parseInt(z[3],36),ew:parseInt(z[4],36)/20,n,
  rows:[...z[5]].map(ch=>{const i=parseInt(ch,36);return i>0&&i<=KEYS.length?KEYS[i-1]:''}),pd:[...z[5]].map((_,i)=>AGRO.decD(z[6].substr(i*2,2),TODAY)),
  cnt:[...z[5]].map((_,i)=>parseInt(z[7].substr(i*2,2),36)),...wOf(z[8],n)}));fromLink=true;history.replaceState(null,'',location.pathname+location.hash)}
 const m=!z&&q&&/^([a-z0-9_]+)-([0-9a-z])([0-9a-z])-([0-9a-z]{1,12})(?:-([0-9a-z]{2,24}))?(?:-w([0-9a-z]{1,12}))?$/.exec(q);
 if(m&&cityById(m[1])){adopt(mk({city:m[1],len:parseInt(m[2],36),last:parseInt(m[3],36),
  rows:[...m[4]].map(ch=>{const i=parseInt(ch,36);return i>0&&i<=KEYS.length?KEYS[i-1]:''}),n:m[4].length,
  pd:m[5]?[...m[4]].map((_,i)=>AGRO.decD(m[5].substr(i*2,2),TODAY)):[],...wOf(m[6],m[4].length)}));fromLink=true;
  history.replaceState(null,'',location.pathname+location.hash)}}catch(e){}
const save=()=>{try{const j=JSON.stringify(S);localStorage.setItem(fKey(FL.cur),j);localStorage.setItem('bogbon.v1',j);localStorage.setItem('bogbon.fields',JSON.stringify(FL))}catch(e){}};
if(fromLink)save();
const APP=window.APP={UN,AR,TODAY,save:()=>save(),rowInfoAt:i=>S.rows[i]?AGRO.rowInfo(S.rows[i],S.pd[i],AR(i)/AGRO.ROW_W,TODAY,wxAt,wxdAt):null,S:()=>S,V:[],PL:{},day:0,sel:new Set(),G:null,CROPS};
let undo=[],FC=[],live=false,NOW=null,WSRC=null,liveTry=false,liveAt='';const ND=16;APP.mode='now';APP.pick='';
const snap=()=>{undo.push(JSON.stringify(S));if(undo.length>40)undo.shift();S.demo=false};
const dname=i=>i===0?'Bugun':i===1?'Ertaga':WD[FC[i].d.getDay()];

/* ---------- ob-havo ---------- */
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
APP.rng=rng;APP.hash=hash;
/* prognoz boʻlmagan kunlar: rasmiy iqlim meʼyori (1991–2020), taxmin yoki tasodifiy ob-havo emas */
const normDay=(c,dn)=>{const m=AGRO.climDay(dn,stOf(c)),q=AGRO.dDate(dn);return{d:new Date(q.getUTCFullYear(),q.getUTCMonth(),q.getUTCDate()),tx:m.tx,tn:m.tn,pr:0,type:'sun',cloud:.3,wind:0,clim:true,lb:'iqlim meʼyori'}};
const normDays=c=>Array.from({length:ND},(_,i)=>normDay(c,dnOfD(today)+i));
const lab=f=>f.lb||tlabel[f.type];
/* Oʻzgidromet (meteo.uz): rasmiy prognoz va hozirgi kuzatuv */
const UZ='https://www.meteo.uz';
async function getJ(u,ms){const ac=new AbortController(),t=setTimeout(()=>ac.abort(),ms);try{const r=await fetch(u,{signal:ac.signal});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}}
async function fetchUz(c){const q=AGRO.uzhCity(c.lat,c.lon);
 const[f,n]=await Promise.allSettled([getJ(UZ+'/index.php/forecast/city?city='+q.id,12000),getJ(UZ+'/api/v2/weather/current.json?city='+q.id+'&language=ru',12000)]);
 const days=f.status==='fulfilled'?AGRO.uzhDays(f.value):{},j=n.status==='fulfilled'?n.value:null;let now=null;
 if(j&&j.air_t!==null&&isFinite(+j.air_t)&&Date.now()-j.datetime_ms<4*36e5){const k=AGRO.uzhSky(j.weather_code,j.cloud_amount);now={t:r1(+j.air_t),type:k.type,lb:k.lb,at:String(j.datetime).slice(11,16),uz:1}}
 return{q,days,now,ok:Object.keys(days).length>0}}
const nz=v=>v===null||v===undefined?NaN:+v;
async function fetchOM(city){
 const u='https://api.open-meteo.com/v1/forecast?latitude='+city.lat+'&longitude='+city.lon+'&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_speed_10m_max,et0_fao_evapotranspiration,precipitation_probability_max&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,wind_speed_10m,soil_temperature_6cm&timezone=auto&past_days=92&forecast_days=16&current=temperature_2m,weather_code,wind_speed_10m,is_day&wind_speed_unit=ms';
 const ac=new AbortController(),t=setTimeout(()=>ac.abort(),15000);
 try{
  const j=await(await fetch(u,{signal:ac.signal})).json();const D=j.daily,C=j.current;
  const ty=(code,sn)=>sn>0||[71,73,75,77,85,86].includes(code)?'snow':(code>=51&&code<=67)||(code>=80&&code<=82)||code>=95?'rain':code<=1?'sun':'cloud';
  const now=C&&isFinite(+C.temperature_2m)?{t:r1(+C.temperature_2m),type:ty(+C.weather_code,0),wind:r1(+C.wind_speed_10m||0)}:null;
  const days=D.time.map((s,i)=>{const[y,m,dd]=String(s).split('-').map(Number);const code=+D.weather_code[i],sn=+D.snowfall_sum[i]||0,pr=+D.precipitation_sum[i]||0;
   const type=sn>0||[71,73,75,77,85,86].includes(code)?'snow':(code>=51&&code<=67)||(code>=80&&code<=82)||code>=95?'rain':code<=1?'sun':'cloud';
   const et=D.et0_fao_evapotranspiration?+D.et0_fao_evapotranspiration[i]:NaN,pp=D.precipitation_probability_max?+D.precipitation_probability_max[i]:NaN;
   return{d:new Date(y,m-1,dd),tx:r1(nz(D.temperature_2m_max[i])),tn:r1(nz(D.temperature_2m_min[i])),pr:r1(pr),type,cloud:type==='sun'?.15:type==='cloud'?.7:.95,wind:r1(+D.wind_speed_10m_max[i]||0),et0:isFinite(et)&&D.et0_fao_evapotranspiration[i]!==null?et:undefined,pp:isFinite(pp)&&D.precipitation_probability_max[i]!==null?pp:undefined}});
  /* soatlik: namlik, yogʻin ehtimoli, shamol (dorilash vaqti va kasallik xavfi uchun) */
  const Hh=j.hourly,hours=[],rhs={},sts={};
  if(Hh&&Hh.time)Hh.time.forEach((s,i)=>{const[dp,tp]=String(s).split('T'),[y,m,dd]=dp.split('-').map(Number),dn=AGRO.dnOf(y,m-1,dd),hr=parseInt(tp,10),rh=+Hh.relative_humidity_2m[i];
   if(isFinite(rh)&&Hh.relative_humidity_2m[i]!==null)(rhs[dn]=rhs[dn]||[]).push(rh);
   const st=Hh.soil_temperature_6cm?Hh.soil_temperature_6cm[i]:null;if(st!==null&&st!==undefined&&isFinite(+st))(sts[dn]=sts[dn]||[]).push(+st);
   hours.push({dn,hr,t:nz(Hh.temperature_2m[i]),rh,pp:+Hh.precipitation_probability[i]||0,pr:+Hh.precipitation[i]||0,w:+Hh.wind_speed_10m[i]||0})});
  for(const f of days){const a=rhs[dnOfD(f.d)];if(a&&a.length)f.rh=a.reduce((x,y)=>x+y,0)/a.length;const b=sts[dnOfD(f.d)];if(b&&b.length>=12)f.ts=r1(b.reduce((x,y)=>x+y,0)/b.length)}
  const hist={},fut=[];for(const f of days){if(!(isFinite(f.tx)&&isFinite(f.tn)))continue;if(+f.d<+today)hist[dnOfD(f.d)]=f;else if(dnOfD(f.d)===TODAY+fut.length)fut.push(f)}
  return{days:fut,now,hist,hours:hours.filter(h=>isFinite(h.t))};
 }finally{clearTimeout(t)}
}
/* rasmiy prognoz asosiy, Open-Meteo (xalqaro modellar) uni toʻldiradi: 5–16-kunlar, namlik, tuproq, oʻtgan kunlar yogʻini */
async function fetchLive(city){
 const[u,o]=await Promise.allSettled([fetchUz(city),fetchOM(city)]),U=u.status==='fulfilled'?u.value:null,O=o.status==='fulfilled'&&o.value.days.length>=7?o.value:null,use=U&&U.ok&&U.q.km<=AGRO.UZH_KM;
 if(!O&&!use)throw new Error('prognoz yoʻq');
 const R=O||{days:normDays(city),hist:{},hours:[],now:null},n=use?AGRO.uzhApply(R.days,U.days,f=>dnOfD(f.d)):0;
 return{days:R.days,hist:R.hist,hours:R.hours,now:use&&U.now||R.now,src:{uz:n,n:U&&U.q.n,km:U&&U.q.km,om:!!O}}}
/* tun: quyosh botishi va chiqishi hisobidan (NOAA formulasi), Toshkent vaqti */
const nowH=()=>{const n=new Date(Date.now()+5*36e5);return n.getUTCHours()+n.getUTCMinutes()/60};
function nightNow(){const c=cityObj(),[sr,ss]=AGRO.sunTimes(TODAY,c.lat,c.lon),h=nowH();return h<sr-.6||h>ss+.6?1:h<sr+.4?clamp(sr+.4-h,0,1):h>ss-.4?clamp(h-(ss-.4),0,1):0}
const hhmm=()=>{const h=nowH(),a=Math.floor(h+1e-6);return a+':'+String(Math.round((h-a)*60)%60).padStart(2,'0')};
APP.night=()=>APP.mode==='now'&&APP.day===0?nightNow():0;APP.sun=()=>{const c=cityObj();return AGRO.sunTimes(TODAY,c.lat,c.lon)};APP.hour=nowH;
/* ob-havo turlari: tugma bosilganda prognozdan shu holat bo'ladigan kun topiladi */
const FIND=[
 ['now','Hozir',null],
 ['rain','Yomgʻir',f=>f.type==='rain'],
 ['snow','Qor',f=>f.type==='snow'],
 ['frost','Ayoz',f=>f.tn<=-1],
 ['heat','Jazirama',f=>f.tx>=35],
 ['wind','Shamol',f=>f.wind>=9],
 ['sun','Quyosh',f=>f.type==='sun'&&f.tx<35],
 ['cloud','Bulut',f=>f.type==='cloud']];
const FNAME={sun:'quyoshli kun',cloud:'bulutli kun',rain:'yomgʻir',snow:'qor',frost:'ayoz',heat:'jazirama',wind:'kuchli shamol'};
/* 16 kunda bo'lmasa, iqlim bo'yicha odatda qaysi oylarda bo'lishini aytamiz */
const CLM=(()=>{const N=()=>AGRO.STN[stOf(cityObj())];return{snow:m=>(N()[3][m]+N()[4][m])/2<=3,frost:m=>N()[4][m]<=0,heat:m=>N()[3][m]>=33.5,rain:m=>N()[6][m]/30>=.25}})();
const monthsOf=fn=>{const ms=[];for(let m=0;m<12;m++)if(fn(m))ms.push(m);if(!ms.length)return'';
 let st=ms.findIndex(m=>!ms.includes((m+11)%12));if(st<0)st=0;const o=ms.slice(st).concat(ms.slice(0,st));
 return o.length===1?MON[o[0]]:MON[o[0]]+'–'+MON[o[o.length-1]]};
const hits=k=>{const fn=FIND.find(x=>x[0]===k)[2];return APP.V.map((f,i)=>fn(f)?i:-1).filter(i=>i>=0)};
const sd=d=>d.getDate()+'-'+MS[d.getMonth()].toLowerCase();

/* ---------- sug'orish hisobi ---------- */
const et0=f=>AGRO.et0T(f.tx,f.tn,f.dn!==undefined?f.dn:dnOfD(f.d),cityObj().lat);
/* ob-havo kunlar boʻyicha: jonli (oʻtgan 92 kun + 16 kun) yoki iqlim meʼyori */
let HIST={},HOURS=null,FCM={},TL={};
const wxAt=dn=>{const f=FCM[dn]||HIST[dn];return f?{tx:f.tx,tn:f.tn}:AGRO.climDay(dn,stOf(cityObj()))};
const wxdAt=dn=>FCM[dn]||HIST[dn]||null;
const tlAt=(i,dn)=>{const key=S.rows[i]+'|'+S.pd[i]+'|'+dn;return TL[key]||(TL[key]=AGRO.timeline(S.rows[i],S.pd[i],dn,wxAt))};
/* urugʻ unishi uchun tuproqning eng past harorati, °C (6–10 sm) */
const SOILMIN={pomidor:15,kartoshka:8,bodring:15,qalampir:15,piyoz:5,sarimsoq:3,sabzi:6,karam:8,lavlagi:8,makka:10,tarvuz:16,qovoq:14};
/* 3 kunlik oʻrtacha tuproq harorati; maʼlumot boʻlmasa koʻrsatilmaydi (havodan taxmin qilinmaydi) */
function soilT(i){const a=APP.V.slice(i,i+3).filter(f=>f.ts!==undefined);return a.length?{t:r1(a.reduce((x,f)=>x+f.ts,0)/a.length),est:false}:null}
function soilReady(i,need){const V=APP.V;for(let j=i+1;j<V.length-2;j++){const t=soilT(j);if(t&&t.t>=need)return j}return null}
APP.soilT=soilT;APP.city=()=>cityObj();APP.paintSky=()=>{const d=APP.demo;APP.demo=null;paintSky();APP.demo=d};
const OFF={reja:'Hali ekilmagan',tugadi:'Mavsum tugagan',sovuq:'Sovuq urgan',pishmaydi:'Bu sharoitda oʻsmaydi'};
function plan(){
 const V=APP.V,PL={};FCM={};TL={};for(const f of V)FCM[dnOfD(f.d)]=f;
 S.rows.forEach((k,i)=>{if(!k)return;const c=CROPS[k];let def=null;
  PL[i]=V.map(f=>{const T=tlAt(i,dnOfD(f.d)),kc=AGRO.kcf(T),frozen=f.tx<=2;
   if(!kc){def=null;return{w:0,frozen,e:0,rain:0,m:null,off:OFF[T&&T.status]||'',T}}
   const e=(f.et0!==undefined?f.et0:et0(f))*c.kc*kc*((f.tx+f.tn)/2<c.tmin?.35:1),rain=f.pr*(f.type==='snow'?.6:.85);
   if(def===null)def=dnOfD(f.d)===TODAY?AGRO.deficit0(c,S.pd[i],S.wd[i],TODAY,wxAt,wxdAt,dn=>AGRO.kcf(tlAt(i,dn)),(x,dn)=>x.et0!=null?x.et0:et0({tx:x.tx,tn:x.tn,dn})):0;
   def=Math.max(0,def+e-rain);let w=0;
   if(!frozen&&f.type!=='rain'&&f.type!=='snow'&&def>=c.thr){w=def;def=0}
   return{w,frozen,e,rain,m:clamp(Math.round(100*(1-def/(2*c.thr))),5,100),T}})});
 APP.PL=PL;
}
APP.moist=i=>{const r=S.rows.findIndex((k,j)=>k&&APP.PL[j]&&APP.PL[j][i].m!=null);return r>=0?APP.PL[r][i].m:70};

/* ---------- belgilar ---------- */
const CL='<path d="M8 19h11a4.2 4.2 0 0 0 .4-8.4A6 6 0 0 0 8 11.8 3.6 3.6 0 0 0 8 19z" fill="#a3afbb"/>';
const CLu='<path d="M8 15h11a4.2 4.2 0 0 0 .4-8.4A6 6 0 0 0 8 7.8 3.6 3.6 0 0 0 8 15z" fill="#8f9ca9"/>';
const SUN=c=>'<circle cx="16" cy="16" r="6" fill="'+c+'"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M6.8 25.2l2.8-2.8M22.4 9.6l2.8-2.8" stroke="'+c+'" stroke-width="2.2" stroke-linecap="round"/>';
const ICO={sun:SUN('#f2b200'),heat:SUN('#f26a1b'),cloud:CL,
 rain:CLu+'<path d="M11 19l-1.5 4M16 19l-1.5 4M21 19l-1.5 4" stroke="#1f6fc4" stroke-width="2.2" stroke-linecap="round"/>',
 snow:CLu+'<g fill="#fff" stroke="#6fa7d8" stroke-width="1.2"><circle cx="10.5" cy="21" r="1.9"/><circle cx="16" cy="24.5" r="1.9"/><circle cx="21.5" cy="21" r="1.9"/></g>'};
const kind=f=>f.type==='sun'&&f.tx>=35?'heat':f.type;
APP.kind=kind;
const icon=f=>'<svg viewBox="0 0 32 32" aria-hidden="true">'+ICO[kind(f)]+'</svg>';
const WI={
 frost:'<circle cx="14" cy="14" r="13" fill="#dbeaf8"/><path d="M14 5v18M6.2 9.5l15.6 9M6.2 18.5l15.6-9" stroke="#1f6fc4" stroke-width="2" stroke-linecap="round"/>',
 snow:'<circle cx="14" cy="14" r="13" fill="#e6edf3"/><g fill="#7a96b0"><circle cx="9" cy="10" r="2.2"/><circle cx="18" cy="9" r="2.2"/><circle cx="13" cy="17" r="2.2"/><circle cx="20" cy="18" r="2.2"/></g>',
 rain:'<circle cx="14" cy="14" r="13" fill="#dcebf9"/><path d="M14 6c3.5 5 5 7.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-5 5-10z" fill="#1f6fc4"/>',
 heat:'<circle cx="14" cy="14" r="13" fill="#fde4d3"/><circle cx="14" cy="14" r="5.5" fill="#f26a1b"/>',
 wind:'<circle cx="14" cy="14" r="13" fill="#e3ece3"/><path d="M6 11h11a3 3 0 1 0-3-3M6 16h14a3 3 0 1 1-3 3" stroke="#3f6b4c" stroke-width="2" fill="none" stroke-linecap="round"/>',
 leaf:'<circle cx="14" cy="14" r="13" fill="#e1f0dc"/><path d="M8 20c0-8 5-12 12-12 0 7-4 12-12 12zM8 20l6-6" stroke="#2f6b2e" stroke-width="1.8" fill="#9fd38a" stroke-linejoin="round"/>',
 cold:'<circle cx="14" cy="14" r="13" fill="#fbe1dc"/><path d="M14 7v9" stroke="#d9412b" stroke-width="2.6" stroke-linecap="round"/><circle cx="14" cy="20.5" r="1.7" fill="#d9412b"/>',
 ok:'<circle cx="14" cy="14" r="13" fill="#e1f0dc"/><path d="M8.5 14.5l3.6 3.6L20 10" stroke="#2f6b2e" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'};
const wico=k=>'<svg viewBox="0 0 28 28" aria-hidden="true">'+WI[k]+'</svg>';
const tlabel={sun:'quyoshli',cloud:'bulutli',rain:'yomgʻir',snow:'qor yogʻmoqda'};

/* ---------- osmon rangi va sahifa bo'ylab yog'in ---------- */
const SKY={light:{sun:'#9fd0f0',cloud:'#b7c5d0',rain:'#a9b8c5',snow:'#cfd8e0',heat:'#f1d6a0'},dark:{sun:'#10233a',cloud:'#18242f',rain:'#121b24',snow:'#1d2732',heat:'#2b2014'}};
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
SKY.night={sun:'#9aaccb',cloud:'#a0abba',rain:'#a2aebb',snow:'#b2bfcd',heat:'#b8ab98'};
function paintSky(){if(APP.demo)return;const f=APP.V[APP.day];if(!f)return;const dk=isDark();document.documentElement.style.setProperty('--sky',SKY[dk?'dark':APP.night()>.5?'night':'light'][kind(f)])}
new MutationObserver(paintSky).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',paintSky);
const pc=$('#sky2d'),px=pc.getContext('2d');let P=[],pType='',pInt=0;
function sizeP(){pc.width=innerWidth;pc.height=innerHeight}
sizeP();addEventListener('resize',sizeP);
function setPrecip(f){pType=f.type==='snow'||f.type==='rain'?f.type:'';pInt=pType?clamp(.35+f.pr/10,0,1):0;
 const n=Math.round(pInt*(innerWidth*innerHeight)/(pType==='snow'?5200:3800));
 while(P.length<n)P.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:Math.random(),s:Math.random()});P.length=n}
let pt=performance.now();
function precipFrame(now){const dt=Math.min(.05,(now-pt)/1000);pt=now;px.clearRect(0,0,pc.width,pc.height);
 if(pType){const W=pc.width,H=pc.height,mo=!RM.matches,wind=(APP.V[APP.day]?.wind||3)*6;
  if(pType==='snow'){px.fillStyle='rgba(255,255,255,.92)';px.strokeStyle='rgba(70,95,120,.22)';
   for(const p of P){if(mo){p.y+=dt*(28+p.s*42);p.x+=dt*(wind*.4+Math.sin(now/900+p.r*9)*14);if(p.y>H+6){p.y=-6;p.x=Math.random()*W}if(p.x>W+6)p.x=-6}
    px.beginPath();px.arc(p.x,p.y,1.4+p.r*2.6,0,6.283);px.fill();px.stroke()}}
  else{px.strokeStyle=isDark()?'rgba(170,200,230,.45)':'rgba(40,80,130,.35)';px.lineWidth=1.2;px.beginPath();
   for(const p of P){if(mo){p.y+=dt*(620+p.s*260);p.x+=dt*wind;if(p.y>H+20){p.y=-20;p.x=Math.random()*W}}px.moveTo(p.x,p.y);px.lineTo(p.x-wind*.02,p.y-14-p.r*8)}px.stroke()}}
 requestAnimationFrame(precipFrame)}
requestAnimationFrame(precipFrame);

/* ---------- ovoz (game-audio) ---------- */
let A=null,sound=false;
function recipes(){if(!window.GameAudio||GameAudio.RECIPES.rain2)return;const N=()=>Math.random()*2-1;
 Object.assign(GameAudio.RECIPES,{
  rain2:{dur:4,gain:.5,fn:(d,sr)=>{let lp=0;for(let i=0;i<d.length;i++){lp+=(N()-lp)*.35;d[i]=lp*.6}for(let k=0;k<220;k++){const s=Math.floor(Math.random()*d.length),a=.3+Math.random()*.5;for(let i=0;i<sr*.012&&s+i<d.length;i++)d[s+i]+=N()*a*Math.exp(-i/(sr*.003))}}},
  wind2:{dur:6,gain:.45,fn:(d,sr)=>{let lp=0;for(let i=0;i<d.length;i++){const t=i/sr;lp+=(N()-lp)*(.012+.01*Math.sin(t*2*Math.PI/6));d[i]=lp*(.55+.45*Math.sin(t*2*Math.PI/3))}}},
  birds:{dur:6,gain:.35,fn:(d,sr)=>{for(let k=0;k<9;k++){const s=Math.random()*5.5,f0=2600+Math.random()*1800,n=2+Math.floor(Math.random()*3);for(let j=0;j<n;j++){const st=Math.floor((s+j*.11)*sr),len=Math.floor(.07*sr);let ph=0;for(let i=0;i<len&&st+i<d.length;i++){const u=i/len,f=f0*(1+.35*Math.sin(u*Math.PI));ph+=f/sr;d[st+i]+=Math.sin(ph*2*Math.PI)*Math.sin(u*Math.PI)*.5}}}}},
  plant:{dur:.3,fn:(d,sr)=>{let ph=0;for(let i=0;i<d.length;i++){const t=i/sr,f=260*Math.exp(-t*9)+90;ph+=f/sr;d[i]=Math.sin(ph*2*Math.PI)*Math.exp(-t*14)+N()*.25*Math.exp(-t*40)}}},
  splash:{dur:.7,gain:.6,fn:(d,sr)=>{let lp=0;for(let i=0;i<d.length;i++){const t=i/sr;lp+=(N()-lp)*.5;d[i]=lp*Math.exp(-t*6)*.7}for(let k=0;k<6;k++){const st=Math.floor((.05+Math.random()*.4)*sr),f=500+Math.random()*700;let ph=0;for(let i=0;i<sr*.06&&st+i<d.length;i++){const u=i/(sr*.06);ph+=f*(1+u)/sr;d[st+i]+=Math.sin(ph*2*Math.PI)*(1-u)*.4}}}},
  tick:{dur:.06,fn:(d,sr)=>{let ph=0;for(let i=0;i<d.length;i++){ph+=1800/sr;d[i]=Math.sin(ph*2*Math.PI)*Math.exp(-i/sr*90)}}}
 })}
function ambience(){if(!A||!sound)return;const f=APP.V[APP.day];if(!f)return;const k=kind(f),m=f.d.getMonth();
 A.playMusic('synth:'+(k==='rain'?'rain2':k==='snow'||f.tx<8||m<2||m>9?'wind2':'birds'),1.6)}
function sfx(n,o){if(A&&sound)A.play('synth:'+n,Object.assign({bus:'ui',pitch:.6},o||{}))}
APP.sfx=sfx;
$('#snd').onclick=()=>{if(!window.GameAudio)return;recipes();if(!A)A=new GameAudio({volume:{master:.8,music:.55,sfx:.8,ui:.6}});
 sound=!sound;$('#snd').setAttribute('aria-pressed',sound);$('#snd').setAttribute('aria-label',sound?'Ovozni oʻchirish':'Ovozni yoqish');A.mute(!sound);if(sound){A.ctx.resume();ambience();sfx('tick')}};

/* ---------- chizish ---------- */
const cityObj=()=>cityById(S.city)||CITIES[0];
APP.place=()=>{const c=cityObj();return{region:REGIONS[c.r]?REGIONS[c.r][0]:'',city:c.geo?(c.near||'GPS'):c.n}};
$('#region').innerHTML=REGIONS.map(([rn],i)=>'<option value="'+i+'">'+esc(rn)+'</option>').join('');
function fillCities(){const c=cityObj();$('#region').value=c.r;$('#city').innerHTML=(c.geo?'<option value="'+c.id+'">Mening joyim (GPS)</option>':'')+REGIONS[c.r][1].map(([id,n])=>'<option value="'+id+'">'+esc(n)+'</option>').join('');$('#city').value=c.id;
 $('#cityf').hidden=!c.geo&&REGIONS[c.r][1].length<2}
const short=()=>cityObj().n.replace(/\s*\(.*\)/,'');
const place=()=>{const c=cityObj();return c.geo?'Mening joyim ('+c.near+' yaqinida)':c.id==='tas'?'Toshkent shahri':c.n+', '+c.rn};
$('#last').innerHTML=Array.from({length:15},(_,i)=>'<option value="'+i+'">'+(i===0?'Bugun':i+' kun oldin')+'</option>').join('');

$('#crops').innerHTML=KEYS.map(k=>'<button class="cb" data-c="'+k+'"><i class="dot" style="background:'+CROPS[k].c+'"></i>'+CROPS[k].n+'</button>').join('')+'<button class="cb" data-c=""><i class="dot none"></i>Boʻsh qoldirish</button>';

const wcount=i=>S.rows.reduce((n,k,j)=>n+(k&&APP.PL[j][i].w>0?1:0),0);
const srcTxt=()=>{const w=WSRC||{};return(w.uz?'<b>Rasmiy prognoz</b>: Oʻzgidromet, '+esc(w.n)+(w.km>=8?' ('+w.km+' km)':'')+', '+w.uz+' kun. ':'<b>Prognoz</b>: Open-Meteo xalqaro modeli. Oʻzgidromet bu joy uchun prognoz bermadi. ')+(w.uz?w.om?'Keyingi kunlar: Open-Meteo xalqaro modeli.':'Keyingi kunlar: rasmiy iqlim meʼyori (1991–2020).':'')};
function renderWeek(){const V=APP.V;
 $('#week').innerHTML=V.map((f,i)=>{const n=wcount(i);
  return '<button class="day" data-d="'+i+'" aria-pressed="'+(i===APP.day)+'"><b>'+dname(i)+'</b><span>'+fd(f.d)+'</span>'+icon(f)+'<span class="t">'+deg(f.tx)+' / '+deg(f.tn)+'</span><span>'+(f.pr>0?(f.type==='snow'?'Qor':'Yomgʻir')+' '+f.pr+' mm':lab(f))+'</span>'+(live?'<span class="sr1">'+(f.uz?'Oʻzgidromet':f.clim?'1991–2020':'Open-Meteo')+'</span>':'')+'<span class="w">'+(n?n+' qator sugʻoriladi':'Sugʻorish kerak emas')+'</span></button>'}).join('');
 document.documentElement.classList.toggle('est',!live);$('#src').innerHTML=live?(cachedAt?'<b>Oxirgi yuklangan prognoz</b> ('+(d=>fd(d)+', '+d.getHours()+':'+String(d.getMinutes()).padStart(2,'0'))(new Date(cachedAt))+'): '+esc(place())+'. Internet yoqilgach yangilanadi.':srcTxt()+' Yangilandi: '+liveAt+'.'):(window.BOGBON_APP?(liveTry?'<b>Prognoz yuklanmoqda…</b> '+esc(place())+'.':'<b>Internetga ulanib boʻlmadi.</b> Quyidagi kunlar haqiqiy prognoz emas: '+esc(place())+' uchun rasmiy iqlim meʼyori (1991–2020). Unga qarab ish rejalamang; internet yoqilgach, haqiqiy prognoz oʻzi yuklanadi.'):(liveTry?'<b>Prognoz yuklanmoqda…</b> '+esc(place())+'.':'<b>Prognoz yuklanmadi.</b> Quyida haqiqiy prognoz emas, '+esc(place())+' uchun rasmiy iqlim meʼyori (1991–2020). Sahifani keyinroq yangilang.'));
}
function renderRows(){
 $('#nval').textContent=S.n;if(document.activeElement!==$('#len'))$('#len').value=S.len;$('#ew').value=String(S.ew);$('#last').value=APP.sel.size?clamp(TODAY-S.wd[[...APP.sel][0]],0,14):S.last;fillCities();
 $('#rows').innerHTML=S.rows.map((k,i)=>'<button class="rb" data-r="'+i+'" aria-pressed="'+APP.sel.has(i)+'"><small>'+(i+1)+'</small><i class="dot'+(k?'':' none')+'"'+(k?' style="background:'+CROPS[k].c+'"':'')+'></i>'+(k?CROPS[k].n:'Boʻsh')+(S.cnt[i]>1?'<em>'+S.cnt[i]+' egat</em>':'')+'</button>').join('');
 renderSize();
 for(const b of $$('.cb'))b.setAttribute('aria-disabled',!APP.sel.size);
 $('#undo').disabled=!undo.length;
 $('#status').innerHTML=APP.sel.size?'<b>Tanlandi: '+[...APP.sel].sort((a,b)=>a-b).map(i=>i+1).join(', ')+'-'+UN()+'.</b> Endi pastdan ekinni bosing.':(lastMsg||'1) '+(UN()==='qator'?'Qatorni':'Boʻlakni')+' tanlang (roʻyxatdan yoki maketdan). 2) Ekinni bosing.');
}
const mrange=w=>{const a=Math.floor(w[0]),b=Math.floor(Math.min(w[1],11.99));return a===b?MON[a]:MON[a]+'–'+MON[b]};
function renderAdvice(){
 const V=APP.V,day=APP.day,PL=APP.PL,f=V[day],L=S.len,rows=S.rows.map((k,i)=>({k,i})).filter(o=>o.k);
 const wr=rows.filter(o=>PL[o.i][day].w>0);
 let next=-1;for(let j=day+1;j<V.length&&next<0;j++)if(wcount(j))next=j;
 const head=!rows.length?'Hali hech narsa ekilmagan':wr.length?(day===0?'Bugun ':dname(day)+' ')+wr.length+' ta '+UN()+'ni sugʻoring':f.type==='snow'?'Qor yogʻmoqda: sugʻorish kerak emas':f.tx<=2?'Yer muzlagan: sugʻormang':f.type==='rain'?'Yomgʻir yetarli: sugʻormang':(day===0?'Bugun':dname(day))+' sugʻorish shart emas';
 $('#head').textContent=head;
 const tot=wr.reduce((s,o)=>s+PL[o.i][day].w*AR(o.i),0);
 $('#sub').innerHTML=esc(fd(f.d))+', '+deg(f.tn)+'…'+deg(f.tx)+', '+lab(f)+(f.pr?' '+f.pr+' mm':'')+(f.clim?'':', shamol '+f.wind+' m/s')+'. '+(wr.length?'Jami taxminan <b>'+(tot>=5000?nf(tot/1000,1)+' m³ ('+nf(tot)+' litr)':nf(tot)+' litr')+'</b>; ertalab yoki kechqurun bering.':rows.length?(next>=0?'Keyingi sugʻorish: <b>'+dname(next).toLowerCase()+', '+fd(V[next].d)+'</b>.':V.length+' kun ichida sugʻorish kerak boʻlmaydi.'):'Qatorni tanlab, ekin qoʻying.');
 const w0s=clamp(day-3,0,Math.max(0,V.length-7));$('#rlist').innerHTML=rows.map(({k,i})=>{const c=CROPS[k],st=PL[i][day];let a,go=false;
  if(st.m===null)a=st.off;
  else if(st.w>0){const lt=st.w*AR(i);a='Sugʻoring: ~'+(lt>=5000?nf(lt/1000,1)+' m³':nf(lt)+' L')+' (egat metriga '+nf(st.w*S.ew,1)+' L)';go=true}
  else if(f.type==='snow')a='Qor namlik beradi, sugʻormang';
  else if(st.frozen)a='Yer muzlagan, sugʻormang';
  else if(f.type==='rain')a='Yomgʻir yetarli';
  else a='Namlik '+st.m+'%, kerak emas';
  return '<li><span class="nm">'+(i+1)+'-'+UN()+', '+c.n.toLowerCase()+'</span><span class="wd" aria-label="7 kunlik sugʻorish">'+PL[i].slice(w0s,w0s+7).map((s,jj)=>{const j=jj+w0s;return '<span class="'+(s.w>0?'w':s.frozen?'f':'')+(j===day?' cur':'')+'" title="'+esc(dname(j)+', '+fd(V[j].d))+'"></span>'}).join('')+'</span><span class="act'+(go?' go':'')+'">'+a+'<span class="mbar"><i style="width:'+(st.w>0?100:st.m||0)+'%"></i></span></span>'+(day!==0?'':st.w>0?'<button type="button" class="tk" data-water="'+i+'">Sugʻordim</button>':S.wd[i]===TODAY&&!S.demo?'<span class="wok">Bugun sugʻorildi</span>':'')+'</li>'}).join('');
 const W=[],planted=[...new Set(S.rows.filter((k,i)=>k&&PL[i]&&PL[i][day].m!==null))],tm=(f.tx+f.tn)/2;
 const tender=[...new Set(S.rows.filter((k,i)=>k&&PL[i]&&(PL[i][day].m!==null||PL[i][day].T&&PL[i][day].T.kill===dnOfD(f.d))&&f.tn<CROPS[k].frost))].map(k=>CROPS[k].n);
 if(f.type==='snow')W.push(['snow','Qor yogʻmoqda','Qor qatlami ildizni sovuqdan saqlaydi va bahorga namlik toʻplaydi. Plyonka va issiqxona ustidagi ogʻir qorni tushirib turing.']);
 if(f.tn<=0)W.push(['frost','Ayoz: '+deg(f.tn)+' gacha',tender.length?tender.join(', ')+' ochiq yerda shikastlanadi: agrotolaga oʻrang yoki issiqxonaga oling.':'Ekkanlaringiz bu sovuqqa chidaydi. Qatorlarni somon yoki chirindi bilan mulchalang.']);
 else if(tender.length)W.push(['frost','Sovuq xavfi',tender.join(', ')+' uchun '+deg(f.tn)+' past: kechasi yopib qoʻying.']);
 if(f.type==='rain'){W.push(['rain','Yomgʻir '+f.pr+' mm','Sugʻorishni oʻtkazib yuboring, egatlardan suv chiqib ketishini tekshiring.']);
  if(planted.includes('pomidor')&&tm>10&&tm<25)W.push(['cold','Fitoftora xavfi','Nam va iliq havoda pomidor bargida dogʻ paydo boʻlishi mumkin: pastki barglarni koʻzdan kechiring.'])}
 if(f.tx>=35)W.push(['heat','Jazirama: '+deg(f.tx),'Ertalab 6–8 yoki kechqurun 19 dan keyin sugʻoring. Pomidor va qalampirga soyabon toʻr torting.']);
 if(f.wind>=10)W.push(['wind','Kuchli shamol: '+f.wind+' m/s','Pomidor tayoqlari va bodring toʻrlarini mahkam bogʻlang.']);
 const cold=planted.filter(k=>f.tx<CROPS[k].tmin);
 if(cold.length)W.push(['cold','Oʻsish toʻxtagan: '+cold.map(k=>CROPS[k].n.toLowerCase()).join(', '),cold.map(k=>CROPS[k].n+' +'+CROPS[k].tmin+'°C dan past haroratda oʻsmaydi; ochiq yerga ekish: '+CROPS[k].win.map(w=>w[2].toLowerCase()+' '+mrange(w)).join(', ')).join('. ')+'.']);
 const mpos=f.d.getMonth()+(f.d.getDate()-1)/31,canNow=KEYS.filter(k=>CROPS[k].win.some(w=>mpos>=w[0]&&mpos<=w[1]));
 /* tuproq harorati (Open-Meteo, 6 sm): urugʻ faqat yetarli iliq tuproqda unadi */
 const ts=soilT(day),tsTxt=ts?'Tuproq '+(ts.est?'taxminan ':'')+(ts.t>0?'+':ts.t<0?'−':'')+String(Math.abs(ts.t)).replace('.',',')+'° (6 sm chuqurlikda). ':'';
 if(canNow.length){const ready=canNow.filter(k=>!ts||ts.t>=SOILMIN[k]),wait=canNow.filter(k=>ts&&ts.t<SOILMIN[k]);
  W.push(['leaf',ready.length?'Hozir ekish mumkin':'Tuproq hali sovuq',tsTxt+(ready.length?'Ekishga tayyor: '+ready.map(k=>CROPS[k].n).join(', ')+'. ':'')+
   (wait.length?'Hali erta: '+wait.map(k=>{const dd=soilReady(day,SOILMIN[k]);return CROPS[k].n.toLowerCase()+' (+'+SOILMIN[k]+'° kerak'+(dd!==null?', taxminan '+sd(V[dd].d):'')+')'}).join(', ')+'. ':'')+'Muddatlar Hosil sahifasidagi ekish taqvimida.'])}
 else W.push(['leaf','Bu davrda ochiq yerga ekilmaydi',tsTxt+'Urugʻ, oʻgʻit va koʻchat idishlarini tayyorlang; qalampir urugʻi koʻchatga sepiladigan oy: fevral.']);
 const tipK=wr.length?wr[0].k:planted[0];
 if(tipK)W.push(['ok',CROPS[tipK].n+' boʻyicha maslahat',CROPS[tipK].tip]);
 $('#warn').innerHTML=W.map(([ic,t,d])=>'<li>'+wico(ic)+'<span><b>'+esc(t)+'</b>'+esc(d)+'</span></li>').join('');
 renderChips();
 const isNow=APP.mode==='now'&&day===0&&NOW;
 $('#badge').innerHTML=icon(isNow?{...f,type:NOW.type}:f)+'<span><b>'+deg(isNow?NOW.t:f.tx)+'</b>'+(isNow?(NOW.at?'Soat '+NOW.at:'Hozir, '+hhmm())+(APP.night()>.5?', tun':'')+', '+lab(NOW):esc(dname(day)+', '+fd(f.d))+', '+lab(f))+'</span>';
 const f0=V[0],w0=rows.filter(o=>PL[o.i][0].w>0);
 $('#today').innerHTML=icon(NOW?{...f0,type:NOW.type}:f0)+'<span>'+(NOW?(NOW.at?'Oʻzgidromet kuzatuvi, soat '+NOW.at+': ':'Hozir '+esc(short())+'da ')+deg(NOW.t)+', '+lab(NOW):esc(short())+': '+lab(f0))+'. Kun boʻyi '+deg(f0.tn)+'…'+deg(f0.tx)+'. '+(w0.length?w0.length+' qator sugʻoriladi.':'Sugʻorish kerak emas.')+(live?'':' <em>Jonli prognoz yuklanmadi.</em>')+' <a class="chp" href="#region">Joyni oʻzgartirish</a></span>';
 const o1=rows.find(o=>PL[o.i][day].m!==null),k1=o1&&o1.k,st=o1?PL[o1.i][day]:null;
 $('#steps').innerHTML=st?'<li><b>'+r1(st.e).toFixed(1)+' mm</b><span>Bugʻlanadi</span><small>'+esc(dname(day))+', '+CROPS[k1].n.toLowerCase()+' qatorida, harorat va quyoshga qarab</small></li><li class="w"><b>'+r1(st.rain).toFixed(1)+' mm</b><span>Yogʻin qoʻshadi</span><small>'+(f.pr?(f.type==='snow'?'Qor erib, suvining bir qismi tuproqqa singadi':'Yomgʻirning koʻp qismi tuproqqa singadi'):'Bu kun yogʻin yoʻq')+'</small></li><li class="w"><b>'+st.m+'%</b><span>Tuproq namligi</span><small>'+(st.w>0?'Chegaradan pastga tushdi, shu kuni sugʻoriladi':'Sugʻorish chegarasi: 50%')+'</small></li>':'<li><span>Tomorqaga ekin qoʻshing, hisob shu yerda chiqadi.</span></li>';
 const pc=S.rows.filter(Boolean).length,code=encodePlan(),longC=code.length>64;$('#tg').href='https://t.me/'+BOT+(S.demo||!pc||longC?'':'?start='+code);
 $('#tgnote').innerHTML=S.demo?'Hozir namuna reja turibdi, u botga yuborilmaydi. <a href="#tomorqa" data-fresh>Avval oʻz tomorqangizni tuzing</a>, keyin tugma rejangizni botga oʻtkazadi.':pc?(longC?'Rejangiz katta, kod havolaga sigʻmaydi. Botni oching va shu kodni xabar qilib yuboring: <code class="pcode">'+code+'</code> <button type="button" class="tb" data-copy="'+code+'">Kodni nusxalash</button>':'Tugma rejangizni ('+esc(short())+', '+pc+' ta ekilgan '+UN()+') botga oʻtkazadi.')+' Ismingiz va telefon raqamingiz yuborilmaydi.':'Avval tomorqada qatorlarga ekin qoʻying, keyin botga ulang.';
 renderMsg();
}
const lum=h=>{const v=[1,3,5].map(j=>parseInt(h.substr(j,2),16)/255).map(c=>c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4));return .2126*v[0]+.7152*v[1]+.0722*v[2]};
const onC=h=>lum(h)>.197?'#22150b':'#fff';
function renderCal(){
 const now=(today.getMonth()+(today.getDate()-1)/31)/12*100,mine=new Set(S.rows);
 $('#cal').innerHTML='<div class="crow"><span></span><div class="mh">'+MS.map(m=>'<span>'+m+'</span>').join('')+'</div></div>'+KEYS.map(k=>{const c=CROPS[k];
  return '<div class="crow'+(mine.has(k)?' mine':'')+'"><span class="cn"><i class="dot" style="background:'+c.c+'"></i>'+c.n+'</span><div class="trk">'+c.win.map(w=>'<span class="bar" style="left:'+(w[0]/12*100)+'%;width:'+((w[1]-w[0])/12*100)+'%;background:'+c.c+';color:'+onC(c.c)+'" title="'+esc(w[2]+': '+mrange(w))+'">'+esc(w[2])+'</span>').join('')+'<i class="now" style="left:'+now+'%"></i></div></div>'}).join('');
}
/* ---------- ish rejasi: kunlik vazifalar, qatorlar holati, hosil, kasallik va zararkunandalar ---------- */
const TI={
 suv:'<path d="M12 3c3.6 5 6 8.1 6 11a6 6 0 0 1-12 0c0-2.9 2.4-6 6-11z"/>',
 hosil:'<path d="M4 10h16l-1.6 9.2a1 1 0 0 1-1 .8H6.6a1 1 0 0 1-1-.8z"/><path d="M8 10l3-6M16 10l-3-6"/>',
 tekshir:'<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
 dori:'<path d="M9 8h6v3l2 2v7a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-7l2-2z"/><path d="M10 8V5h4v3M14 5h3l1-1"/>',
 ogit:'<path d="M5 19c0-8 5-13 14-13 0 8-5 13-14 13z"/><path d="M5 19l7-7"/>',
 sovuq:'<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',
 issiq:'<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
 shamol:'<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3"/>',
 ekish:'<path d="M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-3.5 2.6-5.5 7-5.5 0 3.6-3 5.5-7 5.5z"/>',
 oy:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'};
const tico=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+(TI[k]||TI.oy)+'</svg>';
const LV=['past','oʻrta','yuqori'];
const STL={reja:'Rejada',osish:'Oʻsmoqda',hosil:'Hosil',tugadi:'Tugagan',sovuq:'Sovuq urgan',pishmaydi:'Oʻsmaydi'};
let WORK=null;
function workCtx(day){const f=APP.V[day],dn0=dnOfD(APP.V[0].d);
 const rows=S.rows.map((k,i)=>k?{i,k,pd:S.pd[i],len:AR(i)/AGRO.ROW_W}:null).filter(Boolean);
 const water=rows.filter(o=>APP.PL[o.i]&&APP.PL[o.i][day].w>0).map(o=>({i:o.i,k:o.k,l:APP.PL[o.i][day].w*AR(o.i)}));
 const P=AGRO.dayPlan({rows,unit:UN(),len:S.len,crops:CROPS,today:dn0,day,wx:wxAt,wxd:wxdAt,f,water,hours:HOURS,nowHr:new Date().getHours()});
 for(const t of P.tasks){t.key=t.kind+':'+t.title.replace(/, \d\d:\d\d.*$/,'');t.done=isDone(t,dn0+day);if(t.kind==='suv')t.rows=water.map(w=>w.i)}
 P.tasks.sort((a,b)=>a.done-b.done);return P}
/* bajarilgan ish: oʻgʻit, ekish va dorilash bir necha kun roʻyxatda turadi, shuning uchun belgi ham shuncha kun amal qiladi */
const DONED={ogit:4,ekish:4,dori:7};
const isDone=(t,dn)=>S.done.some(x=>x.k===t.key&&x.dn<=dn&&dn-x.dn<(DONED[t.kind]||1));
const notDemo=()=>{if(!S.demo)return true;toast('Bu namuna tomorqa. Belgilash uchun avval oʻz tomorqangizni tuzing. <button type="button" class="tb" data-fresh>Oʻz tomorqamni tuzish</button>');return false};
const taskBtn=t=>t.kind==='oy'?'':t.kind==='suv'?'<button type="button" class="tk" data-water="'+t.rows.join(',')+'">Sugʻordim</button>':'<button type="button" class="tk" data-done="'+esc(t.key)+'" data-kind="'+t.kind+'" aria-pressed="'+t.done+'">Bajarildi</button>';
function markWater(rs){if(!rs.length||!notDemo())return;snap();
 for(const i of rs){const p=APP.PL[i]&&APP.PL[i][0];S.wd[i]=TODAY;S.log.push({dn:TODAY,t:'suv',r:i,c:S.rows[i],v:p&&p.w>0?Math.round(p.w*AR(i)):0,x:'',h:1})}
 fix();save();sfx('splash',{bus:'sfx',volume:.5});refresh(false);
 toast('<b>Belgilandi: bugun sugʻorildi.</b> Keyingi sugʻorish shu kundan hisoblanadi. <button type="button" class="tb" data-undo>Ortga qaytarish</button>')}
function markDone(k,kd){if(!notDemo())return;snap();const on=S.done.some(x=>x.k===k&&TODAY-x.dn<(DONED[kd]||1));
 if(on){S.done=S.done.filter(x=>x.k!==k);S.log=S.log.filter(x=>!(x.k===k&&TODAY-x.dn<(DONED[kd]||1)))}
 else{S.done.push({k,dn:TODAY});S.log.push({dn:TODAY,t:LT[kd]?kd:'izoh',x:k.slice(k.indexOf(':')+1),k})}
 save();sfx('tick');refresh(false)}
document.addEventListener('click',e=>{const w=e.target.closest('[data-water]');if(w){markWater(w.dataset.water.split(',').map(Number).filter(i=>S.rows[i]));return}
 const d=e.target.closest('[data-done]');if(d)markDone(d.dataset.done,d.dataset.kind)});

let logAll=false;
function logUnit(){const u=LU[$('#ltype').value];$('#lvalf').hidden=!u;$('#lunit').textContent=u||'';$('#lsuv').hidden=$('#ltype').value!=='suv'}
function renderLog(){renderNatija();const sel=$('#lrow'),v=sel.value;
 sel.innerHTML='<option value="">Butun dala</option>'+S.rows.map((k,i)=>k?'<option value="'+i+'">'+(i+1)+'-'+UN()+', '+CROPS[k].n.toLowerCase()+'</option>':'').join('');sel.value=v;if(sel.selectedIndex<0)sel.value='';
 const y=today.getFullYear(),Y=S.log.filter(x=>AGRO.dDate(x.dn).getUTCFullYear()===y),sum=t=>Y.reduce((a,x)=>a+(x.t===t?+x.v||0:0),0),wd=new Set(Y.filter(x=>x.t==='suv').map(x=>x.dn)).size;
 const inc=sum('daromad'),exp=sum('xarajat');
 $('#lsum').innerHTML=[['Sugʻorilgan kunlar',nf(wd)],['Yigʻilgan hosil',nf(sum('hosil'),1)+' kg'],['Xarajat',nf(exp)+' soʻm'],['Daromad',nf(inc)+' soʻm'],['Farqi',(inc<exp?'−':'')+nf(Math.abs(inc-exp))+' soʻm']].map(([a,b])=>'<div><span>'+a+'</span><b>'+b+'</b></div>').join('');
 const L=S.log.map((x,j)=>({x,j})).sort((a,b)=>b.x.dn-a.x.dn||b.j-a.j),N=logAll?L.length:12;
 $('#llist').innerHTML=L.length?L.slice(0,N).map(({x,j})=>{const c=CROPS[x.c],u=LU[x.t];
  return '<li><time>'+AGRO.fd(+x.dn)+'</time><div><b>'+(LT[x.t]||LT.izoh)+(+x.v&&u?': '+nf(+x.v,x.t==='hosil'?1:0)+' '+u:'')+'</b>'+(c?'<span>'+(+x.r+1)+'-'+UN()+', '+c.n.toLowerCase()+'</span>':'')+(x.x?'<p>'+esc(x.x)+'</p>':'')+'</div><button type="button" class="lx" data-ldel="'+j+'" aria-label="Yozuvni oʻchirish">×</button></li>'}).join('')+
  (L.length>N?'<li class="lm"><button type="button" class="tb" data-lall>Hammasini koʻrsatish</button></li>':''):'<li class="lm"><p class="empty">Hali yozuv yoʻq. «Sugʻordim» yoki «Bajarildi» bosilganda bu yerga oʻzi yoziladi.</p></li>'}
/* suvni oʻlchash: chelak toʻlish vaqti va quyish davomiyligidan litr */
const suvCalc=()=>{const L=+$('#lch').value,s=+$('#lsek').value,m=+$('#lmin').value;if(L>0&&s>0&&m>0)$('#lval').value=Math.round(L/s*60*m)};
for(const q of ['#lch','#lsek','#lmin'])$(q).oninput=suvCalc;
/* mavsum natijasi: faqat yozilgan raqamlar. m - oʻlchangan suv, qolgani ilova hisobi boʻyicha belgilangan */
function natija(){const y=today.getFullYear(),Y=S.log.filter(x=>AGRO.dDate(x.dn).getUTCFullYear()===y),su=Y.filter(x=>x.t==='suv'),wm=su.filter(x=>x.m).reduce((a,x)=>a+(+x.v||0),0),wh=su.filter(x=>!x.m).reduce((a,x)=>a+(+x.v||0),0);
 const H={};let all=0;for(const x of Y)if(x.t==='hosil'&&+x.v>0){all+=+x.v;if(x.c&&CROPS[x.c]){const q=H[x.c]||(H[x.c]={kg:0,r:new Set()});q.kg+=+x.v;q.r.add(+x.r)}}
 const C=Object.keys(H).map(k=>{const A=[...H[k].r].reduce((a,i)=>a+(S.rows[i]===k?AR(i):0),0),f=(AGRO.RASMIY[k]||{}).fao;return{k,kg:H[k].kg,s:A>0?H[k].kg/A*100:0,f}});
 /* 1 kg ga suv: faqat hosili ham, suvi ham toʻliq oʻlchab yozilgan qatorlar; butun dalaga yozilgan boʻlsa umumiy hisob */
 let lk=0;const okv=x=>x.m&&+x.v>0,hs=Y.filter(x=>x.t==='hosil'&&+x.v>0);
 if(su.length&&all&&su.every(okv)&&(su.some(x=>x.r===undefined)||hs.some(x=>x.r===undefined)))lk=wm/all;
 else{let a=0,b=0;for(const r of new Set(hs.map(x=>x.r))){if(r===undefined)continue;const w=su.filter(x=>x.r===r);if(!w.length||!w.every(okv)||su.some(x=>x.r===undefined))continue;a+=w.reduce((q,x)=>q+ +x.v,0);b+=hs.filter(x=>x.r===r).reduce((q,x)=>q+ +x.v,0)}if(b)lk=a/b}
 return{y,wm,wh,all,C,lk,xar:Y.reduce((a,x)=>a+(x.t==='xarajat'?+x.v||0:0),0),n:su.length,area:S.rows.reduce((a,k,i)=>a+(k?AR(i):0),0)}}
APP.natija=natija;APP.field=()=>FL.cur;
function renderNatija(){const q=natija(),D=[];
 D.push(['Oʻlchangan suv',q.wm?nf(q.wm)+' litr':'–'],['Ilova hisobidagi suv',q.wh?nf(q.wh)+' litr':'–'],['Yigʻilgan hosil',q.all?nf(q.all,1)+' kg':'–'],['1 kg hosilga suv',q.lk?nf(q.lk)+' litr':'–']);
 $('#nsum').innerHTML=D.map(([a,b])=>'<div><span>'+a+'</span><b>'+b+'</b></div>').join('');
 $('#ntab').innerHTML=q.C.length?'<table class="ntab"><thead><tr><th>Ekin</th><th>Hosil</th><th>Sotixiga</th><th>Oʻzbekiston oʻrtachasi</th></tr></thead><tbody>'+q.C.map(c=>'<tr><td>'+CROPS[c.k].n+'</td><td>'+nf(c.kg,1)+' kg</td><td>'+(c.s?nf(c.s)+' kg':'–')+'</td><td>'+(c.f?nf(c.f[0]*100)+'–'+nf(c.f[1]*100)+' kg':'–')+'</td></tr>').join('')+'</tbody></table>':'<p class="empty">Hosilni qatorini tanlab yozing: har bir ekin boʻyicha natija shu yerda chiqadi.</p>'}
$('#ncopy').onclick=async()=>{const q=natija();if(!q.n&&!q.all){toast('Hali yozuv yoʻq.');return}
 const t=['Bogʻbon: '+q.y+'-yil mavsum natijasi',place()+', '+sotix(q.area),'Oʻlchangan suv: '+(q.wm?nf(q.wm)+' litr':'oʻlchanmagan'),'Ilova hisobidagi suv: '+nf(q.wh)+' litr','Yigʻilgan hosil: '+nf(q.all,1)+' kg'].concat(q.lk?['1 kg hosilga suv: '+nf(q.lk)+' litr']:[]).concat(q.C.map(c=>CROPS[c.k].n+': '+nf(c.kg,1)+' kg'+(c.s?', sotixiga '+nf(c.s)+' kg':'')+(c.f?' (Oʻzbekiston oʻrtachasi '+nf(c.f[0]*100)+'–'+nf(c.f[1]*100)+' kg, FAOSTAT 2020–2024)':''))).join('\n');
 try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({text:t});return}await navigator.clipboard.writeText(t);toast('Hisobot nusxalandi.')}catch(e){if(e&&e.name==='AbortError')return;const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();const ok=document.execCommand('copy');a.remove();toast(ok?'Hisobot nusxalandi.':'Nusxalab boʻlmadi.')}};
$('#ltype').innerHTML=['hosil','xarajat','daromad','suv','ogit','dori','ekish','izoh'].map(k=>'<option value="'+k+'">'+LT[k]+'</option>').join('');
$('#ltype').onchange=logUnit;logUnit();$('#ldate').value=isoDn(TODAY);$('#ldate').max=isoDn(TODAY);
$('#lform').onsubmit=e=>{e.preventDefault();if(!notDemo())return;const t=$('#ltype').value,v=LU[t]?parseFloat($('#lval').value.replace(',','.')):0,x=$('#ltext').value.trim().slice(0,300),r=$('#lrow').value,dv=Date.parse($('#ldate').value);
 if(LU[t]&&t!=='suv'&&!(v>0)){toast('Miqdorini kiriting.');$('#lval').focus();return}
 if(!LU[t]&&!x){toast('Izoh yozing.');$('#ltext').focus();return}
 const dn=isFinite(dv)?Math.min(TODAY,Math.round(dv/864e5)):TODAY;snap();const o={dn,t,v:v>0?v:0,x};if(t==='suv'&&v>0)o.m=1;
 if(r!==''){o.r=+r;o.c=S.rows[+r]}
 if(t==='suv')S.rows.forEach((k,i)=>{if(k&&(r===''||+r===i))S.wd[i]=Math.max(S.wd[i],dn)});
 S.log.push(o);fix();save();$('#lval').value='';$('#lmin').value='';$('#ltext').value='';$('#lrow').value='';refresh(false);toast('Kundalikka yozildi. <button type="button" class="tb" data-undo>Ortga qaytarish</button>')};
$('#llist').onclick=e=>{if(e.target.closest('[data-lall]')){logAll=true;renderLog();return}const b=e.target.closest('[data-ldel]');if(!b)return;
 snap();const x=S.log.splice(+b.dataset.ldel,1)[0];if(x&&x.k)S.done=S.done.filter(q=>!(q.k===x.k&&q.dn===x.dn));save();refresh(false);toast('Yozuv oʻchirildi. <button type="button" class="tb" data-undo>Ortga qaytarish</button>')};
APP.workCtx=workCtx;APP.isLive=()=>live;
function upcoming(dn){const out=[],y=today.getFullYear();
 for(const k of KEYS)for(const w of CROPS[k].win){const m=Math.floor(w[0]);let d=new Date(y,m,1+Math.round((w[0]-m)*30));if(d<today)d=new Date(y+1,m,d.getDate());
  const dd=Math.round((d-today)/864e5);if(dd<=120)out.push([dd,fd(d)+': '+CROPS[k].n.toLowerCase()+(/urugʻ/i.test(w[2])?' urugʻini koʻchatga sepish':' ekish boshlanadi ('+w[2].toLowerCase()+')')])}
 return out.sort((a,b)=>a[0]-b[0]).slice(0,5).map(x=>x[1])}
function renderWork(){
 const day=APP.day,f=APP.V[day],dn=dnOfD(f.d),P=workCtx(day);WORK=P;
 $('#wtitle').textContent=(day===0?'Bugun':day===1?'Ertaga':WD[f.d.getDay()])+', '+fd(f.d)+': nima qilish kerak';
 $('#wlead').textContent=place()+', '+deg(f.tn)+'…'+deg(f.tx)+', '+lab(f)+(f.pp!==undefined?', yogʻin ehtimoli '+Math.round(f.pp)+'%':'')+(f.rh?', namlik '+Math.round(f.rh)+'%':'')+'. Ish rejasi qatorlarning ekilgan sanasi, oʻsish bosqichi va ob-havoga qarab tuziladi; Telegram bot har kuni soat 6 da xuddi shu rejani yuboradi.';
 $('#tasks').innerHTML=P.tasks.map(t=>'<li class="k-'+t.kind+(t.done?' ok':'')+'"><time>'+esc(t.t||'Kun davomida')+'</time><span class="ti">'+tico(t.kind)+'</span><div><b>'+esc(t.title)+'</b><p>'+esc(t.text)+'</p>'+(day===0?taskBtn(t):'')+'</div></li>').join('');
 if(P.tasks.length<3){const nx=upcoming(dn);if(nx.length)$('#tasks').innerHTML+='<li class="k-ekish up"><time>Yaqinda</time><span class="ti">'+tico('ekish')+'</span><div><b>Keyingi ekish ishlari</b><p>'+nx.map(x=>esc(x)).join('<br>')+'</p></div></li>'}
 renderHours(day);
 $('#rowcards').innerHTML=P.infos.length?P.infos.map(({r,I})=>rowCard(r,I,dn)).join(''):'<p class="empty">Tomorqada qatorlarga ekin qoʻying: har bir qator uchun oʻsish bosqichi, hosil vaqti va oʻgʻit jadvali shu yerda chiqadi.</p>';
 renderHarvest(P.infos,dn);renderRisks(P.infos);renderSum(day===0?P:workCtx(0));
}
/* Bugun sahifasi: qisqa xulosa, batafsili boshqa sahifalarda */
function renderSum(P){const dn=TODAY,f=APP.V[0];
 const tl=P.tasks.slice(0,4);
 $('#stasks').innerHTML=(tl.length?tl.map(t=>'<li class="k-'+t.kind+(t.done?' ok':'')+'"><time>'+esc(t.t||'Kun davomida')+'</time><span class="ti">'+tico(t.kind)+'</span><div><b>'+esc(t.title)+'</b>'+taskBtn(t)+'</div></li>').join(''):'<li><span></span><span class="ti">'+tico('oy')+'</span><div><b>Bugun maxsus ish yoʻq</b></div></li>')+
  '<li style="display:block;padding:0"><a class="more" href="#ishlar">'+(P.tasks.length>tl.length?'Yana '+(P.tasks.length-tl.length)+' ta ish va batafsil tushuntirish':'Batafsil ish rejasi va soatlik prognoz')+'</a></li>';
 const wr=S.rows.map((k,i)=>k&&APP.PL[i]&&APP.PL[i][0].w>0?i+1:0).filter(Boolean);
 const inf=P.infos,hv=inf.filter(o=>o.I.T.status==='hosil'),fut=inf.filter(o=>o.I.T.first&&o.I.T.first>dn).sort((a,b)=>a.I.T.first-b.I.T.first);
 const cn=k=>CROPS[k].n.toLowerCase(),uniq=a=>[...new Set(a)];
 const rk={};for(const o of inf)for(const x of o.I.R)if(!rk[x.id]||rk[x.id].lv<x.lv)rk[x.id]=x;const rs=Object.values(rk).sort((a,b)=>b.lv-a.lv);
 const tile=(cls,href,ic,b,sm)=>'<a class="tile '+cls+'" href="#'+href+'">'+ic+'<b>'+esc(b)+'</b><small>'+esc(sm)+'</small></a>';
 $('#sumh').textContent='Bugun, '+fd(f.d)+': nima qilamiz';
 $('#tiles').innerHTML=
  tile('t-suv','tomorqa',tico('suv'),wr.length?wr.length+' ta '+UN()+'ni sugʻoring':'Sugʻorish kerak emas',wr.length?'Qatorlar: '+wr.join(', ')+'. Miqdori Tomorqa sahifasida':(S.rows.some(Boolean)?'Tuproqda namlik yetarli':'Avval Tomorqa sahifasida ekin qoʻying'))+
  tile('t-hosil','hosil',tico('hosil'),hv.length?'Hosil yigʻish vaqti':fut.length?'Hosil '+AGRO.fd(fut[0].I.T.first):'Hosil kutilmaydi',hv.length?uniq(hv.map(o=>cn(o.r.k))).join(', '):fut.length?cn(fut[0].r.k)+(fut[0].I.T.first-dn>0?', '+(fut[0].I.T.first-dn)+' kundan keyin':''):'Ekilgan sanani kiriting')+
  tile('t-xavf','himoya',tico('dori'),rs.length?rs.length+' ta xavf, '+LV[rs[0].lv]:'Xavf yoʻq',rs.length?rs.slice(0,2).map(x=>x.n).join(', '):'Kasallik va zararkunanda belgisi kutilmaydi')+
  tile('t-bot','bot','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4 3 11l6 2 2 6 3-4 4 3z"/><path d="m9 13 7-5"/></svg>','Har kuni soat 6 da','Shu rejani Telegramga yuboramiz')
}

/* ---------- «Ekinim saytdagidek oʻsmayapti»: sabab, nima qilish, rejani haqiqatga moslash ---------- */
const LAGQ=[['unmadi','Hali unib chiqmadi'],['sekin','Kichkina, ortda qolyapti'],['sariq','Barglari sargʻaygan'],['gul','Gullamayapti yoki meva tugmayapti'],['soluv','Soʻlib qolyapti']];
function lagBox(i,st){return '<details class="lag"><summary>Tomorqamdagi ekin bunday emas</summary><p class="lagp">Saytdagi hisob oʻrtacha ob-havo va parvarishga asoslangan. Sizdagi holatni tanlang: sababini va nima qilishni aytamiz.</p><div class="lagq">'+
 LAGQ.filter(q=>st==='osish'||q[0]!=='unmadi').map(q=>'<button type="button" class="tb" data-lag="'+q[0]+'" data-i="'+i+'">'+q[1]+'</button>').join('')+'</div><div class="laga" aria-live="polite"></div></details>'}
function lagEvidence(i){const k=S.rows[i],c=CROPS[k];let cold=0,hot=0,rain=0,n=0;
 for(let d=TODAY-14;d<TODAY;d++){const w=wxdAt(d);if(!w)continue;n++;if((w.tx+w.tn)/2<c.tmin)cold++;if(w.tx>=35)hot++;rain+=w.pr||0}
 return n?{cold,hot,rain:Math.round(rain),n}:null}
function lagAnswer(kind,i){const k=S.rows[i],c=CROPS[k],cn=c.n.toLowerCase(),ev=lagEvidence(i),cuc=['bodring','qovoq','tarvuz'].includes(k);
 const why=[],todo=[];
 const coldTxt=ev&&ev.cold?'Soʻnggi 2 haftada '+ev.cold+' kun havo '+cn+' uchun sovuq boʻldi (oʻrtacha +'+c.tmin+'° dan past): oʻsish sekinlashadi.':'';
 const hotTxt=ev&&ev.hot?'Soʻnggi 2 haftada '+ev.hot+' kun +35° dan issiq boʻldi.':'';
 if(kind==='unmadi'){coldTxt&&why.push(coldTxt);why.push('Tuproq quruq yoki ustida qatqaloq (qattiq poʻst) bor.','Urugʻ juda chuqur ekilgan: chuqurlik urugʻ kattaligidan 2–3 barobar boʻlishi kerak.','Urugʻ eski yoki sifatsiz.');
  todo.push('Qator ustini har kuni yengil namlang, qatqaloqni ehtiyotlab yumshating.','Yana 7–10 kun kuting. Chiqmasa, qayta eking.','Urugʻni sinang: 10 ta urugʻni nam salfetkaga oʻrab, iliq joyda 5–7 kun saqlang. 7 tadan kami unsa, yangi urugʻ oling.')}
 if(kind==='sekin'){coldTxt&&why.push(coldTxt);why.push('Azot yetishmaydi: barglar och-yashil va mayda.','Suv kam yoki aksincha koʻp.','Begona oʻt bor yoki juda zich ekilgan.','Quyosh kam: kuniga 6 soatdan kam tushadi.');
  todo.push('Begona oʻtni oʻting, zich joylarni siyraklashtiring.','Oziqlantiring: 10 litr suvga 15–20 g ammiakli selitra yoki mol goʻngi eritmasi (1:10), tupiga 0,5–1 litr.','Barmoqni tuproqqa 5 sm tiqib koʻring: nam boʻlsin, lekin botqoq emas.')}
 if(kind==='sariq'){why.push('Faqat pastki eski barglar sargʻaysa: azot yetishmaydi yoki koʻp sugʻorilgan.','Yosh barglar sargʻayib, tomirlari yashil qolsa: temir yetishmaydi (shoʻr yoki ohakli tuproqda koʻp boʻladi).','Bargda dogʻ yoki gʻubor boʻlsa: kasallik.');
  todo.push('Egatda suv turib qolmasin, sugʻorishni kamaytiring.','Azot bering (yuqoridagi meʼyorda) yoki temirli oʻgʻitni barg orqali, yorliqdagi meʼyorda seping.','Dogʻ boʻlsa, Himoya sahifasida belgilarini solishtiring.')}
 if(kind==='gul'){hotTxt&&why.push(hotTxt+' Issiqda gul toʻkilib ketadi.');why.push('Azot haddan koʻp: barg koʻp, gul kam.','Kechalar +12° dan sovuq.','Suv notekis berilgan.');cuc&&why.push('Changlatadigan ari va hasharotlar kam.');
  todo.push('Azotli oʻgʻitni toʻxtating, fosfor va kaliy bering (superfosfat, kaliy sulfat).','Ertalab sugʻoring, jaziramada soyabon toʻr torting.');
  k==='pomidor'&&todo.push('Gullash paytida ertalab tupni yengil silkiting: gul changlanadi.');cuc&&todo.push('Ertalab erkak gul changini moʻyqalam bilan urgʻochi gulga (tagida kichik meva bor) surting.')}
 if(kind==='soluv'){hotTxt&&why.push(hotTxt);why.push('Kunduzi soʻlib, kechqurun tiklansa: suv kam yoki ildiz qizib ketgan.','Kechqurun ham soʻlik tursa: ildiz chirishi, fuzarioz yoki ildiz zararkunandasi (medvedka).','Koʻp sugʻorish ham ildizni boʻgʻadi.');
  todo.push('Tuproqni tekshiring: quruq boʻlsa chuqur sugʻoring va somon bilan mulchalang; hoʻl boʻlsa sugʻorishni toʻxtating.','Kasal tupni ildizi bilan olib tashlang, joyiga kul seping.','Belgilarni Himoya sahifasida solishtiring.')}
 const li=a=>a.map(x=>'<li>'+esc(x)+'</li>').join('');
 return '<h4>Sabablari boʻlishi mumkin</h4><ul>'+li(why)+'</ul><h4>Nima qilish kerak</h4><ul>'+li(todo)+'</ul>'+
  '<h4>Rejani tomorqangizga moslash</h4><p>Ekiningiz saytdagidan ortda boʻlsa, hisobni suring: hosil, oʻgʻit va sugʻorish sanalari shunga qarab qayta hisoblanadi.</p><div class="lagq">'+
  '<button type="button" class="tb" data-shift="7" data-i="'+i+'">1 hafta ortda</button><button type="button" class="tb" data-shift="14" data-i="'+i+'">2 hafta ortda</button><button type="button" class="tb" data-shift="21" data-i="'+i+'">3 hafta ortda</button>'+
  (kind==='unmadi'||kind==='soluv'?'<button type="button" class="tb" data-dead="'+i+'">Nobud boʻldi, qatorni boʻshatish</button>':'')+'</div>'}
let toastT=0;function toast(html,ms){const t=$('#toast');if(!t)return;t.innerHTML=html;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true},ms||6000)}
APP.toast=toast;
$('#rowcards').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.lag){const box=b.closest('.lag');for(const x of box.querySelectorAll('[data-lag]'))x.setAttribute('aria-pressed',x===b);box.querySelector('.laga').innerHTML=lagAnswer(b.dataset.lag,+b.dataset.i);sfx('tick');return}
 if(b.dataset.shift){const i=+b.dataset.i,n=+b.dataset.shift;snap();S.pd[i]+=n;save();TL={};refresh(false);const T=tlAt(i,TODAY);
  toast('<b>'+(i+1)+'-'+UN()+' rejasi '+n/7+' hafta surildi.</b> '+(T.first?'Endi hosil ~'+AGRO.fd(T.first)+'.':'')+' <button type="button" class="tb" data-undo>Ortga qaytarish</button>');return}
 if(b.dataset.dead!=null){const i=+b.dataset.dead;if(!confirm((i+1)+'-'+UN()+' boʻshatiladi. Keyin boshqa ekin yoki qayta ekish mumkin.'))return;snap();S.rows[i]='';fix();save();refresh(true);toast('<b>'+(i+1)+'-'+UN()+' boʻshatildi.</b> Qayta ekish uchun Tomorqa sahifasida qatorni tanlang. <button type="button" class="tb" data-undo>Ortga qaytarish</button>')}});
document.addEventListener('click',e=>{if(e.target.closest('#toast [data-undo]')){$('#undo').click();$('#toast').hidden=true}});
/* vazirlik meʼyori: ekin kartasida manbasi bilan */
const offDd=k=>{const o=AGRO.RASMIY[k];if(!o||!o.src)return '<dt>Meʼyor</dt><dd>Vazirlikning ochiq tavsiyasida raqam topilmadi, oʻgʻit miqdori taxminiy.</dd>';
 const b=[];if(o.txt)b.push('Gektariga sof holda '+o.txt+' kg');if(o.gong)b.push('goʻng '+o.gong.join('–')+' tonna');if(o.suv)b.push('mavsumda '+o.suv+' marta sugʻorish');if(o.oraliq)b.push(o.oraliq+' sugʻorish');if(o.m3)b.push('har safar '+o.m3+' m³/ga');if(o.sx)b.push('ekish sxemasi '+o.sx);
 return '<dt>Meʼyor</dt><dd>'+esc(b.join('; '))+'. <a href="'+o.src+'" target="_blank" rel="noopener">agro.uz</a></dd>'};
function rowCard(r,I,dn){const c=CROPS[r.k],T=I.T,st=T.status,a=AGRO.A[r.k];
 const s0=T.pd,e0=T.first?T.end:Math.max(T.pd+90,dn),span=Math.max(1,e0-s0),pos=v=>clamp((v-s0)/span*100,0,100);
 const hs=T.first?pos(T.first):100,nowP=pos(dn);
 const nf=I.nextF,risk=I.R;
 return '<article class="rc st-'+st+'"><header><i class="dot" style="background:'+c.c+'"></i><b>'+(r.i+1)+'-'+UN()+', '+c.n.toLowerCase()+(S.cnt[r.i]>1?' <small>('+S.cnt[r.i]+' egat, '+sotix(AR(r.i))+')</small>':'')+'</b><span class="tag">'+STL[st]+'</span></header>'+
  '<div class="prog" role="img" aria-label="'+esc(AGRO.fd(T.pd)+' ekilgan'+(T.first?', hosil '+AGRO.fdr(T.first,T.end):''))+'"><span class="grow" style="width:'+hs+'%"></span>'+(T.first?'<span class="hv" style="left:'+hs+'%;width:'+(100-hs)+'%;background:'+c.c+'"></span>':'')+(dn>=s0&&dn<=e0?'<i class="now" style="left:'+nowP+'%"></i>':'')+'</div>'+
  '<div class="pl"><span>'+AGRO.fd(T.pd)+'</span>'+(T.first?'<span>'+AGRO.fdr(T.first,T.end)+'</span>':'')+'</div>'+
  '<p class="sx">'+esc(AGRO.statusText(I,c))+'</p>'+
  '<label class="field">Ekilgan sana: <b>'+AGRO.fd(T.pd)+' '+AGRO.dDate(T.pd).getUTCFullYear()+'</b><input type="date" data-pd="'+r.i+'" value="'+isoDn(T.pd)+'" aria-label="Ekilgan sanani oʻzgartirish"></label>'+
  '<dl><dt>Hosil</dt><dd>'+esc(AGRO.harvestText(I,dn))+' <small>('+AGRO.kg(I.Y.area)+' m². '+((AGRO.RASMIY[r.k]||{}).fao?'Oʻzbekiston oʻrtachasi, FAOSTAT 2020–2024':'Rasmiy statistika yoʻq, taxminiy')+': sotixiga '+Math.round(I.Y.full[0]/I.Y.area*100)+'–'+Math.round(I.Y.full[1]/I.Y.area*100)+' kg)</small></dd>'+
  '<dt>Oʻgʻit</dt><dd>'+(nf?'<b>'+esc((nf.dn<=dn+1&&nf.dn>=dn-2?'Hozir: ':AGRO.fd(nf.dn)+': ')+nf.name)+'</b>, '+esc(AGRO.fertText(nf)+' ('+nf.note+')'):(st==='reja'?esc('Ekishdan oldin: '+AGRO.fertText(I.F.find(e=>e.pre)||{items:[]})):'Bu mavsumda oʻgʻit qolmadi'))+'</dd>'+
  offDd(r.k)+'<dt>Xavf</dt><dd>'+(risk.length?risk.slice(0,3).map(x=>esc(x.n)+' <span class="lv lv'+x.lv+'">'+LV[x.lv]+'</span>').join(', '):'Hozircha xavf yoʻq')+'</dd></dl>'+(st==='osish'||st==='hosil'?lagBox(r.i,st):'')+'</article>';
}
function renderHours(day){const el=$('#hours');
 if(!HOURS||day>1){el.innerHTML='<p class="empty">'+(HOURS?'Soatlik prognoz bugun va ertaga uchun chiqadi.':'Soatlik prognoz jonli ob-havo yuklanganda chiqadi.')+'</p>';return}
 const dn=dnOfD(APP.V[day].d),nh=day===0?new Date().getHours():0,H=HOURS;
 const idx=H.map((h,i)=>i).filter(i=>H[i].dn===dn&&H[i].hr>=nh);
 const sw=AGRO.sprayWindow(H,dn,day===0?nh:0);
 el.innerHTML='<p class="hl"><b>Dorilash uchun qulay soatlar</b> belgilangan: yomgʻirsiz, shamol 4 m/s dan past, +8…+28°. '+(sw&&!sw.none?'Eng yaqini: '+(sw.dn===dn?'':sw.dn===TODAY+1?'ertaga ':AGRO.fd(sw.dn)+' ')+AGRO.hh(sw.h1)+'–'+AGRO.hh(sw.h2)+'.':'Yaqin 2 kunda qulay vaqt yoʻq.')+'</p><div class="scroll"><ol class="hrs">'+
  idx.map(i=>{const h=H[i],ok=AGRO.sprayOk(H,i);return '<li'+(ok?' class="ok"':'')+'><time>'+AGRO.hh(h.hr)+'</time><b>'+deg(h.t)+'</b><span class="pp" title="Yogʻin ehtimoli">'+Math.round(h.pp)+'%</span><span>'+r1(h.w)+' m/s</span>'+(ok?'<small>qulay</small>':'')+'</li>'}).join('')+'</ol></div>';
}
function renderHarvest(infos,dn){const el=$('#hchart');
 const by={};for(const {r,I} of infos){if(!I.T.first)continue;(by[r.k]=by[r.k]||[]).push({r,I})}
 /* kelgusi hosil boʻlsa, oʻshani koʻrsatamiz; boʻlmasa oʻtgan mavsumni */
 for(const k in by){const fut=by[k].filter(o=>o.I.T.end>=dn);if(Object.values(by).some(v=>v.some(o=>o.I.T.end>=dn)))by[k]=fut;if(!by[k].length)delete by[k]}
 const ks=Object.keys(by);if(!ks.length){el.innerHTML='<p class="empty">Hosil vaqti hisoblanadigan ekin yoʻq. Qatorga ekin qoʻyib, ekilgan sanani kiriting.</p>';return}
 const all=ks.flatMap(k=>by[k]),fe=Math.max(...all.map(o=>o.I.T.end)),fs=fe>=dn?Math.min(dn,...all.map(o=>o.I.T.first)):Math.min(...all.map(o=>o.I.T.first));
 const past=fe<dn,wk0=fs-((fs+3)%7),NW=clamp(Math.ceil((fe-wk0+1)/7),1,30);
 const data=ks.map(k=>{const w=[];for(let j=0;j<NW;j++){const a=wk0+j*7;let lo=0,hi=0;for(const {I} of by[k]){const sh=AGRO.share(I.T,a,a+7);lo+=I.Y.full[0]*sh;hi+=I.Y.full[1]*sh}w.push([lo,hi])}
  return{k,rows:by[k].map(o=>o.r.i+1),w,lo:by[k].reduce((s,o)=>s+o.I.Y.lo,0),hi:by[k].reduce((s,o)=>s+o.I.Y.hi,0)}});
 const mx=Math.max(...data.flatMap(d=>d.w.map(x=>(x[0]+x[1])/2)),.1),BW=22,G=2,W=NW*(BW+G),Hh=46;
 const tx=dn>=wk0&&dn<wk0+NW*7?((dn-wk0)/7)*(BW+G):-1;
 let months='';for(let j=0;j<NW;j++){const d=AGRO.dDate(wk0+j*7);if(j===0||d.getUTCDate()<=7)months+='<text x="'+(j*(BW+G)+2)+'" y="12">'+MS[d.getUTCMonth()]+'</text>'}
 el.innerHTML=(past?'<p class="hl">Bu mavsum hosili yigʻib boʻlingan. Keyingi mavsum uchun qatorlarga yangi ekish sanasini kiriting.</p>':'')+
  '<div class="hc">'+data.map(d=>{const c=CROPS[d.k];
  return '<div class="hrow"><div class="hn"><b>'+c.n+'</b><span>'+d.rows.join(', ')+'-'+UN()+'</span><span>jami '+AGRO.kgr(d.lo,d.hi)+' kg</span></div><div class="scroll"><svg viewBox="0 0 '+W+' '+Hh+'" width="'+W+'" height="'+Hh+'" role="img" aria-label="'+esc(c.n+' haftalik hosil')+'">'+
   d.w.map((x,j)=>{const v=(x[0]+x[1])/2;if(v<.05)return '';const h=Math.max(3,v/mx*(Hh-4)),a=wk0+j*7;
    return '<rect class="hb" x="'+j*(BW+G)+'" y="'+(Hh-h)+'" width="'+BW+'" height="'+h+'" rx="4" fill="'+c.c+'" data-t="'+esc(c.n+', '+AGRO.fdr(a,a+6)+': '+AGRO.kgr(x[0],x[1])+' kg')+'"><title>'+esc(c.n+', '+AGRO.fdr(a,a+6)+': '+AGRO.kgr(x[0],x[1])+' kg')+'</title></rect>'}).join('')+
   (tx>=0?'<line x1="'+tx+'" x2="'+tx+'" y1="0" y2="'+Hh+'" class="tl"/>':'')+'</svg></div></div>'}).join('')+
  '<div class="hrow ax"><div class="hn"></div><div class="scroll"><svg viewBox="0 0 '+W+' 16" width="'+W+'" height="16" aria-hidden="true">'+months+'</svg></div></div></div>'+
  '<p class="note">Ustun: haftalik hosil (kg), Oʻzbekistondagi oʻrtacha hosildorlik (FAOSTAT 2020–2024) boʻyicha hisob. '+(tx>=0?'Chiziq: bugun. ':'')+'Ustunni bosing yoki ustiga olib boring: oraliq chiqadi.</p>'+
  '<details class="tbl"><summary>Jadval koʻrinishida</summary><div class="scroll"><table><thead><tr><th>Hafta</th>'+data.map(d=>'<th>'+CROPS[d.k].n+', kg</th>').join('')+'</tr></thead><tbody>'+
  Array.from({length:NW},(_,j)=>j).filter(j=>data.some(d=>(d.w[j][0]+d.w[j][1])/2>=.05)).map(j=>'<tr><td>'+AGRO.fdr(wk0+j*7,wk0+j*7+6)+'</td>'+data.map(d=>'<td>'+((d.w[j][0]+d.w[j][1])/2>=.05?AGRO.kgr(d.w[j][0],d.w[j][1]):'')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></details>';
}
const tip=document.createElement('div');tip.className='htip';tip.hidden=true;document.body.appendChild(tip);
const showTip=e=>{const b=e.target.closest&&e.target.closest('.hb');if(!b){tip.hidden=true;return}tip.textContent=b.dataset.t;tip.hidden=false;
 const r=b.getBoundingClientRect();tip.style.left=clamp(r.left+r.width/2-tip.offsetWidth/2,8,innerWidth-tip.offsetWidth-8)+'px';tip.style.top=(r.top-tip.offsetHeight-8)+'px'};
$('#hchart').addEventListener('pointerover',showTip);$('#hchart').addEventListener('click',showTip);$('#hchart').addEventListener('pointerleave',()=>{tip.hidden=true});
addEventListener('scroll',()=>{tip.hidden=true},{passive:true});
/* dori meʼyori: tanlangan boʻlaklar maydoniga bir marta sepish uchun aniq miqdor */
function doseHtml(x){const ids=AGRO.DOSE[x.id]||[];if(!ids.length)return'';const rows=[...new Set(x.lv?x.hot:x.rows)].map(n=>n-1);
 return '<dt>Dori meʼyori</dt><dd>'+ids.map(id=>{let Lt=0;const it={};let P=null;for(const i of rows){const nd=AGRO.prepNeed(id,S.rows[i],AR(i));if(!nd)continue;P=nd.P;Lt+=nd.L;for(const [n,q] of nd.items)it[n]=(it[n]||0)+q}
  if(!P)return'';const per=P.items&&P.items.length?P.items.map(([n,q])=>n+' '+q+' g').join(' + ')+' 10 litr suvga':'';
  return '<b>'+esc(P.n)+'</b>'+(per?': '+esc(per):'')+'. '+(Lt?'Sizning '+rows.map(i=>i+1).join(', ')+'-'+UN()+'ingizga bir marta: ~'+Math.round(Lt)+' L eritma'+(Object.keys(it).length?' ('+Object.entries(it).map(([n,q])=>n+' '+AGRO.g(q)).join(', ')+')':'')+'. ':Object.keys(it).length?'Kerak: '+Object.entries(it).map(([n,q])=>n+' '+AGRO.g(q)).join(', ')+'. ':'')+(P.how?esc(P.how)+'. ':'')+(P.wait?'Kutish muddati: '+esc(P.wait)+'.':'')}).filter(Boolean).join('<br>')+'</dd>'}
function renderRisks(infos){const el=$('#risks'),seen={};
 for(const {r,I} of infos){const a=AGRO.A[r.k],act=I.T.status==='osish'||I.T.status==='hosil';
  for(const [type,ids,src] of [['kasallik',a.dis,AGRO.DIS],['zararkunanda',a.pest,AGRO.PEST]])for(const id of ids){
   const x=seen[id]||(seen[id]={id,type,d:src[id],rows:[],hot:[],lv:0});x.rows.push(r.i+1);const cur=I.R.find(q=>q.id===id);if(cur&&act){x.lv=Math.max(x.lv,cur.lv);x.hot.push(r.i+1)}}}
 const L=Object.values(seen).sort((a,b)=>b.lv-a.lv||a.d.n.localeCompare(b.d.n));
 const on=L.filter(x=>x.lv),off=L.filter(x=>!x.lv),item=x=>'<details'+(x.lv>1?' open':'')+'><summary><span class="lv lv'+x.lv+'">'+(x.lv?'xavf '+LV[x.lv]:'hozir xavf yoʻq')+'</span><b>'+esc(x.d.n)+'</b><small>'+(x.type==='kasallik'?'kasallik':'zararkunanda')+', '+[...new Set(x.lv?x.hot:x.rows)].join(', ')+'-'+UN()+'</small></summary>'+
  '<dl><dt>Alomati</dt><dd>'+esc(x.d.sign)+'</dd><dt>Davolash</dt><dd>'+esc(x.d.treat)+'</dd>'+doseHtml(x)+(x.d.prev?'<dt>Oldini olish</dt><dd>'+esc(x.d.prev)+'</dd>':'')+'</dl></details>';
 el.innerHTML=L.length?(on.length?on.map(item).join(''):'<p class="empty">Yaqin kunlarda ekinlaringiz uchun kasallik yoki zararkunanda xavfi yoʻq. Isib ketishi bilan (odatda aprel–may) shira, kolorado qoʻngʻizi va qoʻziqorin kasalliklari chiqadi: xavf boʻlsa, shu yerda va Telegram botda ogohlantiramiz.</p>')+
  (off.length?'<details class="more"><summary><b>Ekinlaringizga xos boshqa kasallik va zararkunandalar</b><small>'+off.length+' ta, hozir xavf yoʻq</small></summary><div class="risks">'+off.map(item).join('')+'</div></details>':'')+
  '<p class="note">Kimyoviy preparatlarni faqat yorliqdagi meʼyorda, qoʻlqop va niqob bilan, shamolsiz paytda seping. Oxirgi sepishdan hosilgacha kutish muddati yorliqda yozilgan.</p>':'<p class="empty">Qatorlarga ekin qoʻyilgach, ularga xos kasallik va zararkunandalar shu yerda chiqadi.</p>';
}
function renderMsg(){const P=workCtx(0),f0=APP.V[0];
 $('#msg').innerHTML='<div class="h">Bogʻbon</div>Xayrli tong! Bugun '+esc(short())+'da '+deg(f0.tn)+'…'+deg(f0.tx)+', '+lab(f0)+'.<br>'+P.tasks.slice(0,4).map(t=>(t.t?'<b>'+esc(t.t.split('–')[0])+'</b> ':'')+esc(t.title)).join('<br>')+'<div class="tm">06:00</div>'}
$('#rowcards').addEventListener('change',e=>{const inp=e.target.closest('input[data-pd]');if(!inp||!inp.value)return;S.demo=false;const i=+inp.dataset.pd,v=Math.round(Date.parse(inp.value)/864e5);if(!isFinite(v))return;
 snap();S.pd[i]=v;save();sfx('tick');refresh(false)});
/* joylashuv: GPS bo'yicha aniq nuqta ob-havosi */
$('#geo').onclick=()=>{const n=$('#geonote');if(!navigator.geolocation){n.textContent='Brauzer joylashuvni aniqlay olmaydi.';return}
 n.textContent='Joylashuv aniqlanmoqda…';
 navigator.geolocation.getCurrentPosition(p=>{const id=geoId(p.coords.latitude,p.coords.longitude),c=cityById(id);
  if(!c){n.textContent='Joylashuv Oʻzbekistondan tashqarida. Roʻyxatdan tumanni tanlang.';return}
  S.city=id;save();n.textContent='Ob-havo aniq nuqtangiz uchun olinadi (eng yaqin tuman: '+c.near+').';sfx('tick');loadCity()},
  err=>{n.textContent=err.code===1?'Joylashuvga ruxsat berilmadi. Roʻyxatdan tumanni tanlang.':'Joylashuvni aniqlab boʻlmadi. Roʻyxatdan tumanni tanlang.'},{enableHighAccuracy:true,timeout:20000,maximumAge:6e5})};
let lastKind='';
function refresh(build,growRows){
 document.documentElement.classList.toggle('isdemo',!!S.demo);
 APP.V=FC;
 plan();renderWeek();renderRows();renderAdvice();renderWork();renderLog();renderCal();if(APP.renderCalc)APP.renderCalc();if(APP.extra)APP.extra();
 const f=APP.V[APP.day];paintSky();setPrecip(APP.mode==='now'&&APP.day===0&&NOW&&f.type!==NOW.type?{...f,type:NOW.type}:f);
 const k=kind(f);if(k!==lastKind){lastKind=k;ambience()}
 if(APP.G){if(build)APP.G.build();APP.G.setDay();if(growRows)APP.G.grow(growRows)}
 if(wcount(APP.day)&&build)sfx('splash',{bus:'sfx',volume:.5});
}
APP.refresh=refresh;

/* ---------- harakatlar ---------- */
function toggle(i){lastMsg='';APP.sel.has(i)?APP.sel.delete(i):APP.sel.add(i);sfx('tick');renderRows();if(APP.G)APP.G.setDay()}
APP.toggle=toggle;
$('#rows').onclick=e=>{const b=e.target.closest('.rb');if(b)toggle(+b.dataset.r)};
let lastMsg='';
const mposOf=d=>d.getMonth()+(d.getDate()-1)/31;
function seasonNote(k){const c=CROPS[k],m=mposOf(today),ow=c.win.filter(w=>!/urugʻ/i.test(w[2]));
 if(ow.some(w=>m>=w[0]-.5&&m<=w[1]+.5))return'';
 return' Diqqat: '+c.n.toLowerCase()+' hozir ochiq yerga ekilmaydi (ekish: '+ow.map(w=>mrange(w)).join(', ')+'). Issiqxona yoki koʻchat boʻlsa, mumkin; aks holda sana keyingi mavsumga qoʻyiladi.'}
$('#crops').onclick=e=>{const b=e.target.closest('.cb');if(!b)return;if(!APP.sel.size){lastMsg='';$('#status').innerHTML='<b>Avval qatorni tanlang:</b> yuqoridagi roʻyxatdan qator raqamini bosing.';$('#rows').classList.remove('nudge');void $('#rows').offsetWidth;$('#rows').classList.add('nudge');return}snap();const rs=[...APP.sel];const pv=$('#pdate').value,pdn=pv?Math.round(Date.parse(pv)/864e5):null;for(const i of rs){S.rows[i]=b.dataset.c;S.pd[i]=b.dataset.c?(pdn!=null&&isFinite(pdn)?pdn:AGRO.defaultPd(b.dataset.c,CROPS[b.dataset.c],TODAY)):null}const ck=b.dataset.c;lastMsg=ck?'<b>'+rs.sort((a,b)=>a-b).map(i=>i+1).join(', ')+'-'+UN()+'ga '+CROPS[ck].n.toLowerCase()+' qoʻyildi</b>, ekilgan sana '+AGRO.fd(S.pd[rs[0]])+'.'+esc(seasonNote(ck))+' Xato boʻlsa, «Ortga qaytarish» ni bosing.':'<b>'+rs.map(i=>i+1).join(', ')+'-'+UN()+' boʻshatildi.</b>';APP.sel.clear();save();sfx('plant',{bus:'sfx'});refresh(true,rs)};
const selBy=fn=>{APP.sel=new Set(S.rows.map((_,i)=>i).filter(fn));sfx('tick');renderRows();if(APP.G)APP.G.setDay()};
$('#sAll').onclick=()=>selBy(()=>true);$('#sOdd').onclick=()=>selBy(i=>i%2===0);$('#sEven').onclick=()=>selBy(i=>i%2===1);$('#sNone').onclick=()=>selBy(()=>false);
$('#undo').onclick=()=>{if(!undo.length)return;S={...JSON.parse(undo.pop()),city:S.city};fix();APP.sel.clear();save();refresh(true)};
$('#demo').onclick=()=>{if(!S.demo&&S.rows.some(Boolean)&&!confirm('Hozirgi rejangiz namuna bilan almashtiriladi. «Ortga qaytarish» bilan qaytarish mumkin. Davom etamizmi?'))return;snap();S={...JSON.parse(JSON.stringify(DEMO)),city:S.city};fix();APP.sel.clear();lastMsg='<b>Namuna reja qoʻyildi.</b>';save();refresh(true,S.rows.map((_,i)=>i))};
function fresh(){snap();S.rows=S.rows.map(()=>'');S.pd=S.rows.map(()=>null);S.demo=false;fix();APP.sel=new Set([0]);lastMsg='';save();refresh(true);
 if(APP.page!=='tomorqa')location.hash='tomorqa';setTimeout(()=>{const r=$('#rows');if(r)r.scrollIntoView({block:'center'})},60)}
$('#clear').onclick=()=>{if(S.rows.some(Boolean)&&!S.demo&&!confirm('Barcha qatorlar boʻshatiladi. «Ortga qaytarish» bilan qaytarish mumkin. Davom etamizmi?'))return;fresh()};
document.addEventListener('click',e=>{const cp=e.target.closest('[data-copy]');if(cp){const t=cp.dataset.copy;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Kod nusxalandi. Botga xabar qilib yuboring.',4000),()=>prompt('Kodni nusxalang:',t));return}const a=e.target.closest('[data-fresh]');if(a){e.preventDefault();fresh()}});
const setN=n=>{n=clamp(n,1,12);if(n===S.n)return;snap();const old=S.n;
 if(S.cnt.some(c=>c>1)){if(n>old){const j=S.cnt.indexOf(Math.max(...S.cnt));if(S.cnt[j]<2){undo.pop();return}const h=Math.floor(S.cnt[j]/2);S.cnt[j]-=h;S.cnt.push(h);S.rows.push('');S.pd.push(null);S.n=n}
  else{S.cnt[n-1]+=S.cnt.slice(n).reduce((a,b)=>a+b,0);S.cnt.length=n;S.n=n;S.rows.length=n;S.pd.length=n}}
 else{S.n=n;S.rows.length=Math.min(S.rows.length,n);S.pd.length=Math.min(S.pd.length,n)}
 fix();APP.sel=new Set([...APP.sel].filter(i=>i<n));save();refresh(true,n>old?[n-1]:null)};
$('#nminus').onclick=()=>setN(S.n-1);$('#nplus').onclick=()=>setN(S.n+1);
/* dala oʻlchami: egat uzunligi, eni yoki maydon -> egatlar soni; boʻlaklarga taqsimlash */
function dist(E,n,w){const W=w.reduce((a,b)=>a+b,0)||n,out=w.map(x=>Math.max(1,Math.floor(E*x/W)));let d=E-out.reduce((a,b)=>a+b,0);
 for(let k=0;d!==0&&k<5000;k++){const j=k%n;if(d>0){out[j]++;d--}else if(out[j]>1){out[j]--;d++}}return out}
function setEgats(E,ns){E=clamp(Math.round(E),1,3000);if(E===EG())return;if(!ns)snap();
 if(S.cnt.every(c=>c===1)&&E<=12){const n=E;S.n=n;S.rows.length=Math.min(S.rows.length,n);S.pd.length=Math.min(S.pd.length,n);S.cnt=Array(n).fill(1)}
 else{const n=Math.min(S.n,E);S.n=n;S.rows.length=n;S.pd.length=n;S.cnt=dist(E,n,S.cnt.slice(0,n))}
 fix();APP.sel=new Set([...APP.sel].filter(i=>i<S.n));save();refresh(true)}
function renderSize(){const E=EG(),A=AREA(),W=E*S.ew;
 $('#sizeinfo').innerHTML='<b>'+sotix(A)+'</b> ('+nf(A)+' m²): '+nf(E)+' ta egat × '+nf(S.len)+' m, egat eni '+Math.round(S.ew*100)+' sm, dala eni '+nf(W,1)+' m.'+(S.n<E?' '+S.n+' ta boʻlakka boʻlingan: bir xil ekin va bir kunda ekiladigan egatlar bitta boʻlak.':'');
 if(document.activeElement!==$('#wid'))$('#wid').value=Math.round(W*10)/10;
 if(document.activeElement!==$('#area')){const u=$('#aunit').value;$('#area').value=Math.round(A/(u==='ga'?10000:100)*100)/100}
 const sel=[...APP.sel],cb=$('#cntbar');
 if(sel.length===1&&E>1){cb.hidden=false;$('#cntv').textContent=S.cnt[sel[0]];$('#cntl').textContent=(sel[0]+1)+'-'+UN()+'dagi egatlar soni'}else cb.hidden=true}
const numIn=(el,fn)=>{el.onchange=()=>{const v=parseFloat(String(el.value).replace(',','.'));if(isFinite(v)&&v>0)fn(v);else renderSize()};el.onkeydown=e=>{if(e.key==='Enter')el.blur()}};
numIn($('#len'),v=>{snap();S.len=v;fix();save();refresh(true)});
numIn($('#wid'),v=>setEgats(v/S.ew));
numIn($('#area'),v=>{const m2=v*($('#aunit').value==='ga'?10000:100);setEgats(m2/S.len/S.ew)});
$('#aunit').onchange=()=>renderSize();
$('#ew').onchange=e=>{const W=EG()*S.ew;snap();S.ew=+e.target.value;fix();setEgats(W/S.ew,true);save();refresh(true)};
const setCnt=d=>{const i=[...APP.sel][0];if(i==null)return;snap();S.cnt[i]=clamp(S.cnt[i]+d,1,1200);fix();save();refresh(true)};
$('#cntm').onclick=()=>setCnt(-1);$('#cntp').onclick=()=>setCnt(1);
$('#cntm').oncontextmenu=$('#cntp').oncontextmenu=e=>e.preventDefault();
$('#cntv').onclick=()=>{const i=[...APP.sel][0];const v=prompt((i+1)+'-'+UN()+'dagi egatlar soni:',S.cnt[i]);const n=parseInt(v,10);if(n>0){snap();S.cnt[i]=clamp(n,1,1200);fix();save();refresh(true)}};
$('#last').onchange=e=>{const v=TODAY-(+e.target.value);snap();for(const i of APP.sel.size?APP.sel:S.rows.keys())S.wd[i]=v;fix();save();refresh(false)};
$('#week').onclick=e=>{const b=e.target.closest('.day');if(!b)return;APP.day=+b.dataset.d;APP.mode=APP.day===0?'now':'day';APP.pick='';$('#wnote').textContent='';sfx('tick');refresh(true);showDay()};
function toStage(){const st=$('#a-tool').getBoundingClientRect(),f=$('.finder').getBoundingClientRect();
 if(f.top<0||st.bottom>innerHeight-90)scrollTo({top:scrollY+f.top-12,behavior:RM.matches?'auto':'smooth'})}
function showDay(){const w=$('#week'),c=w.querySelector('[data-d="'+APP.day+'"]'),sc=w.parentElement;if(!c)return;
 const l=c.offsetLeft-sc.clientWidth/2+c.offsetWidth/2;sc.scrollTo({left:Math.max(0,l),behavior:RM.matches?'auto':'smooth'})}
function renderChips(){const V=APP.V,day=APP.day;
 $('#chips').innerHTML=FIND.map(([k,n])=>{if(k==='now')return'<button data-k="now" aria-pressed="'+(APP.mode==='now'&&day===0)+'"><span class="live" aria-hidden="true"></span>'+n+'</button>';
  const h=hits(k),on=APP.mode!=='now'&&APP.pick===k&&h.includes(day);
  return'<button data-k="'+k+'" aria-pressed="'+on+'"'+(h.length?'':' class="none"')+'>'+n+'<small>'+(h.length?(h[0]===0?'bugun':sd(V[h[0]].d)):'yoʻq')+'</small></button>'}).join('')}
$('#chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,V=APP.V,nt=$('#wnote');
 if(k==='now'){APP.mode='now';APP.day=0;APP.pick='';nt.textContent='';sfx('tick');refresh(true);showDay();toStage();return}
 const h=hits(k),cityN=short();
 if(!h.length){const ms=CLM[k]?monthsOf(CLM[k]):'';APP.pick='';
  nt.innerHTML='Yaqin '+V.length+' kunda '+FNAME[k]+' kutilmaydi.'+(ms?' '+esc(cityN)+'da odatda '+ms+' oylarida boʻladi.':'');sfx('tick');renderChips();return}
 let i=APP.pick===k&&h.includes(APP.day)?h.find(j=>j>APP.day):h[0];if(i===undefined)i=h[0];
 APP.day=i;APP.mode='day';APP.pick=k;const f=V[i],more=h.filter(j=>j!==i),nm=FNAME[k];
 nt.innerHTML='<b>'+esc(nm[0].toUpperCase()+nm.slice(1)+': '+(i===0?'bugun':i===1?'ertaga':WD[f.d.getDay()].toLowerCase())+', '+fd(f.d))+'</b>'+(i>1?', '+i+' kundan keyin':'')+'. '+(more.length?'Yana: '+more.slice(0,4).map(j=>sd(V[j].d)).join(', ')+(more.length>4?' va yana '+(more.length-4)+' kun':'')+'. Qayta bossangiz, keyingisiga oʻtadi.':'Yaqin '+V.length+' kunda boshqa yoʻq.');
 sfx('tick');refresh(true);showDay();toStage()};
/* oxirgi haqiqiy prognoz telefonda saqlanadi: internet sekin yoki yoʻq boʻlsa, oʻrtacha emas, shu ishlatiladi */
const wxKey=id=>'bogbon.wx.'+id;let cachedAt=0;
function saveWx(c,r){try{const t0=dnOfD(new Date())-1;const hist={};for(const k in r.hist){const f=r.hist[k];hist[k]={tx:f.tx,tn:f.tn,pr:f.pr,type:f.type,et0:f.et0,rh:f.rh,wind:f.wind}}
 for(const k of Object.keys(localStorage))if(k.startsWith('bogbon.wx.')&&k!==wxKey(c.id)){let at=0;try{at=JSON.parse(localStorage.getItem(k)).at}catch(e){}if(!(Date.now()-at<4*864e5))localStorage.removeItem(k)}
 localStorage.setItem(wxKey(c.id),JSON.stringify({at:Date.now(),days:r.days,hist,src:r.src,hours:(r.hours||[]).filter(h=>h.dn>=t0)}))}catch(e){}}
function loadWx(c){try{const o=JSON.parse(localStorage.getItem(wxKey(c.id))||'null');if(!o||Date.now()-o.at>4*864e5)return null;
 const today=new Date();today.setHours(0,0,0,0);const all=o.days.map(f=>Object.assign({},f,{d:new Date(f.d)})),days=all.filter(f=>+f.d>=+today),hist=o.hist||{};for(const f of all)if(+f.d<+today)hist[dnOfD(f.d)]=f;
 if(days.length<5)return null;return{days,now:null,hist,src:o.src,hours:o.hours,at:o.at}}catch(e){return null}}
async function getLive(c){liveTry=true;
 for(let k=0;k<3;k++){try{const r=await fetchLive(c),l=r.days;
  if(l.length>=7&&l.every(f=>isFinite(f.tx)&&isFinite(f.tn))){liveTry=false;cachedAt=0;saveWx(c,r);return r}}catch(e){}
  if(S.city!==c.id)break;await new Promise(z=>setTimeout(z,1500))}
 liveTry=false;const o=loadWx(c);if(o){cachedAt=o.at;return o}return null}
function applyLive(r){const keep=FC[APP.day]&&FC[APP.day].d;FC=r.days;HIST=r.hist||{};HOURS=r.hours&&r.hours.length?r.hours:null;NOW=r.now||null;WSRC=r.src||null;live=true;liveAt=hhmm();
 if(keep){const i=FC.findIndex(f=>+f.d===+keep);APP.day=i<0?0:i}refresh(true)}
async function loadCity(){
 const c=cityObj();FC=normDays(c);HIST={};HOURS=null;NOW=null;WSRC=null;live=false;liveTry=true;APP.mode='now';APP.day=0;APP.pick='';$('#wnote').textContent='';
 const o=loadWx(c);if(o){cachedAt=o.at;applyLive(o)}else refresh(true);
 const r=await getLive(c);if(S.city!==c.id)return;if(r)applyLive(r);else refresh(false);
}
/* jonli prognozni yangilab turish: har 30 daqiqada va ilova qayta ochilganda */
let lastLive=Date.now();
async function reLive(){if(Date.now()-lastLive<5*60e3)return;lastLive=Date.now();const c=cityObj(),r=await getLive(c);if(r&&S.city===c.id)applyLive(r)}
setInterval(()=>{lastLive=0;reLive()},30*60e3);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(!live||cachedAt||Date.now()-lastLive>30*60e3)){lastLive=0;reLive()}});
addEventListener('online',()=>{if(!live||cachedAt){lastLive=0;reLive()}});
$('#city').onchange=e=>{S.city=e.target.value;save();loadCity()};
$('#region').onchange=e=>{S.city=REGIONS[+e.target.value][1][0][0];save();fillCities();sfx('tick');loadCity()};
APP.loadProgress=p=>{const l=$('#load');if(!l)return;l.textContent=p>=1?'':'Maket yuklanmoqda: '+Math.round(p*100)+'%';if(p>=1)l.style.opacity=0};
APP.loadFailed=()=>{const l=$('#load');if(l){l.style.opacity=1;l.textContent='3D maket yuklanmadi. Reja va maslahatlar ishlayveradi.'}};


/* ---------- sahifalar: hash router, pastki menyu, surish ---------- */
/* ---------- dalalar: almashtirish, yangi, nom, o'chirish, fayl ---------- */
function renderFields(){const el=$('#fsel');if(!el)return;el.innerHTML=FL.list.map(f=>'<option value="'+f.id+'"'+(f.id===FL.cur?' selected':'')+'>'+esc(f.name)+'</option>').join('');$('#fdel').disabled=FL.list.length<2}
function loadField(id){save();const pc=S.city;FL.cur=id;let s0=null;try{s0=JSON.parse(localStorage.getItem(fKey(id))||'null')}catch(e){}
 S=s0&&Array.isArray(s0.rows)?{...JSON.parse(JSON.stringify(DEMO)),...s0}:{...JSON.parse(JSON.stringify(DEMO)),rows:Array(6).fill(''),demo:false,city:S.city};
 fix();undo=[];APP.sel.clear();lastMsg='';logAll=false;save();renderFields();S.city===pc?refresh(true):loadCity()}
$('#fsel').onchange=e=>loadField(e.target.value);
$('#fnew').onclick=()=>{const n=prompt('Yangi dala nomi (masalan: Paxta dalasi, Uy tomorqasi):','Dala '+(FL.list.length+1));if(!n)return;
 const id='f'+Date.now().toString(36);FL.list.push({id,name:n.trim().slice(0,40)||('Dala '+FL.list.length)});save();
 try{localStorage.removeItem(fKey(id))}catch(e){}loadField(id);toast('<b>«'+esc(n)+'» ochildi.</b> Endi oʻlchamini kiriting va ekin qoʻying.')};
$('#fren').onclick=()=>{const f=FL.list.find(x=>x.id===FL.cur),n=prompt('Dala nomi:',f.name);if(!n)return;f.name=n.trim().slice(0,40)||f.name;save();renderFields()};
$('#fdel').onclick=()=>{if(FL.list.length<2)return;const f=FL.list.find(x=>x.id===FL.cur);if(!confirm('«'+f.name+'» oʻchirilsinmi? Bu qaytarilmaydi.'))return;
 const pc=S.city;FL.list=FL.list.filter(x=>x.id!==f.id);try{localStorage.removeItem(fKey(f.id))}catch(e){}FL.cur=FL.list[0].id;let s0=null;try{s0=JSON.parse(localStorage.getItem(fKey(FL.cur)))}catch(e){}
 S={...JSON.parse(JSON.stringify(DEMO)),...(s0||{})};fix();undo=[];APP.sel.clear();save();renderFields();S.city===pc?refresh(true):loadCity()};
$('#fexp').onclick=()=>{save();const all={app:'bogbon',v:2,date:AGRO.dDate(TODAY).toISOString().slice(0,10),fields:FL.list.map(f=>({name:f.name,plan:JSON.parse(localStorage.getItem(fKey(f.id))||'null')})),prices:APP.prices?APP.prices():{}};
 const N=window.BogbonNative,js=JSON.stringify(all,null,1),kept=()=>{try{localStorage.setItem('bogbon.saved',Date.now())}catch(e){}},okMsg='Fayl saqlandi. Uni boshqa telefonga oʻtkazib, «Fayldan ochish» bilan yuklang.';
 /* Android ilovada brauzer yuklab olishi ishlamaydi: faylni telefon oʻzi saqlaydi va natijasini aytadi */
 if(N&&N.saveFile){window.bogbonSaved=ok=>{if(ok>0)kept();if(ok>=0)toast(ok?okMsg:'Fayl saqlanmadi. Boshqa papkani tanlab koʻring.')};N.saveFile('bogbon-dalalarim-'+all.date+'.json',js);return}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([js],{type:'application/json'}));a.download='bogbon-dalalarim-'+all.date+'.json';document.body.appendChild(a);a.click();a.remove();
 kept();toast(okMsg)};
$('#fimp').onclick=()=>$('#ffile').click();
$('#ffile').onchange=e=>{const f=e.target.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{try{const d=JSON.parse(rd.result);if(d.app!=='bogbon'||!Array.isArray(d.fields))throw 0;
 /* aynan shu dala bor boʻlsa takrorlanmaydi; faqat namuna turgan boʻlsa, fayldagi dala darrov ochiladi */
 save();const have=new Set(FL.list.map(q=>q.name+'|'+localStorage.getItem(fKey(q.id)))),only=S.demo&&FL.list.length===1;let k=0,dup=0,first='';
 for(const x of d.fields){if(!x.plan||!Array.isArray(x.plan.rows)||x.plan.demo)continue;if(have.has(String(x.name||'Dala').slice(0,40)+'|'+JSON.stringify(x.plan))){dup++;continue}const id='f'+Date.now().toString(36)+(k++);FL.list.push({id,name:String(x.name||'Dala').slice(0,40)});localStorage.setItem(fKey(id),JSON.stringify(x.plan));first=first||id}
 if(d.prices&&typeof d.prices==='object'&&APP.setPrices)APP.setPrices(d.prices);save();if(first&&only){const old=FL.cur;loadField(first);FL.list=FL.list.filter(q=>q.id!==old);localStorage.removeItem(fKey(old));save()}renderFields();
 toast(k?'<b>'+k+' ta dala yuklandi.</b>'+(only?'':' Roʻyxatdan tanlang.'):dup?'Fayldagi dalalar ilovada bor.':'Faylda dala topilmadi.')}catch(err){toast('Bu fayl Bogʻbon fayli emas.')}e.target.value=''};rd.readAsText(f)};
renderFields();

APP.applyPlan=(rows,pd)=>{snap();S.rows=rows.slice(0,S.n);S.pd=pd.slice(0,S.n);S.demo=false;fix();APP.sel.clear();save();refresh(true,S.rows.map((_,i)=>i))};
APP.toast=toast;APP.esc=esc;
const PAGES=['bugun','tomorqa','bot','ishlar','hosil','hisob','himoya'];
const PN={bugun:'Bugun',tomorqa:'Tomorqa',ishlar:'Ish rejasi',hosil:'Hosil va taqvim',hisob:'Xarid va daromad',himoya:'Kasallik va zararkunandalar',bot:'Yordamchi'};
const dockLinks=$$('#dock a'),pill=$('#pill');let curP='';APP.page='bugun';
document.documentElement.classList.add('mp');
function movePill(a,instant){if(!a)return;if(instant)pill.style.transition='none';pill.style.width=a.offsetWidth+'px';pill.style.transform='translateX('+a.offsetLeft+'px)';
 if(instant){pill.offsetWidth;pill.style.transition=''}}
function markDock(instant){let act=null;for(const a of dockLinks){const on=a.dataset.s===curP;if(on){a.setAttribute('aria-current','page');act=a}else a.removeAttribute('aria-current')}movePill(act,instant)}
function pageNav(){const i=PAGES.indexOf(curP),pv=PAGES[i-1],nx=PAGES[i+1];
 $('#pnav').innerHTML=(pv?'<a class="pv" href="#'+pv+'"><small>Oldingi sahifa</small><b>'+esc(PN[pv])+'</b></a>':'<span></span>')+(nx?'<a class="nx" href="#'+nx+'"><small>Keyingi sahifa</small><b>'+esc(PN[nx])+'</b></a>':'<a class="nx" href="#bugun"><small>Boshiga qaytish</small><b>Bugun</b></a>');
 $('#pdots').innerHTML=PAGES.map(p=>'<i'+(p===curP?' class="on"':'')+'></i>').join('')+'<span>'+(i+1)+'/'+PAGES.length+'</span>'}
function show(p,el){const prev=curP;if(p===prev&&!el)return;curP=p;APP.page=p;
 const dir=prev?Math.sign(PAGES.indexOf(p)-PAGES.indexOf(prev)):0;
 for(const s of $$('[data-page]')){const on=s.dataset.page===p;s.classList.toggle('on',on);s.classList.toggle('pg-in',false);
  if(on&&prev&&prev!==p&&!RM.matches){s.style.setProperty('--dx',dir*22+'px');void s.offsetWidth;s.classList.add('pg-in')}}
 markDock(!prev);pageNav();
 document.title=(p==='bugun'?'':PN[p]+', ')+'Bogʻbon tomorqa rejasi';
 if(el)el.scrollIntoView({block:'start'});else if(prev!==p)scrollTo(0,0);
 APP.jump=true;if(window.ScrollTrigger)ScrollTrigger.refresh();
 if(prev&&prev!==p)sfx('tick')}
function route(){let h='';try{h=decodeURIComponent(location.hash.slice(1))}catch(e){/* buzuq havola: bosh sahifa ochiladi */}let p='bugun',el=null;
 if(PAGES.includes(h))p=h;else if(h&&h!=='top'){const e=document.getElementById(h),pg=e&&e.closest('[data-page]');if(pg){p=pg.dataset.page;el=e}}
 if(el&&el.tagName==='DETAILS')el.open=true;show(p,el);if(el&&el.matches('select,input')){el.scrollIntoView({block:'center'});el.focus({preventScroll:true})}}
APP.go=p=>{if(PAGES.includes(p))location.hash=p};
history.scrollRestoration='manual';
addEventListener('hashchange',route);route();
addEventListener('load',()=>{const h=location.hash.slice(1);if(!h||PAGES.includes(h))scrollTo(0,0)});
$('#skip').onclick=e=>{e.preventDefault();const h=$('[data-page].on h1, [data-page].on h2');if(h){h.tabIndex=-1;h.focus()}};
try{if(matchMedia('(pointer:coarse)').matches&&!localStorage.getItem('bogbon.swipe'))addEventListener('scroll',function h(){if(scrollY<innerHeight*.8)return;removeEventListener('scroll',h);toast('Sahifalarni barmoq bilan chapga yoki oʻngga surib ham almashtirish mumkin.',4500);localStorage.setItem('bogbon.swipe','1')},{passive:true})}catch(e){}
addEventListener('resize',()=>markDock(true));
(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>markDock(true));
/* telefonda chapga/oʻngga surib sahifa almashtirish */
const hScroll=n=>{for(;n&&n!==document.body;n=n.parentElement){if(n.matches('.stage,input,select,textarea,.dock'))return true;
 const o=getComputedStyle(n).overflowX;if((o==='auto'||o==='scroll')&&n.scrollWidth>n.clientWidth+2)return true}return false};
let sw=null;
addEventListener('touchstart',e=>{sw=e.touches.length===1&&!hScroll(e.target)?{x:e.touches[0].clientX,y:e.touches[0].clientY,t:Date.now()}:null},{passive:true});
addEventListener('touchend',e=>{if(!sw)return;const t=e.changedTouches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y,dt=Date.now()-sw.t;sw=null;
 if(Math.abs(dx)<70||Math.abs(dx)<Math.abs(dy)*1.8||dt>800)return;const i=PAGES.indexOf(curP)+(dx<0?1:-1);if(i>=0&&i<PAGES.length)location.hash=PAGES[i]},{passive:true});

/* ---------- matn animatsiyasi (GSAP + SplitText + ScrollTrigger) ---------- */
APP.introDelay=0;
function intro(){
 if(!window.gsap||!window.ScrollTrigger||!window.SplitText||RM.matches)return;
 if(APP.page!=='bugun'){gsap.from('#dock',{y:110,duration:.6,ease:'power3.out',clearProps:'transform',onComplete:()=>markDock(true)});return}
 gsap.registerPlugin(ScrollTrigger,SplitText);
 const h=SplitText.create('#h1',{type:'words,chars',mask:'chars'});
 const tl=gsap.timeline({defaults:{ease:'power3.out'}});
 tl.from(h.chars,{yPercent:115,duration:1,stagger:{amount:.32,ease:'power2.out'}})
   .from('#lead',{y:18,opacity:0,duration:.7},.35)
   .from('.cta',{y:12,opacity:0,duration:.6},.5)
   .from('#dock',{y:110,duration:.8,ease:'power3.out',clearProps:'transform',onComplete:()=>markDock(true)},.95);
}
if(window.gsap&&!RM.matches)APP.introDelay=.7;

FC=normDays(cityObj());APP.V=FC;plan();
const dayCheck=()=>{if(dnOfD(new Date())===TODAY)return;const a=document.activeElement,t=$('#aitxt');if(!document.hidden&&(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||t&&t.value))return;location.reload()};
/* ilova ikki oynada ochiq boʻlsa: boshqasida yozilgan oʻzgarish bu yerda ham koʻrinadi, eski holat ustidan yozilmaydi */
addEventListener('storage',e=>{if(e.key!==fKey(FL.cur)||!e.newValue||e.newValue===JSON.stringify(S))return;let s=null;try{s=JSON.parse(e.newValue)}catch(x){}if(!s||!Array.isArray(s.rows))return;
 const pc=S.city;S={...JSON.parse(JSON.stringify(DEMO)),...s};fix();undo=[];APP.sel.clear();if(S.city===pc)refresh(true);else{fillCities();loadCity()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)dayCheck()});
setInterval(()=>{dayCheck();if(APP.mode==='now'&&APP.day===0){renderAdvice();paintSky()}},60000);
if(linkMsg)setTimeout(()=>toast(linkMsg,9000),1200);
/* maʼlumot faqat shu telefonda turadi: kundalik toʻlgan boʻlsa, oyda bir marta faylga saqlash eslatiladi */
else try{if(!S.demo&&S.log.length>=5&&!(Date.now()-(+localStorage.getItem('bogbon.saved')||0)<30*864e5))setTimeout(()=>{localStorage.setItem('bogbon.saved',Date.now());toast('<b>Dalangizni faylga saqlab qoʻying.</b> Telefon almashsa ham yozuvlar yoʻqolmaydi. Tomorqa sahifasida «Faylga saqlash»ni bosing.',9000)},4000)}catch(e){}
loadCity();
setTimeout(()=>{if(!APP.G)APP.loadFailed()},25000);
(document.fonts?document.fonts.ready:Promise.resolve()).then(intro,intro);
}

/* APK ichida yuklab olish tugmasi kerak emas */
if(location.protocol==='file:'){const e=document.getElementById('apkdl');if(e)e.hidden=true}
/* internetsiz ishlash: saytda (https) service worker; APK ichida fayllar allaqachon telefonda */
if('serviceWorker' in navigator&&isSecureContext&&location.protocol!=='file:')addEventListener('load',()=>{const had=!!navigator.serviceWorker.controller;let done=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!done){done=true;location.reload()}});navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{})});
