# Desert Command 3D

Brauzerda ishlaydigan 3D strategiya o‘yini. Yakka jangni boshlash uchun `public/index.html` faylini oching. Internet va server talab qilinmaydi.

## Yakka jangda bazalarni joylashtirish

AI sonini belgilang. Xarita ostidan **Siz** yoki kerakli **AI** tugmasini tanlab, xaritadagi boshlang‘ich nuqtani bosing. Band nuqtani tanlasangiz, ikki o‘yinchi joy almashadi. Har bir xarita uchun joylashuv alohida saqlanadi. **Yakka jang** tugmasi bilan boshlang.

## Dozerlarni topish va guruhga buyruq berish

- **B** yoki chapdagi **DOZER** tugmasi quruvchilarni navbat bilan tanlaydi va kamerani ularga olib boradi. **I** faqat bo‘sh quruvchilarga o‘tadi. Oltin romblar minimapda o‘z dozerlaringizni ko‘rsatadi.
- Dozer tanlanganda o‘ng pastki panel har bir quruvchining holati va jonini ko‘rsatadi. Kerakli dozerga o‘tish uchun uning raqamini bosing.
- **⌘ A** (Mac) yoki **Ctrl+A** tanlangan birlik bilan bir xil turdagi barcha o‘z birliklaringizni butun xaritadan tanlaydi. Aralash guruhda birinchi birlik turi olinadi. **Hammasini tanlash** tugmasi ham shu vazifani bajaradi. O‘ng tugma bilan guruhga buyruq bering.
- **A** tugmasi yolg‘iz bosilganda kamerani chapga suradi.

## Multiplayer

Server uchun Node.js 20 yoki undan yangi versiyasi va npm kerak. Loyiha papkasida quyidagilarni bajaring.

```sh
npm ci
npm start
```

