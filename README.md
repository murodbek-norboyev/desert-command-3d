# Desert Command 3D

Brauzerda ishlaydigan 3D strategiya o‘yini. Yakka jangni boshlash uchun `public/index.html` faylini oching. Internet va server talab qilinmaydi.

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
