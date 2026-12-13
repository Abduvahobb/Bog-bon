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
 pomidor:{n:'Pomidor',c:'#d9412b',kc:1.05,thr:25,tmin:10,frost:1,sp:.55,win:[[1.5,2.6,'Koʻchatga urugʻ'],[3.7,4.7,'Ochiq yerga']],tip:'Ildiz ostidan sugʻoring, bargni hoʻllamang: fitoftora xavfi kamayadi.'},
 kartoshka:{n:'Kartoshka',c:'#a77b3f',kc:1,thr:30,tmin:7,frost:-1,sp:.38,win:[[2.3,3.3,'Erta'],[6.3,7.2,'Takroriy']],tip:'Gullash davrida tuproq qurimasin: tuganak shu paytda bogʻlanadi.'},
 bodring:{n:'Bodring',c:'#3d9a4a',kc:1,thr:18,tmin:12,frost:2,sp:.38,win:[[3.8,5,'Ekish'],[6.5,7.3,'Takroriy']],tip:'Kechqurun iliq suv bilan sugʻoring; sovuq suv ildizga yomon.'},
 qalampir:{n:'Qalampir',c:'#a82a1f',kc:1.05,thr:22,tmin:12,frost:1,sp:.45,win:[[1.6,2.6,'Koʻchatga urugʻ'],[3.8,4.8,'Ochiq yerga']],tip:'Jaziramada qatorni mulchalang, ildiz qizib ketmasin.'},
 piyoz:{n:'Piyoz',c:'#c9a227',kc:.9,thr:25,tmin:3,frost:-8,sp:.3,win:[[2.2,3.3,'Bahorgi'],[9,9.8,'Kuzgi']],tip:'Yigʻishdan 2–3 hafta oldin sugʻorishni toʻxtating: piyoz yaxshi saqlanadi.'},
 sarimsoq:{n:'Sarimsoq',c:'#b9ad8f',kc:.8,thr:35,tmin:0,frost:-15,sp:.26,win:[[1.8,2.6,'Bahorgi'],[9.2,10.6,'Kuzgi']],tip:'Qishda qatorni 5 sm somon bilan mulchalang.'},
 sabzi:{n:'Sabzi',c:'#f07c1b',kc:.95,thr:28,tmin:4,frost:-6,sp:.3,win:[[2.3,3.8,'Bahorgi'],[6.3,7.3,'Yozgi']],tip:'Namlik bir tekis boʻlsin: qurib-hoʻllanish sabzini yoradi.'},
 karam:{n:'Karam',c:'#7fb85a',kc:1.05,thr:22,tmin:5,frost:-6,sp:.55,win:[[3,4,'Erta koʻchat'],[6.2,7.2,'Kechki']],tip:'Bosh oʻrash davrida suvni koʻpaytiring.'},
 lavlagi:{n:'Lavlagi',c:'#8e2a4a',kc:1,thr:28,tmin:5,frost:-3,sp:.32,win:[[3,4,'Bahorgi'],[6.3,7,'Yozgi']],tip:'Bir tekis sugʻoring: ildizmeva yorilmaydi.'},
 makka:{n:'Makkajoʻxori',c:'#d9a52e',kc:1.15,thr:30,tmin:10,frost:0,sp:.5,win:[[3.6,4.6,'Ekish'],[5.8,6.6,'Takroriy']],tip:'Roʻvak chiqarish va gullash davrida suv eng zarur.'},
 tarvuz:{n:'Tarvuz',c:'#2e7d4f',kc:1,thr:35,tmin:15,frost:1,sp:1,win:[[3.8,4.8,'Ekish']],tip:'Pishishdan 1–2 hafta oldin sugʻorishni kamaytiring: shirinroq boʻladi.'},
 qovoq:{n:'Qovoq',c:'#e6862a',kc:1,thr:30,tmin:12,frost:1,sp:1,win:[[3.8,5,'Ekish']],tip:'Barg ostidan, ildizga sugʻoring; bargni hoʻllamang.'}
};
const KEYS=Object.keys(CROPS);
/* barcha viloyat, shahar va tumanlar: [viloyat, [[id, nom, kenglik, uzunlik, harorat farqi], ...]] */
const REGIONS=[["Toshkent shahri",[["tas","Toshkent (markaz)",41.31,69.28,0],["r0_bektemirtumani","Bektemir tumani",41.21,69.33,0],["r0_chilonzortuman","Chilonzor tumani",41.27,69.2,0],["r0_mirobodtumani","Mirobod tumani",41.29,69.28,0],["r0_mirzoulugbektu","Mirzo Ulugʻbek tumani",41.33,69.33,0],["r0_olmazortumani","Olmazor tumani",41.35,69.22,0],["r0_sergelitumani","Sergeli tumani",41.22,69.22,0],["r0_shayxontohurtu","Shayxontohur tumani",41.32,69.24,0],["r0_uchtepatumani","Uchtepa tumani",41.29,69.17,0],["r0_yakkasaroytuma","Yakkasaroy tumani",41.28,69.26,0],["r0_yashnobodtuman","Yashnobod tumani",41.29,69.34,0],["r0_yunusobodtuman","Yunusobod tumani",41.36,69.29,0],["r0_yangihayottuma","Yangihayot tumani",41.2,69.15,0]]],["Toshkent viloyati",[["nur","Nurafshon shahri",41.04,69.36,0],["chi","Chirchiq shahri",41.47,69.58,-0.8],["ang","Angren shahri",41.02,70.14,-1.5],["olm","Olmaliq shahri",40.84,69.6,-0.3],["bek","Bekobod shahri",40.22,69.27,0.5],["r1_ohangaronshahr","Ohangaron shahri",40.91,69.64,-0.6],["yyo","Yangiyoʻl shahri",41.11,69.05,0],["r1_bekobodtumani","Bekobod tumani",40.23,69.22,0.4],["gaz","Boʻstonliq tumani (Gʻazalkent)",41.56,69.77,-1.2],["r1_bokatumani","Boʻka tumani",40.81,69.2,0],["r1_chinoztumani","Chinoz tumani",40.94,68.77,0.2],["r1_qibraytumani","Qibray tumani",41.39,69.46,-0.2],["r1_ohangarontuman","Ohangaron tumani",40.91,69.64,-0.6],["r1_oqqorgontumani","Oqqoʻrgʻon tumani",40.88,69.05,0.1],["par","Parkent tumani",41.29,69.68,-1],["r1_piskenttumani","Piskent tumani",40.9,69.35,0],["r1_quyichirchiqtu","Quyi Chirchiq tumani (Doʻstobod)",40.77,69.0,0.2],["r1_ortachirchiqtu","Oʻrta Chirchiq tumani (Toʻytepa)",41.08,69.33,0],["r1_yangiyoltumani","Yangiyoʻl tumani",41.11,69.05,0],["r1_yuqorichirchiq","Yuqori Chirchiq tumani (Yangibozor)",41.23,69.6,-0.4],["r1_zangiotatumani","Zangiota tumani (Eshonguzar)",41.26,69.05,0],["r1_toshkenttumani","Toshkent tumani (Keles)",41.4,69.2,0]]],["Andijon viloyati",[["and","Andijon shahri",40.78,72.34,-0.2],["asa","Asaka shahri",40.64,72.24,-0.2],["xon","Xonobod shahri",40.8,73.0,-1.2],["qrs","Qorasuv shahri",40.72,72.88,-0.6],["r2_andijontumanik","Andijon tumani (Kuyganyor)",40.82,72.3,-0.2],["r2_asakatumani","Asaka tumani",40.64,72.24,-0.2],["r2_baliqchitumani","Baliqchi tumani",40.89,71.86,-0.2],["r2_bostontumanibo","Boʻston tumani (Boʻz)",40.68,71.91,-0.2],["r2_buloqboshituma","Buloqboshi tumani",40.62,72.5,-0.5],["r2_izboskantumani","Izboskan tumani (Poytugʻ)",40.9,72.24,-0.2],["r2_jalaquduqtuman","Jalaquduq tumani",40.72,72.65,-0.4],["r2_xojaobodtumani","Xoʻjaobod tumani",40.67,72.56,-0.5],["r2_qorgontepatuma","Qoʻrgʻontepa tumani",40.73,72.76,-0.6],["r2_marhamattumani","Marhamat tumani",40.5,72.33,-0.5],["r2_oltinkoltumani","Oltinkoʻl tumani",40.8,72.17,-0.2],["r2_paxtaobodtuman","Paxtaobod tumani",40.93,72.49,-0.2],["shx","Shahrixon tumani",40.71,72.06,-0.2],["r2_ulugnortumanio","Ulugʻnor tumani (Oqoltin)",40.78,71.67,-0.2]]],["Namangan viloyati",[["nam","Namangan shahri",41.0,71.67,-0.4],["r3_davlatobodtuma","Davlatobod tumani",40.97,71.62,-0.4],["cho","Chortoq tumani",41.07,71.82,-0.8],["chu","Chust tumani",41.0,71.24,-0.6],["r3_kosonsoytumani","Kosonsoy tumani",41.25,71.55,-1],["r3_mingbuloqtuman","Mingbuloq tumani (Jomashoʻy)",40.89,71.33,-0.2],["r3_namangantumani","Namangan tumani (Toshbuloq)",40.95,71.57,-0.4],["r3_norintumanihaq","Norin tumani (Haqqulobod)",40.9,72.1,-0.3],["pop","Pop tumani",40.87,71.11,0],["r3_toraqorgontuma","Toʻraqoʻrgʻon tumani",41.0,71.51,-0.4],["r3_uychitumani","Uychi tumani",41.08,71.92,-0.4],["uch","Uchqoʻrgʻon tumani",41.11,72.08,-0.6],["r3_yangiqorgontum","Yangiqoʻrgʻon tumani",41.19,71.73,-1]]],["Fargʻona viloyati",[["far","Fargʻona shahri",40.39,71.79,-0.3],["qoq","Qoʻqon shahri",40.53,70.94,0],["mar","Margʻilon shahri",40.47,71.72,-0.3],["quv","Quvasoy shahri",40.3,71.98,-0.8],["r4_oltiariqtumani","Oltiariq tumani",40.39,71.48,-0.2],["r4_bagdodtumani","Bagʻdod tumani",40.46,71.21,-0.2],["bes","Beshariq tumani",40.44,70.61,0],["r4_buvaydatumanii","Buvayda tumani (Ibrat)",40.6,71.05,-0.2],["r4_dangaratumani","Dangʻara tumani",40.58,70.91,-0.2],["r4_fargonatumaniv","Fargʻona tumani (Vodil)",40.18,71.73,-0.6],["r4_furqattumanina","Furqat tumani (Navbahor)",40.52,70.75,-0.2],["r4_qoshtepatumani","Qoʻshtepa tumani (Langar)",40.52,71.6,-0.2],["r4_quvatumani","Quva tumani",40.52,72.07,-0.2],["ris","Rishton tumani",40.36,71.28,0],["r4_soxtumani","Soʻx tumani",39.96,71.13,-2],["r4_toshloqtumani","Toshloq tumani",40.48,71.77,-0.2],["r4_uchkopriktuman","Uchkoʻprik tumani",40.53,71.05,-0.2],["r4_ozbekistontuma","Oʻzbekiston tumani (Yaypan)",40.37,70.82,-0.2],["r4_yozyovontumani","Yozyovon tumani",40.66,71.73,-0.2]]],["Sirdaryo viloyati",[["gul","Guliston shahri",40.49,68.78,0.3],["yan","Yangiyer shahri",40.27,68.82,0.5],["shi","Shirin shahri",40.23,69.12,0.3],["r5_oqoltintumani","Oqoltin tumani",40.6,68.35,0.3],["bay","Boyovut tumani",40.37,69.01,0.3],["r5_gulistontumani","Guliston tumani",40.49,68.78,0.3],["r5_xovostumani","Xovos tumani",40.23,68.83,0.5],["r5_mirzaobodtuman","Mirzaobod tumani (Navroʻz)",40.42,68.55,0.3],["r5_sayxunobodtuma","Sayxunobod tumani",40.65,68.79,0.3],["r5_sardobatumanip","Sardoba tumani (Paxtaobod)",40.35,68.2,0.3],["sir","Sirdaryo tumani",40.84,68.66,0.2]]],["Jizzax viloyati",[["jiz","Jizzax shahri",40.12,67.84,0],["r6_arnasoytumanig","Arnasoy tumani (Goʻliston)",40.55,67.95,0.3],["r6_baxmaltumanius","Baxmal tumani (Usmat)",39.72,67.65,-2],["dus","Doʻstlik tumani",40.52,68.03,0.4],["r6_forishtumaniya","Forish tumani (Yangiqishloq)",40.57,66.88,0],["gal","Gʻallaorol tumani",40.03,67.6,-0.6],["r6_sharofrashidov","Sharof Rashidov tumani (Uchtepa)",40.17,67.95,0.1],["r6_mirzacholtuman","Mirzachoʻl tumani (Gagarin)",40.66,68.17,0.4],["pax","Paxtakor tumani",40.32,67.95,0.3],["r6_yangiobodtuman","Yangiobod tumani",39.98,68.83,-3],["zom","Zomin tumani",39.96,68.4,-2.5],["r6_zafarobodtuman","Zafarobod tumani",40.38,67.85,0.3],["r6_zarbdortumani","Zarbdor tumani",40.08,68.18,0.2]]],["Samarqand viloyati",[["sam","Samarqand shahri",39.65,66.96,-0.8],["kat","Kattaqoʻrgʻon shahri",39.9,66.26,0],["bul","Bulungʻur tumani",39.76,67.27,-0.6],["ish","Ishtixon tumani",39.97,66.49,-0.3],["r7_jomboytumani","Jomboy tumani",39.7,67.09,-0.6],["r7_kattaqorgontum","Kattaqoʻrgʻon tumani (Payshanba)",40.02,66.23,-0.1],["r7_qoshrabottuman","Qoʻshrabot tumani",40.27,66.66,-1],["r7_narpaytumanioq","Narpay tumani (Oqtosh)",39.9,65.95,0],["r7_nurobodtumani","Nurobod tumani",39.62,66.28,-0.5],["r7_oqdaryotumanil","Oqdaryo tumani (Loyish)",39.97,66.75,-0.3],["r7_pastdargomtuma","Pastdargʻom tumani (Juma)",39.71,66.66,-0.4],["r7_paxtachitumani","Paxtachi tumani (Ziyovuddin)",40.0,65.65,0.2],["pay","Payariq tumani",39.94,66.88,-0.3],["r7_samarqandtuman","Samarqand tumani (Gulobod)",39.6,67.0,-0.8],["r7_tayloqtumani","Tayloq tumani",39.69,67.1,-0.7],["urt","Urgut tumani",39.4,67.24,-1.6]]],["Navoiy viloyati",[["nav","Navoiy shahri",40.1,65.38,0.5],["zar","Zarafshon shahri",41.57,64.2,0.5],["kar","Karmana tumani",40.13,65.37,0.5],["r8_konimextumani","Konimex tumani",40.28,65.15,0.5],["r8_navbahortumani","Navbahor tumani (Beshrabot)",40.07,65.65,0.5],["nru","Nurota tumani",40.56,65.69,0],["qiz","Qiziltepa tumani",40.03,64.85,0.6],["r8_tomditumanitom","Tomdi tumani (Tomdibuloq)",41.73,64.62,-0.5],["ucq","Uchquduq tumani",42.16,63.55,-0.5],["r8_xatirchitumani","Xatirchi tumani (Yangirabot)",40.06,65.96,0.2]]],["Buxoro viloyati",[["bux","Buxoro shahri",39.77,64.42,0.8],["kog","Kogon shahri",39.72,64.55,0.8],["olt","Olot tumani",39.42,63.8,1],["r9_buxorotumaniga","Buxoro tumani (Galaosiyo)",39.85,64.45,0.8],["gij","Gʻijduvon tumani",40.1,64.68,0.4],["r9_jondortumani","Jondor tumani",39.73,64.18,0.9],["r9_kogontumani","Kogon tumani",39.72,64.55,0.8],["qko","Qorakoʻl tumani",39.5,63.85,1],["r9_qorovulbozortu","Qorovulbozor tumani",39.5,64.8,1],["r9_peshkutumaniya","Peshku tumani (Yangibozor)",40.08,64.27,0.5],["r9_romitantumani","Romitan tumani",39.93,64.38,0.6],["r9_shofirkontuman","Shofirkon tumani",40.12,64.5,0.4],["vob","Vobkent tumani",40.03,64.52,0.6]]],["Qashqadaryo viloyati",[["qar","Qarshi shahri",38.86,65.79,1.5],["shs","Shahrisabz shahri",39.06,66.83,0],["r10_chiroqchituman","Chiroqchi tumani",39.03,66.57,0.4],["r10_dehqonobodtuma","Dehqonobod tumani (Qorashina)",38.35,66.5,-0.5],["guz","Gʻuzor tumani",38.62,66.25,1.2],["r10_qamashitumani","Qamashi tumani",38.82,66.46,0.6],["r10_qarshitumanibe","Qarshi tumani (Beshkent)",38.82,65.65,1.4],["kas","Koson tumani",39.04,65.58,1.3],["r10_kasbitumanimug","Kasbi tumani (Mugʻlon)",38.95,65.4,1.4],["kit","Kitob tumani",39.12,66.88,-0.2],["r10_kokdalatumani","Koʻkdala tumani",38.7,65.95,1.3],["r10_mirishkortuman","Mirishkor tumani",38.92,65.2,1.4],["mub","Muborak tumani",39.26,65.15,1.2],["r10_nishontumaniya","Nishon tumani (Yangi Nishon)",38.6,65.67,1.5],["r10_shahrisabztuma","Shahrisabz tumani",39.06,66.83,0],["r10_yakkabogtumani","Yakkabogʻ tumani",38.98,66.68,-0.3]]],["Surxondaryo viloyati",[["ter","Termiz shahri",37.22,67.28,3],["r11_angortumani","Angor tumani",37.47,67.15,2.8],["r11_bandixontumani","Bandixon tumani",37.9,67.4,2.2],["boy","Boysun tumani",38.2,67.2,-1.5],["den","Denov tumani",38.27,67.9,1.2],["jar","Jarqoʻrgʻon tumani",37.5,67.41,2.6],["r11_qiziriqtumanis","Qiziriq tumani (Sariq)",37.7,67.25,2.6],["r11_qumqorgontuman","Qumqoʻrgʻon tumani",37.83,67.6,2.2],["r11_muzrabottumani","Muzrabot tumani (Xalqobod)",37.45,66.92,2.8],["r11_oltinsoytumani","Oltinsoy tumani (Qarluq)",38.15,67.75,1.2],["r11_sariosiyotuman","Sariosiyo tumani",38.41,67.96,0.6],["she","Sherobod tumani",37.67,67.0,2.8],["shr","Shoʻrchi tumani",38.0,67.79,1.8],["r11_termiztumaniuc","Termiz tumani (Uchqizil)",37.33,67.25,2.9],["r11_uzuntumani","Uzun tumani",38.35,68.0,0.9]]],["Xorazm viloyati",[["urg","Urganch shahri",41.55,60.63,-2],["xiv","Xiva shahri",41.38,60.36,-1.8],["r12_bogottumani","Bogʻot tumani",41.33,60.83,-1.8],["gur","Gurlan tumani",41.84,60.39,-2.3],["xnq","Xonqa tumani",41.47,60.79,-2],["haz","Hazorasp tumani",41.32,61.07,-1.8],["r12_xivatumani","Xiva tumani",41.38,60.36,-1.8],["r12_qoshkopirtuman","Qoʻshkoʻpir tumani",41.53,60.35,-2],["shv","Shovot tumani",41.65,60.3,-2.1],["r12_urganchtumani","Urganch tumani",41.5,60.62,-2],["r12_yangiariqtuman","Yangiariq tumani",41.35,60.58,-1.9],["r12_yangibozortuma","Yangibozor tumani",41.73,60.6,-2.2],["r12_tuproqqalatuma","Tuproqqalʼa tumani (Pitnak)",41.18,61.33,-1.7]]],["Qoraqalpogʻiston Respublikasi",[["nuk","Nukus shahri",42.46,59.6,-3],["r13_amudaryotumani","Amudaryo tumani (Mangʻit)",42.12,60.06,-2.7],["ber","Beruniy tumani",41.69,60.75,-2.3],["r13_bozatovtumani","Boʻzatov tumani",43.1,59.6,-4],["chm","Chimboy tumani",42.94,59.77,-3.5],["r13_ellikqalatuman","Ellikqalʼa tumani (Boʻston)",41.88,60.97,-2.4],["r13_kegeylitumani","Kegeyli tumani",42.78,59.6,-3.4],["moy","Moʻynoq tumani",43.77,59.02,-4.5],["r13_nukustumanioqm","Nukus tumani (Oqmangʻit)",42.6,59.8,-3.1],["r13_qanlikoltumani","Qanlikoʻl tumani",42.84,59.0,-3.6],["r13_qoraozaktumani","Qoraoʻzak tumani",43.04,60.02,-3.8],["qng","Qoʻngʻirot tumani",43.07,58.9,-4],["r13_shumanaytumani","Shumanay tumani",42.71,58.92,-3.4],["r13_taxtakopirtuma","Taxtakoʻpir tumani",43.0,60.3,-3.8],["tor","Toʻrtkoʻl tumani",41.55,61.0,-2.2],["xoj","Xoʻjayli tumani",42.4,59.45,-3],["r13_taxiatoshtuman","Taxiatosh tumani",42.32,59.58,-3]]]];
const CITIES=REGIONS.flatMap(([rn,cs],ri)=>cs.map(([id,n,lat,lon,dt])=>({id,n,lat,lon,dt,r:ri,rn})));
const TX=[6.9,9.7,15.9,22.6,27.9,33.4,35.8,34.3,29,21.6,14.4,8.6];
const TN=[-1.3,.3,5.1,10.5,14.7,19,21.2,19.4,14.1,8.4,3.9,.6];
const PP=[.35,.35,.38,.33,.25,.1,.04,.03,.06,.18,.25,.33];
const PM=[5,6,8,8,6,3,2,1,2,5,6,6];
const RA=[6,8,10.9,13.7,15.9,16.9,16.4,14.7,12.1,9.1,6.6,5.4];

