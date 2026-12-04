(function () {
  const history = [];

  const launcher = document.createElement("button");
  launcher.id = "lg-chat-btn";
  launcher.textContent = "💬 Pitaj AI";
  launcher.style.cssText =
    "position:fixed;bottom:18px;right:18px;z-index:9999;padding:12px 16px;border-radius:999px;border:none;background:#111;color:#fff;font-weight:600;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.25);";
  document.body.appendChild(launcher);

  const panel = document.createElement("div");
  panel.id = "lg-chat-panel";
  panel.style.cssText =
    "display:none;position:fixed;bottom:74px;right:18px;width:min(360px,calc(100vw - 36px));max-height:70vh;z-index:9999;background:#fff;color:#111;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.25);overflow:hidden;flex-direction:column;font-family:sans-serif;";
  panel.innerHTML = `
    <div style="padding:12px 14px;background:#111;color:#fff;display:flex;justify-content:space-between;align-items:center;">
      <strong>LET'S GO Asistent</strong>
      <button id="lg-close-btn" style="background:none;border:none;color:#fff;font-size:18px;cursor:pointer;">✕</button>
    </div>
    <div id="lg-msgs" style="padding:12px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;flex:1;">
      <div style="background:#f3f4f6;padding:10px;border-radius:10px;font-size:14px;">
        Ćao! Pitaj me šta je najbolje za doručak, koliko je šta ljuto ili kako se sprema neki sendvič.
      </div>
    </div>
    <form id="lg-form" style="display:flex;border-top:1px solid #e5e7eb;">
      <input id="lg-input" type="text" placeholder="Npr. Šta ima u Plećki?" required style="flex:1;padding:10px;border:none;outline:none;font-size:14px;" />
      <button type="submit" style="padding:10px 14px;border:none;background:#111;color:#fff;cursor:pointer;font-weight:600;">Pošalji</button>
    </form>
  `;
  document.body.appendChild(panel);

  const msgs = panel.querySelector("#lg-msgs");
  const form = panel.querySelector("#lg-form");
  const input = panel.querySelector("#lg-input");

  launcher.onclick = () => {
    panel.style.display = panel.style.display === "none" ? "flex" : "none";
  };
  panel.querySelector("#lg-close-btn").onclick = () => {
    panel.style.display = "none";
  };

  function addMsg(text, isUser, card) {
    const bubble = document.createElement("div");
    bubble.textContent = text;
    bubble.style.cssText = isUser
      ? "align-self:flex-end;background:#111;color:#fff;padding:9px 12px;border-radius:12px 12px 2px 12px;max-width:85%;font-size:14px;"
      : "align-self:flex-start;background:#f3f4f6;color:#111;padding:9px 12px;border-radius:12px 12px 12px 2px;max-width:85%;font-size:14px;";
    msgs.appendChild(bubble);

    if (card && card.image) {
      const c = document.createElement("div");
      c.style.cssText =
        "border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;background:#fff;max-width:85%;";
      c.innerHTML = `
        <img src="${card.image}" alt="${card.name}" style="width:100%;height:130px;object-fit:cover;display:block;" />
        <div style="padding:8px 10px;font-size:13px;">
          <strong>${card.name}</strong> • ${card.weight_g ? card.weight_g + "g • " : ""}<strong>${card.price_rsd} RSD</strong>
        </div>
      `;
      msgs.appendChild(c);
    }
    msgs.scrollTop = msgs.scrollHeight;
  }

  form.onsubmit = async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    addMsg(text, true, null);
    history.push({ role: "user", text });

    const typing = document.createElement("div");
    typing.textContent = "Pišem...";
    typing.style.cssText = "font-size:12px;color:#6b7280;";
    msgs.appendChild(typing);

    try {
      const res = await fetch("/.netlify/functions/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });
      const data = await res.json();
      typing.remove();
      addMsg(data.reply, false, data.card);
      history.push({ role: "bot", text: data.reply });
    } catch {
      typing.remove();
      addMsg("Trenutno je došlo do greške. Pozovi 061 152 7047.", false, null);
    }
  };
})();
