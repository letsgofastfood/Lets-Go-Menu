(function () {
  const history = [];

  const launcher = document.createElement("button");
  launcher.id = "lg-chat-btn";
  launcher.type = "button";
  launcher.textContent = "💬 LET'S GO AI POMOĆ";
  launcher.style.cssText =
    "position:fixed;bottom:76px;right:18px;z-index:10000;padding:11px 16px;border-radius:999px;border:none;background:#111;color:#fff;font-weight:600;font-size:13.5px;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.25);";
  document.body.appendChild(launcher);

  const panel = document.createElement("div");
  panel.id = "lg-chat-panel";
  panel.style.cssText =
    "display:none;position:fixed;bottom:130px;right:18px;width:min(360px,calc(100vw - 36px));max-height:54vh;z-index:9999;background:#fff;color:#111;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.28);overflow:hidden;flex-direction:column;font-family:sans-serif;border:1px solid #e5e7eb;";

  panel.innerHTML = `
    <div style="padding:11px 14px;background:#111;color:#fff;display:flex;justify-content:space-between;align-items:center;flex-shrink:0;">
      <strong style="font-size:13.5px;letter-spacing:.3px;">LET'S GO AI POMOĆ</strong>
      <button id="lg-close-btn" type="button" aria-label="Zatvori" style="background:none;border:none;color:#fff;font-size:18px;line-height:1;cursor:pointer;padding:0 4px;">✕</button>
    </div>
    <div id="lg-msgs" style="padding:12px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;flex:1;min-height:130px;">
      <div style="background:#f3f4f6;padding:10px 12px;border-radius:10px;font-size:13.5px;line-height:1.45;">
        Napiši šta te zanima oko ponude, sastojaka, pripreme ili preporuke.
      </div>
    </div>
    <form id="lg-form" style="display:flex;align-items:center;gap:6px;padding:8px;border-top:1px solid #e5e7eb;background:#fff;flex-shrink:0;">
      <input id="lg-input" type="text" placeholder="Pitaj za sendvič, sos, pripremu..." required style="flex:1;min-width:0;padding:9px 10px;border:1px solid #d1d5db;border-radius:8px;outline:none;font-size:13.5px;" />
      <button id="lg-send-btn" type="submit" style="flex-shrink:0;padding:9px 13px;border:none;border-radius:8px;background:#111;color:#fff;cursor:pointer;font-weight:600;font-size:13.5px;">Pošalji</button>
    </form>
  `;
  document.body.appendChild(panel);

  const msgs = panel.querySelector("#lg-msgs");
  const form = panel.querySelector("#lg-form");
  const input = panel.querySelector("#lg-input");
  const sendBtn = panel.querySelector("#lg-send-btn");

  launcher.onclick = () => {
    const isOpen = panel.style.display === "flex";
    panel.style.display = isOpen ? "none" : "flex";
    if (!isOpen) {
      setTimeout(() => input.focus(), 50);
    }
  };

  panel.querySelector("#lg-close-btn").onclick = () => {
    panel.style.display = "none";
  };

  function addMsg(text, isUser, card) {
    const bubble = document.createElement("div");
    bubble.textContent = text;
    bubble.style.cssText = isUser
      ? "align-self:flex-end;background:#111;color:#fff;padding:9px 12px;border-radius:12px 12px 2px 12px;max-width:85%;font-size:13.5px;line-height:1.4;"
      : "align-self:flex-start;background:#f3f4f6;color:#111;padding:9px 12px;border-radius:12px 12px 12px 2px;max-width:88%;font-size:13.5px;line-height:1.45;";
    msgs.appendChild(bubble);

    if (card && card.image) {
      const c = document.createElement("div");
      c.style.cssText =
        "border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;background:#fff;max-width:88%;";
      c.innerHTML = `
        <img src="${card.image}" alt="${card.name}" style="width:100%;height:125px;object-fit:cover;display:block;" />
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
    sendBtn.disabled = true;

    const typing = document.createElement("div");
    typing.textContent = "Pišem...";
    typing.style.cssText = "font-size:12px;color:#6b7280;padding-left:4px;";
    msgs.appendChild(typing);
    msgs.scrollTop = msgs.scrollHeight;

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
    } finally {
      sendBtn.disabled = false;
    }
  };
})();