const today=new Date();today.setHours(0,0,0,0);
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const ymd=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
const fd=d=>d.getDate()+'-'+MON[d.getMonth()];
const r1=v=>Math.round(v*10)/10;
const deg=v=>(v>0?'+':v<0?'−':'')+Math.abs(Math.round(v))+'°';

const DEMO={n:6,len:10,rows:['pomidor','kartoshka','pomidor','kartoshka','sarimsoq','piyoz'],city:'tas',last:4};
let S=JSON.parse(JSON.stringify(DEMO));
try{const s=JSON.parse(localStorage.getItem('bogbon.v1')||'null');if(s&&Array.isArray(s.rows))S={...S,...s}}catch(e){}
const fix=()=>{S.n=clamp(Math.round(+S.n)||6,1,12);S.len=clamp(Math.round(+S.len)||10,3,20);
 S.rows=Array.from({length:S.n},(_,i)=>CROPS[S.rows[i]]?S.rows[i]:'');
 if(!CITIES.some(c=>c.id===S.city))S.city='tas';S.last=clamp(Math.round(+S.last)||0,0,14)};
fix();
/* reja kodi: sayt <-> Telegram bot (t.me/TomorqaUzBot?start=KOD, sayt ?p=KOD); bot/core.mjs bilan bir xil */
const BOT='TomorqaUzBot';
const encodePlan=()=>S.city+'-'+S.len.toString(36)+S.last.toString(36)+'-'+S.rows.map(k=>k?(KEYS.indexOf(k)+1).toString(36):'0').join('');
let fromLink=false;
try{const q=new URLSearchParams(location.search).get('p'),m=q&&/^([a-z0-9_]+)-([0-9a-z])([0-9a-z])-([0-9a-z]{1,12})$/.exec(q);
 if(m&&CITIES.some(c=>c.id===m[1])){S={...S,city:m[1],len:parseInt(m[2],36),last:parseInt(m[3],36),
  rows:[...m[4]].map(ch=>{const i=parseInt(ch,36);return i>0&&i<=KEYS.length?KEYS[i-1]:''}),n:m[4].length};fix();fromLink=true;
  history.replaceState(null,'',location.pathname+location.hash)}}catch(e){}
