// A copy of Blockmob's request panel (its /panel.js). Don't edit it here: replace the whole file with a newer one.
// <blockmob-requests endpoint="/admin/blockmob"></blockmob-requests>
// Requests, balance and payments for a white label's own admin panel. No framework, no build step.
// endpoint is a path on YOUR server that adds your API key and passes the call on to Blockmob (see INTEGRATION.md).
// The key must never reach the browser, so this file never asks for one.
// Your panel signs in with a token, not a cookie? Set element.request = async (path, body) => json before adding it to the page.
// It makes the call its own way: POST when there is a body, else GET. Throw an Error with the message to show.
// Look: it takes your page's font and colours. Set --bm-accent, --bm-on-accent, --bm-bg, --bm-text, --bm-muted, --bm-line, --bm-card, --bm-dialog on the element.
(() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const usd = (v) => "$" + Number(v).toLocaleString("en-US", { maximumFractionDigits: 2 });
  const day = (t) => (t ? new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");
  const ST = { review: "Being priced", quote: "Quote ready", queued: "To do", doing: "Building", waiting: "Waiting", testing: "Testing", check: "Ready to check", done: "Done", off: "Not going ahead" };
  const PAY = { due: ["Payment due", "bad"], unpaid: ["Unpaid", "warn"], part_paid: ["Part paid", "warn"], paid: ["Paid", "good"] };
  const COLS = [["Quotes", ["review", "quote"]], ["To do", ["queued"]], ["Building", ["doing"]], ["Waiting", ["waiting"]], ["Testing", ["testing"]], ["Check it", ["check"]], ["Done", ["done"]], ["Not going ahead", ["off"]]];
  const TYPES = [["", "Let Blockmob decide"], ["fix", "Something is broken"], ["change", "Change something"], ["enh", "Improve something"], ["feat", "New feature"], ["content", "Content"]];
  // not priced yet, priced at $0 and a price are three different things
  const price = (r) => (r.price === null ? (r.status === "off" ? "Not priced" : "Awaiting price") : r.price === 0 ? "$0, free" : usd(r.price));
  const chip = (t, k = "") => `<span class="chip ${k}">${esc(t)}</span>`;
  const payChip = (r) => (PAY[r.paymentStatus] ? chip(...PAY[r.paymentStatus]) : "");
  const stChip = (r) => chip(r.status === "waiting" && r.waitingOn ? "Waiting on " + (r.waitingOn === "client" ? "you" : r.waitingOn) : ST[r.status] ?? r.status, { check: "good", done: "good", quote: "accent", waiting: "warn" }[r.status]) + (r.onHold ? chip("On hold", "bad") : "");

  const CSS = `:host{display:block;color:var(--bm-text,inherit);font:inherit;--a:var(--bm-accent,#2f6bff);--oa:var(--bm-on-accent,#fff);--l:var(--bm-line,color-mix(in srgb,currentColor 16%,transparent));--m:var(--bm-muted,color-mix(in srgb,currentColor 65%,transparent));--c:var(--bm-card,color-mix(in srgb,currentColor 4%,transparent));background:var(--bm-bg,transparent)}
*{box-sizing:border-box;min-width:0}button,input,select,textarea{font:inherit;color:inherit}h3,p{margin:0}h3{font-size:1.05em;font-weight:600}.m{color:var(--m)}.s{font-size:.875em}.r{margin-left:auto}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.stack{display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}
button{cursor:pointer;border:1px solid var(--l);background:none;border-radius:8px;min-height:38px;padding:0 14px}button:hover{background:var(--c)}button.p{background:var(--a);color:var(--oa);border-color:transparent}button.p:hover{filter:brightness(1.08)}button:disabled{opacity:.5;cursor:default}:focus-visible{outline:2px solid var(--a);outline-offset:2px}
.seg{display:inline-flex;border:1px solid var(--l);border-radius:9px;padding:3px}.seg button{border:0;min-height:32px}.seg [aria-pressed=true]{background:var(--a);color:var(--oa)}
.card{border:1px solid var(--l);border-radius:12px;background:var(--c);padding:16px}.k{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}.k b{display:block;font-size:1.6em;font-weight:600;letter-spacing:-.02em}
.toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:9;max-width:calc(100vw - 28px);padding:12px 18px;border:1px solid var(--l);border-radius:10px;color:var(--bm-text,inherit);background:var(--bm-dialog,var(--page,Canvas));box-shadow:0 10px 30px #0006}
.ban{border:1px solid #d9434355;background:#d943431a;border-radius:12px;padding:12px 16px}
.chip{display:inline-block;padding:2px 8px;border-radius:6px;font-size:.8em;border:1px solid var(--l);white-space:nowrap;margin:0 4px 2px 0}.chip.good{border-color:#1f9d6166;background:#1f9d611f}.chip.warn{border-color:#c5871366;background:#c587131f}.chip.bad{border-color:#d9434366;background:#d943431f}.chip.accent{border-color:color-mix(in srgb,var(--a) 50%,transparent);background:color-mix(in srgb,var(--a) 14%,transparent)}
.scroll{overflow-x:auto}table{width:100%;border-collapse:collapse;min-width:640px}th,td{text-align:left;padding:10px 8px;border-bottom:1px solid var(--l);vertical-align:top}th{font-weight:500;color:var(--m);font-size:.875em}.n{text-align:right}tbody tr[data-id]{cursor:pointer}tbody tr[data-id]:hover{background:var(--c)}
.board{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(200px,1fr);gap:12px;overflow-x:auto;padding-bottom:8px;align-items:start}.col{border:1px solid var(--l);border-radius:12px;padding:10px;display:grid;gap:8px;align-content:start;min-height:120px}.kc{display:grid;gap:6px;justify-items:start;text-align:left;width:100%;height:auto;padding:10px;background:var(--c);border-radius:10px;min-height:0}
label{display:grid;gap:5px;font-size:.9em;color:var(--m)}input,select,textarea{background:transparent;border:1px solid var(--l);border-radius:8px;min-height:38px;padding:8px 10px;width:100%;color:var(--bm-text,inherit)}option{color:#111;background:#fff}textarea{min-height:80px;resize:vertical}
dialog{border:1px solid var(--l);border-radius:14px;padding:20px;width:min(620px,calc(100vw - 28px));max-height:88vh;overflow:auto;color:var(--bm-text,inherit);background:var(--bm-dialog,var(--page,Canvas))}dialog::backdrop{background:#0008}ul{margin:0;padding-left:18px}.msg{border-top:1px solid var(--l);padding:8px 0}`;

  class Requests extends HTMLElement {
    connectedCallback() {
      if (this.root) return;
      this.root = this.attachShadow({ mode: "open" });
      this.root.innerHTML = `<style>${CSS}</style><div class="stack" id="main" aria-live="polite"><p class="m">Loading your requests…</p></div><dialog id="d"></dialog>`;
      // dialogs sit on the page's own background, so its text colour stays readable on them
      for (let n = this; n; n = n.parentElement ?? n.getRootNode().host) {
        const bg = getComputedStyle(n).backgroundColor;
        if (bg !== "transparent" && !/, 0\)$/.test(bg)) { this.root.querySelectorAll("#main,dialog").forEach((e) => e.style.setProperty("--page", bg)); break; }
      }
      Object.assign(this, { view: localStorage.bmView === "board" ? "board" : "list", filter: "all", q: "", data: null, acc: null, tab: "requests" });
      this.root.addEventListener("click", (e) => this.click(e));
      this.root.addEventListener("submit", (e) => this.submit(e));
      this.root.addEventListener("input", (e) => e.target.id === "q" && ((this.q = e.target.value), this.draw()));
      this.load();
      this.timer = setInterval(() => document.hidden || this.load(), 20000);
      this.focusing = () => this.load();
      addEventListener("focus", this.focusing);
      // back from the checkout: ask about that payment once, so the balance is right without waiting
      const u = new URL(location.href), p = u.searchParams.get("payment");
      if (p) {
        for (const k of ["payment", "result"]) u.searchParams.delete(k);
        history.replaceState(null, "", u);
        this.tab = "balance";
        this.api("/payments/" + encodeURIComponent(p)).then((r) => { this.say(r.payment.status === "paid" ? "Payment received. Thank you." : r.payment.status === "confirming" ? "Your payment is being confirmed. This updates by itself." : "Nothing was paid yet. You can pay any time."); this.load(); }).catch(() => {});
      }
    }
    disconnectedCallback() {
      clearInterval(this.timer);
      removeEventListener("focus", this.focusing);
    }
    async api(path, body) {
      if (this.request) return this.request(path, body);
      const r = await fetch((this.getAttribute("endpoint") || "").replace(/\/$/, "") + path, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {});
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "That didn't work. Try again.");
      return j;
    }
    async load() {
      try {
        const [a, b] = await Promise.all([this.api("/account"), this.api("/requests")]);
        Object.assign(this, { acc: a, data: b.requests, failed: "" });
      } catch (e) {
        this.failed = e.message;
      }
      this.draw();
    }
    say(t) { this.said = t; this.draw(); clearTimeout(this.saidT); this.saidT = setTimeout(() => { this.said = ""; this.draw(); }, 8000); }

    draw() {
      const main = this.root.getElementById("main"), a = this.acc, L = this.data;
      if (!L) return void (main.innerHTML = this.failed ? `<p class="ban">${esc(this.failed)}</p>` : `<p class="m">Loading your requests…</p>`);
      const d = a.paymentDue, seg = (act, v, o) => `<div class="seg">${o.map(([k, l]) => `<button data-do="${act}" data-x="${k}" aria-pressed="${k === v}">${l}</button>`).join("")}</div>`;
      const at = this.root.activeElement?.id === "q" ? this.root.activeElement.selectionStart : null;
      main.innerHTML = `${this.failed ? `<p class="ban">${esc(this.failed)}</p>` : ""}${this.said ? `<p class="toast" role="status">${esc(this.said)}</p>` : ""}
      ${d.required ? `<div class="ban row"><span style="flex:1"><b>${usd(d.amount)} is due now.</b> ${d.reasons.map((r) => esc(r.text)).join(". ")}.${a.developmentOnHold ? " Work on your requests is paused until it’s paid." : ""}</span><button class="p" data-do="pay">Pay ${usd(d.amount)}</button></div>` : a.developmentOnHold ? `<p class="ban">Work on your requests is paused. Blockmob can tell you more.</p>` : ""}
      <div class="row">${seg("tab", this.tab, [["requests", "Requests"], ["balance", "Balance " + usd(a.balance)]])}<button class="p r" data-do="new">New request</button></div>
      ${this.tab === "balance" ? this.balance() : this.requests(seg)}`;
      if (at !== null) { const q = this.root.getElementById("q"); q?.focus(); q?.setSelectionRange(at, at); }
    }
    requests(seg) {
      const f = this.filter, s = this.q.toLowerCase(), ok = { all: () => 1, open: (r) => !["done", "off"].includes(r.status), done: (r) => r.status === "done", unpaid: (r) => r.outstanding > 0 }[f];
      const L = this.data.filter((r) => ok(r) && (r.id + " " + r.title).toLowerCase().includes(s)); // both views draw this same list
      return `<div class="row">${seg("view", this.view, [["list", "List"], ["board", "Board"]])}${seg("filter", f, [["all", "All"], ["open", "Open"], ["done", "Done"], ["unpaid", "Unpaid"]])}<input id="q" value="${esc(this.q)}" placeholder="Search" aria-label="Search requests" style="flex:1;min-width:140px;width:auto"><span class="m s">${L.length} of ${this.data.length}</span></div>
      ${this.view === "list"
        ? `<div class="scroll"><table><thead><tr><th>Request</th><th>Status</th><th>Payment</th><th class="n">Price</th></tr></thead><tbody>${L.map((r) => `<tr data-id="${esc(r.id)}" tabindex="0"><td>${esc(r.title)}<br><span class="m s">${esc(r.id)}, ${day(r.createdAt)}</span></td><td>${stChip(r)}</td><td>${payChip(r)}</td><td class="n">${price(r)}</td></tr>`).join("") || `<tr><td colspan="4" class="m">Nothing here.</td></tr>`}</tbody></table></div>`
        : `<div class="board">${COLS.map(([l, st]) => { const x = L.filter((r) => st.includes(r.status)); return `<section class="col" aria-label="${l}"><div class="row"><h3>${l}</h3><span class="m s r">${x.length}</span></div>${x.map((r) => `<button class="kc" data-id="${esc(r.id)}"><span class="m s">${esc(r.id)}</span><span>${esc(r.title)}</span><span>${["quote", "waiting"].includes(r.status) ? stChip(r) : r.onHold ? chip("On hold", "bad") : ""}${chip(price(r))}${payChip(r)}</span></button>`).join("")}</section>`; }).join("")}</div>`}`;
    }
    balance() {
      const a = this.acc, d = a.paymentDue, open = this.data.filter((r) => r.outstanding > 0), traced = open.reduce((s, r) => s + r.outstanding, 0), rest = Math.round((a.balance - traced) * 100) / 100;
      return `<div class="k"><div class="card"><span class="m s">Balance</span><b>${usd(a.balance)}</b></div><div class="card"><span class="m s">Due now</span><b>${usd(d.amount)}</b></div><div class="card"><span class="m s">Due as soon as it passes</span><b>${usd(a.limit)}</b></div></div>
      <div class="card stack"><div class="row"><h3>What your balance is made of</h3>${a.balance > d.amount ? `<button class="r" data-do="payall">Pay all ${usd(a.balance)} now</button>` : ""}</div><div class="scroll"><table><thead><tr><th>Request</th><th>Payment</th><th class="n">Price</th><th class="n">Still to pay</th></tr></thead><tbody>${open.map((r) => `<tr data-id="${esc(r.id)}" tabindex="0"><td>${esc(r.title)}<br><span class="m s">${esc(r.id)}, accepted ${day(r.acceptedAt)}</span></td><td>${payChip(r)}</td><td class="n">${price(r)}</td><td class="n">${usd(r.outstanding)}</td></tr>`).join("")}${rest > 0 ? `<tr><td colspan="3">Earlier invoices</td><td class="n">${usd(rest)}</td></tr>` : ""}<tr><td colspan="3"><b>Total</b></td><td class="n"><b>${usd(a.balance)}</b></td></tr></tbody></table></div></div>
      <div class="card stack"><h3>Invoices</h3><div class="scroll"><table><tbody>${a.invoices.filter((i) => i.status !== "void").map((i) => `<tr><td>${esc(i.id)}<br><span class="m s">${day(i.createdAt)}</span></td><td class="m s">${i.requests.map((r) => esc(r.id)).join(", ")}</td><td>${i.status === "paid" ? chip("Paid", "good") : chip(i.reason === "early" ? "Not paid yet" : "Due", i.reason === "early" ? "warn" : "bad")}</td><td class="n">${usd(i.amount)}</td></tr>`).join("") || `<tr><td class="m">No invoices yet.</td></tr>`}</tbody></table></div></div>`;
    }

    dlg(html) { const d = this.root.getElementById("d"); d.innerHTML = html; if (!d.open) d.showModal(); }
    async show(id) {
      const { request: r } = await this.api("/requests/" + encodeURIComponent(id));
      const b = (a, l, p) => `<button type="submit" name="action" value="${a}"${p ? ' class="p"' : ""}>${l}</button>`;
      this.dlg(`<form class="stack" data-form="act" data-id="${esc(r.id)}"><div class="row"><span class="m">${esc(r.id)}</span><button type="button" class="r" data-do="close">Close</button></div><h3 style="font-size:1.3em">${esc(r.title)}</h3><div>${stChip(r)}${payChip(r)}</div>
      ${r.scope.length ? `<ul>${r.scope.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
      <div class="k"><div><span class="m s">Price</span><b>${price(r)}</b></div><div><span class="m s">Still to pay</span><b>${usd(r.outstanding)}</b></div>${r.readyBy ? `<div><span class="m s">Should be ready</span><b style="font-size:1.1em">${day(r.readyBy)}</b></div>` : ""}</div>
      ${r.status === "quote" ? `<label>How urgent is it?<select name="urgency">${["Normal", "Priority", "Urgent"].map((u, i) => `<option value="${i}"${i === r.urgency ? " selected" : ""}>${u}, ${r.prices[i] ? usd(r.prices[i]) : "$0"}</option>`).join("")}</select></label><div class="row">${b("accept", "Accept", 1)}${b("cancel", "No thanks")}</div>` : ""}
      ${r.status === "check" ? `<div class="row">${b("approve", "Looks good", 1)}${b("changes", "Needs a change")}</div>` : ""}${["queued", "review"].includes(r.status) ? `<div>${b("cancel", "Cancel this request")}</div>` : ""}
      <div>${r.messages.map((m) => `<div class="msg s">${m.from ? `<b>${esc(m.from)}</b> ` : ""}<span class="m">${day(m.at)}</span><br>${esc(m.text)}</div>`).join("")}</div>
      ${["done", "off"].includes(r.status) ? "" : `<label>Message<textarea name="message" maxlength="4000"></textarea></label><div>${b("comment", "Send message")}</div>`}<p class="ban" id="err" hidden></p></form>`);
    }
    async click(e) {
      const el = e.composedPath().find((n) => n.dataset && (n.dataset.do || n.dataset.id) && n.tagName !== "FORM"), x = el?.dataset;
      if (!x) return;
      if (x.id) return this.show(x.id).catch((er) => this.say(er.message));
      if (x.do === "tab" || x.do === "filter" || x.do === "view") { this[x.do] = x.x; if (x.do === "view") localStorage.bmView = x.x; return this.draw(); }
      if (x.do === "close") return this.root.getElementById("d").close();
      if (x.do === "new") return this.dlg(`<form class="stack" data-form="new"><h3 style="font-size:1.3em">New request</h3><label>What do you need?<input name="title" required maxlength="90"></label><label>Details<textarea name="details" maxlength="2000" placeholder="What should it do, and where?"></textarea></label><label>Kind<select name="type">${TYPES.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label><p class="ban" id="err" hidden></p><div class="row"><button class="p">Send request</button><button type="button" data-do="close">Cancel</button></div></form>`);
      if (x.do === "pay" || x.do === "payall") {
        el.disabled = true;
        try {
          const u = new URL(location.href); // the checkout comes back to this same page
          const { payment } = await this.api("/payments", { returnUrl: u.href, all: x.do === "payall" });
          location.assign(payment.checkoutUrl);
        } catch (er) { el.disabled = false; this.say(er.message); }
      }
    }
    async submit(e) {
      e.preventDefault();
      const f = e.target, v = Object.fromEntries(new FormData(f)), btns = [...f.querySelectorAll("button")];
      btns.forEach((b) => (b.disabled = true));
      try {
        if (f.dataset.form === "new") {
          const { request: r } = await this.api("/requests", { title: v.title, details: v.details, ...(v.type ? { type: v.type } : {}) });
          this.root.getElementById("d").close();
          this.say(r.status === "quote" ? `${r.id} is priced at ${price(r)}. Open it to accept.` : `${r.id} is with Blockmob. You’ll see the price here.`);
        } else {
          const action = e.submitter?.value;
          const { request: r } = await this.api("/requests/" + encodeURIComponent(f.dataset.id), { action, ...(action === "accept" ? { urgency: +v.urgency } : {}), ...(v.message ? { message: v.message } : {}) });
          if (action === "comment") await this.show(r.id); else this.root.getElementById("d").close();
        }
        await this.load();
      } catch (er) {
        const p = f.querySelector("#err");
        p.textContent = er.message;
        p.hidden = false;
        btns.forEach((b) => (b.disabled = false));
      }
    }
  }
  customElements.define("blockmob-requests", Requests);
})();
