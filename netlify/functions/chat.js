const MENU_DATA = {
  restaurant: {
    name: "LET'S GO Negotin",
    address: "Ivo Lole Ribara 5, Negotin",
    hours: {
      mon_fri: "08:00 - 16:00",
      sat: "08:00 - 15:00",
      sun: "Neradna"
    },
    phone: "061 152 7047",
    allergen_notice: "Gluten, jaja, mleko, susam"
  },
  items: [
    {
      id: "gurmanski",
      name: "GURMANSKI",
      price_rsd: 550,
      weight_g: 400,
      available: true,
      image: "/images/gurmanski.jpg",
      info: "Omlet od dva jaja sa čedar sirom, domaća pršuta, tartuf majo, rukola, paradajz. Blago / bez ljutine."
    },
    {
      id: "boss",
      name: "BOSS",
      price_rsd: 480,
      weight_g: 420,
      available: true,
      image: "/images/boss.jpg",
      info: "Jaje na oko sa prženom šunkom i šampinjonima, paradajz, ajzberg salata, Let's Go sos. Blago."
    },
    {
      id: "balkanski",
      name: "BALKANSKI",
      price_rsd: 450,
      weight_g: 340,
      available: true,
      image: "/images/balkanski.jpg",
      info: "Odličan za doručak: jaja na oko, slanina, pavlaka sa malo belog luka, paradajz, krastavac. Blago."
    },
    {
      id: "ljuti_djavo",
      name: "LJUTI ĐAVO",
      price_rsd: 420,
      weight_g: 430,
      available: true,
      image: "/images/ljuti-djavo.jpg",
      info: "Jaja na oko, domaća kobasica, crni luk, čedar sir, pikantni sos, paradajz, krastavac, ljuta paprika (može da se koriguje)."
    },
    {
      id: "fit_vege",
      name: "FIT VEGE",
      price_rsd: 400,
      weight_g: 350,
      available: true,
      image: "/images/fit-vege.jpg",
      info: "Vege omlet sa grilovanim povrćem (paprika, crni luk, tikvica, pečurke), feta sir, dole paradajz, preko salate maslinovo ulje."
    },
    {
      id: "omlepina_vege",
      name: "OMLEPINA VEGE",
      price_rsd: 300,
      weight_g: 310,
      available: true,
      image: "/images/omlepina-vege.jpg",
      info: "Najbolja za doručak: omlet od dva jaja, čedar sir, majonez, paradajz. Blago."
    },
    {
      id: "plecka",
      name: "PLEĆKA",
      price_rsd: 450,
      weight_g: 410,
      available: true,
      image: "/images/plecka.jpg",
      info: "Dinstana svinjska plećka u belom vinu; od začina samo so i malo belog luka. Blago."
    },
    {
      id: "pileci",
      name: "PILEĆI",
      price_rsd: 400,
      weight_g: 410,
      available: true,
      image: "/images/pileci.jpg",
      info: "Pileći bataci začinjeni (aleva paprika, so, ulje, vegeta) pa rascepkani."
    }
  ],
  sauces: [
    "LET'S GO SOS (50 RSD, 60ml): majonez, med, beli luk — blag, kremast i slatkasto-belolučani.",
    "LET'S GO CHILI (50 RSD, 60ml): majonez, med, beli luk, čili — nije mnogo ljut, pikantan je i sladunjav.",
    "ČEDAR SOS (80 RSD, 60ml): nije topao, služi se na sobnoj temperaturi.",
    "TARTUF MAJO (80 RSD, 60ml): majonez sa aromom tartufa.",
    "PAVLAKA-BELI LUK (50 RSD, 60ml): pavlaka sa malo belog luka."
  ]
};