const save=()=>{try{localStorage.setItem('bogbon.v1',JSON.stringify(S))}catch(e){}};
if(fromLink)save();
const APP=window.APP={S:()=>S,V:[],PL:{},day:0,sel:new Set(),G:null,CROPS};
let undo=[],FC=[],live=false,NOW=null,liveTry=false,liveAt='';const ND=16;APP.mode='now';APP.pick='';
const snap=()=>{undo.push(JSON.stringify(S));if(undo.length>40)undo.shift()};
const dname=i=>i===0?'Bugun':i===1?'Ertaga':WD[FC[i].d.getDay()];

/* ---------- ob-havo ---------- */
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
APP.rng=rng;APP.hash=hash;
const clim=(arr,d)=>{const m=d.getMonth(),f=(d.getDate()-15)/30,m2=(m+(f<0?11:1))%12;return arr[m]+(arr[m2]-arr[m])*Math.abs(f)};
function synth(city){
 const r=rng(hash(city.id+ymd(today)));let an=(r()-.5)*6;const out=[];
 for(let i=0;i<ND;i++){
  const d=addD(today,i);an=an*.6+(r()-.5)*5;
  const wet=r()<clim(PP,d)*1.3;
  let tx=clim(TX,d)+city.dt+an-(wet?2.5:0),tn=clim(TN,d)+city.dt+an*.8-r()*1.5;
  if(tn>tx-3)tn=tx-3;
  const pr=wet?r1(clim(PM,d)*(.4+r()*1.2)):0;
  const type=wet?((tx+tn)/2<=2.5?'snow':'rain'):(r()<.4?'cloud':'sun');
  out.push({d,tx:r1(tx),tn:r1(tn),pr,type,cloud:wet?.95:type==='cloud'?.7:.15,wind:r1(2+r()*5+(wet?3:0))});
 }
 return out;
}
async function fetchLive(city){
 const u='https://api.open-meteo.com/v1/forecast?latitude='+city.lat+'&longitude='+city.lon+'&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_speed_10m_max&timezone=auto&forecast_days=16&current=temperature_2m,weather_code,wind_speed_10m,is_day&wind_speed_unit=ms';
 const ac=new AbortController(),t=setTimeout(()=>ac.abort(),window.BOGBON_APP?12000:5000);
 try{
  const j=await(await fetch(u,{signal:ac.signal})).json();const D=j.daily,C=j.current;
  const ty=(code,sn)=>sn>0||[71,73,75,77,85,86].includes(code)?'snow':(code>=51&&code<=67)||(code>=80&&code<=82)||code>=95?'rain':code<=1?'sun':'cloud';
  const now=C&&isFinite(+C.temperature_2m)?{t:r1(+C.temperature_2m),type:ty(+C.weather_code,0),wind:r1(+C.wind_speed_10m||0),night:C.is_day===0?1:0}:null;
  const days=D.time.map((s,i)=>{const[y,m,dd]=String(s).split('-').map(Number);const code=+D.weather_code[i],sn=+D.snowfall_sum[i]||0,pr=+D.precipitation_sum[i]||0;
   const type=sn>0||[71,73,75,77,85,86].includes(code)?'snow':(code>=51&&code<=67)||(code>=80&&code<=82)||code>=95?'rain':code<=1?'sun':'cloud';
   return{d:new Date(y,m-1,dd),tx:r1(+D.temperature_2m_max[i]),tn:r1(+D.temperature_2m_min[i]),pr:r1(pr),type,cloud:type==='sun'?.15:type==='cloud'?.7:.95,wind:r1(+D.wind_speed_10m_max[i]||0)}});
  return{days,now};
 }finally{clearTimeout(t)}
}
/* hozirgi holat: soat, quyosh chiqishi/botishi, kunlik harorat egri chizig'i */
const sunTimes=d=>{const doy=(d-new Date(d.getFullYear(),0,0))/864e5,len=12.1+2.95*Math.cos((doy-172)/365*2*Math.PI);return[12.6-len/2,12.6+len/2]};
function nowSynth(f){const n=new Date(),h=n.getHours()+n.getMinutes()/60,[sr,ss]=sunTimes(n);
 const t=h>=sr&&h<=15?f.tn+(f.tx-f.tn)*Math.sin(Math.PI/2*(h-sr)/(15-sr)):h>15?f.tx-(f.tx-f.tn)*.75*(h-15)/(24-15+sr):f.tn+(f.tx-f.tn)*.12*(sr-h)/sr;
 const nt=h<sr-.6||h>ss+.6?1:h<sr+.4?clamp(sr+.4-h,0,1):h>ss-.4?clamp(h-(ss-.4),0,1):0;
 return{t:r1(t),type:f.type,wind:f.wind,night:nt}}
