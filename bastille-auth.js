"use strict";

window.openBastilleAccount = function () {
  const url = "https://vgtljifcbuagqqpwndgo.supabase.co";
  const publicKey = "sb_publishable_6KYyGso94yfDmKjmvl3XfA_LpRPKc6s";
  let token = null;
  const supabase = window.supabase.createClient(url, publicKey, {
    global: {
      fetch(input, options) {
        const target = new URL(typeof input === "string" || input instanceof URL ? input : input.url, url);
        if (token && target.origin === url && target.pathname.startsWith("/rest/v1/")) {
          const headers = new Headers(options?.headers ?? input.headers);
          const current = headers.get("Authorization");
          if (!current || current === "Bearer " + publicKey) {
            headers.set("Authorization", "Bearer " + token);
            options = {...options, headers};
          }
        }
        return fetch(input, options);
      }
    }
  });

  const labels = {patron:"Patron",co_patron:"Co-patron",cuisinier:"Cuisinier",barman:"Barman",salle:"Salle"};
  const admin = profile => ["patron", "co_patron"].includes(profile?.grade);
  let profile = null;
  let snapshot = null;
  let loadedAt = 0;
  let reading = null;

  async function request(name, args) {
    const {data, error} = await supabase.rpc(name, args);
    if (error) throw new Error(error.message);
    return data;
  }

  async function identify(session) {
    token = session?.access_token ?? null;
    snapshot = null;
    if (!session) {
      profile = null;
      return null;
    }
    const name = session.user.user_metadata?.display_name;
    profile = (await request("bastille_profile", {p_name:typeof name === "string" && name.trim().length >= 2
      ? name.trim().slice(0,60) : "Membre du saloon"}))[0] ?? null;
    return profile;
  }

  return {
    labels, admin, profile:()=>profile,
    onSessionChange(callback) {
      supabase.auth.onAuthStateChange((event, session) => {
        token = session?.access_token ?? null;
        if (event === "SIGNED_OUT") {
          profile = null;
          snapshot = null;
          setTimeout(callback, 0);
        }
      });
    },
    async refresh() {
      const {data,error} = await supabase.auth.getSession();
      if (error) throw error;
      return identify(data.session);
    },
    async authenticate(email, password, name) {
      const credentials = {email, password};
      const {data,error} = name
        ? await supabase.auth.signUp({...credentials, options:{data:{display_name:name}}})
        : await supabase.auth.signInWithPassword(credentials);
      if (error) throw error;
      if (!data.session) throw new Error("Compte créé. Vérifie ta boîte e-mail pour terminer ton inscription.");
      return identify(data.session);
    },
    async logout() {
      const {error} = await supabase.auth.signOut({scope:"local"});
      if (error) throw error;
      await identify(null);
    },
    async read() {
      if (snapshot && Date.now()-loadedAt<5000) return structuredClone(snapshot);
      if (!reading) {
        reading = request("bastille_read").then(data => {
          if (!data[0]) throw new Error("Registre indisponible.");
          snapshot = data[0];
          loadedAt = Date.now();
          return snapshot;
        }).finally(() => {reading = null;});
      }
      return structuredClone(await reading);
    },
    async reload() {
      if (reading) await reading;
      snapshot = null;
      return this.read();
    },
    async save(version, tables) {
      snapshot = null;
      if (!await request("bastille_save", {p_version:version,p_tables:tables})) {
        throw new Error("Le registre a changé sur un autre appareil. Actualise-le puis réessaie.");
      }
    },
    team:()=>request("bastille_team"),
    assign:(id,grade)=>request("bastille_assign",{p_id:id,p_grade:grade}),
    removeMember:id=>request("bastille_remove",{p_id:id})
  };
};
