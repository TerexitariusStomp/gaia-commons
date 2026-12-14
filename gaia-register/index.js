// gaia-register — Gaia Commons member registry & sponsored-transaction worker
// Recovered from the deployed Cloudflare Worker bundle (content/v2 API).
// Requires: ethers (v6), Cloudflare KV binding GAIA, secrets RELAYER_KEY + LANDING_ADMIN_TOKEN.
import { Contract, JsonRpcProvider, Signature, Wallet } from "ethers";

const __name = (target, value) => Object.defineProperty(target, "name", { value, configurable: true });

// index.js
var CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type,Authorization"
};
var clip = /* @__PURE__ */ __name((v, n2) => typeof v === "string" ? v.slice(0, n2) : null, "clip");
var json = /* @__PURE__ */ __name((body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json", ...CORS }
}), "json");
var isAddr = /* @__PURE__ */ __name((a) => /^0x[0-9a-fA-F]{40}$/.test(a || ""), "isAddr");
var authed = /* @__PURE__ */ __name((request, env2) => env2.LANDING_ADMIN_TOKEN && (request.headers.get("Authorization") || "") === `Bearer ${env2.LANDING_ADMIN_TOKEN}`, "authed");
async function listPrefix(env2, prefix, limit = 500) {
  const out = [];
  let cursor;
  do {
    const page = await env2.GAIA.list({ prefix, cursor, limit: 1e3 });
    out.push(...page.keys);
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor && out.length < limit);
  return out.slice(0, limit);
}
__name(listPrefix, "listPrefix");
var index_default = {
  async fetch(request, env2, ctx) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }
    if (request.method === "GET" && url.pathname.endsWith("/health")) {
      return json({ status: "ok", service: "gaia-register" });
    }
    if (request.method === "POST" && url.pathname.endsWith("/register")) {
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== "object") {
        return json({ error: "JSON body required" }, 400);
      }
      const regId = clip(body.regId, 64) || crypto.randomUUID();
      const addr = isAddr(body.address) ? body.address.toLowerCase() : null;
      const knownRegId = addr ? await env2.GAIA.get(`addr/${addr}`) : null;
      const effectiveRegId = knownRegId && knownRegId !== regId ? knownRegId : regId;
      const existing = await env2.GAIA.get(`reg/${effectiveRegId}`);
      const rec = {
        regId,
        address: addr,
        name: clip(body.name, 120),
        tribe: clip(body.tribe, 160),
        customNetwork: clip(body.customNetwork, 160),
        region: clip(body.region, 160),
        birthDate: clip(body.birthDate, 32),
        birthTime: clip(body.birthTime, 32),
        birthPlace: clip(body.birthPlace, 160),
        inviteCode: clip(body.inviteCode, 64),
        language: clip(body.language, 16),
        offer: clip(body.offer, 500),
        endorsers: clip(body.endorsers, 300),
        interes: clip(body.interes, 400),
        expertise: clip(body.expertise, 600),
        participation: clip(body.participation, 600),
        links: clip(body.links, 800),
        pctTokens: clip(body.pctTokens, 8),
        userAgent: clip(request.headers.get("User-Agent"), 300),
        referer: clip(request.headers.get("Referer"), 300),
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      if (existing) {
        try {
          const ex = JSON.parse(existing);
          rec.approved = ex.approved;
          rec.vouches = ex.vouches;
          rec.grant = ex.grant;
          rec.createdAt = ex.createdAt || rec.createdAt;
        } catch (e) {
        }
      }
      if (!rec.approved && (rec.name || "").trim()) {
        const regs = await listPrefix(env2, "reg/", 500);
        let named = 0;
        for (const k of regs) {
          const r = await env2.GAIA.get(k.name, "json");
          if (r && (r.name || "").trim()) named++;
        }
        if (named < 13) rec.approved = true;
      }
      rec.regId = effectiveRegId;
      await env2.GAIA.put(`reg/${effectiveRegId}`, JSON.stringify(rec));
      if (addr) await env2.GAIA.put(`addr/${addr}`, effectiveRegId);
      return json({ ok: true, regId: effectiveRegId, created: !existing, approved: !!rec.approved });
    }
    if (request.method === "GET" && url.pathname.endsWith("/profile")) {
      const addr = (url.searchParams.get("address") || "").toLowerCase();
      if (!isAddr(addr)) return json({ error: "Invalid address" }, 400);
      const regId = await env2.GAIA.get(`addr/${addr}`);
      const rec = regId ? await env2.GAIA.get(`reg/${regId}`, "json") : null;
      return json({
        profile: rec ? {
          name: rec.name,
          tribe: rec.tribe,
          region: rec.region,
          birthDate: rec.birthDate,
          birthTime: rec.birthTime,
          birthPlace: rec.birthPlace,
          offer: rec.offer,
          endorsers: rec.endorsers,
          interes: rec.interes || "",
          expertise: rec.expertise || "",
          participation: rec.participation || "",
          links: rec.links || "",
          pctTokens: rec.pctTokens || "",
          avatar: rec.avatar || ""
        } : { name: null }
      });
    }
    if (request.method === "POST" && url.pathname.endsWith("/register-files")) {
      const form = await request.formData().catch(() => null);
      if (!form) return json({ error: "multipart/form-data body required" }, 400);
      const regId = clip(form.get("regId"), 64);
      if (!regId) return json({ error: "regId required" }, 400);
      const files = form.getAll("files").filter((f2) => f2 instanceof File && f2.size > 0);
      const stored = [];
      for (const [i, f2] of files.slice(0, 8).entries()) {
        if (f2.size > 12 * 1024 * 1024) continue;
        const safe = f2.name.replace(/[^\w.() -]/g, "_").slice(-80);
        const key = `f/${regId}/${i}-${safe}`;
        const meta = { name: clip(f2.name, 160), type: clip(f2.type, 100), size: f2.size, ts: (/* @__PURE__ */ new Date()).toISOString() };
        await env2.GAIA.put(key, await f2.arrayBuffer(), { metadata: meta });
        stored.push({ key, ...meta });
      }
      return json({ ok: true, stored });
    }
    if (request.method === "GET" && url.pathname.endsWith("/myfile")) {
      const key = url.searchParams.get("key") || "";
      const addr = (url.searchParams.get("address") || "").toLowerCase();
      if (!key.startsWith("f/") || key.includes("..")) return json({ error: "Invalid key" }, 400);
      if (!isAddr(addr)) return json({ error: "Invalid address" }, 400);
      const regId = await env2.GAIA.get(`addr/${addr}`);
      if (!regId || !key.startsWith(`f/${regId}/`)) return json({ error: "Not your file" }, 403);
      const obj = await env2.GAIA.get(key, "arrayBuffer");
      if (!obj) return json({ error: "Not found" }, 404);
      const { metadata } = await env2.GAIA.getWithMetadata(key);
      return new Response(obj, { headers: {
        "content-type": metadata && metadata.type || "application/octet-stream",
        "cache-control": "private, max-age=300"
      } });
    }
    if (request.method === "GET" && url.pathname.endsWith("/files")) {
      if (!authed(request, env2)) return json({ error: "Unauthorized" }, 401);
      const regId = url.searchParams.get("regId");
      const keys = await listPrefix(env2, regId ? `f/${clip(regId, 64)}/` : "f/");
      const files = [];
      for (const k of keys) {
        const { metadata } = await env2.GAIA.getWithMetadata(k.name);
        files.push({ key: k.name, ...metadata || {} });
      }
      return json({ files });
    }
    if (request.method === "GET" && url.pathname.endsWith("/file")) {
      if (!authed(request, env2)) return json({ error: "Unauthorized" }, 401);
      const key = url.searchParams.get("key") || "";
      if (!key.startsWith("f/")) return json({ error: "Bad key" }, 400);
      const { value, metadata } = await env2.GAIA.getWithMetadata(key, "arrayBuffer");
      if (value === null) return json({ error: "Not found" }, 404);
      return new Response(value, {
        headers: {
          "Content-Type": metadata && metadata.type || "application/octet-stream",
          "Content-Disposition": `inline; filename="${(metadata && metadata.name || "file").replace(/"/g, "")}"`,
          ...CORS
        }
      });
    }
    if (request.method === "GET" && url.pathname.endsWith("/registrations")) {
      if (!authed(request, env2)) return json({ error: "Unauthorized" }, 401);
      const keys = await listPrefix(env2, "reg/", 200);
      const registrations = [];
      for (const k of keys) {
        const rec = await env2.GAIA.get(k.name, "json");
        if (rec) registrations.push(rec);
      }
      registrations.sort((a, b2) => (b2.createdAt || "").localeCompare(a.createdAt || ""));
      return json({ registrations });
    }
    if (request.method === "GET" && url.pathname.endsWith("/offers")) {
      const keys = await listPrefix(env2, "reg/", 500);
      const offers = [];
      for (const k of keys) {
        const rec = await env2.GAIA.get(k.name, "json");
        if (rec && rec.offer) {
          offers.push({ name: rec.name || "Member", offer: rec.offer, region: rec.region || null });
        }
      }
      return json({ offers });
    }
    if (request.method === "GET" && url.pathname.endsWith("/directory")) {
      const keys = await listPrefix(env2, "reg/", 500);
      const members = [];
      for (const k of keys) {
        const rec = await env2.GAIA.get(k.name, "json");
        if (rec && rec.name) {
          members.push({ name: rec.name, region: rec.region || null, tribe: rec.tribe || null, offer: rec.offer || null, address: rec.address || null, approved: !!rec.approved });
        }
      }
      return json({ members });
    }
    if (request.method === "POST" && url.pathname.endsWith("/hours")) {
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== "object") return json({ error: "JSON body required" }, 400);
      const addr = (body.address || "").toLowerCase();
      if (!isAddr(addr)) return json({ error: "Invalid address" }, 400);
      const currency = clip(body.currency, 16);
      if (!["HSOCIAL", "HECO", "KHRONOS"].includes(currency)) {
        return json({ error: "currency must be HSOCIAL, HREGEN or KHRONOS" }, 400);
      }
      const hours = Number(body.hours);
      if (!Number.isFinite(hours) || hours <= 0 || hours > 96) {
        return json({ error: "hours must be 0\u201396" }, 400);
      }
      const weekAgo = Date.now() - 7 * 24 * 3600 * 1e3;
      const wkKeys = await listPrefix(env2, `hr/${addr}/`, 200);
      let weekSum = 0;
      for (const k of wkKeys) {
        const r = await env2.GAIA.get(k.name, "json");
        if (r && r.status !== "rejected" && Date.parse(r.createdAt || 0) > weekAgo) {
          weekSum += Number(r.hours) || 0;
        }
      }
      if (weekSum + hours > 96) {
        return json({ error: `Weekly cap reached (96 Triad tokens/week across HECO+HSOCIAL+KHRONOS); ${Math.max(0, 96 - weekSum)} left` }, 400);
      }
      const key = `hr/${addr}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
      const rec = {
        key,
        address: addr,
        currency,
        hours,
        description: clip(body.description, 500),
        evidence: clip(body.evidence, 500),
        status: "pending",
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      await env2.GAIA.put(key, JSON.stringify(rec));
      return json({ ok: true, key });
    }
    if (request.method === "GET" && url.pathname.endsWith("/hours")) {
      const addr = (url.searchParams.get("address") || "").toLowerCase();
      if (!addr) {
        if (!authed(request, env2)) return json({ error: "Unauthorized" }, 401);
        const keys2 = await listPrefix(env2, "hr/", 500);
        const requests2 = [];
        for (const k of keys2) {
          const rec = await env2.GAIA.get(k.name, "json");
          if (rec) requests2.push(rec);
        }
        requests2.sort((a, b2) => (b2.createdAt || "").localeCompare(a.createdAt || ""));
        return json({ requests: requests2 });
      }
      if (!isAddr(addr)) return json({ error: "Invalid address" }, 400);
      const keys = await listPrefix(env2, `hr/${addr}/`, 200);
      const requests = [];
      for (const k of keys) {
        const rec = await env2.GAIA.get(k.name, "json");
        if (rec) requests.push(rec);
      }
      requests.sort((a, b2) => (b2.createdAt || "").localeCompare(a.createdAt || ""));
      return json({ requests });
    }
    if (request.method === "POST" && url.pathname.endsWith("/hours/approve")) {
      if (!authed(request, env2)) return json({ error: "Unauthorized" }, 401);
      const body = await request.json().catch(() => null);
      const key = clip(body && body.key, 120);
      if (!key || !key.startsWith("hr/")) return json({ error: "key required" }, 400);
      const rec = await env2.GAIA.get(key, "json");
      if (!rec) return json({ error: "Not found" }, 404);
      const steward = clip(body.steward, 80) || "steward";
      if (clip(body.status, 16) === "rejected") {
        rec.status = "rejected";
        rec.rejectedBy = steward;
      } else {
        rec.approvals = Array.isArray(rec.approvals) ? rec.approvals : [];
        if (!rec.approvals.includes(steward)) rec.approvals.push(steward);
        rec.status = rec.approvals.length >= STEWARD_QUORUM ? "verified" : "pending";
      }
      rec.reviewedAt = (/* @__PURE__ */ new Date()).toISOString();
      await env2.GAIA.put(key, JSON.stringify(rec));
      return json({ ok: true, key, status: rec.status, approvals: rec.approvals || [], quorum: STEWARD_QUORUM });
    }
    if (request.method === "POST" && url.pathname.endsWith("/members/approve")) {
      if (!authed(request, env2)) return json({ error: "Unauthorized" }, 401);
      const body = await request.json().catch(() => null);
      const regId = clip(body && body.regId, 120);
      const addr = (body && body.address || "").toLowerCase();
      let rec = null, key = null;
      if (regId) {
        key = `reg/${regId}`;
        rec = await env2.GAIA.get(key, "json");
      } else if (isAddr(addr)) {
        rec = await findRegByAddress(env2, addr);
        if (rec) key = `reg/${rec.regId}`;
      }
      if (!rec || !key) return json({ error: "Member not found" }, 404);
      const wantApprove = clip(body.approved, 8) !== "false";
      if (wantApprove && !rec.approved && body.force !== true) {
        const vouches = rec.vouches || [];
        if (vouches.length < VOUCHES_REQUIRED) {
          return json({ error: `Needs ${VOUCHES_REQUIRED} community vouches first (${vouches.length}/${VOUCHES_REQUIRED})` }, 400);
        }
      }
      rec.approved = wantApprove;
      rec.approvedBy = clip(body.steward, 80) || "steward";
      rec.approvedAt = (/* @__PURE__ */ new Date()).toISOString();
      await env2.GAIA.put(key, JSON.stringify(rec));
      return json({ ok: true, regId: rec.regId, approved: rec.approved, vouches: (rec.vouches || []).length });
    }
    if (request.method === "POST" && url.pathname.endsWith("/members/credit")) {
      if (!authed(request, env2)) return json({ error: "Unauthorized" }, 401);
      const body = await request.json().catch(() => null);
      const addr = (body && body.address || "").toLowerCase();
      const amount = Math.min(44444, Math.max(1, Math.floor(Number(body && body.amount) || 0)));
      if (!isAddr(addr) || !amount) return json({ error: "address + amount required" }, 400);
      const reg = await findRegByAddress(env2, addr);
      if (!reg) return json({ error: "Member not found" }, 400);
      const b2 = await getBal(env2, addr);
      b2.ayni += amount;
      await putBal(env2, addr, b2);
      const rec = { address: addr, kind: "in", currency: "AYNI", amount, note: clip(body.note, 200) || "Treasury Steward issuance", steward: clip(body.steward, 80) || "steward", at: (/* @__PURE__ */ new Date()).toISOString() };
      await env2.GAIA.put(`tx/${addr}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}`, JSON.stringify(rec));
      return json({ ok: true, ayni: b2.ayni, credited: amount });
    }
    if (request.method === "POST" && url.pathname.endsWith("/members/edit")) {
      const body = await request.json().catch(() => null);
      const addr = (body && body.address || "").toLowerCase();
      if (!isAddr(addr)) return json({ error: "Invalid address" }, 400);
      const rec = await findRegByAddress(env2, addr);
      if (!rec) return json({ error: "Member not found" }, 404);
      for (const f2 of ["name", "offer", "endorsers", "region", "tribe", "interes", "expertise", "participation", "links", "birthDate", "birthTime", "birthPlace", "pctTokens", "avatar", "customNetwork"]) {
        if (body[f2] != null) rec[f2] = clip(String(body[f2]), f2 === "offer" ? 500 : f2 === "links" ? 800 : 300);
      }
      rec.editedAt = (/* @__PURE__ */ new Date()).toISOString();
      await env2.GAIA.put(`reg/${rec.regId}`, JSON.stringify(rec));
      return json({ ok: true, regId: rec.regId });
    }
    if (request.method === "GET" && url.pathname.endsWith("/pending")) {
      const regs = await listPrefix(env2, "reg/", 500);
      const out = [];
      for (const k of regs) {
        const r = await env2.GAIA.get(k.name, "json");
        if (!r || !(r.name || "").trim()) continue;
        out.push({
          regId: r.regId,
          name: r.name,
          address: r.address,
          approved: !!r.approved,
          offer: r.offer || null,
          endorsers: r.endorsers || null,
          region: r.region || null,
          vouches: (r.vouches || []).map((v) => ({ address: v.address, name: v.name })),
          vouchesRequired: VOUCHES_REQUIRED,
          flags: (await env2.GAIA.get(`flagcount/${(r.address || "").toLowerCase()}`, "json"))?.count || 0,
          createdAt: r.createdAt
        });
      }
      out.sort((a, b2) => a.approved === b2.approved ? (b2.createdAt || "").localeCompare(a.createdAt || "") : a.approved ? 1 : -1);
      return json({ pending: out });
    }
    if (request.method === "POST" && url.pathname.endsWith("/vouch")) {
      const body = await request.json().catch(() => null);
      const from = (body && body.from || "").toLowerCase();
      const to = (body && body.to || "").toLowerCase();
      if (!isAddr(from) || !isAddr(to)) return json({ error: "Invalid addresses" }, 400);
      if (from === to) return json({ error: "Cannot vouch for yourself" }, 400);
      const regFrom = await findRegByAddress(env2, from);
      const regTo = await findRegByAddress(env2, to);
      if (!regFrom || !regFrom.approved) return json({ error: "Only verified members can vouch" }, 400);
      if (!regTo) return json({ error: "Target is not a registered member" }, 400);
      if (regTo.approved) return json({ error: "Member is already verified" }, 400);
      regTo.vouches = regTo.vouches || [];
      if (regTo.vouches.some((v) => v.address === from)) return json({ error: "Already vouched" }, 400);
      regTo.vouches.push({ address: from, name: clip(regFrom.name, 80) || from, at: (/* @__PURE__ */ new Date()).toISOString() });
      await env2.GAIA.put(`reg/${regTo.regId}`, JSON.stringify(regTo));
      return json({ ok: true, vouches: regTo.vouches.length, required: VOUCHES_REQUIRED });
    }
    if (request.method === "POST" && url.pathname.endsWith("/flag")) {
      const body = await request.json().catch(() => null);
      const from = (body && body.from || "").toLowerCase();
      const to = (body && body.to || "").toLowerCase();
      const category = clip(body && body.category, 24) || "other";
      if (!isAddr(from) || !isAddr(to)) return json({ error: "Invalid addresses" }, 400);
      if (from === to) return json({ error: "Cannot flag yourself" }, 400);
      if (!["spam", "false-info", "conduct", "safety", "other"].includes(category)) {
        return json({ error: "Invalid category" }, 400);
      }
      const regFrom = await findRegByAddress(env2, from);
      if (!regFrom) return json({ error: "Only registered members can flag" }, 400);
      const fkey = `flag/${to}/${from}`;
      const existed = await env2.GAIA.get(fkey);
      await env2.GAIA.put(fkey, JSON.stringify({
        from,
        to,
        category,
        reason: clip(body && body.reason, 300),
        flaggerName: clip(regFrom.name, 80) || from,
        at: (/* @__PURE__ */ new Date()).toISOString()
      }));
      if (!existed) {
        const ckey = `flagcount/${to}`;
        const fc = await env2.GAIA.get(ckey, "json") || { count: 0 };
        fc.count = (fc.count || 0) + 1;
        await env2.GAIA.put(ckey, JSON.stringify(fc));
      }
      return json({ ok: true });
    }
    if (request.method === "GET" && url.pathname.endsWith("/contributors")) {
      const keys = await listPrefix(env2, "contributor/", 100);
      const out = [];
      for (const k of keys) {
        const r = await env2.GAIA.get(k.name, "json");
        if (r) out.push(r);
      }
      out.sort((a, b2) => (a.at || "").localeCompare(b2.at || ""));
      return json({ contributors: out });
    }
    if (request.method === "POST" && url.pathname.endsWith("/contributors")) {
      if (!authed(request, env2)) return json({ error: "Unauthorized" }, 401);
      const body = await request.json().catch(() => null);
      const rec = {
        name: clip(body && body.name, 120),
        wallet: clip(body && body.wallet, 64),
        role: clip(body && body.role, 200),
        note: clip(body && body.note, 300),
        at: (/* @__PURE__ */ new Date()).toISOString()
      };
      if (!rec.name) return json({ error: "name required" }, 400);
      await env2.GAIA.put(`contributor/${Date.now()}-${crypto.randomUUID().slice(0, 8)}`, JSON.stringify(rec));
      return json({ ok: true, contributor: rec });
    }
    if (request.method === "GET" && url.pathname.endsWith("/ledger")) {
      const addr = (url.searchParams.get("address") || "").toLowerCase();
      if (!isAddr(addr)) return json({ error: "Invalid address" }, 400);
      let grant = null;
      const gkey = `grant/${addr}`;
      const greg = await findRegByAddress(env2, addr);
      const approved = !!(greg && greg.approved);
      const hasOffer = !!(greg && greg.offer && String(greg.offer).trim());
      if (greg && hasOffer) {
        const target = approved ? GRANT_FULL : GRANT_BASE;
        grant = await env2.GAIA.get(gkey, "json");
        const have = grant ? grant.amount : 0;
        if (have < target) {
          const top = target - have;
          grant = { key: gkey, address: addr, amount: target, base: GRANT_BASE, full: GRANT_FULL, at: grant?.at || (/* @__PURE__ */ new Date()).toISOString(), toppedAt: (/* @__PURE__ */ new Date()).toISOString() };
          await env2.GAIA.put(gkey, JSON.stringify(grant));
          const b2 = await getBal(env2, addr);
          b2.ayni += top;
          await putBal(env2, addr, b2);
        }
      }
      if (approved) {
        const hkey = `horagrant/${addr}`;
        if (!await env2.GAIA.get(hkey)) {
          await env2.GAIA.put(hkey, JSON.stringify({ address: addr, amount: 1, at: (/* @__PURE__ */ new Date()).toISOString() }));
          const b2 = await getBal(env2, addr);
          b2.ours += 1;
          await putBal(env2, addr, b2);
          if (ctx && ctx.waitUntil) ctx.waitUntil(chainMint(env2, "HORA", addr, 1, "first HORA \u2014 verified member").catch(() => null));
        }
      }
      const bal = await getBal(env2, addr);
      const now = /* @__PURE__ */ new Date();
      const ym = now.toISOString().slice(0, 7), yy = now.toISOString().slice(0, 4);
      const outMonth = bal.outYm === ym ? bal.outYmVal : 0;
      const outYear = bal.outYy === yy ? bal.outYyVal : 0;
      const txKeys = await listPrefix(env2, `tx/${addr}/`, 500);
      const txs = [];
      for (const k of txKeys) {
        const r = await env2.GAIA.get(k.name, "json");
        if (r) txs.push(r);
      }
      txs.sort((a, b2) => (b2.at || "").localeCompare(a.at || ""));
      const hrKeys = await listPrefix(env2, `hr/${addr}/`, 200);
      const work = {}, workPending = {};
      const hourReqs = [];
      for (const k of hrKeys) {
        const r = await env2.GAIA.get(k.name, "json");
        if (!r) continue;
        hourReqs.push(r);
        const t = r.status === "verified" ? work : r.status === "rejected" ? null : workPending;
        if (t) t[r.currency] = (t[r.currency] || 0) + (Number(r.hours) || 0);
      }
      hourReqs.sort((a, b2) => (b2.createdAt || "").localeCompare(a.createdAt || ""));
      const vouKeys = await listPrefix(env2, `vou/${addr}/`, 200);
      const vouchers = {}, voucherRecs = [];
      for (const k of vouKeys) {
        const r = await env2.GAIA.get(k.name, "json");
        if (!r) continue;
        voucherRecs.push(r);
        vouchers[r.currency] = (vouchers[r.currency] || 0) + (Number(r.amount) || 0);
      }
      const gtxKeys = await listPrefix(env2, `gtx/${addr}/`, 200);
      const gratxie = [];
      for (const k of gtxKeys) {
        const r = await env2.GAIA.get(k.name, "json");
        if (r) gratxie.push(r);
      }
      const donKeys = await listPrefix(env2, `don/${addr}/`, 200);
      const donations = [];
      for (const k of donKeys) {
        const r = await env2.GAIA.get(k.name, "json");
        if (r) donations.push(r);
      }
      donations.sort((a, b2) => (b2.at || "").localeCompare(a.at || ""));
      const vouchCount = (greg && greg.vouches || []).length;
      const grantTarget = approved ? GRANT_FULL : hasOffer ? GRANT_BASE : 0;
      return json({
        address: addr,
        registered: !!greg,
        approved,
        hasOffer,
        pendingGrant: !!(greg && (grant ? grant.amount : 0) < grantTarget),
        vouchCount,
        vouchesRequired: VOUCHES_REQUIRED,
        grant: grant ? grant.amount : 0,
        grantTarget,
        mutualCredit: {
          AYNI: bal.ayni || 0,
          OURS: bal.ours || 0,
          HORA: bal.ours || 0,
          caps: { month: 369, year: 4444 },
          usedMonth: Math.round(outMonth * 100) / 100,
          usedYear: Math.round(outYear * 100) / 100
        },
        work: { verified: work, pending: workPending, requests: hourReqs.slice(0, 50) },
        vouchers,
        voucherRecords: voucherRecs.slice(0, 50),
        gratxie: { count: gratxie.length, received: gratxie.slice(0, 50) },
        donations,
        txs: txs.slice(0, 50),
        profile: greg ? {
          name: greg.name || "",
          tribe: greg.tribe || "",
          customNetwork: greg.customNetwork || "",
          region: greg.region || "",
          birthDate: greg.birthDate || "",
          birthTime: greg.birthTime || "",
          birthPlace: greg.birthPlace || "",
          offer: greg.offer || "",
          endorsers: greg.endorsers || "",
          expertise: greg.expertise || "",
          participation: greg.participation || "",
          links: greg.links || "",
          interes: greg.interes || "",
          pctTokens: greg.pctTokens || "",
          avatar: greg.avatar || "",
          files: await listPrefix(env2, `f/${greg.regId}/`, 50).then((ks) => ks.map((k) => k.name))
        } : null
      });
    }
    if (request.method === "POST" && url.pathname.endsWith("/transfer")) {
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== "object") return json({ error: "JSON body required" }, 400);
      const from = (body.from || "").toLowerCase();
      const to = (body.to || "").toLowerCase();
      const currency = clip(body.currency, 16);
      const amount = Number(body.amount);
      if (!isAddr(from) || !isAddr(to)) return json({ error: "Invalid address" }, 400);
      if (from === to) return json({ error: "Cannot transfer to self" }, 400);
      if (!["AYNI", "OURS", "HORA"].includes(currency)) {
        return json({ error: "currency must be AYNI or HORA" }, 400);
      }
      if (!Number.isFinite(amount) || amount <= 0 || amount > 1e5) {
        return json({ error: "amount must be 0\u2013100000" }, 400);
      }
      const regFrom = await findRegByAddress(env2, from);
      const regTo = await findRegByAddress(env2, to);
      if (!regFrom) return json({ error: "Sender is not a registered member" }, 400);
      if (!regTo) return json({ error: "Recipient is not a registered member" }, 400);
      if (!regFrom.approved) return json({ error: "Sender is pending steward approval" }, 400);
      const bFrom = await getBal(env2, from);
      const bTo = await getBal(env2, to);
      const field = currency === "AYNI" ? "ayni" : "ours";
      const now = /* @__PURE__ */ new Date();
      const ym = now.toISOString().slice(0, 7), yy = now.toISOString().slice(0, 4);
      if (currency === "AYNI") {
        const outMonth = bFrom.outYm === ym ? bFrom.outYmVal : 0;
        const outYear = bFrom.outYy === yy ? bFrom.outYyVal : 0;
        if (outMonth + amount > 369) return json({ error: `Monthly cap exceeded (369 AYNI-TROKEN); ${Math.max(0, 369 - outMonth)} left this month` }, 400);
        if (outYear + amount > 4444) return json({ error: `Yearly cap exceeded (4444 AYNI-TROKEN)` }, 400);
        if (bFrom.ayni - amount < -333) return json({ error: "Insufficient mutual credit available" }, 400);
        bFrom.outYm = ym;
        bFrom.outYmVal = outMonth + amount;
        bFrom.outYy = yy;
        bFrom.outYyVal = outYear + amount;
      }
      bFrom[field] -= amount;
      bTo[field] += amount;
      const id2 = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
      const at = (/* @__PURE__ */ new Date()).toISOString();
      const note = clip(body.note, 300);
      await Promise.all([
        putBal(env2, from, bFrom),
        putBal(env2, to, bTo),
        env2.GAIA.put(`tx/${from}/${id2}`, JSON.stringify({ kind: "out", currency, amount, to, note, at })),
        env2.GAIA.put(`tx/${to}/${id2}`, JSON.stringify({ kind: "in", currency, amount, from, note, at }))
      ]);
      return json({ ok: true, id: id2 });
    }
    if (request.method === "POST" && url.pathname.endsWith("/gratxie")) {
      const body = await request.json().catch(() => null);
      const from = (body && body.from || "").toLowerCase();
      const to = (body && body.to || "").toLowerCase();
      if (!isAddr(from) || !isAddr(to)) return json({ error: "Invalid address" }, 400);
      if (from === to) return json({ error: "Cannot send to self" }, 400);
      const rec = { from, note: clip(body.note, 300), at: (/* @__PURE__ */ new Date()).toISOString() };
      await env2.GAIA.put(`gtx/${to}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}`, JSON.stringify(rec));
      return json({ ok: true });
    }
    if (request.method === "POST" && url.pathname.endsWith("/donate")) {
      const body = await request.json().catch(() => null);
      const addr = (body && body.address || "").toLowerCase();
      const amount = Number(body && body.amount);
      const fund = (clip(body && body.fund, 24) || "").toUpperCase();
      if (!isAddr(addr)) return json({ error: "Invalid address" }, 400);
      if (!Number.isFinite(amount) || amount <= 0 || amount > 1e7) {
        return json({ error: "Invalid amount" }, 400);
      }
      if (!SECTOR_FUNDS.includes(fund)) {
        return json({ error: "fund must be one of " + SECTOR_FUNDS.join(", ") }, 400);
      }
      const rail = clip(body && body.rail, 16) || "declared";
      const currency = clip(body && body.currency, 8) || "";
      const rec = {
        address: addr,
        amount,
        fund,
        rail,
        currency,
        note: clip(body.note, 300),
        type: "DONATION",
        spendable: false,
        at: (/* @__PURE__ */ new Date()).toISOString()
      };
      const fkey = `fund/${fund}`;
      const ftot = await env2.GAIA.get(fkey, "json") || { fund, total: 0, count: 0 };
      ftot.total = (ftot.total || 0) + amount;
      ftot.count = (ftot.count || 0) + 1;
      ftot.currency = currency || ftot.currency || "";
      ftot.rail = rail;
      ftot.updatedAt = rec.at;
      await env2.GAIA.put(fkey, JSON.stringify(ftot));
      await env2.GAIA.put(`don/${addr}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}`, JSON.stringify(rec));
      if (ctx && ctx.waitUntil) ctx.waitUntil(chainMint(env2, "DONATION", addr, amount, `donation \u2192 ${fund}`).catch(() => null));
      return json({ ok: true, receipt: rec, fundTotal: ftot.total });
    }
    if (request.method === "POST" && url.pathname.endsWith("/issue")) {
      if (!authed(request, env2)) return json({ error: "Unauthorized" }, 401);
      const body = await request.json().catch(() => null);
      const addr = (body && body.address || "").toLowerCase();
      const currency = (clip(body && body.currency, 16) || "").toUpperCase();
      const amount = Number(body && body.amount);
      if (!isAddr(addr)) return json({ error: "Invalid address" }, 400);
      if (!["TERRA", "GAIABIO", "SPIRALS", "ORIGEN", "GAIAUSD"].includes(currency)) {
        return json({ error: "currency must be TERRA, GAIABIO, SPIRALS, ORIGEN or GAIAUSD" }, 400);
      }
      if (!Number.isFinite(amount) || amount <= 0) return json({ error: "Invalid amount" }, 400);
      const rec = {
        address: addr,
        currency,
        amount,
        ref: clip(body.ref, 200),
        note: clip(body.note, 300),
        steward: clip(body.steward, 80),
        at: (/* @__PURE__ */ new Date()).toISOString()
      };
      await env2.GAIA.put(`vou/${addr}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}`, JSON.stringify(rec));
      return json({ ok: true });
    }
    if (request.method === "GET" && url.pathname.endsWith("/assets")) {
      const keys = await listPrefix(env2, "asset/", 200);
      const assets = [];
      for (const k of keys) {
        const r = await env2.GAIA.get(k.name, "json");
        if (r) assets.push(r);
      }
      assets.sort((a, b2) => (b2.at || "").localeCompare(a.at || ""));
      return json({ assets });
    }
    if (request.method === "POST" && url.pathname.endsWith("/assets")) {
      if (!authed(request, env2)) return json({ error: "Unauthorized" }, 401);
      const body = await request.json().catch(() => null);
      const type = (clip(body && body.type, 16) || "").toUpperCase();
      if (!["TERRA", "GAIABIO", "SPIRALS"].includes(type)) {
        return json({ error: "type must be TERRA, GAIABIO or SPIRALS" }, 400);
      }
      const rec = {
        type,
        name: clip(body.name, 160),
        description: clip(body.description, 600),
        location: clip(body.location, 160),
        valueChf: Number(body.valueChf) || null,
        steward: clip(body.steward, 80),
        at: (/* @__PURE__ */ new Date()).toISOString()
      };
      await env2.GAIA.put(`asset/${Date.now()}-${crypto.randomUUID().slice(0, 8)}`, JSON.stringify(rec));
      return json({ ok: true });
    }
    if (request.method === "GET" && url.pathname.endsWith("/commons")) {
      const regs = await listPrefix(env2, "reg/", 500);
      const hrs = await listPrefix(env2, "hr/", 500);
      const txs = await listPrefix(env2, "tx/", 2e3);
      const assets = await listPrefix(env2, "asset/", 200);
      const dons = await listPrefix(env2, "don/", 500);
      const verifiedHours = {};
      for (const k of hrs) {
        const r = await env2.GAIA.get(k.name, "json");
        if (r && r.status === "verified") {
          verifiedHours[r.currency] = (verifiedHours[r.currency] || 0) + (Number(r.hours) || 0);
        }
      }
      let ayniOutstanding = 0;
      for (const k of txs) {
        const r = await env2.GAIA.get(k.name, "json");
        if (r && r.currency === "AYNI") ayniOutstanding += r.kind === "out" ? r.amount : -r.amount;
      }
      const grants = await listPrefix(env2, "grant/", 500);
      let granted = 0;
      for (const k of grants) {
        const r = await env2.GAIA.get(k.name, "json");
        if (r) granted += r.amount;
      }
      let assetsChf = 0;
      for (const k of assets) {
        const r = await env2.GAIA.get(k.name, "json");
        if (r && r.valueChf) assetsChf += r.valueChf;
      }
      let donated = 0;
      for (const k of dons) {
        const r = await env2.GAIA.get(k.name, "json");
        if (r) donated += r.amount;
      }
      let memberCount = 0;
      for (const k of regs) {
        const r = await env2.GAIA.get(k.name, "json");
        if (r && (r.name || "").trim()) memberCount++;
      }
      return json({
        members: memberCount,
        verifiedHours,
        ayniInCirculation: granted,
        assetsChf,
        donationsTotal: donated,
        sectorFunds: SECTOR_FUNDS
      });
    }
    if (request.method === "GET" && url.pathname.endsWith("/chain/config")) {
      const cfg = await env2.GAIA.get("chain/config", "json");
      if (!cfg) return json({ deployed: false });
      return json({ deployed: true, ...cfg });
    }
    if (request.method === "GET" && url.pathname.endsWith("/chain/prepare")) {
      const cfg = await env2.GAIA.get("chain/config", "json");
      const token = (url.searchParams.get("token") || "").toUpperCase();
      const from = (url.searchParams.get("from") || "").toLowerCase();
      if (!cfg || !cfg.tokens || !cfg.tokens[token]) return json({ error: "Token not deployed" }, 400);
      if (!isAddr(from)) return json({ error: "Invalid address" }, 400);
      const t = cfg.tokens[token];
      const c = new Contract(t.address, TOKEN_ABI, rpcProvider());
      const nonce = await c.nonces(from);
      const op = (url.searchParams.get("op") || "transfer").toLowerCase();
      const SPIRALS_FAMILY = ["SPIRALS", "ORIGEN", "TERRA", "GAIABIO"];
      let types = null;
      if (op === "transfer") {
        types = { Transfer: [
          { name: "from", type: "address" },
          { name: "to", type: "address" },
          { name: "amount", type: "uint256" },
          { name: "nonce", type: "uint256" },
          { name: "deadline", type: "uint256" }
        ] };
      } else if (op === "plant" && SPIRALS_FAMILY.includes(token)) {
        types = { PlantSeed: [
          { name: "from", type: "address" },
          { name: "amount", type: "uint256" },
          { name: "tier", type: "uint8" },
          { name: "nonce", type: "uint256" },
          { name: "deadline", type: "uint256" }
        ] };
      } else if (op === "harvest" && SPIRALS_FAMILY.includes(token)) {
        types = { HarvestSeed: [
          { name: "from", type: "address" },
          { name: "seedId", type: "uint256" },
          { name: "nonce", type: "uint256" },
          { name: "deadline", type: "uint256" }
        ] };
      } else if (op === "claim" && SPIRALS_FAMILY.includes(token)) {
        types = { ClaimAirdrop: [
          { name: "from", type: "address" },
          { name: "nonce", type: "uint256" },
          { name: "deadline", type: "uint256" }
        ] };
      } else {
        return json({ error: "Unsupported op for this token" }, 400);
      }
      return json({
        domain: { name: t.name, version: "1", chainId: cfg.chainId, verifyingContract: t.address },
        types,
        op,
        nonce: nonce.toString()
      });
    }
    if (request.method === "POST" && url.pathname.endsWith("/chain/relay")) {
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== "object") return json({ error: "JSON body required" }, 400);
      const token = clip(body.token, 16);
      const from = (body.from || "").toLowerCase();
      const to = (body.to || "").toLowerCase();
      const amount = Number(body.amount);
      const deadline = Number(body.deadline);
      const sig = body.sig;
      if (!isAddr(from) || !isAddr(to)) return json({ error: "Invalid address" }, 400);
      if (from === to) return json({ error: "Cannot transfer to self" }, 400);
      if (!Number.isFinite(amount) || amount <= 0 || amount > 1e5) return json({ error: "amount must be 0-100000" }, 400);
      if (!Number.isFinite(deadline) || deadline < Date.now() / 1e3) return json({ error: "Deadline expired" }, 400);
      if (typeof sig !== "string" || !/^0x[0-9a-fA-F]{130}$/.test(sig)) return json({ error: "Invalid signature" }, 400);
      const cfg = await env2.GAIA.get("chain/config", "json");
      if (!cfg || !cfg.tokens || !cfg.tokens[token]) return json({ error: "Token not deployed" }, 400);
      const regFrom = await findRegByAddress(env2, from);
      const regTo = await findRegByAddress(env2, to);
      if (!regFrom) return json({ error: "Sender is not a registered member" }, 400);
      if (!regTo) return json({ error: "Recipient is not a registered member" }, 400);
      if (!regFrom.approved) return json({ error: "Sender is pending steward approval" }, 400);
      const bFrom = await getBal(env2, from);
      const bTo = await getBal(env2, to);
      const field = token === "HORA" ? "ours" : token.toLowerCase();
      const now = /* @__PURE__ */ new Date();
      const ym = now.toISOString().slice(0, 7), yy = now.toISOString().slice(0, 4);
      if (token === "AYNI") {
        const outMonth = bFrom.outYm === ym ? bFrom.outYmVal : 0;
        const outYear = bFrom.outYy === yy ? bFrom.outYyVal : 0;
        if (outMonth + amount > 369) return json({ error: `Monthly cap exceeded (369 AYNI-TROKEN); ${Math.max(0, 369 - outMonth)} left this month` }, 400);
        if (outYear + amount > 4444) return json({ error: "Yearly cap exceeded (4444 AYNI-TROKEN)" }, 400);
        bFrom.outYm = ym;
        bFrom.outYmVal = outMonth + amount;
        bFrom.outYy = yy;
        bFrom.outYyVal = outYear + amount;
      }
      const t = cfg.tokens[token];
      const wallet = new Wallet(env2.RELAYER_KEY, rpcProvider());
      const c = new Contract(t.address, TOKEN_ABI, wallet);
      const units = BigInt(Math.round(amount * 100));
      const chainBal = await c.balanceOf(from);
      if (chainBal < units) {
        return json({ error: `Insufficient on-chain ${token} (${Number(chainBal) / 100} available)` }, 400);
      }
      let tx;
      try {
        const s = Signature.from(sig);
        tx = await c.transferWithSignature(from, to, units, BigInt(Math.floor(deadline)), s.v, s.r, s.s);
      } catch (e) {
        return json({ error: `Relay failed: ${(e.shortMessage || e.message || "").slice(0, 200)}` }, 400);
      }
      bFrom[field] = (bFrom[field] || 0) - amount;
      bTo[field] = (bTo[field] || 0) + amount;
      const id2 = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
      const at = (/* @__PURE__ */ new Date()).toISOString();
      const note = clip(body.note, 300);
      await Promise.all([
        putBal(env2, from, bFrom),
        putBal(env2, to, bTo),
        env2.GAIA.put(`tx/${from}/${id2}`, JSON.stringify({ kind: "out", currency: token, amount, to, note, at, chain: tx.hash })),
        env2.GAIA.put(`tx/${to}/${id2}`, JSON.stringify({ kind: "in", currency: token, amount, from, note, at, chain: tx.hash }))
      ]);
      return json({ ok: true, txHash: tx.hash, explorer: `https://sepolia.basescan.org/tx/${tx.hash}` });
    }
    if (request.method === "GET" && url.pathname.endsWith("/chain/seeds")) {
      const cfg = await env2.GAIA.get("chain/config", "json");
      const addr = (url.searchParams.get("address") || "").toLowerCase();
      if (!cfg || !cfg.tokens) return json({ deployed: false });
      if (!isAddr(addr)) return json({ error: "Invalid address" }, 400);
      const FAMILY = ["SPIRALS", "ORIGEN", "TERRA", "GAIABIO"];
      const seedAbi = [
        "function seedsOfHolder(address) view returns (uint256[])",
        "function seeds(uint256) view returns (uint128 amount, uint64 unlockAt, uint8 tier, bool released)",
        "function accruedAirdrop(address) view returns (uint256)"
      ];
      const p = rpcProvider();
      const out = {};
      for (const sym of FAMILY) {
        const t = cfg.tokens[sym];
        const c = new Contract(t.address, seedAbi, p);
        const ids = await c.seedsOfHolder(addr);
        const list = [];
        for (const id2 of ids) {
          const sd = await c.seeds(id2);
          list.push({ id: id2.toString(), amount: Number(sd.amount) / 100, tier: Number(sd.tier), tierName: ["Germination", "Sprout", "Shrub", "Large Tree", "Forest"][Number(sd.tier)], unlockAt: Number(sd.unlockAt), released: sd.released });
        }
        const accrued = await c.accruedAirdrop(addr);
        out[sym.toLowerCase()] = { seeds: list, pendingAirdrop: Number(accrued) / 100 };
      }
      return json(out);
    }
    const SPIRALS_ABI = [
      "function plantSeedWithSignature(address from,uint256 amount,uint8 tier,uint256 deadline,uint8 v,bytes32 r,bytes32 s)",
      "function harvestSeedWithSignature(address from,uint256 seedId,uint256 deadline,uint8 v,bytes32 r,bytes32 s)",
      "function claimAirdropWithSignature(address from,uint256 deadline,uint8 v,bytes32 r,bytes32 s)",
      "function balanceOf(address) view returns (uint256)"
    ];
    for (const [path, fn] of [["/chain/plant", "plantSeedWithSignature"], ["/chain/harvest", "harvestSeedWithSignature"], ["/chain/claim", "claimAirdropWithSignature"]]) {
      if (request.method === "POST" && url.pathname.endsWith(path)) {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object") return json({ error: "JSON body required" }, 400);
        const token = clip(body.token, 16).toUpperCase();
        const from = (body.from || "").toLowerCase();
        const deadline = Number(body.deadline);
        const sig = body.sig;
        if (!["SPIRALS", "ORIGEN", "TERRA", "GAIABIO"].includes(token)) return json({ error: "Only spirals-family tokens support this op" }, 400);
        if (!isAddr(from)) return json({ error: "Invalid address" }, 400);
        if (!Number.isFinite(deadline) || deadline < Date.now() / 1e3) return json({ error: "Deadline expired" }, 400);
        if (typeof sig !== "string" || !/^0x[0-9a-fA-F]{130}$/.test(sig)) return json({ error: "Invalid signature" }, 400);
        const reg = await findRegByAddress(env2, from);
        if (!reg || !reg.approved) return json({ error: "Only verified members can cultivate seeds" }, 400);
        const cfg = await env2.GAIA.get("chain/config", "json");
        if (!cfg || !cfg.tokens || !cfg.tokens[token]) return json({ error: "Token not deployed" }, 400);
        const wallet = new Wallet(env2.RELAYER_KEY, rpcProvider());
        const c = new Contract(cfg.tokens[token].address, SPIRALS_ABI, wallet);
        const s = Signature.from(sig);
        let tx;
        try {
          if (path.endsWith("/plant")) {
            const amount = Number(body.amount), tier = Number(body.tier);
            if (!Number.isFinite(amount) || amount <= 0 || amount > 1e5 || !Number.isInteger(tier) || tier < 0 || tier > 4) return json({ error: "amount 0-100000, tier 0-4" }, 400);
            tx = await c.plantSeedWithSignature(from, BigInt(Math.round(amount * 100)), tier, BigInt(Math.floor(deadline)), s.v, s.r, s.s);
          } else if (path.endsWith("/harvest")) {
            const seedId = Number(body.seedId);
            if (!Number.isInteger(seedId) || seedId < 0) return json({ error: "Invalid seedId" }, 400);
            tx = await c.harvestSeedWithSignature(from, seedId, BigInt(Math.floor(deadline)), s.v, s.r, s.s);
          } else {
            tx = await c.claimAirdropWithSignature(from, BigInt(Math.floor(deadline)), s.v, s.r, s.s);
          }
        } catch (e) {
          return json({ error: `Relay failed: ${(e.shortMessage || e.message || "").slice(0, 200)}` }, 400);
        }
        return json({ ok: true, txHash: tx.hash, explorer: `https://sepolia.basescan.org/tx/${tx.hash}` });
      }
    }
    if (request.method === "POST" && url.pathname.endsWith("/chain/mint")) {
      if (!authed(request, env2)) return json({ error: "Unauthorized" }, 401);
      const body = await request.json().catch(() => null);
      const token = clip(body && body.token, 16);
      const to = (body && body.to || "").toLowerCase();
      const amount = Number(body && body.amount);
      const reason = clip(body && body.reason || "Treasury issuance", 120);
      const cfg = await env2.GAIA.get("chain/config", "json");
      if (!cfg || !cfg.tokens || !cfg.tokens[token]) return json({ error: "Token not deployed" }, 400);
      if (!isAddr(to)) return json({ error: "Invalid address" }, 400);
      if (!Number.isFinite(amount) || amount <= 0 || amount > 1e5) return json({ error: "amount must be 0-100000" }, 400);
      const wallet = new Wallet(env2.RELAYER_KEY, rpcProvider());
      const c = new Contract(cfg.tokens[token].address, TOKEN_ABI, wallet);
      const tx = await c.mint(to, BigInt(Math.round(amount * 100)), reason);
      return json({ ok: true, txHash: tx.hash, explorer: `https://sepolia.basescan.org/tx/${tx.hash}` });
    }
    if (request.method === "GET" && url.pathname.endsWith("/chain/balance")) {
      const cfg = await env2.GAIA.get("chain/config", "json");
      const addr = (url.searchParams.get("address") || "").toLowerCase();
      if (!cfg || !cfg.tokens) return json({ deployed: false });
      if (!isAddr(addr)) return json({ error: "Invalid address" }, 400);
      const p = rpcProvider();
      const out = { deployed: true };
      for (const [sym, t] of Object.entries(cfg.tokens)) {
        const c = new Contract(t.address, TOKEN_ABI, p);
        out[sym.toLowerCase()] = Number(await c.balanceOf(addr)) / 100;
      }
      return json(out);
    }
    return json({ error: "Not found" }, 404);
  }
};
var TOKEN_ABI = [
  "function transferWithSignature(address from,address to,uint256 amount,uint256 deadline,uint8 v,bytes32 r,bytes32 s) returns (bool)",
  "function balanceOf(address) view returns (uint256)",
  "function nonces(address) view returns (uint256)",
  "function mint(address to,uint256 amount,string reason)"
];
async function chainMint(env2, token, to, amount, reason) {
  const cfg = await env2.GAIA.get("chain/config", "json");
  if (!cfg || !cfg.tokens || !cfg.tokens[token]) return null;
  const wallet = new Wallet(env2.RELAYER_KEY, rpcProvider());
  const c = new Contract(cfg.tokens[token].address, TOKEN_ABI, wallet);
  const tx = await c.mint(to, BigInt(Math.round(amount * 100)), reason);
  return tx.hash;
}
__name(chainMint, "chainMint");
function rpcProvider() {
  return new JsonRpcProvider("https://sepolia.base.org", 84532, { staticNetwork: true });
}
__name(rpcProvider, "rpcProvider");
var SECTOR_FUNDS = [
  "MOTHER",
  "AGENCY",
  "AROIRIS",
  "ORIGSUP",
  "TERRASUP",
  "GAIABIOSUP",
  "PROJECTS",
  "GAIAEDU",
  "IMCHI",
  "CULTURE",
  "INDIGEN",
  "REGEN",
  "ORIGEN",
  "SPIRIT",
  "SHANTI"
];
var STEWARD_QUORUM = 3;
var VOUCHES_REQUIRED = 3;
var GRANT_BASE = 33;
var GRANT_FULL = 144;
async function getBal(env2, addr) {
  const b2 = await env2.GAIA.get(`bal/${addr}`, "json");
  return b2 && typeof b2 === "object" ? { ayni: 0, ours: 0, outYm: "", outYmVal: 0, outYy: "", outYyVal: 0, ...b2 } : { ayni: 0, ours: 0, outYm: "", outYmVal: 0, outYy: "", outYyVal: 0 };
}
__name(getBal, "getBal");
function putBal(env2, addr, b2) {
  b2.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  return env2.GAIA.put(`bal/${addr}`, JSON.stringify(b2));
}
__name(putBal, "putBal");
async function findRegByAddress(env2, addr) {
  const keys = await listPrefix(env2, "reg/", 500);
  for (const k of keys) {
    const r = await env2.GAIA.get(k.name, "json");
    if (r && (r.address || "").toLowerCase() === addr) return r;
  }
  return null;
}
__name(findRegByAddress, "findRegByAddress");
export { index_default as default };
