/* SOLANA data layer — same API whether running on Supabase or in-browser preview mode. */
(function () {
  const CFG = window.SOLANA_CONFIG || {};
  const TABLES = ["pages", "products", "events", "carousels", "popups", "media", "messages"];
  const useSupabase = !!(CFG.SUPABASE_URL && CFG.SUPABASE_KEY);
  let sb = null, sbReady = null;

  const uid = (p = "") => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ---------- Local (IndexedDB) backend ---------- */
  const idb = {
    db: null,
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((res, rej) => {
        const r = indexedDB.open("solana-site", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("kv");
        r.onsuccess = () => { this.db = r.result; res(this.db); };
        r.onerror = () => rej(r.error);
      });
    },
    async get(k) {
      const db = await this.open();
      return new Promise((res, rej) => {
        const t = db.transaction("kv").objectStore("kv").get(k);
        t.onsuccess = () => res(t.result); t.onerror = () => rej(t.error);
      });
    },
    async set(k, v) {
      const db = await this.open();
      return new Promise((res, rej) => {
        const tx = db.transaction("kv", "readwrite");
        tx.objectStore("kv").put(v, k);
        tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
      });
    }
  };

  async function localTable(name) {
    let v = await idb.get("t:" + name);
    if (v === undefined) {
      const seed = window.SOLANA_SEED || {};
      v = clone(seed[name] || []);
      await idb.set("t:" + name, v);
    }
    return v;
  }

  /* ---------- Supabase backend ---------- */
  function loadSupabase() {
    if (sbReady) return sbReady;
    sbReady = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";
      s.onload = () => { sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY); res(sb); };
      s.onerror = rej;
      document.head.appendChild(s);
    });
    return sbReady;
  }
  const rowToDoc = (r) => Object.assign({}, r.data, { id: r.id, created_at: r.created_at, updated_at: r.updated_at });
  const docToRow = (d) => { const data = clone(d); const id = data.id; delete data.id; delete data.created_at; delete data.updated_at; return { id, data }; };

  /* ---------- Image processing: build several sizes in the browser ---------- */
  const SIZES = { sm: 480, md: 960, lg: 1600, xl: 2400 };
  function readImage(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => res({ img, url });
      img.onerror = rej;
      img.src = url;
    });
  }
  function resize(img, maxW, type, q) {
    const scale = Math.min(1, maxW / img.naturalWidth);
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return new Promise((res) => c.toBlob((b) => res({ blob: b, w: c.width, h: c.height }), type, q));
  }
  const blobToDataURL = (b) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });

  const Store = {
    mode: useSupabase ? "supabase" : "local",
    uid, clone, SIZES,

    async list(table) {
      if (!useSupabase) return clone(await localTable(table));
      await loadSupabase();
      const { data, error } = await sb.from(table).select("*").order("created_at", { ascending: true });
      if (error) throw error;
      return data.map(rowToDoc);
    },
    async get(table, id) {
      const all = await this.list(table);
      return all.find((d) => d.id === id || d.slug === id) || null;
    },
    async save(table, doc) {
      doc = clone(doc);
      if (!doc.id) doc.id = uid(table.slice(0, 2) + "_");
      doc.updated_at = new Date().toISOString();
      if (!useSupabase) {
        const all = await localTable(table);
        const i = all.findIndex((d) => d.id === doc.id);
        if (i >= 0) all[i] = doc; else { doc.created_at = doc.updated_at; all.push(doc); }
        await idb.set("t:" + table, all);
        return doc;
      }
      await loadSupabase();
      const row = docToRow(doc); row.updated_at = doc.updated_at;
      const { error } = await sb.from(table).upsert(row);
      if (error) throw error;
      return doc;
    },
    async saveMany(table, docs) { for (const d of docs) await this.save(table, d); },
    async remove(table, id) {
      if (!useSupabase) {
        const all = await localTable(table);
        await idb.set("t:" + table, all.filter((d) => d.id !== id));
        return;
      }
      await loadSupabase();
      if (table === "media") {
        const m = await this.get("media", id);
        if (m && m.paths) await sb.storage.from(CFG.MEDIA_BUCKET).remove(Object.values(m.paths));
      }
      const { error } = await sb.from(table).delete().eq("id", id);
      if (error) throw error;
    },
    /* Public form submissions (contact, popup sign-ups) */
    async submitMessage(msg) {
      const doc = Object.assign({ id: uid("msg_"), read: false, created_at: new Date().toISOString() }, msg);
      if (!useSupabase) return this.save("messages", doc);
      await loadSupabase();
      const row = docToRow(doc);
      const { error } = await sb.from("messages").insert(row);
      if (error) throw error;
      return doc;
    },

    async getSettings() {
      const seed = clone((window.SOLANA_SEED || {}).settings || {});
      let s;
      if (!useSupabase) s = await idb.get("settings");
      else {
        await loadSupabase();
        const { data } = await sb.from("settings").select("*").eq("id", "site").maybeSingle();
        s = data && data.data;
      }
      return deepMerge(seed, s || {});
    },
    async saveSettings(s) {
      if (!useSupabase) return idb.set("settings", clone(s));
      await loadSupabase();
      const { error } = await sb.from("settings").upsert({ id: "site", data: s, updated_at: new Date().toISOString() });
      if (error) throw error;
    },

    /* Upload an image: creates sm / md / lg / xl versions (WebP) */
    async uploadImage(file, onProgress) {
      const { img, url } = await readImage(file);
      const id = uid("img_");
      const variants = {}, paths = {};
      const sizes = Object.entries(SIZES).filter(([k, w], i) => i === 0 || img.naturalWidth > Object.values(SIZES)[i - 1]);
      let n = 0;
      for (const [k, w] of sizes) {
        const { blob } = await resize(img, w, "image/webp", 0.84);
        if (!useSupabase) variants[k] = await blobToDataURL(blob);
        else {
          await loadSupabase();
          const path = `${id}/${k}.webp`;
          const { error } = await sb.storage.from(CFG.MEDIA_BUCKET).upload(path, blob, { contentType: "image/webp", upsert: true });
          if (error) throw error;
          paths[k] = path;
          variants[k] = sb.storage.from(CFG.MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
        }
        onProgress && onProgress(++n / sizes.length);
      }
      URL.revokeObjectURL(url);
      const doc = { id, name: file.name.replace(/\.[^.]+$/, ""), alt: "", width: img.naturalWidth, height: img.naturalHeight, variants, paths, folder: "" };
      return this.save("media", doc);
    },

    /* Auth (only meaningful on Supabase) */
    async session() {
      if (!useSupabase) return { user: { email: "preview-mode" }, preview: true };
      await loadSupabase();
      const { data } = await sb.auth.getSession();
      return data.session;
    },
    async signIn(email, password) {
      await loadSupabase();
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data.session;
    },
    async resetPassword(email) {
      await loadSupabase();
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href });
      if (error) throw error;
    },
    async updatePassword(password) {
      await loadSupabase();
      const { error } = await sb.auth.updateUser({ password });
      if (error) throw error;
    },
    async signOut() { if (useSupabase) { await loadSupabase(); await sb.auth.signOut(); } },

    /* Backup / restore */
    async exportAll() {
      const out = { exported_at: new Date().toISOString(), settings: await this.getSettings() };
      for (const t of TABLES) out[t] = await this.list(t);
      return out;
    },
    async importAll(data) {
      if (data.settings) await this.saveSettings(data.settings);
      for (const t of TABLES) if (Array.isArray(data[t])) {
        if (!useSupabase) await idb.set("t:" + t, data[t]);
        else await this.saveMany(t, data[t]);
      }
    },
    async resetLocal() {
      if (useSupabase) return;
      for (const t of TABLES) await idb.set("t:" + t, undefined);
      const db = await idb.open();
      await new Promise((r) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").clear(); tx.oncomplete = r; });
    }
  };

  function deepMerge(a, b) {
    if (Array.isArray(b)) return b;
    if (b && typeof b === "object") {
      const o = Object.assign({}, a);
      for (const k of Object.keys(b)) o[k] = (a && typeof a[k] === "object" && !Array.isArray(a[k])) ? deepMerge(a[k], b[k]) : b[k];
      return o;
    }
    return b === undefined ? a : b;
  }

  window.Store = Store;
})();