const hhmm=()=>{const n=new Date();return n.getHours()+':'+String(n.getMinutes()).padStart(2,'0')};
APP.night=()=>APP.mode==='now'&&APP.day===0&&NOW?NOW.night:0;
/* ob-havo turlari: tugma bosilganda prognozdan shu holat bo'ladigan kun topiladi */
const FIND=[
 ['now','Hozir',null],
 ['sun','Quyosh',f=>f.type==='sun'&&f.tx<35],
 ['cloud','Bulut',f=>f.type==='cloud'],
 ['rain','Yomgʻir',f=>f.type==='rain'],
 ['snow','Qor',f=>f.type==='snow'],
 ['frost','Ayoz',f=>f.tn<=-1],
 ['heat','Jazirama',f=>f.tx>=35],
 ['wind','Shamol',f=>f.wind>=9]];
const FNAME={sun:'quyoshli kun',cloud:'bulutli kun',rain:'yomgʻir',snow:'qor',frost:'ayoz',heat:'jazirama',wind:'kuchli shamol'};
/* 16 kunda bo'lmasa, iqlim bo'yicha odatda qaysi oylarda bo'lishini aytamiz */
const CLM={snow:m=>(TX[m]+TN[m])/2+cityObj().dt<=3,frost:m=>TN[m]+cityObj().dt<=0,heat:m=>TX[m]+cityObj().dt>=33.5,rain:m=>PP[m]>=.25};
const monthsOf=fn=>{const ms=[];for(let m=0;m<12;m++)if(fn(m))ms.push(m);if(!ms.length)return'';
 let st=ms.findIndex(m=>!ms.includes((m+11)%12));if(st<0)st=0;const o=ms.slice(st).concat(ms.slice(0,st));
 return o.length===1?MON[o[0]]:MON[o[0]]+'–'+MON[o[o.length-1]]};
