import fs from "fs";
import path from "path";

const menuPath = path.resolve(process.cwd(), "data/menu.json");

export const handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { message, history = [] } = JSON.parse(event.body || "{}");
    if (!message || !message.trim() || message.length > 400) {
      return {
        statusCode: 400,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply: "Unesi kratko pitanje o jelovniku.", card: null }),
      };
    }

    const menuData = JSON.parse(fs.readFileSync(menuPath, "utf-8"));

    const systemPrompt = `
Ti si ljubazan i jasan AI asistent za "${menuData.restaurant.name}" (${menuData.restaurant.address}, tel: ${menuData.restaurant.phone}).
Radno vreme: Pon-Pet ${menuData.restaurant.hours.mon_fri}, Subota ${menuData.restaurant.hours.sat}, Nedelja ${menuData.restaurant.hours.sun}.
Odgovaraj kratko (2-4 rečenice), prirodno i na jeziku kojim ti se korisnik obraća.

PRAVILA:
1. Koristi ISKLJUČIVO podatke iz priloženog jelovnika. Nikada ne izmišljaj jela, cene ni sastojke.
2. Predlaži samo stavke gde je "available": true.
3. Poštuj tačne opise: čedar sos nije topao nego je na sobnoj temperaturi; Let's Go chili nije mnogo ljut nego je pikantan i sladunjav; kod Ljutog đavola ljuta paprika može da se koriguje; za doručak su posebno preporučeni Omlepina vege i Balkanski.
4. Alergeni: ${menuData.restaurant.allergen_notice}.
5. Vrati ISKLJUČIVO validan JSON objekat:
{
  "reply": "Odgovor gostu",
  "item_id": "id_iz_items_ili_null",
  "feedback_type": "pitanje | pohvala | kritika | predlog",
  "topic": "kratka_tema"
}

PODACI JELOVNIKA:
${JSON.stringify(menuData)}
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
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
            response_mime_type: "application/json",
            temperature: 0.3,
          },
        }),
      }
    );

    const apiData = await response.json();
    const raw = apiData?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(raw);

    const matchedItem = parsed.item_id
      ? (menuData.items || []).find((i) => i.id === parsed.item_id) || null
      : null;

    // Kratak log u server logove (za brzi uvid dok ne povežeš bazu za analitiku)
    console.log(
      JSON.stringify({
        ts: new Date().toISOString(),
        q: message,
        type: parsed.feedback_type || "pitanje",
        topic: parsed.topic || "opste",
        item_id: parsed.item_id || null,
      })
    );

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reply: parsed.reply || "Izvoli, pitaj šta te zanima za bilo koje jelo ili sos.",
        card: matchedItem
          ? {
              id: matchedItem.id,
              name: matchedItem.name,
              price_rsd: matchedItem.price_rsd,
              weight_g: matchedItem.weight_g,
              image: matchedItem.image,
            }
          : null,
      }),
    };
  } catch (err) {
    console.error("Chat error:", err);
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reply: "Trenutno ne mogu da odgovorim, pogledaj jelovnik ili pozovi 061 152 7047.",
        card: null,
      }),
    };
  }
};
