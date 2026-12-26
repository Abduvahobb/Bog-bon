-- Bogʻbon: soxta statistika, sinovlarni buzish va bazani toʻldirishga qarshi cheklovlar.
-- Funksiya nomlari va parametrlari oʻzgarmagan: eski sayt va APK ishlayveradi.
-- «ichki» sxemasi API orqali ochilmaydi. IP saqlanmaydi: faqat kunlik, tuzlangan hash.

create schema if not exists ichki;
revoke all on schema ichki from public, anon, authenticated;

create table if not exists ichki.tuz (id int primary key default 1 check (id = 1), t text not null default gen_random_uuid()::text || gen_random_uuid()::text);
insert into ichki.tuz default values on conflict do nothing;
create table if not exists ichki.cheklov (kun date not null, kalit text not null, n int not null default 0, primary key (kun, kalit));
create table if not exists ichki.joylar (region text primary key, cities text[] not null);
insert into ichki.joylar (region, cities) values
  ('Toshkent shahri', array['Toshkent (markaz)', 'Bektemir tumani', 'Chilonzor tumani', 'Mirobod tumani', 'Mirzo Ulugʻbek tumani', 'Olmazor tumani', 'Sergeli tumani', 'Shayxontohur tumani', 'Uchtepa tumani', 'Yakkasaroy tumani', 'Yashnobod tumani', 'Yunusobod tumani', 'Yangihayot tumani']),
  ('Toshkent viloyati', array['Nurafshon shahri', 'Chirchiq shahri', 'Angren shahri', 'Olmaliq shahri', 'Bekobod shahri', 'Ohangaron shahri', 'Yangiyoʻl shahri', 'Bekobod tumani', 'Boʻstonliq tumani (Gʻazalkent)', 'Boʻka tumani', 'Chinoz tumani', 'Qibray tumani', 'Ohangaron tumani', 'Oqqoʻrgʻon tumani', 'Parkent tumani', 'Piskent tumani', 'Quyi Chirchiq tumani (Doʻstobod)', 'Oʻrta Chirchiq tumani (Toʻytepa)', 'Yangiyoʻl tumani', 'Yuqori Chirchiq tumani (Yangibozor)', 'Zangiota tumani (Eshonguzar)', 'Toshkent tumani (Keles)']),
  ('Andijon viloyati', array['Andijon shahri', 'Asaka shahri', 'Xonobod shahri', 'Qorasuv shahri', 'Andijon tumani (Kuyganyor)', 'Asaka tumani', 'Baliqchi tumani', 'Boʻston tumani (Boʻz)', 'Buloqboshi tumani', 'Izboskan tumani (Poytugʻ)', 'Jalaquduq tumani', 'Xoʻjaobod tumani', 'Qoʻrgʻontepa tumani', 'Marhamat tumani', 'Oltinkoʻl tumani', 'Paxtaobod tumani', 'Shahrixon tumani', 'Ulugʻnor tumani (Oqoltin)']),
  ('Namangan viloyati', array['Namangan shahri', 'Davlatobod tumani', 'Chortoq tumani', 'Chust tumani', 'Kosonsoy tumani', 'Mingbuloq tumani (Jomashoʻy)', 'Namangan tumani (Toshbuloq)', 'Norin tumani (Haqqulobod)', 'Pop tumani', 'Toʻraqoʻrgʻon tumani', 'Uychi tumani', 'Uchqoʻrgʻon tumani', 'Yangiqoʻrgʻon tumani']),
  ('Fargʻona viloyati', array['Fargʻona shahri', 'Qoʻqon shahri', 'Margʻilon shahri', 'Quvasoy shahri', 'Oltiariq tumani', 'Bagʻdod tumani', 'Beshariq tumani', 'Buvayda tumani (Ibrat)', 'Dangʻara tumani', 'Fargʻona tumani (Vodil)', 'Furqat tumani (Navbahor)', 'Qoʻshtepa tumani (Langar)', 'Quva tumani', 'Rishton tumani', 'Soʻx tumani', 'Toshloq tumani', 'Uchkoʻprik tumani', 'Oʻzbekiston tumani (Yaypan)', 'Yozyovon tumani']),
  ('Sirdaryo viloyati', array['Guliston shahri', 'Yangiyer shahri', 'Shirin shahri', 'Oqoltin tumani', 'Boyovut tumani', 'Guliston tumani', 'Xovos tumani', 'Mirzaobod tumani (Navroʻz)', 'Sayxunobod tumani', 'Sardoba tumani (Paxtaobod)', 'Sirdaryo tumani']),
  ('Jizzax viloyati', array['Jizzax shahri', 'Arnasoy tumani (Goʻliston)', 'Baxmal tumani (Usmat)', 'Doʻstlik tumani', 'Forish tumani (Yangiqishloq)', 'Gʻallaorol tumani', 'Sharof Rashidov tumani (Uchtepa)', 'Mirzachoʻl tumani (Gagarin)', 'Paxtakor tumani', 'Yangiobod tumani', 'Zomin tumani', 'Zafarobod tumani', 'Zarbdor tumani']),
  ('Samarqand viloyati', array['Samarqand shahri', 'Kattaqoʻrgʻon shahri', 'Bulungʻur tumani', 'Ishtixon tumani', 'Jomboy tumani', 'Kattaqoʻrgʻon tumani (Payshanba)', 'Qoʻshrabot tumani', 'Narpay tumani (Oqtosh)', 'Nurobod tumani', 'Oqdaryo tumani (Loyish)', 'Pastdargʻom tumani (Juma)', 'Paxtachi tumani (Ziyovuddin)', 'Payariq tumani', 'Samarqand tumani (Gulobod)', 'Tayloq tumani', 'Urgut tumani']),
  ('Navoiy viloyati', array['Navoiy shahri', 'Zarafshon shahri', 'Karmana tumani', 'Konimex tumani', 'Navbahor tumani (Beshrabot)', 'Nurota tumani', 'Qiziltepa tumani', 'Tomdi tumani (Tomdibuloq)', 'Uchquduq tumani', 'Xatirchi tumani (Yangirabot)']),
  ('Buxoro viloyati', array['Buxoro shahri', 'Kogon shahri', 'Olot tumani', 'Buxoro tumani (Galaosiyo)', 'Gʻijduvon tumani', 'Jondor tumani', 'Kogon tumani', 'Qorakoʻl tumani', 'Qorovulbozor tumani', 'Peshku tumani (Yangibozor)', 'Romitan tumani', 'Shofirkon tumani', 'Vobkent tumani']),
  ('Qashqadaryo viloyati', array['Qarshi shahri', 'Shahrisabz shahri', 'Chiroqchi tumani', 'Dehqonobod tumani (Qorashina)', 'Gʻuzor tumani', 'Qamashi tumani', 'Qarshi tumani (Beshkent)', 'Koson tumani', 'Kasbi tumani (Mugʻlon)', 'Kitob tumani', 'Koʻkdala tumani', 'Mirishkor tumani', 'Muborak tumani', 'Nishon tumani (Yangi Nishon)', 'Shahrisabz tumani', 'Yakkabogʻ tumani']),
  ('Surxondaryo viloyati', array['Termiz shahri', 'Angor tumani', 'Bandixon tumani', 'Boysun tumani', 'Denov tumani', 'Jarqoʻrgʻon tumani', 'Qiziriq tumani (Sariq)', 'Qumqoʻrgʻon tumani', 'Muzrabot tumani (Xalqobod)', 'Oltinsoy tumani (Qarluq)', 'Sariosiyo tumani', 'Sherobod tumani', 'Shoʻrchi tumani', 'Termiz tumani (Uchqizil)', 'Uzun tumani']),
  ('Xorazm viloyati', array['Urganch shahri', 'Xiva shahri', 'Bogʻot tumani', 'Gurlan tumani', 'Xonqa tumani', 'Hazorasp tumani', 'Xiva tumani', 'Qoʻshkoʻpir tumani', 'Shovot tumani', 'Urganch tumani', 'Yangiariq tumani', 'Yangibozor tumani', 'Tuproqqalʼa tumani (Pitnak)']),
  ('Qoraqalpogʻiston Respublikasi', array['Nukus shahri', 'Amudaryo tumani (Mangʻit)', 'Beruniy tumani', 'Boʻzatov tumani', 'Chimboy tumani', 'Ellikqalʼa tumani (Boʻston)', 'Kegeyli tumani', 'Moʻynoq tumani', 'Nukus tumani (Oqmangʻit)', 'Qanlikoʻl tumani', 'Qoraoʻzak tumani', 'Qoʻngʻirot tumani', 'Shumanay tumani', 'Taxtakoʻpir tumani', 'Toʻrtkoʻl tumani', 'Xoʻjayli tumani', 'Taxiatosh tumani'])
on conflict (region) do update set cities = excluded.cities;
alter table ichki.tuz enable row level security;
alter table ichki.cheklov enable row level security;
alter table ichki.joylar enable row level security;