const hits=k=>{const fn=FIND.find(x=>x[0]===k)[2];return APP.V.map((f,i)=>fn(f)?i:-1).filter(i=>i>=0)};
const sd=d=>d.getDate()+'-'+MS[d.getMonth()].toLowerCase();

/* ---------- sug'orish hisobi ---------- */
const et0=f=>{const t=(f.tx+f.tn)/2;return Math.max(0,.0023*(t+17.8)*Math.sqrt(Math.max(1,f.tx-f.tn))*(f.ra||RA[f.d.getMonth()]))};
const cet=(c,f)=>et0(f)*c.kc*((f.tx+f.tn)/2<c.tmin?.35:1);
function plan(){
 const V=APP.V,PL={};
 for(const k of new Set(S.rows.filter(Boolean))){
  const c=CROPS[k];let def=Math.min(c.thr*1.9,S.last*cet(c,V[0]));
  PL[k]=V.map(f=>{
   const frozen=f.tx<=2,e=cet(c,f),rain=f.pr*(f.type==='snow'?.6:.85);
   def=Math.max(0,def+e-rain);let w=0;
   if(!frozen&&f.type!=='rain'&&f.type!=='snow'&&def>=c.thr){w=def;def=0}
   return{w,frozen,e,rain,m:clamp(Math.round(100*(1-def/(2*c.thr))),5,100)};
  });
 }
 APP.PL=PL;
}
APP.moist=i=>{const k=S.rows.find(Boolean);return k?APP.PL[k][i].m:70};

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
const SKY={light:{sun:'#9fd0f0',cloud:'#b7c5d0',rain:'#94a4b2',snow:'#cfd8e0',heat:'#f1d6a0'},dark:{sun:'#10233a',cloud:'#18242f',rain:'#121b24',snow:'#1d2732',heat:'#2b2014'}};
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
SKY.night={sun:'#9aaccb',cloud:'#a0abba',rain:'#8f9cab',snow:'#b2bfcd',heat:'#ada08e'};
function paintSky(){const f=APP.V[APP.day];if(!f)return;const dk=isDark();document.documentElement.style.setProperty('--sky',SKY[dk?'dark':APP.night()>.5?'night':'light'][kind(f)])}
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
const cityObj=()=>CITIES.find(c=>c.id===S.city);
$('#region').innerHTML=REGIONS.map(([rn],i)=>'<option value="'+i+'">'+esc(rn)+'</option>').join('');
function fillCities(){const c=cityObj();$('#region').value=c.r;$('#city').innerHTML=REGIONS[c.r][1].map(([id,n])=>'<option value="'+id+'">'+esc(n)+'</option>').join('');$('#city').value=c.id;
 $('#cityf').hidden=REGIONS[c.r][1].length<2}
