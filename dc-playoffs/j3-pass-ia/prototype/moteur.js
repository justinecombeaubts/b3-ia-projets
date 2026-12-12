/*
  Moteur du Pass compétences.
  Principe : l'IA LIT (elle transforme du texte libre en compétences du référentiel, avec une preuve),
  mais elle NE DÉCIDE PAS : le rapprochement CV / offre est un calcul simple, explicable ligne par ligne.
*/
(function (global) {
  const R = typeof REFERENTIEL !== "undefined" ? REFERENTIEL : require("./referentiel.js").REFERENTIEL;
  const parId = Object.fromEntries(R.map(c => [c.id, c]));

  // ---------- 1. Anonymisation (avant tout envoi à une IA) ----------
  // On retire tout ce qui identifie la personne ET tout ce qui pourrait servir à discriminer
  // (critères interdits par l'art. L1132-1 du Code du travail, données sensibles de l'art. 9 du RGPD).
  // La personne voit ensuite le texte nettoyé, peut le corriger, et donne son accord avant l'IA.
  const RUBRIQUES_PERSO = /^\s*(centres? d['’]int[ée]r[êe]ts?|loisirs|hobbies|passions|informations? personnelles?|[ée]tat civil)\s*:?\s*$/i;
  const TITRE_RUBRIQUE = /^\s*[A-ZÀ-ÖØ-Ý'’ ]{4,}\s*:?\s*$/;
  function anonymiser(texte, { premiereLigneEstLeNom = true, retirerLoisirs = true } = {}) {
    const retires = [];
    let t = texte.replace(/\r/g, "");
    const remplacer = (re, etiquette) => {
      t = t.replace(re, m => { retires.push({ type: etiquette, valeur: m.trim() }); return `[${etiquette}]`; });
    };
    let lignes = t.split("\n");
    if (premiereLigneEstLeNom) {
      const i = lignes.findIndex(l => l.trim() !== "");
      if (i >= 0 && lignes[i].trim().split(/\s+/).length <= 5) {
        retires.push({ type: "nom", valeur: lignes[i].trim() });
        lignes[i] = "[nom]";
      }
    }
    // Rubrique « Centres d'intérêt » : elle peut révéler religion, santé, opinions… On la retire en entier.
    if (retirerLoisirs) {
      const garde = []; let dansRubrique = false;
      for (const l of lignes) {
        if (RUBRIQUES_PERSO.test(l)) { dansRubrique = true; retires.push({ type: "rubrique retirée", valeur: l.trim() }); garde.push("[rubrique personnelle retirée]"); continue; }
        if (dansRubrique && TITRE_RUBRIQUE.test(l) && l.trim()) dansRubrique = false;
        if (dansRubrique) { if (l.trim()) retires.push({ type: "rubrique retirée", valeur: l.trim() }); continue; }
        garde.push(l);
      }
      lignes = garde;
    }
    t = lignes.join("\n");
    remplacer(/[\w.+-]+@[\w-]+\.[\w.]+/g, "e-mail");
    remplacer(/(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/g, "téléphone");
    remplacer(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/\S+/gi, "profil LinkedIn");
    remplacer(/(?:https?:\/\/)?(?:www\.)?(?:github|gitlab)\.com\/[\w.-]+(?:\/\S*)?/gi, "lien vers un dépôt");
    remplacer(/https?:\/\/\S+/gi, "lien");
    remplacer(/\b\d{1,4}(?:\s?(?:bis|ter))?,?\s+(?:rue|avenue|av\.|boulevard|bd|allée|chemin|place|impasse|quai|cours|route)\b[^\n,·]*/gi, "adresse");
    remplacer(/\b\d{5}\s+[A-ZÉÈ][\p{L}\s-]+/gu, "ville");
    remplacer(/\b(?:né|née|né·e|né\(e\))\s+(?:le\s+)?[^\n,·]+/gi, "date de naissance");
    remplacer(/\b\d{1,2}\/\d{1,2}\/(?:19|20)\d{2}\b/g, "date");
    remplacer(/\b\d{2}\s?ans\b(?!\s*d['’]?\s*exp)/gi, "âge");
    remplacer(/\b(?:M\.|Mme|Mlle|Monsieur|Madame|Mademoiselle)(?=[\s,])/g, "civilité");
    remplacer(/\b(?:sexe|genre)\s*:[^\n]*/gi, "genre");
    remplacer(/(?<![\p{L}])(?:nationalit[ée]|pays d['’]origine|origine ethnique|religion|confession|situation familiale|mari[ée]e?|c[ée]libataire|pacs[ée]e?|divorc[ée]e?|enceinte|\d+\s+enfants?)(?![\p{L}])[^\n·;]*/giu, "info personnelle");
    remplacer(/(?<![\p{L}])(?:RQTH|handicap|travailleur handicap[ée]e?|[ée]tat de sant[ée]|groupe sanguin)(?![\p{L}])[^\n]*/giu, "donnée de santé");
    remplacer(/^\s*(?:photo|photographie)\s*:.*$/gim, "photo");
    remplacer(/\b(?:n[°o]\s*(?:de\s+)?s[ée]curit[ée] sociale|NIR)\b[^\n]*|\b[12]\s?\d{2}\s?\d{2}\s?\d{2}\s?\d{3}\s?\d{3}\s?\d{2}\b/gi, "numéro de sécurité sociale");
    return { texte: t.replace(/\n{3,}/g, "\n\n"), retires };
  }

  // Dernier contrôle juste avant l'envoi à l'IA : s'il reste un e-mail ou un téléphone, on bloque.
  function resteDesDonneesPerso(texte) {
    return /[\w.+-]+@[\w-]+\.[\w.]+|(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/.test(texte);
  }

  // ---------- 2a. Extraction hors ligne (secours, sans IA) ----------
  const echap = s => s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");
  function phrases(texte) {
    return texte.split(/\n|(?<=[.!?;])\s+/).map(s => s.trim()).filter(s => s.length > 2);
  }
  function extraireHorsLigne(texte) {
    const ph = phrases(texte);
    const res = [];
    for (const c of R) {
      for (const s of c.syn) {
        const re = new RegExp(`(^|[^\\p{L}\\p{N}])${echap(s)}(?=$|[^\\p{L}\\p{N}])`, "iu");
        const p = ph.find(x => re.test(x));
        if (p) { res.push({ id: c.id, preuve: p.length > 160 ? p.slice(0, 157) + "…" : p, source: "synonymes" }); break; }
      }
    }
    return res;
  }

  // ---------- 2b. Extraction par IA (Mistral, via une fonction serveur ou en direct) ----------
  function consigneIA(type) {
    const liste = R.map(c => `${c.id} : ${c.label}`).join("\n");
    const objet = type === "offre" ? "une offre d'emploi" : "un CV";
    return `Tu lis ${objet} et tu relèves les compétences présentes, uniquement parmi ce référentiel fermé :\n${liste}\n\n` +
      `Règles :\n- Réponds uniquement en JSON : {"competences":[{"id":"...","preuve":"..."${type === "offre" ? ',"niveau":"requis|souhaité"' : ""}}]}\n` +
      `- "preuve" est une citation EXACTE du texte, de 20 mots maximum, qui montre la compétence.\n` +
      `- Compte les compétences démontrées par un projet, un stage, une alternance ou un emploi, même si le mot exact n'apparaît pas.\n` +
      `- N'invente rien. Sans citation possible, n'inclus pas la compétence.\n` +
      `- Tu ne relèves QUE des compétences professionnelles. Tu ne déduis jamais l'âge, le genre, l'origine, la santé, le handicap, la religion, les opinions, la situation familiale, les émotions ou la personnalité.\n` +
      `- Tu ne donnes aucune note, aucun avis et aucun classement sur la personne.\n` +
      `- Ignore les passages entre crochets comme [nom] ou [adresse] : ils ont été retirés volontairement.`;
  }
  async function extraireIA(texte, type, config) {
    if (resteDesDonneesPerso(texte)) throw new Error("Il reste un e-mail ou un téléphone dans le texte : retire-le avant l'analyse");
    const corps = config.mode === "fonction"
      ? { texte, type }
      : {
          model: config.modele || "mistral-small-latest",
          temperature: 0,
          response_format: { type: "json_object" },
          messages: [{ role: "system", content: consigneIA(type) }, { role: "user", content: texte }],
        };
    const entetes = { "Content-Type": "application/json" };
    if (config.cle) entetes.Authorization = `Bearer ${config.cle}`;
    const rep = await fetch(config.url, { method: "POST", headers: entetes, body: JSON.stringify(corps) });
    if (!rep.ok) throw new Error(`Le service d'IA a répondu ${rep.status}`);
    const json = await rep.json();
    const brut = json.competences ? json : JSON.parse(json.choices[0].message.content);
    return verifierPreuves(brut.competences || [], texte);
  }

  // ---------- 3. Garde-fou : chaque preuve doit exister dans le texte ----------
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  function verifierPreuves(liste, texte) {
    const t = norm(texte);
    const vus = new Set();
    return liste
      .filter(c => parId[c.id] && !vus.has(c.id) && vus.add(c.id))
      .map(c => ({ id: c.id, preuve: String(c.preuve || "").slice(0, 200), niveau: c.niveau === "souhaité" ? "souhaité" : c.niveau ? "requis" : undefined,
        source: "IA", verifiee: !!c.preuve && !/\[/.test(c.preuve) && t.includes(norm(c.preuve)) }))
      .filter(c => c.verifiee);
  }

  // ---------- 4. Lecture de l'offre : exigences qui excluent les juniors ----------
  function alertesOffre(texte) {
    const a = [];
    const t = texte.toLowerCase();
    const junior = /junior|débutant|premier emploi|jeune diplômé|sortie d['’]école/.test(t);
    const exp = [...t.matchAll(/(\d+)\s*(?:\+\s*)?(?:ans|années)\s*(?:minimum\s*)?d['’]\s*exp[ée]rience/g)].map(m => +m[1]);
    if (exp.length && Math.max(...exp) >= 2)
      a.push({ niveau: junior ? "fort" : "moyen", titre: `${Math.max(...exp)} ans d'expérience demandés`,
        conseil: junior ? "Le poste est annoncé junior : cette exigence écarte les profils visés. Remplacer par les compétences attendues." :
          "Exiger des années d'expérience écarte des juniors compétents. Préciser plutôt les compétences et le niveau attendus." });
    if (/(bac\s*\+\s*5|master|diplôme d['’]ingénieur|école d['’]ingénieur)[^.\n]{0,40}(exigé|obligatoire|requis|impératif)|(exigé|obligatoire|requis|impératif)[^.\n]{0,20}(bac\s*\+\s*5|master)/.test(t))
      a.push({ niveau: "moyen", titre: "Diplôme exigé", conseil: "Un diplôme précis écarte les reconversions, les diplômes étrangers et les certifications. Accepter « ou expérience équivalente »." });
    if (/\b(jeune et dynamique|moins de \d+ ans|âgé de|homme|femme)\b/.test(t))
      a.push({ niveau: "fort", titre: "Critère discriminatoire possible", conseil: "L'âge et le sexe font partie des critères interdits en recrutement (Code du travail, art. L1132-1). À retirer." });
    return a;
  }

  // ---------- 5. Rapprochement Pass / offre (sans IA, explicable) ----------
  function rapprocher(pass, offre) {
    const dansPass = Object.fromEntries(pass.map(c => [c.id, c]));
    const lignes = offre.map(o => {
      if (dansPass[o.id]) return { ...o, etat: "acquise", points: 1, preuveCandidat: dansPass[o.id].preuve };
      const voisine = (parId[o.id].proches || []).find(p => dansPass[p]);
      if (voisine) return { ...o, etat: "proche", points: 0.5, voisine, preuveCandidat: dansPass[voisine].preuve };
      return { ...o, etat: "a-acquerir", points: 0 };
    });
    const poids = l => (l.niveau === "souhaité" ? 0.5 : 1);
    const total = lignes.reduce((s, l) => s + poids(l), 0) || 1;
    const obtenu = lignes.reduce((s, l) => s + l.points * poids(l), 0);
    return { lignes, couverture: Math.round((obtenu / total) * 100) };
  }

  // ---------- 6. Plan de montée en compétences ----------
  const RESSOURCES = {
    "IA et automatisation": [
      { nom: "Objectif IA (OpenClassrooms et Institut Montaigne)", type: "cours en ligne gratuit" },
      { nom: "Elements of AI (Université d'Helsinki), existe en français", type: "cours en ligne gratuit" },
    ],
    "Projet et méthodes": [{ nom: "MOOC « L'atelier RGPD » de la CNIL", type: "cours en ligne gratuit" }],
    "Développement": [{ nom: "Projet personnel publié sur GitHub, avec un README", type: "preuve à construire" }],
    "Données": [{ nom: "Projet personnel sur un jeu de données de data.gouv.fr", type: "preuve à construire" }],
    "Infrastructure et DevOps": [{ nom: "Déployer un projet existant avec une chaîne CI/CD", type: "preuve à construire" }],
    "Compétences transverses": [{ nom: "Pix, certification des compétences numériques", type: "certification gratuite" }],
  };
  function plan(rapprochement, pass) {
    const manques = rapprochement.lignes.filter(l => l.etat !== "acquise");
    manques.sort((a, b) => (parId[b.id].ia - parId[a.id].ia) || (a.etat === b.etat ? 0 : a.etat === "a-acquerir" ? -1 : 1));
    const choix = manques.slice(0, 3);
    // Le brief demande d'accompagner la montée en compétences IA : on garde toujours au moins une compétence IA.
    if (!choix.some(l => parId[l.id].ia) && pass) {
      const iaManquante = R.find(c => c.ia && !pass.some(p => p.id === c.id));
      if (iaManquante) { if (choix.length === 3) choix.pop(); choix.push({ id: iaManquante.id, etat: "bonus" }); }
    }
    return choix.map(l => ({
      ...l, label: parId[l.id].label, domaine: parId[l.id].domaine, ia: parId[l.id].ia,
      ressources: RESSOURCES[parId[l.id].domaine] || [],
    }));
  }

  // ---------- 7. Partage du Pass sans serveur (aucune donnée personnelle) ----------
  function encoderPass(pass) {
    const data = pass.filter(c => c.partage !== false).map(c => [c.id, c.preuve]);
    return btoa(unescape(encodeURIComponent(JSON.stringify(data))));
  }
  function decoderPass(code) {
    return JSON.parse(decodeURIComponent(escape(atob(code)))).map(([id, preuve]) => ({ id, preuve }));
  }

  const API = { anonymiser, resteDesDonneesPerso, extraireHorsLigne, extraireIA, verifierPreuves, consigneIA, alertesOffre, rapprocher, plan, encoderPass, decoderPass, parId };
  global.Moteur = API;
  if (typeof module !== "undefined") module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