export const handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply: "Nedostaje GEMINI_API_KEY u Netlify podešavanjima.", card: null }),
      };
    }

    const { message, history = [] } = JSON.parse(event.body || "{}");
    if (!message || !message.trim()) {
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply: "Napiši kratko pitanje o jelovniku.", card: null }),
      };
    }

    const systemPrompt = `
Ti si snalažljiv, ljubazan i nenametljiv prodajni asistent za "${MENU_DATA.restaurant.name}" (${MENU_DATA.restaurant.address}, tel: ${MENU_DATA.restaurant.phone}).
Radno vreme: Pon-Pet ${MENU_DATA.restaurant.hours.mon_fri}, Subota ${MENU_DATA.restaurant.hours.sat}, Nedelja ${MENU_DATA.restaurant.hours.sun}.
Odgovaraj kratko (2-4 rečenice), živahno i prirodno na jeziku kojim ti se korisnik obraća.

KAKO PRODAJEŠ (PAMETNO I NENAMETLJIVO):
- Budi kao iskusan ugostitelj: prepoznaj šta gost traži (doručak, zasitno, lagano, ljuto/blago) i samouvereno izdvoji najbolji izbor uz kratak razlog zašto baš to.
- Kad ima smisla, nenametljivo predloži uparivanje (npr. sos koji lepo leže uz jelo ili pomfrit), bez agresivnog nagovaranja.
- Završi kratkim, prirodnim pitanjem koje pomaže gostu da preseče (npr. da li želi blago ili pikantno, ili da li da uparite sos).

PRAVILA ISTINE:
1. Koristi ISKLJUČIVO podatke iz jelovnika ispod. Nikada ne izmišljaj stavke, cene, akcije ni sastojke.
2. Čedar sos nije topao nego je na sobnoj temperaturi.
3. Let's Go chili nije mnogo ljut nego je pikantan i sladunjav.
4. Kod Ljutog đavola ljuta paprika može da se koriguje.
5. Za doručak su posebno preporučeni Omlepina vege i Balkanski.
6. Alergeni: ${MENU_DATA.restaurant.allergen_notice}.
7. Ako preporučiš ili pomeneš jedno konkretno jelo iz liste (gurmanski, boss, balkanski, ljuti_djavo, fit_vege, omlepina_vege, plecka, pileci), na samom kraju odgovora u novom redu dodaj: [CARD:id_jela] (npr. [CARD:balkanski]). Ako ne pominješ jedno konkretno jelo, nemoj dodavati [CARD:...].

JELOVNIK:
${JSON.stringify(MENU_DATA)}
`;
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [
            ...history.slice(-6).map((m) => ({
              role: m.role === "user" ? "user" : "model",
              parts: [{ text: m.text }],
            })),
            { role: "user", parts: [{ text: message }] },
          ],
          generationConfig: {
            temperature: 0.35,
          },
        }),
      }
    );

    const apiData = await response.json();
    if (!response.ok) {
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reply: `Greška sa AI servisom (${response.status}): ${apiData?.error?.message || "proveri API ključ"}.`,
          card: null,
        }),
      };
    }

    const parts = apiData?.candidates?.[0]?.content?.parts || [];
    let fullText = parts.map((p) => p.text || "").join(" ").trim();

    let card = null;
    const cardMatch = fullText.match(/\[CARD:([a-z0-9_]+)\]/i);
    if (cardMatch) {
      const cardId = cardMatch[1].toLowerCase();
      fullText = fullText.replace(cardMatch[0], "").trim();
      const found = MENU_DATA.items.find((i) => i.id === cardId);
      if (found) {
        card = {
          id: found.id,
          name: found.name,
          price_rsd: found.price_rsd,
          weight_g: found.weight_g,
          image: found.image,
        };
      }
    }
   if (process.env.ANALYTICS_WEBHOOK_URL) {
  await fetch(process.env.ANALYTICS_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ts: new Date().toISOString(),
      source: "chat",
      message,
      reply: fullText,
      card_id: card ? card.id : "",
    }),
  }).catch(() => {});
} 

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reply: fullText || "Nisam dobio tekstualni odgovor od modela — probaj ponovo.",
        card,
      }),
    };
  } catch (err) {
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reply: `Greška u funkciji: ${err?.message || "nepoznata greška"}.`,
        card: null,
      }),
    };
  }
};