const short=()=>cityObj().n.replace(/\s*\(.*\)/,'');
const place=()=>{const c=cityObj();return c.id==='tas'?'Toshkent shahri':c.n+', '+c.rn};
$('#last').innerHTML=Array.from({length:15},(_,i)=>'<option value="'+i+'">'+(i===0?'Bugun':i+' kun oldin')+'</option>').join('');

$('#crops').innerHTML=KEYS.map(k=>'<button class="cb" data-c="'+k+'"><i class="dot" style="background:'+CROPS[k].c+'"></i>'+CROPS[k].n+'</button>').join('')+'<button class="cb" data-c=""><i class="dot none"></i>Boʻsh qoldirish</button>';

const wcount=i=>S.rows.filter(k=>k&&APP.PL[k][i].w>0).length;
function renderWeek(){const V=APP.V;
 $('#week').innerHTML=V.map((f,i)=>{const n=wcount(i);
  return '<button class="day" data-d="'+i+'" aria-pressed="'+(i===APP.day)+'"><b>'+dname(i)+'</b><span>'+fd(f.d)+'</span>'+icon(f)+'<span class="t">'+deg(f.tx)+' / '+deg(f.tn)+'</span><span>'+(f.pr>0?(f.type==='snow'?'Qor ':'Yomgʻir ')+f.pr+' mm':tlabel[f.type])+'</span><span class="w">'+(n?n+' qator sugʻoriladi':'Sugʻorish yoʻq')+'</span></button>'}).join('');
 $('#src').innerHTML=live?'<b>Jonli prognoz, 16 kun</b>: Open-Meteo, '+esc(place())+'. Yangilandi: '+liveAt+'.':(window.BOGBON_APP?(liveTry?'<b>Prognoz yuklanmoqda…</b> '+esc(place())+'.':'<b>Internetga ulanib boʻlmadi.</b> Hozircha '+esc(place())+' iqlim meʼyorlari asosidagi namunaviy prognoz koʻrsatilmoqda. Internet yoqilgach, haqiqiy prognoz oʻzi yuklanadi.'):'<b>Namunaviy prognoz, 16 kun</b>: '+esc(place())+' iqlim meʼyorlari asosida hisoblangan. Jonli maʼlumot bot serveriga ulanganda keladi.');
}
function renderRows(){
 $('#nval').textContent=S.n;$('#lval').textContent=S.len;$('#len').value=S.len;$('#last').value=S.last;fillCities();
 $('#rows').innerHTML=S.rows.map((k,i)=>'<button class="rb" data-r="'+i+'" aria-pressed="'+APP.sel.has(i)+'"><small>'+(i+1)+'</small><i class="dot'+(k?'':' none')+'"'+(k?' style="background:'+CROPS[k].c+'"':'')+'></i>'+(k?CROPS[k].n:'Boʻsh')+'</button>').join('');
 for(const b of $$('.cb'))b.disabled=!APP.sel.size;
 $('#undo').disabled=!undo.length;
 $('#status').textContent=APP.sel.size?'Tanlandi: '+[...APP.sel].sort((a,b)=>a-b).map(i=>i+1).join(', ')+'-qator. Endi ekinni bosing.':'Qatorni roʻyxatdan yoki maketdan bosib tanlang, soʻng ekinni tanlang.';
}
const mrange=w=>{const a=Math.floor(w[0]),b=Math.floor(Math.min(w[1],11.99));return a===b?MON[a]:MON[a]+'–'+MON[b]};
function renderAdvice(){
 const V=APP.V,day=APP.day,PL=APP.PL,f=V[day],L=S.len,rows=S.rows.map((k,i)=>({k,i})).filter(o=>o.k);
 const wr=rows.filter(o=>PL[o.k][day].w>0);
 let next=-1;for(let j=day+1;j<V.length&&next<0;j++)if(wcount(j))next=j;
 const head=!rows.length?'Hali hech narsa ekilmagan':wr.length?(day===0?'Bugun ':dname(day)+' ')+wr.length+' ta qatorni sugʻoring':f.type==='snow'?'Qor yogʻmoqda: sugʻorish kerak emas':f.tx<=2?'Yer muzlagan: sugʻormang':f.type==='rain'?'Yomgʻir yetarli: sugʻormang':(day===0?'Bugun':dname(day))+' sugʻorish shart emas';
 $('#head').textContent=head;
 const tot=wr.reduce((s,o)=>s+PL[o.k][day].w*.7*L,0);
 $('#sub').innerHTML=esc(fd(f.d))+', '+deg(f.tn)+'…'+deg(f.tx)+', '+tlabel[f.type]+(f.pr?' '+f.pr+' mm':'')+', shamol '+f.wind+' m/s. '+(wr.length?'Jami taxminan <b>'+Math.round(tot)+' litr</b>; ertalab yoki kechqurun bering.':rows.length?(next>=0?'Keyingi sugʻorish: <b>'+dname(next).toLowerCase()+', '+fd(V[next].d)+'</b>.':V.length+' kun ichida sugʻorish kerak boʻlmaydi.'):'Qatorni tanlab, ekin qoʻying.');
 const w0s=clamp(day-3,0,Math.max(0,V.length-7));$('#rlist').innerHTML=rows.map(({k,i})=>{const c=CROPS[k],st=PL[k][day];let a,go=false;
  if(st.w>0){a='Sugʻoring: ~'+Math.round(st.w*.7*L)+' L (metriga '+Math.round(st.w*.7)+' L)';go=true}
  else if(f.type==='snow')a='Qor namlik beradi, sugʻormang';
  else if(st.frozen)a='Yer muzlagan, sugʻormang';
  else if(f.type==='rain')a='Yomgʻir yetarli';
  else a='Namlik '+st.m+'%, kerak emas';
  return '<li><span class="nm">'+(i+1)+'-qator, '+c.n.toLowerCase()+'</span><span class="wd" aria-label="7 kunlik sugʻorish">'+PL[k].slice(w0s,w0s+7).map((s,jj)=>{const j=jj+w0s;return '<span class="'+(s.w>0?'w':s.frozen?'f':'')+(j===day?' cur':'')+'" title="'+esc(dname(j)+', '+fd(V[j].d))+'"></span>'}).join('')+'</span><span class="act'+(go?' go':'')+'">'+a+'<span class="mbar"><i style="width:'+(st.w>0?100:st.m)+'%"></i></span></span></li>'}).join('');
 const W=[],planted=[...new Set(S.rows.filter(Boolean))],tm=(f.tx+f.tn)/2;
 const tender=planted.filter(k=>f.tn<CROPS[k].frost).map(k=>CROPS[k].n);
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
 W.push(['leaf',canNow.length?'Hozir ekish mumkin':'Bu davrda ochiq yerga ekilmaydi',canNow.length?canNow.map(k=>CROPS[k].n).join(', ')+'. Muddatlar pastdagi taqvimda.':'Urugʻ, oʻgʻit va koʻchat idishlarini tayyorlang; fevral oxiridan pomidor va qalampir urugʻini koʻchatga sepish mumkin.']);
 const tipK=wr.length?wr[0].k:planted[0];
 if(tipK)W.push(['ok',CROPS[tipK].n+' boʻyicha maslahat',CROPS[tipK].tip]);
 $('#warn').innerHTML=W.map(([ic,t,d])=>'<li>'+wico(ic)+'<span><b>'+esc(t)+'</b>'+esc(d)+'</span></li>').join('');
 renderChips();
 const isNow=APP.mode==='now'&&day===0&&NOW;
 $('#badge').innerHTML=icon(isNow?{...f,type:NOW.type}:f)+'<span><b>'+deg(isNow?NOW.t:f.tx)+'</b>'+(isNow?'Hozir, '+hhmm()+(NOW.night>.5?', tun':'')+', '+tlabel[NOW.type]:esc(dname(day)+', '+fd(f.d))+', '+tlabel[f.type])+'</span>';
 const f0=V[0],w0=rows.filter(o=>PL[o.k][0].w>0);
 $('#today').innerHTML=icon(f0)+'<span>Hozir '+esc(short())+'da '+(NOW?deg(NOW.t):deg(f0.tx))+', '+tlabel[NOW?NOW.type:f0.type]+'. Bugun '+deg(f0.tn)+'…'+deg(f0.tx)+'. '+(w0.length?w0.length+' qator sugʻoriladi.':'Sugʻorish kerak emas.')+'</span>';
 const k1=rows[0]&&rows[0].k,st=k1?PL[k1][day]:null;
 $('#steps').innerHTML=st?'<li><b>'+r1(st.e).toFixed(1)+' mm</b><span>Bugʻlanadi</span><small>'+esc(dname(day))+', '+CROPS[k1].n.toLowerCase()+' qatorida, harorat va quyoshga qarab</small></li><li class="w"><b>'+r1(st.rain).toFixed(1)+' mm</b><span>Yogʻin qoʻshadi</span><small>'+(f.pr?(f.type==='snow'?'Qor erib, suvining bir qismi tuproqqa singadi':'Yomgʻirning koʻp qismi tuproqqa singadi'):'Bu kun yogʻin yoʻq')+'</small></li><li class="w"><b>'+st.m+'%</b><span>Tuproq namligi</span><small>'+(st.w>0?'Chegaradan pastga tushdi, shu kuni sugʻoriladi':'Sugʻorish chegarasi: 50%')+'</small></li>':'<li><span>Tomorqaga ekin qoʻshing, hisob shu yerda chiqadi.</span></li>';
 const pc=S.rows.filter(Boolean).length;$('#tg').href='https://t.me/'+BOT+'?start='+encodePlan();
 $('#tgnote').textContent=pc?'Tugma rejangizni ('+short()+', '+pc+' ta ekilgan qator) botga oʻtkazadi.':'Avval tomorqada qatorlarga ekin qoʻying, keyin botga ulang.';
 $('#msg').innerHTML='<div class="h">Bogʻbon</div>Bugun '+esc(short())+'da '+deg(f0.tn)+'…'+deg(f0.tx)+', '+tlabel[f0.type]+'.<br>'+(w0.length?w0.map(o=>(o.i+1)+'-qator ('+CROPS[o.k].n.toLowerCase()+'): ~'+Math.round(PL[o.k][0].w*.7*L)+' L').join('<br>'):'Sugʻorish kerak emas.')+(f0.tn<=0?'<br>Ayoz kutilmoqda: nozik ekinlarni yoping.':'')+'<div class="tm">07:00</div>';
}
function renderCal(){
 const now=(today.getMonth()+(today.getDate()-1)/31)/12*100,mine=new Set(S.rows);
 $('#cal').innerHTML='<div class="crow"><span></span><div class="mh">'+MS.map(m=>'<span>'+m+'</span>').join('')+'</div></div>'+KEYS.map(k=>{const c=CROPS[k];
  return '<div class="crow'+(mine.has(k)?' mine':'')+'"><span class="cn"><i class="dot" style="background:'+c.c+'"></i>'+c.n+'</span><div class="trk">'+c.win.map(w=>'<span class="bar" style="left:'+(w[0]/12*100)+'%;width:'+((w[1]-w[0])/12*100)+'%;background:'+c.c+'" title="'+esc(w[2]+': '+mrange(w))+'">'+esc(w[2])+'</span>').join('')+'<i class="now" style="left:'+now+'%"></i></div></div>'}).join('');
}
let lastKind='';
function refresh(build,growRows){
 APP.V=FC;
 plan();renderWeek();renderRows();renderAdvice();renderCal();
 const f=APP.V[APP.day];paintSky();setPrecip(APP.mode==='now'&&APP.day===0&&NOW&&f.type!==NOW.type?{...f,type:NOW.type}:f);
 const k=kind(f);if(k!==lastKind){lastKind=k;ambience()}
 if(APP.G){if(build)APP.G.build();APP.G.setDay();if(growRows)APP.G.grow(growRows)}
 if(wcount(APP.day)&&build)sfx('splash',{bus:'sfx',volume:.5});
}
APP.refresh=refresh;

