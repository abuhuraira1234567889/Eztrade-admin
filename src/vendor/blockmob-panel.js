export {}; // A copy of Blockmob's request panel, used only when requests.blockmob.io can't be reached. Don't edit it here: keep this line and replace the rest with its /panel.js.
// <blockmob-requests endpoint="/admin/blockmob"></blockmob-requests>
// Requests, balance and payments for a white label's own admin panel. No framework, no build step.
// endpoint is a path on YOUR server that adds your API key and passes the call on to Blockmob (see INTEGRATION.md).
// The key must never reach the browser, so this file never asks for one.
// Your panel signs in with a token, not a cookie? Set element.request = async (path, body) => json before adding it to the page.
// It makes the call its own way: POST when there is a body, else GET. Throw an Error with the message to show.
// Look: it takes your page's font, text colour and background. Set --bm-accent on the element, and as many of these as you like:
// --bm-on-accent --bm-bg --bm-text --bm-muted --bm-line --bm-card --bm-dialog --bm-good --bm-warn --bm-bad --bm-radius --bm-radius-sm --bm-heading (a font).
// They can point at your own variables, so it follows your dark and light theme. Colours too faint to read are made stronger.
// LIVE IN EVERY WHITE LABEL: their admin panels load this file from requests.blockmob.io, so a deploy changes all of them at once.
// To try a change on one of them first, see "The panel in the white labels" in HANDOVER.md.
(() => {
  if (customElements.get("blockmob-requests")) return; // already here, from this address or from a white label's own copy
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const usd = (v) => "$" + Number(v).toLocaleString("en-US", { maximumFractionDigits: 2 });
  const day = (t) => (t ? new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");
  const many = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  // Lucide icons
  const I = {
    plus: '<path d="M5 12h14M12 5v14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', check: '<path d="M20 6 9 17l-5-5"/>', next: '<path d="m9 18 6-6-6-6"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', list: '<path d="M3 5h.01M3 12h.01M3 19h.01M8 5h13M8 12h13M8 19h13"/>', board: '<path d="M5 3v14M12 3v8M19 3v18"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01"/>', pause: '<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11"/>',
    send: '<path d="M22 12H6"/><path d="M3.1 5.43a1 1 0 0 1 1.28-1.35l17 7a1 1 0 0 1 0 1.84l-17 7a1 1 0 0 1-1.28-1.35l2.5-5.28a3 3 0 0 0 0-2.58z"/>',
    fix: '<path d="M12 20v-9M14 7a4 4 0 0 1 4 4v3a6 6 0 0 1-12 0v-3a4 4 0 0 1 4-4zM14.12 3.88 16 2M21 21a4 4 0 0 0-3.81-4M21 5a4 4 0 0 1-3.55 3.97M22 13h-4M3 21a4 4 0 0 1 3.81-4M3 5a4 4 0 0 0 3.55 3.97M6 13H2M8 2l1.88 1.88M9 7.13V6a3 3 0 1 1 6 0v1.13"/>',
    change: '<path d="M21.17 6.81a1 1 0 0 0-3.98-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.63l4.35-1.32a2 2 0 0 0 .83-.5zM15 5l4 4"/>',
    enh: '<path d="M11.02 2.81a1 1 0 0 1 1.96 0l1.06 5.56a2 2 0 0 0 1.59 1.6l5.56 1.05a1 1 0 0 1 0 1.96l-5.56 1.06a2 2 0 0 0-1.6 1.59l-1.05 5.56a1 1 0 0 1-1.96 0l-1.06-5.56a2 2 0 0 0-1.59-1.6l-5.56-1.05a1 1 0 0 1 0-1.96l5.56-1.06a2 2 0 0 0 1.6-1.59z"/>',
    feat: '<path d="M12 22V12M16 17h6M19 14v6M21 10.54V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l1.67-.95M3.29 7 12 12l8.71-5M7.5 4.27l9 5.15"/>',
    mic: '<path d="M12 19v3M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>',
    content: '<path d="M21 5H3M15 12H3M17 19H3"/>', any: '<circle cx="12" cy="12" r="10"/><path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5M12 17h.01"/>',
  };
  I.support = I.any;
  const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n] ?? I.change}</svg>`;

  // status: its name, its colour, and what is happening, in the client's words
  const ST = {
    review: ["Being priced", "", "Blockmob is working out the price. You’ll see it here."],
    quote: ["Quote ready", "ac", "Your price is ready. Work starts after you accept it."],
    queued: ["To do", "", "Accepted. It’s waiting its turn."],
    doing: ["Building", "vio", "It’s being built now."],
    waiting: ["Waiting", "", ""],
    testing: ["Testing", "vio", "It’s built, and being tested."],
    check: ["Ready to check", "ac", "It’s ready. Try it, then say if it’s right."],
    done: ["Done", "up", "Finished."],
    off: ["Not going ahead", "", "This one isn’t going ahead."],
  };
  const PAY = { due: ["Due now", "dn"], unpaid: ["Unpaid", "go"], part_paid: ["Part paid", "go"], paid: ["Paid", "up"] };
  const STEPS = ["Price", "To do", "Building", "Testing", "Your check", "Done"], AT = { review: 0, quote: 0, queued: 1, doing: 2, waiting: 2, testing: 3, check: 4, done: 5 };
  const COLS = [["Price", ["review", "quote"]], ["To do", ["queued"]], ["Building", ["doing"]], ["Waiting", ["waiting"], 1], ["Testing", ["testing"]], ["Your check", ["check"]], ["Done", ["done"]], ["Not going ahead", ["off"], 1]]; // 1: only shown when something is in it
  const TYPES = [["", "Let Blockmob decide", "any"], ["fix", "Something is broken", "fix"], ["change", "Change something", "change"], ["enh", "Improve something", "enh"], ["feat", "New feature", "feat"], ["content", "Content", "content"]];
  const BRIEF = [["requirements", "Your requirements"], ["behaviour", "Expected behaviour"], ["functionality", "Functionality"], ["design", "Design preferences"], ["dependencies", "Dependencies"], ["acceptance", "It’s finished when"], ["assumptions", "What we assumed"], ["open", "Still unclear"]];
  const URG = [["Normal", "In turn"], ["Priority", "Ahead of normal work"], ["Urgent", "Work starts now"]];

  // what they can write about, and what comes of it
  const WRITE = {
    quote: ["Ask a question, or say what should be different", "If it changes the work, you get a new quote here before you accept."],
    review: ["Write to Blockmob", "Want something different? Say it here before it’s priced."],
    check: ["Write to Blockmob", "Not built as agreed? Say what’s wrong and press Needs a change: that’s free. Something new gets its own quote."],
  };
  for (const s of ["queued", "doing", "waiting", "testing"]) WRITE[s] = ["Write to Blockmob, or ask for a change", "A change to what you accepted gets its own quote. Nothing is added until you accept that."];
  const mine = (r) => ["quote", "check"].includes(r.status) || (r.status === "waiting" && r.waitingOn === "client"); // the client has to do something
  const FIL = [["all", "All", () => true], ["mine", "Needs you", mine], ["open", "Open", (r) => !["done", "off"].includes(r.status)], ["done", "Done", (r) => r.status === "done"], ["unpaid", "Unpaid", (r) => r.outstanding > 0]];
  // not priced yet, priced at $0 and a price are three different things
  const price = (r) => (r.price === null ? (r.status === "off" ? "Not priced" : "No price yet") : r.price === 0 ? "Free" : usd(r.price));
  const chip = (t, k = "") => `<span class="chip ${k}">${esc(t)}</span>`;
  const stChip = (r) => (r.question ? chip("Needs your answer", "go") : r.status === "waiting" && r.waitingOn ? chip("Waiting on " + (r.waitingOn === "client" ? "you" : r.waitingOn), r.waitingOn === "client" ? "go" : "") : chip(ST[r.status]?.[0] ?? r.status, ST[r.status]?.[1])) + (r.onHold ? chip("On hold", "dn") : "");
  const news = (r) => (r.question ? `${r.id} has a question for you. Open it to answer.` : r.status === "quote" ? `${r.id} is priced at ${price(r)}. Open it to accept.` : `${r.id} is with Blockmob. You’ll see the price here.`);
  const payChip = (r) => (PAY[r.paymentStatus] ? chip(...PAY[r.paymentStatus]) : "");
  const payText = (r) => (PAY[r.paymentStatus] ? `<span class="${PAY[r.paymentStatus][1]}">${PAY[r.paymentStatus][0]}</span>` : "");
  const story = (r) => (r.onHold ? "Work on this is paused. Blockmob can tell you more." : r.status === "waiting" ? (r.waitingOn === "client" ? "Blockmob needs something from you. Reply below and work starts again." : `Paused${r.waitingOn ? `, waiting on ${r.waitingOn}` : ""}.`) : r.status === "done" && r.finishedAt ? `Finished on ${day(r.finishedAt)}.` : (ST[r.status]?.[2] ?? "")) + (r.status === "quote" && r.previousPrice != null ? (r.previousPrice === r.prices[0] ? " Your change is in, and the price is the same." : ` It was ${r.previousPrice ? usd(r.previousPrice) : "free"} before your change.`) : "") + (r.readyBy && !r.onHold ? ` It should be ready about ${day(r.readyBy)}.` : "");

  // colours as [r, g, b]: how far apart two are (WCAG contrast), and one mixed into another
  const lum = (c) => c.reduce((s, v, i) => s + ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i], 0);
  const far = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const mix = (a, b, n) => a.map((v, i) => v * n + b[i] * (1 - n));
  const css = (c) => `rgb(${c.map(Math.round)})`;

  // everything comes from the page: --t its text, --p its background, and the colours look() works out
  const CSS = `:host{display:block;color:var(--bm-text,inherit);font-size:15px;line-height:1.5;letter-spacing:normal;text-align:left}
#w{--ink:var(--bm-text,var(--t));--bg:var(--bm-bg,var(--p));--card:var(--bm-card,color-mix(in srgb,var(--ink) 3%,var(--bg)));--pop:var(--bm-dialog,var(--bg));--s1:color-mix(in srgb,var(--ink) 4%,var(--card));--s2:color-mix(in srgb,var(--ink) 9%,var(--card));--s3:color-mix(in srgb,var(--ink) 22%,var(--card));--line:var(--bm-line,color-mix(in srgb,var(--ink) 12%,transparent));--line2:color-mix(in srgb,var(--ink) 20%,transparent);--r:var(--bm-radius,14px);--rs:var(--bm-radius-sm,10px);--rx:min(6px,var(--rs));--hf:var(--bm-heading,inherit);color:var(--ink);font-variant-numeric:tabular-nums}
*{box-sizing:border-box;min-width:0}h2,h3,p,ul,ol,dl,dd{margin:0;padding:0}ul,ol{list-style:none}[hidden]{display:none!important}
button,input,textarea{font:inherit;color:inherit;letter-spacing:inherit}button{cursor:pointer;border:0;background:none;padding:0;text-align:left}:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
svg{width:18px;height:18px;flex:none;stroke:currentColor;fill:none;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
h2,h3{font-family:var(--hf);color:var(--ink)}h2{font-size:21px;font-weight:600;letter-spacing:-.015em;line-height:1.3;text-wrap:balance}h3{font-size:16px;font-weight:600}.m{color:var(--mut)}.d{color:var(--dim)}.s{font-size:13px}.r{margin-left:auto}.up{color:var(--up)}.dn{color:var(--dn)}.go{color:var(--go)}
.row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.two{overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:0 16px;border-radius:var(--rs);border:1px solid var(--line2);background:var(--card);font-size:14px;font-weight:600;white-space:nowrap;transition:background-color .15s,filter .15s,border-color .15s}.btn:hover{background:var(--s2)}.btn.p{background:var(--c);color:var(--on);border-color:transparent}.btn.p:hover{filter:brightness(1.1)}.btn.q{border-color:transparent;background:none;color:var(--mut)}.btn.q:hover{color:var(--ink);background:var(--s2)}.btn.no{color:var(--dn);border-color:var(--dn);background:var(--dnS)}.btn:disabled{opacity:.5;cursor:default;filter:none}.btn svg{width:16px;height:16px}
.icb{width:36px;height:36px;border-radius:var(--rs);display:grid;place-items:center;color:var(--mut);flex:none}.icb:hover{background:var(--s2);color:var(--ink)}
.chip{display:inline-flex;align-items:center;min-height:24px;padding:0 9px;border-radius:var(--rx);background:var(--s2);color:var(--mut);font-size:12.5px;font-weight:600;white-space:nowrap}.chip.ac{background:var(--c);color:var(--on)}.chip.vio{background:var(--acS);color:var(--ac)}.chip.up{background:var(--upS);color:var(--up)}.chip.go{background:var(--goS);color:var(--go)}.chip.dn{background:var(--dnS);color:var(--dn)}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:18px}
.ban{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:14px 16px;border-radius:var(--r);background:var(--dnS);color:var(--ink)}.ban>svg{color:var(--dn)}.ban p{flex:1 1 240px}
#f{container-type:inline-size}
.top{display:flex;align-items:center;gap:8px 24px;border-bottom:1px solid var(--line)}
.tabs{display:flex;gap:24px;align-self:stretch}.tabs button{min-height:52px;color:var(--mut);font-weight:600;font-size:15px;border-bottom:2px solid transparent;border-top:2px solid transparent;margin-bottom:-1px;white-space:nowrap}.tabs button:hover{color:var(--ink)}.tabs [aria-pressed=true]{color:var(--ink);border-bottom-color:var(--ac)}.top .btn{margin-block:6px}
.in{display:grid;grid-template-columns:minmax(0,1fr);gap:26px;padding-top:22px}
.need{display:grid;gap:12px;grid-template-columns:repeat(3,minmax(0,1fr))}.nd{display:grid;gap:10px;align-content:start;justify-items:start;padding:16px;border:1px solid var(--line2);border-radius:var(--r);background:var(--card);width:100%;height:100%;grid-template-rows:auto 1fr auto;transition:border-color .15s,background-color .15s}.nd:hover{background:var(--s1);border-color:var(--ac)}.nd b{font-weight:600}.nd>.row{width:100%;font-size:14px}.nd .goto{color:var(--ac);font-weight:600;display:inline-flex;align-items:center;gap:4px}.goto svg{width:15px;height:15px}
.fil{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;padding:2px;margin:-2px}.fil button{flex:none;display:inline-flex;align-items:baseline;gap:7px;padding:8px 12px;border-radius:var(--rs);color:var(--mut);font-size:14px;font-weight:600;white-space:nowrap}.fil button:hover{color:var(--ink);background:var(--s1)}.fil [aria-pressed=true]{background:var(--acS);color:var(--ac)}.fil i{font-style:normal;font-weight:500;font-size:13px}
.tools{display:flex;align-items:center;gap:10px 12px;flex-wrap:wrap}.find{position:relative;flex:1 1 180px;max-width:280px;margin-left:auto}.find svg{position:absolute;left:12px;top:11px;color:var(--dim);pointer-events:none}.find #q{padding-left:38px}
.vw{display:flex;gap:2px;padding:2px;border:1px solid var(--line);border-radius:calc(var(--rs) + min(2px,var(--rs)))}.vw .icb{width:34px;height:34px}.vw [aria-pressed=true]{background:var(--s2);color:var(--ink)}
input:not([type=radio]),textarea{background:var(--s1);border:1px solid var(--line2);border-radius:var(--rs);min-height:40px;padding:0 12px;width:100%;font-size:15px}textarea{padding:10px 12px;min-height:96px;resize:vertical;line-height:1.45;display:block}::placeholder{color:var(--dim);opacity:1}
.ls{background:var(--card);border:1px solid var(--line);border-radius:var(--r);overflow:clip}.ls li+li{border-top:1px solid var(--line)}
.rw{display:grid;grid-template:"i t st pr n"/38px minmax(0,1fr) 168px 112px 16px;gap:0 14px;align-items:center;width:100%;padding:14px 16px}button.rw:hover{background:var(--s1)}button.rw:hover .nx{color:var(--ink)}button.rw:focus-visible{outline-offset:-2px}.rw .k{grid-area:i;width:38px;height:38px;border-radius:var(--rs);background:var(--acS);color:var(--ac);display:grid;place-items:center}.rw .t{grid-area:t}.rw .t b{font-weight:600}.rw .st{grid-area:st;display:flex;flex-wrap:wrap;gap:4px}.rw .pr{grid-area:pr;text-align:right;white-space:nowrap;font-weight:600}.rw .pr span{display:block;font-size:13px;font-weight:500}.rw .nx{grid-area:n;width:16px;color:var(--dim)}.sub{display:block;font-size:13px;color:var(--dim);font-weight:500}.off .t b,.off .pr{color:var(--mut)}.off .k{background:var(--s2);color:var(--dim)}
.kids .rw{grid-template:"t pr" auto "st pr" auto/minmax(0,1fr) auto}.kids .rw .k,.kids .rw .nx{display:none}.kids .rw .st{margin-top:6px}
.lk{color:var(--ac);font-weight:600;text-decoration:underline;text-underline-offset:3px}
.more{display:block;width:100%;padding:13px;text-align:center;color:var(--ac);font-weight:600;font-size:14px;border-top:1px solid var(--line)}.more:hover{background:var(--s1)}
.board{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(216px,1fr);gap:12px;overflow-x:auto;align-items:start;padding-bottom:6px}.col{background:var(--s1);border:1px solid var(--line);border-radius:var(--r);padding:10px;display:grid;gap:8px;align-content:start;min-height:150px}.col>.row{padding:2px 4px;font-size:14px;font-weight:600}.kc{display:grid;gap:8px;justify-items:start;width:100%;padding:12px;background:var(--card);border:1px solid var(--line);border-radius:var(--rs);font-size:14px;transition:border-color .15s}.kc:hover{border-color:var(--ac)}.kc .row{width:100%;gap:6px}.kc .pr{font-weight:600}
.none{display:grid;justify-items:center;text-align:center;gap:8px;padding:52px 18px 56px}.none>svg{width:30px;height:30px;color:var(--ac);margin-bottom:4px}.none p{max-width:46ch;color:var(--mut)}.none .btn{margin-top:10px}
.money{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))}.money .card{display:grid;gap:10px;align-content:start}.big{font-family:var(--hf);font-size:32px;font-weight:600;letter-spacing:-.02em;line-height:1.1}.bar{height:8px;border-radius:min(4px,var(--rs));background:var(--s2);overflow:hidden}.bar i{display:block;height:100%;border-radius:inherit;background:var(--c)}.bar.hot i{background:var(--dn)}
.sec{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}
.inv{display:grid;grid-template:"t st pr"/minmax(0,1fr) auto 100px;gap:0 14px;align-items:center;padding:13px 16px}.inv .st{grid-area:st}.inv .pr{grid-area:pr;text-align:right;font-weight:600}
.sk{height:64px;border-radius:var(--r);background:var(--s2);animation:pulse 1.4s ease-in-out infinite}@keyframes pulse{50%{opacity:.45}}
@container (max-width:640px){.top{flex-wrap:wrap}.top .btn{order:1;width:100%;margin:0}.tabs{order:2;width:100%}.tabs button{min-height:46px}.in{padding-top:18px}.need{grid-template-columns:minmax(0,1fr)}.find{max-width:none;margin:0}.fil{flex-basis:100%}.rw{grid-template:"i t pr" auto "i st pr" auto/38px minmax(0,1fr) auto;padding:14px;align-items:start}.rw .st:not(:empty){margin-top:6px}.rw .nx{display:none}.inv{grid-template:"t pr" auto "st pr" auto/minmax(0,1fr) auto}.inv .st{margin-top:6px}}
dialog{position:fixed;inset:0 0 0 auto;margin:0;width:min(560px,100vw);height:100dvh;max-width:none;max-height:none;padding:0;border:0;border-left:1px solid var(--line2);background:var(--pop);color:var(--ink);overflow:hidden}dialog[open]{animation:in .22s cubic-bezier(.2,.8,.3,1)}dialog::backdrop{background:#0009}@keyframes in{from{transform:translateX(28px);opacity:0}}
.sh{display:grid;grid-template-rows:auto minmax(0,1fr) auto;height:100%}.sh>header{display:flex;align-items:center;gap:10px;padding:12px 12px 12px 22px;border-bottom:1px solid var(--line);color:var(--mut);font-size:14px}.sh>main{overflow-y:auto;overscroll-behavior:contain;padding:22px;display:grid;gap:26px;align-content:start;grid-template-columns:minmax(0,1fr)}.sh>footer{display:grid;gap:10px;padding:14px 22px calc(14px + env(safe-area-inset-bottom));border-top:1px solid var(--line)}.sh>footer .p{flex:1 1 auto}
.steps{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}.steps li{font-size:12.5px;color:var(--dim);white-space:nowrap;display:grid;gap:6px}.steps li::before{content:"";height:5px;border-radius:min(3px,var(--rs));background:var(--s3)}.steps .was::before{background:color-mix(in srgb,var(--ac) 45%,var(--s3))}.steps .now{color:var(--ink);font-weight:600}.steps .now::before{background:var(--ac)}.steps.up .was::before,.steps.up .now::before{background:var(--up)}
.pts{display:grid;gap:8px}.pts li{display:grid;grid-template-columns:18px minmax(0,1fr);gap:10px;overflow-wrap:anywhere}.pts svg{margin-top:2px;color:var(--up)}.pts .no,.pts .no svg{color:var(--dim)}
.opts{display:grid;gap:8px}.opt{display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid var(--line2);border-radius:var(--rs);background:var(--card);cursor:pointer}.opt:hover{background:var(--s1)}.opt:has(:checked){border-color:var(--ac);background:var(--acS)}.opt:has(:focus-visible){outline:2px solid var(--ac);outline-offset:2px}.opt input,.pick input{accent-color:var(--ac);width:17px;height:17px;margin:0;flex:none;outline:0}.opt b{font-weight:600;display:block}.opt .pr{margin-left:auto;font-weight:600;font-size:17px}
.pick{display:flex;flex-wrap:wrap;gap:8px}.pick label{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 13px;border:1px solid var(--line2);border-radius:var(--rs);background:var(--card);cursor:pointer;font-size:14px}.pick label:hover{background:var(--s1)}.pick label:has(:checked){border-color:var(--ac);background:var(--acS)}.pick label:has(:focus-visible){outline:2px solid var(--ac);outline-offset:2px}.pick input{position:absolute;opacity:0;width:1px;height:1px}.pick svg{width:16px;height:16px;color:var(--mut)}.pick :checked+svg{color:var(--ac)}
.fld{display:grid;gap:6px;font-size:14px;color:var(--mut);border:0;margin:0;padding:0}.facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 18px;padding:16px 18px}.facts dt{font-size:13px;color:var(--mut)}.facts dd{font-weight:600}.facts .bigger{font-size:22px;letter-spacing:-.015em;line-height:1.3}
.talk{display:grid;gap:8px}.talk p{padding:10px 14px;border-radius:var(--rs);border-bottom-left-radius:min(4px,var(--rs));max-width:82%;justify-self:start;background:var(--s2);white-space:pre-wrap;overflow-wrap:anywhere}.talk p.me{border-radius:var(--rs);border-bottom-right-radius:min(4px,var(--rs));background:var(--acS)}.talk .me{justify-self:end}.talk span{font-size:13px;color:var(--dim)}.talk .by{margin:6px 2px -4px;font-weight:600}.talk .ev{justify-self:center;text-align:center;margin-block:4px;overflow-wrap:anywhere}.ans .btn{white-space:normal;padding-block:8px}.btn[aria-pressed=true] svg{animation:pulse 1.4s ease-in-out infinite}
.brf summary{cursor:pointer;font-weight:600}.brf h4{margin:16px 0 4px;font-size:14px;font-weight:600}.brf p{margin-top:10px}.brf ul{list-style:outside;padding-left:18px;display:grid;gap:4px;overflow-wrap:anywhere}
.spin{width:15px;height:15px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:spin .7s linear infinite}@keyframes spin{to{rotate:1turn}}
#toast{position:fixed;left:50%;bottom:24px;translate:-50%;z-index:99;max-width:calc(100vw - 28px);padding:12px 18px;border:1px solid var(--line2);border-radius:var(--rs);background:var(--pop);box-shadow:0 16px 40px -12px #0008}
@media (max-width:560px){dialog{border:0}input:not([type=radio]),textarea{font-size:16px}.sh>header{padding-left:16px}.sh>main{padding:18px 16px}.sh>footer{padding-inline:16px}.steps li{font-size:0;gap:0}.steps .now{font-size:12.5px;gap:6px}.steps li:nth-child(n+5).now{justify-items:end}.steps li::before{justify-self:stretch}}
@media (prefers-reduced-motion:reduce){*,dialog[open]{animation:none!important;transition:none!important}}`;

  // A conversation: Blockmob on the left, the client on the right. A name shows the first time, and again when someone else writes on that side.
  const chat = (L) => {
    const by = {};
    let on;
    return `<div class="talk">${L.map((m, n) => {
      const me = (m.team ?? m.from === "Assistant") ? "" : "me", d = day(m.at), date = d === on ? "" : `<span class="ev">${(on = d)}</span>`;
      if (m.from === null) return `${date}<span class="ev">${esc(m.text)}</span>`;
      const name = !m.from || by[me] === m.from ? "" : `<span class="by ${me}">${esc((by[me] = m.from))}</span>`;
      return `${date}${name}<p class="${me}"${n === L.length - 1 ? ' id="now"' : ""}>${esc(m.text)}</p>`;
    }).join("")}</div>`;
  };

  // Speech turns into text in the browser: Chrome, Edge and Safari. Where there is none, there is no Record button.
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  class Requests extends HTMLElement {
    connectedCallback() {
      if (this.root) return;
      this.root = this.attachShadow({ mode: "open" });
      this.root.innerHTML = `<style>${CSS}</style><i id="c" hidden></i><div id="w"><section id="f"></section><p id="toast" role="status" hidden></p><dialog id="d" aria-label="Request"></dialog></div>`;
      this.box = this.root.getElementById("f");
      this.d = this.root.getElementById("d");
      Object.assign(this, { view: localStorage.bmView === "board" ? "board" : "list", filter: "all", q: "", max: 25, data: null, acc: null, tab: "requests" });
      this.look();
      this.watch = new MutationObserver(() => { this.look(); setTimeout(() => this.look(), 400); }); // the page switched to dark or light, maybe with a fade
      for (const n of [document.documentElement, document.body]) this.watch.observe(n, { attributes: true });
      this.root.addEventListener("click", (e) => this.click(e));
      this.root.addEventListener("submit", (e) => this.submit(e));
      this.d.addEventListener("close", () => this.rec?.abort());
      this.root.addEventListener("input", (e) => e.target.id === "q" && (Object.assign(this, { q: e.target.value, max: 25 }), this.draw()));
      this.root.addEventListener("change", (e) => e.target.name === "urgency" && this.accepting());
      this.draw();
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
      this.rec?.abort();
      this.watch.disconnect();
      removeEventListener("focus", this.focusing);
    }
    // Works out what CSS can't: which text goes on the brand colour, and shades of it that can be read on this page, dark or light.
    look() {
      const st = getComputedStyle(this), w = this.root.getElementById("w"), c = this.root.getElementById("c"), g = (this.pen ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true }));
      const get = (v, under = "#000") => { // any CSS colour, with what is behind it when it is see-through
        c.style.color = "";
        c.style.color = v;
        for (const f of [under, getComputedStyle(c).color]) { g.fillStyle = f; g.fillRect(0, 0, 1, 1); }
        return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3);
      };
      const set = (k, v) => w.style.setProperty(k, typeof v === "string" ? v : css(v));
      let page = "#fff";
      for (let n = this; n; n = n.parentElement ?? n.getRootNode().host) {
        const b = getComputedStyle(n).backgroundColor;
        if (b !== "transparent" && !/[,/] ?0\)$/.test(b)) { page = b; break; }
      }
      const ink = get("inherit"), bg = get(`var(--bm-bg,${page})`), card = get("var(--bm-card,transparent)", css(bg)), dark = lum(bg) < 0.2;
      const read = (x, on, min = 4.5) => { let n = 1; while (n > 0 && far(mix(x, ink, n), on) < min) n -= 0.05; return mix(x, ink, Math.max(n, 0)); }; // towards the text colour until it can be read
      let a = get("var(--bm-accent,#2f6bff)");
      const own = !dark || far(a, card) >= 2; // a dark brand colour on a dark page: black turns into the text colour, others get lighter
      if (!own) a = Math.max(...a) - Math.min(...a) < 16 ? ink : read(a, card, 3.5);
      set("--t", ink), set("--p", page), set("--c", a);
      set("--on", own && st.getPropertyValue("--bm-on-accent") ? "var(--bm-on-accent)" : far(a, [255, 255, 255]) >= Math.min(4, far(a, [17, 17, 17])) ? "#fff" : "#111");
      for (const [k, x] of [["ac", a], ["up", get("var(--bm-good,#22a565)")], ["go", get("var(--bm-warn,#e59a1a)")], ["dn", get("var(--bm-bad,#e5484d)")]]) {
        const soft = mix(x, card, 0.14);
        set(`--${k}S`, soft), set(`--${k}`, read(x, soft));
      }
      const s2 = mix(ink, card, 0.09);
      set("--mut", st.getPropertyValue("--bm-muted") ? "var(--bm-muted)" : read(mix(ink, card, 0.7), s2, 5.5));
      set("--dim", read(mix(ink, card, 0.58), s2));
      w.style.colorScheme = dark ? "dark" : "light";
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
    say(t) {
      const el = this.root.getElementById("toast");
      el.textContent = t;
      el.hidden = false;
      clearTimeout(this.saidT);
      this.saidT = setTimeout(() => (el.hidden = true), 8000);
    }

    // ---- the page
    draw() {
      const html = this.page();
      if (html === this.html) return; // nothing new: leave scroll and focus alone
      this.html = html;
      const a = this.root.activeElement, on = a && this.box.contains(a) ? (a.id ? "#" + a.id : a.dataset.id ? `[data-id="${a.dataset.id}"]` : a.dataset.do ? `[data-do="${a.dataset.do}"][data-x="${a.dataset.x ?? ""}"]` : "") : "", at = a?.selectionStart, x = [...this.box.querySelectorAll(".board,.fil")].map((e) => [e.className, e.scrollLeft]);
      this.box.innerHTML = html;
      for (const [c, l] of x) { const e = this.box.querySelector("." + c); if (e) e.scrollLeft = l; }
      const el = on && this.box.querySelector(on);
      el?.focus?.({ preventScroll: true });
      if (el?.id === "q") el.setSelectionRange(at, at);
    }
    page() {
      const a = this.acc, L = this.data, tab = (k, l) => `<button data-do="tab" data-x="${k}" aria-pressed="${this.tab === k}">${l}</button>`;
      const top = `<div class="top"><div class="tabs">${tab("requests", "Requests")}${tab("balance", a ? `Balance ${usd(a.balance)}` : "Balance")}</div><button class="btn p r" data-do="new" data-x="top">${ic("plus")}New request</button></div>`;
      if (!L) return top + (this.failed ? `<div class="none">${ic("alert")}<h3>Your requests didn’t load</h3><p>${esc(this.failed)}</p><button class="btn" data-do="again">Try again</button></div>` : `<div class="in" role="status" aria-label="Loading your requests">${`<div class="sk"></div>`.repeat(5)}</div>`);
      const d = a.paymentDue;
      return `${top}<div class="in">${this.failed ? `<div class="ban" role="alert">${ic("alert")}<p>${esc(this.failed)}</p></div>` : ""}
      ${d.required ? `<div class="ban">${ic("alert")}<p><b>${usd(d.amount)} is due now.</b> ${d.reasons.map((r) => esc(r.text)).join(". ")}.${a.developmentOnHold ? " Work on your requests is paused until it’s paid." : ""}</p><button class="btn p" data-do="pay" data-x="top">Pay ${usd(d.amount)}</button></div>` : a.developmentOnHold ? `<div class="ban">${ic("pause")}<p>Work on your requests is paused. Blockmob can tell you more.</p></div>` : ""}
      ${this.tab === "balance" ? this.balance() : this.requests()}</div>`;
    }
    requests() {
      if (!this.data.length) return `<div class="none">${ic("inbox")}<h2>Ask for your first piece of work</h2><p>Say what you need in a line or two. You get a price first, and nothing starts until you accept it. Then you can follow it here until it’s done.</p><button class="btn p" data-do="new" data-x="first">${ic("plus")}New request</button></div>`;
      const s = this.q.trim().toLowerCase(), todo = this.data.filter(mine), ok = FIL.find((f) => f[0] === this.filter)[2];
      const L = this.data.filter((r) => ok(r) && (r.id + " " + r.title).toLowerCase().includes(s)); // both views draw this same list
      const need = todo.length && this.filter === "all" && !s ? `<div class="sec"><div class="row"><h3>Needs you</h3>${todo.length > 3 ? `<button class="s goto r" data-do="filter" data-x="mine" style="color:var(--ac)">See all ${todo.length}</button>` : ""}</div><div class="need">${todo.slice(0, 3).map((r) => `<button class="nd" data-id="${esc(r.id)}">${stChip(r)}<b class="two">${esc(r.title)}</b><span class="row"><span class="d">${esc(r.id)}${r.price === null ? "" : `, ${price(r)}`}</span><span class="goto r">${{ quote: "See the quote", check: "Check it" }[r.status] ?? "Reply"}${ic("next")}</span></span></button>`).join("")}</div></div>` : "";
      const fil = FIL.map(([k, l, f]) => [k, l, this.data.filter(f).length]).filter(([k, , n]) => n || k === "all" || k === "open" || k === this.filter);
      return `${need}<div class="sec"><div class="tools"><div class="fil">${fil.map(([k, l, n]) => `<button data-do="filter" data-x="${k}" aria-pressed="${this.filter === k}">${l}<i>${n}</i></button>`).join("")}</div><label class="find">${ic("search")}<input id="q" value="${esc(this.q)}" placeholder="Search" aria-label="Search requests" autocomplete="off"></label><div class="vw">${[["list", "List"], ["board", "Board"]].map(([k, l]) => `<button class="icb" data-do="view" data-x="${k}" aria-pressed="${this.view === k}" aria-label="${l}" title="${l}">${ic(k)}</button>`).join("")}</div></div>
      ${!L.length ? `<div class="ls none">${ic("search")}<h3>No requests match</h3><button class="btn" data-do="clear">Show all requests</button></div>` : this.view === "list" ? this.list(L) : this.board(L)}</div>`;
    }
    line(r, sub, right) {
      return `<li><button type="button" class="rw${r.status === "off" ? " off" : ""}" data-id="${esc(r.id)}"><span class="k">${ic(r.kind === "support" ? "support" : r.type)}</span><span class="t"><b class="two">${esc(r.title)}</b><span class="sub">${sub}</span></span><span class="st">${stChip(r)}</span><span class="pr">${right}</span><span class="nx">${ic("next")}</span></button></li>`;
    }
    row(r) {
      return this.line(r, `${esc(r.id)}, ${r.changeTo ? `change to ${esc(r.changeTo)}` : day(r.createdAt)}`, r.price === null ? `<span class="d">${price(r)}</span>` : price(r) + payText(r));
    }
    list(L) {
      return `<div class="ls"><ul>${L.slice(0, this.max).map((r) => this.row(r)).join("")}</ul>${L.length > this.max ? `<button class="more" data-do="more">Show ${Math.min(25, L.length - this.max)} more of ${L.length}</button>` : ""}</div>`;
    }
    board(L) {
      return `<div class="board">${COLS.map(([l, st, rare]) => { const x = L.filter((r) => st.includes(r.status)); return rare && !x.length ? "" : `<section class="col" aria-label="${l}"><div class="row"><span>${l}</span><span class="d s r">${x.length}</span></div>${x.slice(0, this.max).map((r) => `<button class="kc" data-id="${esc(r.id)}">${mine(r) || r.onHold || (r.status === "waiting" && r.waitingOn) ? `<span class="row">${stChip(r)}</span>` : ""}<span class="two">${esc(r.title)}</span><span class="row s"><span class="d">${esc(r.id)}</span><span class="pr r">${r.price === null ? "" : price(r)}</span>${payText(r)}</span></button>`).join("")}${x.length > this.max ? `<button class="more" data-do="more">Show more</button>` : ""}</section>`; }).join("")}</div>`;
    }
    balance() {
      const a = this.acc, d = a.paymentDue, open = this.data.filter((r) => r.outstanding > 0), rest = Math.round((a.balance - open.reduce((s, r) => s + r.outstanding, 0)) * 100) / 100, inv = a.invoices.filter((i) => i.status !== "void"), part = a.limit ? Math.min(100, (a.balance / a.limit) * 100) : 0;
      return `<div class="money"><div class="card"><span class="m">Balance</span><span class="big">${usd(a.balance)}</span><div class="bar${part >= 100 ? " hot" : ""}" role="img" aria-label="${usd(a.balance)} of your ${usd(a.limit)} limit"><i style="width:${part}%"></i></div><span class="m s">Your limit is ${usd(a.limit)}. The balance is due when the month ends, or as soon as it passes the limit.</span></div>
      <div class="card"><span class="m">Due now</span><span class="big${d.amount > 0 ? " dn" : ""}">${usd(d.amount)}</span>${d.required ? `<span class="m s">You can pay it with the button above.</span>` : d.amount > 0 ? `<div><button class="btn p" data-do="pay" data-x="card">Pay ${usd(d.amount)}</button></div>` : `<span class="m s">${a.balance > 0 ? "Nothing to pay yet. You can pay early if you like." : "You’re all paid up."}</span>`}${a.balance > d.amount ? `<div><button class="btn" data-do="payall">Pay all ${usd(a.balance)} now</button></div>` : ""}</div></div>
      ${a.balance > 0 ? `<div class="sec"><h3>What your balance is made of</h3><div class="ls"><ul>${open.map((r) => this.line(r, `${esc(r.id)}, accepted ${day(r.acceptedAt)}`, usd(r.outstanding) + (r.outstanding === r.price ? payText(r) : `<span class="d">of ${price(r)}</span>`))).join("")}${rest > 0 ? `<li class="inv"><span>Earlier invoices</span><span class="pr">${usd(rest)}</span></li>` : ""}<li class="inv"><b>Total</b><b class="pr">${usd(a.balance)}</b></li></ul></div></div>` : ""}
      <div class="sec"><h3>Invoices</h3>${inv.length ? `<div class="ls"><ul>${inv.map((i) => `<li class="inv"><span>${esc(i.id)}<span class="sub">${day(i.createdAt)}${i.requests.length ? `, ${i.requests.length > 3 ? many(i.requests.length, "request") : i.requests.map((r) => esc(r.id)).join(", ")}` : ""}</span></span><span class="st">${i.status === "paid" ? chip("Paid", "up") : i.reason === "early" ? chip("Not paid yet", "go") : chip("Due", "dn")}</span><span class="pr">${usd(i.amount)}</span></li>`).join("")}</ul></div>` : `<p class="m">No invoices yet. The first one comes when a month ends with something to pay.</p>`}</div>`;
    }

    // ---- the side panel: one request, or a new one
    sheet(head, main, foot, form) {
      this.d.innerHTML = `<form class="sh" ${form}><header>${head}<button type="button" class="icb r" data-do="close" aria-label="Close" title="Close">${ic("x")}</button></header><main>${main}</main><footer${foot ? "" : " hidden"}><p class="dn s" id="err" role="alert" hidden></p>${foot}</footer></form>`;
      if (!this.d.open) this.d.showModal();
    }
    async show(id) {
      const r = this.data?.find((r) => r.id === id);
      if (r) this.one(r);
      const { request } = await this.api("/requests/" + encodeURIComponent(id)), f = this.d.querySelector("form");
      if (r && (!this.d.open || f?.dataset.id !== id || f.dataset.busy)) return; // closed, or on to something else, before the messages came
      const text = f?.message?.value, u = f?.urgency?.value;
      this.one(request);
      const g = this.d.querySelector("form");
      if (text && g.message) g.message.value = text;
      if (u && g.urgency) { g.urgency.value = u; this.accepting(); }
    }
    // Not clear enough to price yet: Blockmob's assistant asks one question at a time. Each answer comes back with the next one, or with the price.
    talk(r) {
      const o = r.question.options, said = r.messages?.filter((m) => m.from);
      this.sheet(`<span>${esc(r.id)}, asked ${day(r.createdAt)}</span>`, `<div class="sec"><h2>${esc(r.title)}</h2>${this.about(r)}<p class="m">A few questions first, so the price is right and we build what you have in mind. You can close this and carry on later.</p></div>
      ${said ? chat([...(r.details ? [{ at: r.createdAt, from: "", team: false, text: r.details }] : []), ...said]) : `<div class="sk"></div>`}
      <div class="sec">${o.length ? `<div class="row ans">${o.map((s) => `<button name="pick" value="${esc(s)}" class="btn">${esc(s)}</button>`).join("")}</div>` : ""}<label class="fld">${o.length ? "Or in your own words" : "Your answer"}<textarea name="message" maxlength="4000" aria-describedby="now" style="color:var(--ink)"></textarea></label></div>`,
      `<div class="row"><button name="action" value="comment" class="btn p">Send answer</button><button name="action" value="cancel" class="btn q">Cancel this request</button></div>`, `data-form="act" data-ask="1" data-id="${esc(r.id)}"`);
      const m = this.d.querySelector("main");
      m.scrollTop = m.scrollHeight;
      this.d.querySelector("textarea").focus({ preventScroll: true });
    }
    // a change to work they accepted before: a way back to that
    about(r) {
      return r.changeTo ? `<p class="m">A change to <button type="button" class="lk" data-id="${esc(r.changeTo)}">${esc(r.changeTo)}</button>${r.acceptedAt || r.status === "off" ? "." : `. What you accepted there carries on as agreed, whatever you decide here.`}</p>` : "";
    }
    one(r) {
      if (r.question) return this.talk(r);
      const kids = this.data?.filter((k) => k.changeTo === r.id) ?? [], say = r.kind === "support" ? null : WRITE[r.status];
      if (r.messages) this.on = r; // the one that is open
      const B = r.brief, parts = B ? BRIEF.filter(([k]) => B[k]?.length) : [];
      const b = (a, l, k = "", off = false) => `<button name="action" value="${a}" class="btn ${k}"${off ? " disabled" : ""}>${l}</button>`, i = AT[r.status], live = !["done", "off"].includes(r.status), stop = r.status === "quote" && this.acc?.paused && r.price > 0;
      const fact = (l, v, k = "") => `<div><dt>${l}</dt><dd class="${k}">${v}</dd></div>`;
      const facts = `${r.status === "quote" ? "" : fact("Price", price(r), "bigger") + fact("Still to pay", usd(r.outstanding), "bigger")}${r.acceptedAt ? fact("Accepted", `${day(r.acceptedAt)}${r.acceptedBy ? ` by ${esc(r.acceptedBy)}` : ""}`) : ""}${r.free ? fact("Free because", esc(r.free)) : ""}${r.deposit ? fact("Due before work starts", usd(r.deposit)) : ""}`;
      this.sheet(`<span>${esc(r.id)}, asked ${day(r.createdAt)}</span>`, `<div class="sec"><h2>${esc(r.title)}</h2>${this.about(r)}<div class="row" style="gap:6px">${stChip(r)}${payChip(r)}</div></div>
      <div class="sec">${i === undefined ? "" : `<ol class="steps${r.status === "done" ? " up" : ""}">${STEPS.map((s, n) => `<li class="${n < i ? "was" : n === i ? "now" : ""}"${n === i ? ' aria-current="step"' : ""}>${s}</li>`).join("")}</ol>`}<p class="m">${esc(story(r))}</p></div>
      ${r.scope.length ? `<div class="sec"><h3>What’s included</h3><ul class="pts">${r.scope.map((s) => `<li>${ic("check")}<span>${esc(s)}</span></li>`).join("")}${(r.notIncluded ?? []).map((s) => `<li class="no">${ic("x")}<span>Not included: ${esc(s)}</span></li>`).join("")}</ul></div>` : ""}
      ${B?.goal || parts.length ? `<details class="card brf"><summary>What we understood</summary>${B.goal ? `<p>${esc(B.goal)}</p>` : ""}${parts.map(([k, l]) => `<h4>${l}</h4><ul>${B[k].map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`).join("")}</details>` : ""}
      ${r.status === "quote" ? `<fieldset class="fld"><legend class="m" style="padding:0 0 8px">How soon do you need it?</legend><div class="opts">${URG.map(([l, s], n) => `<label class="opt" style="color:var(--ink)"><input type="radio" name="urgency" value="${n}" data-price="${r.prices[n]}"${n === r.urgency ? " checked" : ""}><span><b>${l}</b><span class="m s">${s}</span></span><span class="pr">${r.prices[n] ? usd(r.prices[n]) : "Free"}</span></label>`).join("")}</div></fieldset>` : ""}
      ${facts ? `<dl class="card facts">${facts}</dl>` : ""}
      ${kids.length ? `<div class="sec"><h3>Changes you asked for</h3><div class="ls kids"><ul>${kids.map((k) => this.row(k)).join("")}</ul></div></div>` : ""}
      <div class="sec"><h3>Messages</h3>${r.messages ? (r.messages.length ? chat(r.messages) : `<p class="m">No messages yet.</p>`) : `<div class="sk"></div>`}
      ${live ? `<label class="fld" style="margin-top:6px"><span id="ask">${say?.[0] ?? "Write to Blockmob"}</span><textarea name="message" maxlength="4000" style="color:var(--ink)"${say ? ' aria-describedby="why"' : ""}></textarea></label>${say ? `<p class="m s" id="why">${say[1]}</p>` : ""}<div class="row">${b("comment", ic("send") + "Send message")}${["queued", "review"].includes(r.status) ? b("cancel", "Cancel this request", "q r") : ""}</div>` : ""}</div>`,
      r.status === "quote" ? `${stop ? `<p class="go s">You can accept this once your balance is paid down.</p>` : ""}<div class="row">${b("accept", "Accept", "p", stop)}<button type="button" class="btn" data-do="write">Ask or change</button>${b("cancel", "No thanks", "q")}</div>`
      : ["queued", "doing", "waiting", "testing"].includes(r.status) && r.kind !== "support" ? `<div class="row"><button type="button" class="btn" data-do="write">${ic("change")}Change something</button></div>`
      : r.status === "check" ? `<div class="row">${b("approve", ic("check") + "Looks good", "p")}${b("changes", "Needs a change")}</div>` : "", `data-form="act" data-id="${esc(r.id)}"`);
      if (r.status === "quote") this.accepting();
    }
    accepting() {
      const p = +this.d.querySelector("[name=urgency]:checked")?.dataset.price;
      this.d.querySelector("[value=accept]").textContent = p ? `Accept for ${usd(p)}` : "Accept, it’s free";
    }
    ask() {
      this.sheet(`<span>New request</span>`, `<label class="fld">What do you need?<input name="title" required maxlength="90" placeholder="Add a dark mode switch" autocomplete="off" style="color:var(--ink)"></label>
      <div class="fld"><div class="row"><label for="det">Details</label>${SR ? `<button type="button" class="btn r" data-do="mic" aria-pressed="false">${ic("mic")}Record</button>` : ""}</div><textarea id="det" name="details" maxlength="2000" placeholder="What should it do, and where?${SR ? " Type it, or press Record and say it." : ""}" style="color:var(--ink);min-height:140px"></textarea></div>
      <fieldset class="fld"><legend style="padding:0 0 8px">What kind of work is it?</legend><div class="pick">${TYPES.map(([k, l, i], n) => `<label style="color:var(--ink)"><input type="radio" name="type" value="${k}"${n ? "" : " checked"}>${ic(i)}${l}</label>`).join("")}</div></fieldset>`,
      `<p class="m s">You get a price first. Nothing starts until you accept it.</p><div class="row"><button class="btn p">Send request</button><button type="button" class="btn q" data-do="close">Cancel</button></div>`, `data-form="new"`);
      this.d.querySelector("[name=title]").focus();
    }
    // Writes what they say into Details as they speak, after anything already there, and into the title if that is empty. No sound is kept.
    mic(el) {
      if (this.rec) return this.rec.stop();
      const { title, details } = el.form, err = el.form.querySelector("#err"), was = details.value.trim(), r = (this.rec = new SR());
      const on = (yes) => { details.readOnly = yes; el.classList.toggle("no", yes); el.setAttribute("aria-pressed", yes); el.innerHTML = ic("mic") + (yes ? "Stop" : "Record"); };
      let why = "", heard = false, named = "";
      Object.assign(r, { continuous: true, interimResults: true, lang: navigator.language });
      r.onresult = (e) => {
        const said = [];
        for (const { 0: { transcript } } of Array.from(e.results)) {
          const t = transcript.trim(), last = said.at(-1);
          if (last && `${t} `.toLowerCase().startsWith(`${last} `.toLowerCase())) said.pop(); // Android sends the same sentence again each time it grows
          if (t) said.push(t);
        }
        heard ||= !!said.length;
        details.value = [was, ...said].filter(Boolean).join(" ").slice(0, 2000);
        details.scrollTop = details.scrollHeight;
        const t = details.value.split(/[.!?\n]/)[0];
        if (title.value === named) title.value = named = t.length > 60 ? t.slice(0, 61).replace(/\s+\S*$/, "") : t; // never over a title they typed
        if (details.value.length === 2000) r.stop();
      };
      r.onerror = (e) => (why = e.error);
      r.onend = () => {
        this.rec = null;
        on(false);
        if (why === "aborted" || (heard && (!why || why === "no-speech"))) return;
        err.textContent = why === "not-allowed" || why === "service-not-allowed" ? "The microphone is blocked. Allow it for this site in your browser, or type instead." : !why || why === "no-speech" ? "We didn’t hear anything. Try again, or type it." : "The microphone didn’t work. Try again, or type it.";
        err.hidden = false;
      };
      err.hidden = true;
      on(true);
      r.start();
    }

    async click(e) {
      const path = e.composedPath();
      if (path[0] === this.d) return void (this.d.querySelector("[name=title]")?.value || this.d.querySelector("[name=message]")?.value || this.d.close()); // outside the panel, unless something is half written
      const el = path.find((n) => n.dataset && (n.dataset.do || n.dataset.id) && n.tagName !== "FORM"), x = el?.dataset;
      if (!x) return;
      if (x.id) return this.show(x.id).catch((er) => (this.d.close(), this.say(er.message)));
      if (x.do === "tab" || x.do === "filter" || x.do === "view") { Object.assign(this, { [x.do]: x.x, max: 25 }); if (x.do === "view") localStorage.bmView = x.x; return this.draw(); }
      if (x.do === "more") { this.max += 25; return this.draw(); }
      if (x.do === "clear") { Object.assign(this, { q: "", filter: "all" }); return this.draw(); }
      if (x.do === "again") { this.failed = ""; this.draw(); return this.load(); }
      if (x.do === "close") return this.d.close();
      if (x.do === "new") return this.ask();
      if (x.do === "mic") return this.mic(el);
      if (x.do === "write") {
        const t = this.d.querySelector("[name=message]");
        t.closest(".sec").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
        return t.focus({ preventScroll: true });
      }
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
      const f = e.target, by = e.submitter ?? f.querySelector(".btn.p"), pick = by?.name === "pick", action = pick ? "comment" : by?.value, v = Object.fromEntries(new FormData(f)), err = f.querySelector("#err");
      const tell = (t) => { err.closest("footer").hidden = false; err.textContent = t; err.hidden = false; };
      if (f.dataset.busy) return;
      this.rec?.abort();
      if (pick) v.message = by.value;
      if (f.dataset.form === "act") {
        if (action === "cancel" && !by.classList.contains("no")) { by.classList.add("no"); by.textContent = "Yes, cancel it"; return; } // asks once more
        if ((action === "changes" || action === "comment") && !v.message.trim()) {
          if (action === "changes") f.querySelector("#ask").textContent = "What should change?";
          tell(action === "changes" ? "Write what should change, then press Needs a change again." : f.dataset.ask ? "Write your answer first." : "Write your message first.");
          return f.message.focus();
        }
      }
      f.dataset.busy = 1;
      err.hidden = true;
      const btns = [...f.querySelectorAll("button:not([data-do=close]):not(:disabled)")], was = by.innerHTML;
      btns.forEach((b) => (b.disabled = true));
      by.innerHTML = `<span class="spin"></span>${f.dataset.form === "new" ? "Reading your request…" : action === "comment" ? (f.dataset.ask ? "Reading your answer…" : "Reading your message…") : esc(by.textContent)}`;
      try {
        if (f.dataset.form === "new") {
          const { request: r } = await this.api("/requests", { title: v.title, details: v.details, ...(v.type ? { type: v.type } : {}) });
          await this.load();
          if (this.d.open && f.isConnected) await this.show(r.id); // straight to its price
          else this.say(news(r));
        } else {
          const { request: r, change: k } = await this.api("/requests/" + encodeURIComponent(f.dataset.id), { action, ...(action === "accept" ? { urgency: +v.urgency } : {}), ...(v.message ? { message: v.message } : {}) });
          if (action === "cancel") { this.d.close(); this.say(`${r.id} was cancelled.`); }
          else if (this.d.open && f.isConnected) {
            const more = r.answers?.length > (this.on?.id === r.id ? this.on.answers.length : 0);
            this.one(k ?? r); // a change to accepted work: straight to its quote
            if (action === "comment" && !k && !more) this.d.querySelector("#now")?.scrollIntoView({ block: "center" }); // an answer or a message, not a new quote
          } else if (k) this.say(`That’s a change to ${r.id}, so it has its own quote. ${news(k)}`); // closed while it was reading: leave it closed
          else if (f.dataset.ask || r.previousPrice != null) this.say(news(r));
          await this.load();
        }
      } catch (er) {
        if (!f.isConnected) return this.say(er.message);
        delete f.dataset.busy;
        tell(er.message);
        by.innerHTML = was;
        btns.forEach((b) => (b.disabled = false));
      }
    }
  }
  customElements.define("blockmob-requests", Requests);
})();