1. Brauzerda [o‘yinni oching](http://localhost:3000). Bir Wi-Fi tarmog‘idagi boshqa o‘yinchilar shu kompyuterning mahalliy IP manzilini 3000-port bilan ochadi. Masalan, `http://192.168.1.25:3000`.
2. **Multiplayer** tugmasini bosing, ismingizni kiriting va xona yarating. Bir serverdan foydalansangiz, do‘stlaringizga olti belgili kodni yuborish kifoya.
3. Har bir o‘yinchi o‘z bazasi, rangi va jamoasini tanlaydi. Bir jamoa a’zolari xaritada bir-birini ko‘radi. Pul va boshqaruv alohida. Hamma o‘z jamoasida bo‘lsa, har kim o‘zi uchun o‘ynaydi.
4. Xona egasi AI soni va qiyinligini belgilaydi. Kamida 2 kishi kerak. Odamlar va AI birgalikda 8 tagacha bo‘lishi mumkin. Masalan, 2v2, 4v4 yoki bir jamoada AI ga qarshi o‘ynang.
5. Barcha ishtirokchilar **Tayyorman** tugmasini bosgach, xona egasi jangni boshlaydi.

Multiplayer xaritasi **Sakkiz qal’a**. Chatni Enter bilan oching. Esc tugmasi chiqish oynasini ochadi. Server o‘yinni pauzaga qo‘ymaydi. Aloqa uzilsa, brauzer qayta ulanishga urinadi. Sahifani yangilasangiz, ayni oynada Multiplayer → Jangga qaytish ni tanlang. 60 soniyada qaytmagan ishtirokchi taslim bo‘ladi. Xonalar server xotirasida turadi. Server to‘xtasa, davom etayotgan janglar tugaydi.

## Internetda ishga tushirish

- Eng sodda usul — butun loyihani bitta Node veb-servis sifatida ishga tushirish. Render uchun `render.yaml` bor. Build buyrug‘i `npm ci`, ishga tushirish buyrug‘i `npm start`. HTTPS va WebSocket qo‘llaydigan bitta doimiy instansiyadan foydalaning.
- Netlify uchun `netlify.toml` saytda faqat `public/` papkasini e’lon qiladi. Multiplayer uchun Node server alohida ishlashi kerak. O‘yinning server maydoniga Node servisning `wss://your-service.example/ws` ko‘rinishidagi manzilini yozing.
- Server porti `PORT` orqali, tinglash manzili `HOST` orqali belgilanadi. Standart qiymatlar `3000` va `0.0.0.0`. Faqat shu kompyuterdan foydalanish uchun `HOST=127.0.0.1 npm start` deb ishga tushiring.
- Ommaviy serverda `CLIENT_ORIGIN` ga ruxsat berilgan sayt manzillarini vergul bilan ajratib yozing. Masalan, `https://game.example,https://your-site.netlify.app`. Server faqat `/`, `/index.html`, `/health` va `/ws` yo‘llarini ishlatadi. Xona kodini faqat o‘yinchilarga bering.

## Boshqaruv

| Tugma | Amal |
|---|---|
| WASD yoki strelkalar | Kamerani surish |
| Q/E va R/T | Aylantirish va egish |
| Sichqoncha g‘ildiragi | Masshtab |
| Chap tugma yoki ramka | Tanlash |
| O‘ng tugma | Harakat, hujum, yig‘ilish bayrog‘i |
| Shift + o‘ng tugma | Buyruqlarni navbatga qo‘yish |
| Ctrl + 1–9, keyin 1–9 | Guruh yaratish va tanlash |
| F, P | Yurib hujum qilish, patrul |

## Tekshirish

`npm test` jang qoidalari, resurslar, buyruq egasi, tuman, jamoalar, 8 ta WebSocket ulanishi, chat va qayta ulanishni tekshiradi.

`assemble.mjs` har safar `npm start` yoki `npm test` oldidan lokal HTML ichidagi umumiy o‘yin qoidalarini `match.js` bilan birlashtiradi. Hosil bo‘ladigan `engine.generated.mjs` faylini qo‘lda o‘zgartirmang. Server jangni soniyasiga 20 qadam hisoblaydi va har bir o‘yinchiga o‘ziga ko‘rinadigan holatni soniyasiga 10 marta yuboradi.

## Jamoalar va ranglar

Yakka jangda **Armiya, rang va jamoalar** panelini oching. Siz 1-jamoadasiz. AI yonidan **Siz bilan** yoki boshqa jamoa raqamini tanlang. Kamida bir raqib qoldiring.

Multiplayer xonasida har bir ishtirokchi **Jamoa** maydonidan raqam tanlaydi. Bir xil raqamdagi o‘yinchilar ittifoqchi bo‘ladi. **Rang** va jamoa bir-biridan mustaqil. Band rang boshqa o‘yinchiga berilmaydi. Sherikning ko‘rish doirasi, bazalari va harakatdagi birliklari asosiy xarita va minimapda ko‘rinadi. Chap tomondagi ismni bosib, uning bazasiga o‘ting. Sherikning mablag‘i, ishlab chiqarish navbati va boshqaruvi o‘zida qoladi.

- Xona paroli bo‘sh qolsa, xona ochiq ro‘yxatda chiqadi. Parol bilan yaratilgan xonaga kod va parol orqali kiriladi. Taklif havolasiga parol kiritilmaydi.
- Faol jangni **Kuzatish** orqali barcha tomonlar nuqtayi nazaridan ko‘rish mumkin. Kuzatuvchi buyruq bera olmaydi. Yopiq jang uchun parol ishlating.
- **Enter** orqali chatni oching. **Jamoa** kanalini tanlasangiz, xabar faqat sheriklarga boradi.
- **Alt + minimap** yoki **G → Signal** yordamida joyni belgilang. Shtabdagi sherik tugmasi $500 yuboradi.
- Reyting va natijalar shu brauzerda saqlanadi. Jang yakunidagi takror joriy sahifa xotirasida turadi. Bu vaqti-vaqti bilan olingan holatlardan tuzilgan tasvir. Uzoq janglarda xotirani tejash uchun kadrlar oralig‘i ortadi.

## AQSh razvedka mashinasi

AQShning to‘rtta armiyasida strategik markazdan **Mobile Intel** mashinasini $2 500 ga chiqaring. Mashinani tanlab **Butun xaritani ochish** tugmasini bosing. $5 000 bir marta yechiladi. Faol mashina tirik ekan, jamoangiz butun xarita va minimapni ko‘radi. Oxirgi faol mashina yo‘q qilinganda odatiy ko‘rish chegarasi qaytadi. G menyusidagi vaqtinchalik dron alohida ishlaydi.

## Hujumga javob

Harakatdagi tank va vertolyot hujumchi qurol masofasida bo‘lsa, manzilini saqlagan holda javob otadi. Bo‘sh turgan texnika uzoqdan o‘q uzgan dushmanning oxirgi ma’lum joyiga yaqinlashadi. Qiruvchi javob hujumidan so‘ng parvozini davom ettiradi. Siz belgilagan hujum nishoni ustuvor. Tank va bombardimonchi faqat yerdagi nishonlarga zarba beradi.

## Shtab va jang

**G** tugmasi orqali general buyruqlari, saflanish, minalar, savdo va grafikani boshqaring. Multiplayerda panel ochilganda ham jang davom etadi.

| Armiya | Ustunlik |
| --- | --- |
| USA Air Force | Aviatsiya zarari +22%, tezkor qiruvchilar |
| USA Standard | Tejamkor ishlab chiqarish, universal zirhli texnika |
| USA Laser | Aniq lazer nuri va uzoq masofa |
| USA Superweapon | Kuchli mudofaa, maxsus zarbalar 28% tezroq tayyor |
| China Standard | Mustahkam zirh, tez yig‘iladigan texnika |
| China Tank | Overlord juft to‘pi va qalin old zirh |
| China Infantry | Tezotar piyodalar va mustahkam bunker |
| China Nuclear | Keng portlash hududi, uzoq masofali artilleriya |
| GLA Standard | Arzon va tezkor mashinalar |
| GLA Toxin | Uch bosqichli qo‘shimcha zarar |
| GLA Stealth | Yashirin piyoda va texnika, birinchi zarba +35% |
| GLA Demolition | Kuchli portlashlar, kamroq o‘q-dori |

Dushmanga zarar yetkazish va nuqtalarni egallash XP beradi. 0, 100, 260, 480 va 760 XP da razvedka, artilleriya, havo zarbasi, desant va superqurollar ochiladi. Dozerning uchinchi qurilish bo‘limida strategik markaz bor. Markaz qurilgach ballistik raketa, orbital lazer, EMP, bombardimonchi va yadro bombasi bitta 300 soniyali (USA Superweapon uchun 216 soniyali) taymerni ishlatadi.

- Tankning orqasidan urish ko‘proq zarar yetkazadi. Tepalik, pana va birlik tajribasi jangga ta’sir qiladi.
- Mexanik avtomatik mina tozalaydi va o‘q-dori to‘ldiradi. Bosh bino, zavod, ta’minot va ta’mirlash markazlari ham o‘q-dori beradi.
- **Uch ko‘prik** xaritasida Dozerni ko‘prik yoniga olib boring va shtabda **Ko‘prik** tugmasini bosing.
- Supply Dock zaxirasi tugaydi. Neft nuqtalariga quruqlik qo‘shinini olib boring. Bank bilan $500 lik savdo bitimi bir daqiqada $700 qaytaradi. Laboratoriyada qurilish va ishlab chiqarish tezligi oshiriladi.
- FPS va tarmoq kechikishi chap tomonda ko‘rsatiladi. Radio javobi mos mahalliy ovoz mavjud bo‘lsa ishlaydi. Aks holda signal eshitiladi.

## Yadro zarbalari

5 yulduz va quvvatga ulangan strategik markaz kerak. G menyusidagi **Yadro bombasi** yoki strategik markazdagi ☢ tugmasini bosib, ko‘rinib turgan hududni tanlang. Qizil doira va minimapdagi belgi yaqinlashayotgan zarba haqida ogohlantiradi. Markazdan uzoqlashgan sari zarar pasayadi. O‘z qo‘shiningiz va sheriklaringiz zarar ko‘rmaydi. Raqamlar o‘yin birliklarida berilgan.

| Armiya | Nomi | Radius | Asosiy zarar | Kutish | Ta’sir |
| --- | --- | ---: | ---: | ---: | --- |
| USA Air Force | Skyburst | 260 | 1280 | 4 s | Havodagi nishonlarga +60% zarar |
| USA Standard | Liberty | 295 | 1440 | 6 s | Keng hududga bir martalik zarba |
| USA Laser | Prism Nova | 225 | 1650 | 5 s | Texnikani 7 soniyaga o‘chiradi |
| USA Superweapon | Zenith | 310 | 1330 | 5 s | 2 soniyadan keyin ikkinchi to‘lqin |
| China Standard | Jade Sun | 290 | 1320 | 6 s | Binolarga +30% zarar |
| China Tank | Iron Dragon | 275 | 1290 | 5 s | Yer texnikasiga +70% zarar |
| China Infantry | Red Dawn | 355 | 990 | 5 s | Piyodalarga ikki baravar zarar |
| China Nuclear | Black Sun | 330 | 1540 | 7 s | 5 soniya davomida qo‘shimcha zarar |
| GLA Standard | Dune Star | 295 | 1250 | 5 s | 3 soniyadan keyin ikkinchi to‘lqin |
| GLA Toxin | Venom | 310 | 1090 | 6 s | 6 soniya zaharli bulut qoladi |
| GLA Stealth | Nightfall | 240 | 1390 | 3 s | Qisqa ogohlantirish, 4 soniya EMP |
| GLA Demolition | Rift | 255 | 1730 | 6 s | Markazda qo‘shimcha 440 zarar |

## 3D arsenal

Arsenalda bo‘yoq, metall, rezina, oyna va mato sirtlari dastur yordamida chiziladi. Chang va yeyilish izlari model bilan birga harakatlanadi. WebGL jangida shu modellarning yengillashtirilgan ko‘rinishi ishlatiladi. Tank minorasi korpusdan alohida aylanadi. Dozer kovshi, raketa qurilmasi va yuk mashinasi holati jangdagi vazifaga qarab o‘zgaradi. Bular qurol ko‘rsatkichlarini o‘zgartirmaydi.

Bosh menyudagi **3D ARSENAL** tugmasi yettita bo‘limni ochadi. Yuqoridagi armiya nomini bosib tarkibni almashtiring. Har bir tarkibda 16 ta aviatsiya, 6 ta piyoda, 12 ta yer texnikasi, 5 ta mudofaa, 14 ta bino, 8 ta maxsus buyruq va 5 ta kema namoyishi bor.

| Tomon | Arsenal variantlari |
| --- | --- |
| USA | Air Force, Standard, Laser, Superweapon |
| China | Standard, Tank, Infantry, Nuclear |
| GLA | Standard, Toxin, Stealth, Demolition |

Jami 12 × 66 = 792 ta sinov profili. Bir xil vazifani bajaradigan modellar umumiy qismlardan foydalanadi. Har bir yo‘nalishning o‘ziga xos jihozlari va balansi bor. Masalan, China Tank uchun Overlord ikkita to‘pdan foydalanadi. GLA Toxin qurollarining ayrimlari vaqt davomida zarar yetkazadi. USA Laser optik qurollari nishonga aniq tegadi.

- Armiya tanlash oynasidagi belgilash katagi joriy modelning boshqa armiyadagi muqobiliga o‘tadi. Brauzer oxirgi armiyani eslab qoladi.
- Modelni aylantirish uchun ekranda torting. G‘ildirak yoki + va − bilan masshtabni o‘zgartiring.
- ← va → bilan keyingi yoki oldingi modelni tanlang. Space sinovni boshlaydi yoki to‘xtatadi.
- **← O‘yin** tugmasi asosiy menyuga qaytaradi.

Yakka jangda armiya va AI raqiblarini sozlash uchun **Armiya va jamoa** tugmasini bosing. Onlayn xonada o‘z armiyangizni tanlang. Jangda har bir yo‘nalish arsenalning 31 ta rolidan foydalanadi. Devor va darvoza umumiy. Aerodromda ikkita bombardimonchi ham mavjud. Og‘ir bombardimonchi ikki bosqichli zarba beradi. Jang iqtisodiyoti va uzluksiz otish uchun ayrim narxlar va qurol ko‘rsatkichlari poligondan farq qiladi. Arsenal uchun WebGL kerak. Three.js r160 va uning MIT litsenziyasi HTML ichida saqlanadi. Sahifa faqat arsenal ochilganda alohida freymda ishga tushadi.

### Qurol ko‘rsatkichlari

**Ko‘rsatkichlar** oynasida qurollangan model uchun nishon armiyasi, nishon, zarba tomoni va masofani tanlash mumkin. GLA Toxin yo‘nalishida 39 ta, qolganlarida 38 tadan profil bevosita zarar yetkazadi. Sinovdagi masofa shartli o‘yin birliklarida o‘lchanadi. Kamera tasviri masofani masshtabda aks ettirmaydi. Maxsus zarbalar butun xarita bo‘ylab ishlaydi.

Sinovda masofa va nishon turi tekshiriladi. Zarar qurol turi, aniqlik, portlash radiusi va zirhga bog‘liq. Ko‘rsatilgan o‘q soni bir namoyish uchun yuqori chegara. Jon tugasa keyingi otishlar to‘xtaydi. Asosiy jangda tanlangan qurolning bazaviy masofasi, zarari va otish oralig‘i HUDda ko‘rinadi. Jangdagi bonuslar va ishlab chiqarish ro‘yxatlari alohida saqlangan.