/* ---------- harakatlar ---------- */
function toggle(i){APP.sel.has(i)?APP.sel.delete(i):APP.sel.add(i);sfx('tick');renderRows();if(APP.G)APP.G.setDay()}
APP.toggle=toggle;
$('#rows').onclick=e=>{const b=e.target.closest('.rb');if(b)toggle(+b.dataset.r)};
$('#crops').onclick=e=>{const b=e.target.closest('.cb');if(!b||!APP.sel.size)return;snap();const rs=[...APP.sel];for(const i of rs)S.rows[i]=b.dataset.c;APP.sel.clear();save();sfx('plant',{bus:'sfx'});refresh(true,rs)};
const selBy=fn=>{APP.sel=new Set(S.rows.map((_,i)=>i).filter(fn));sfx('tick');renderRows();if(APP.G)APP.G.setDay()};
$('#sAll').onclick=()=>selBy(()=>true);$('#sOdd').onclick=()=>selBy(i=>i%2===0);$('#sEven').onclick=()=>selBy(i=>i%2===1);$('#sNone').onclick=()=>selBy(()=>false);
$('#undo').onclick=()=>{if(!undo.length)return;S=JSON.parse(undo.pop());fix();APP.sel.clear();save();refresh(true)};
$('#demo').onclick=()=>{snap();S={...JSON.parse(JSON.stringify(DEMO)),city:S.city};fix();APP.sel.clear();save();refresh(true,S.rows.map((_,i)=>i))};
const setN=n=>{n=clamp(n,1,12);if(n===S.n)return;snap();const old=S.n;S.n=n;fix();APP.sel=new Set([...APP.sel].filter(i=>i<n));save();refresh(true,n>old?[n-1]:null)};
$('#nminus').onclick=()=>setN(S.n-1);$('#nplus').onclick=()=>setN(S.n+1);
$('#len').oninput=e=>{$('#lval').textContent=e.target.value};
$('#len').onchange=e=>{snap();S.len=+e.target.value;fix();save();refresh(true)};
$('#last').onchange=e=>{S.last=+e.target.value;save();refresh(false)};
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
async function getLive(c){liveTry=true;
 for(let k=0;k<2;k++){try{const r=await fetchLive(c),l=r.days;
  if(l.length>=7&&l.every(f=>isFinite(f.tx)&&isFinite(f.tn))){liveTry=false;return r}}catch(e){}
  if(S.city!==c.id)break}
 liveTry=false;return null}
function applyLive(r){const keep=FC[APP.day]&&FC[APP.day].d;FC=r.days;NOW=r.now||nowSynth(FC[0]);live=true;liveAt=hhmm();
 if(keep){const i=FC.findIndex(f=>+f.d===+keep);APP.day=i<0?0:i}refresh(true)}
async function loadCity(){
 const c=cityObj();FC=synth(c);NOW=nowSynth(FC[0]);live=false;liveTry=true;APP.mode='now';APP.day=0;APP.pick='';$('#wnote').textContent='';refresh(true);
 const r=await getLive(c);if(S.city!==c.id)return;if(r)applyLive(r);else refresh(false);
}
/* jonli prognozni yangilab turish: har 30 daqiqada va ilova qayta ochilganda */
let lastLive=Date.now();
async function reLive(){if(Date.now()-lastLive<5*60e3)return;lastLive=Date.now();const c=cityObj(),r=await getLive(c);if(r&&S.city===c.id)applyLive(r)}
setInterval(()=>{lastLive=0;reLive()},30*60e3);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(!live||Date.now()-lastLive>30*60e3)){lastLive=0;reLive()}});
addEventListener('online',()=>{if(!live){lastLive=0;reLive()}});
$('#city').onchange=e=>{S.city=e.target.value;save();loadCity()};
$('#region').onchange=e=>{S.city=REGIONS[+e.target.value][1][0][0];save();fillCities();sfx('tick');loadCity()};
APP.loadProgress=p=>{const l=$('#load');if(!l)return;l.textContent=p>=1?'':'Maket yuklanmoqda: '+Math.round(p*100)+'%';if(p>=1)l.style.opacity=0};
APP.loadFailed=()=>{const l=$('#load');if(l){l.style.opacity=1;l.textContent='3D maket yuklanmadi. Reja va maslahatlar ishlayveradi.'}};


/* ---------- pastki menyu: faol bo'lim va siljiydigan fon ---------- */
const dockLinks=$$('#dock a'),pill=$('#pill'),secs=$$('section[data-s]');let curS='';
function movePill(a,instant){if(!a)return;if(instant)pill.style.transition='none';pill.style.width=a.offsetWidth+'px';pill.style.transform='translateX('+a.offsetLeft+'px)';
 if(instant){pill.offsetWidth;pill.style.transition=''}}
function trackDock(instant){const y=innerHeight*.42;let id=secs[0].dataset.s;for(const s of secs)if(s.getBoundingClientRect().top<=y)id=s.dataset.s;
 if(id===curS&&!instant)return;curS=id;let act=null;for(const a of dockLinks){const on=a.dataset.s===id;a.setAttribute('aria-current',on);if(on)act=a}movePill(act,instant)}
let dockQ=0;addEventListener('scroll',()=>{if(!dockQ)dockQ=requestAnimationFrame(()=>{dockQ=0;trackDock()})},{passive:true});
addEventListener('resize',()=>trackDock(true));
(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>trackDock(true));trackDock(true);
$('#dock').addEventListener('click',e=>{const a=e.target.closest('a');if(a){curS='';sfx('tick')}});

/* ---------- matn animatsiyasi (GSAP + SplitText + ScrollTrigger) ---------- */
APP.introDelay=0;
function intro(){
 if(!window.gsap||!window.ScrollTrigger||!window.SplitText||RM.matches)return;
 gsap.registerPlugin(ScrollTrigger,SplitText);
 const h=SplitText.create('#h1',{type:'chars',mask:'chars'});
 const tl=gsap.timeline({defaults:{ease:'power3.out'}});
 tl.from(h.chars,{yPercent:115,duration:1,stagger:{amount:.32,ease:'power2.out'}})
   .from('#lead',{y:18,opacity:0,duration:.7},.35)
   .from('.cta',{y:12,opacity:0,duration:.6},.5)
   .from('#dock',{y:110,duration:.8,ease:'power3.out',clearProps:'transform',onComplete:()=>trackDock(true)},.95);
 for(const el of $$('h2.split')){const s=SplitText.create(el,{type:'words',mask:'words'});
  gsap.from(s.words,{yPercent:110,duration:.8,ease:'power3.out',stagger:{amount:.3,ease:'power2.out'},scrollTrigger:{trigger:el,start:'top 88%',once:true}})}
}
if(window.gsap&&!RM.matches)APP.introDelay=.7;

FC=synth(cityObj());NOW=nowSynth(FC[0]);APP.V=FC;plan();
setInterval(()=>{if(!live&&FC[0])NOW=nowSynth(FC[0]);if(APP.mode==='now'&&APP.day===0)refresh(false)},60000);
loadCity();
setTimeout(()=>{if(!APP.G)APP.loadFailed()},25000);
(document.fonts?document.fonts.ready:Promise.resolve()).then(intro,intro);
}
