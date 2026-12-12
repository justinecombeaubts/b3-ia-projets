/* PASS-IA · parcours candidat en 5 écrans. Le CV ne quitte jamais l'appareil ; seul le texte nettoyé peut être lu par l'IA choisie. */
(function () {
  const $ = s => document.querySelector(s);
  const M = window.Moteur, parId = M.parId;
  const etat = { etape: 1, cvTexte: "", an: null, pass: [], provider: "mistral", offre: null, niveaux: {}, besoins: [] };
  window.PassEtat = etat;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const court = id => parId[id].label.replace(/\s*\(.*\)\s*$/, "");
  const AXES = [["Développement", "Dev"], ["Données", "Data"], ["Infrastructure et DevOps", "DevOps"], ["IA et automatisation", "IA"]];

  // ---------- Navigation ----------
  function aller(n, sansFocus) {
    etat.etape = n;
    document.querySelectorAll("main > .ecran").forEach((s, i) => s.hidden = i + 1 !== n);
    document.querySelectorAll(".ariane li").forEach(li => {
      const k = +li.dataset.etape; li.classList.toggle("fait", k < n);
      if (k === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    $("#compteur").textContent = `Étape ${n} sur 5`;
    $("#retour").hidden = n === 1;
    if (n === 2) afficherPass();
    if (n === 4) afficherOffres();
    if (n === 5) afficherPlan();
    window.scrollTo(0, 0);
    if (!sansFocus) $("#t" + n).focus({ preventScroll: true });
  }
  $("#retour").onclick = () => aller(Math.max(1, etat.etape - 1));

  // ---------- Bienvenue ----------
  if (!localStorage.getItem("passia-bienvenue")) PassUI.ouvrir($("#bienvenue"), $("#t1"));
  $("#commencer").onclick = () => { localStorage.setItem("passia-bienvenue", "1"); $("#bienvenue").close(); $("#t1").focus(); };

  // ---------- Écran 1 : import ----------
  function erreur(id, msg) { const e = $(id); e.innerHTML = msg ? icone("triangle-alert", 20) + esc(msg) : ""; e.hidden = !msg; }
  // pdf.js 3.11 (Mozilla, Apache 2.0), en scripts classiques : marche aussi quand on ouvre index.html par double-clic.
  const script = src => new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => ko(new Error("Lecteur PDF introuvable")); document.head.append(s); });
  async function chargerPdfjs() {
    if (!window.pdfjsLib) {
      await script("vendor/pdf.min.js");
      if (location.protocol === "file:") await script("vendor/pdf.worker.min.js"); // lecture sans worker séparé
      else window.pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js";
    }
    return window.pdfjsLib;
  }
  async function lirePDF(f) {
    const pdfjs = await chargerPdfjs();
    const docu = await pdfjs.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise;
    const pages = [];
    for (let i = 1; i <= Math.min(docu.numPages, 5); i++) {
      const c = await (await docu.getPage(i)).getTextContent();
      let ligne = "", y = null; const lignes = [];
      for (const it of c.items) {
        const yy = Math.round(it.transform[5]);
        if (y !== null && Math.abs(yy - y) > 2) { lignes.push(ligne.trim()); ligne = ""; }
        ligne += it.str + (it.hasEOL ? "\n" : " "); y = yy;
      }
      lignes.push(ligne.trim()); pages.push(lignes.filter(Boolean).join("\n"));
    }
    const texte = pages.join("\n").trim();
    if (texte.length < 40) throw new Error("Ce PDF ne contient pas de texte (c'est une image ou un scan). Exportez votre CV en PDF depuis Word, Google Docs ou Canva.");
    return texte;
  }
  async function lireDOCX(f) {
    const buf = new Uint8Array(await f.arrayBuffer()); const dv = new DataView(buf.buffer);
    let fin = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { fin = i; break; }
    if (fin < 0) throw new Error("Ce fichier Word est illisible");
    let pos = dv.getUint32(fin + 16, true); const n = dv.getUint16(fin + 10, true);
    for (let k = 0; k < n; k++) {
      const methode = dv.getUint16(pos + 10, true), taille = dv.getUint32(pos + 20, true);
      const lnom = dv.getUint16(pos + 28, true), lext = dv.getUint16(pos + 30, true), lcom = dv.getUint16(pos + 32, true);
      const local = dv.getUint32(pos + 42, true);
      const nom = new TextDecoder().decode(buf.subarray(pos + 46, pos + 46 + lnom));
      if (nom === "word/document.xml") {
        const debut = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
        const brut = buf.subarray(debut, debut + taille);
        const xml = methode === 0 ? new TextDecoder().decode(brut)
          : await new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
        const texte = xml.replace(/<w:tab\/>/g, " ").replace(/<w:br[^>]*\/>/g, "\n").replace(/<\/w:p>/g, "\n")
          .replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&")
          .split("\n").map(l => l.trim()).filter(Boolean).join("\n");
        if (texte.length < 40) throw new Error("Ce fichier Word ne contient presque pas de texte (le CV est peut-être une image collée)");
        return texte;
      }
      pos += 46 + lnom + lext + lcom;
    }
    throw new Error("Ce fichier n'est pas un document Word valide");
  }
  async function importer(f) {
    erreur("#erreur-1", "");
    try {
      if (f.size > 5 * 1024 * 1024) throw new Error("Fichier trop lourd (5 Mo maximum)");
      const nom = f.name.toLowerCase();
      if (f.type.startsWith("image/") || /\.(png|jpe?g|gif|webp|heic|bmp|tiff?)$/.test(nom))
        throw new Error("Les images ne sont pas acceptées. Importez votre CV en PDF ou en Word (.docx).");
      if (/\.doc$/.test(nom)) throw new Error("L'ancien format Word (.doc) n'est pas lu. Enregistrez votre CV en .docx ou en PDF.");
      let texte;
      if (/\.pdf$/.test(nom) || f.type === "application/pdf") texte = await lirePDF(f);
      else if (/\.docx$/.test(nom)) texte = await lireDOCX(f);
      else throw new Error("Format non accepté. Importez votre CV en PDF ou en Word (.docx).");
      charger(texte, f.name);
    } catch (e) { etat.an = null; $("#fichier-ok").hidden = true; $("#bloc-avant").hidden = true; erreur("#erreur-1", e.message); }
  }
  function charger(texte, nomFichier) {
    etat.cvTexte = texte; etat.an = M.anonymiser(texte);
    $("#fichier-ok").hidden = false;
    $("#fichier-ok").innerHTML = icone("check") + `<span>${esc(nomFichier)} est prêt</span>`;
    $("#label-fichier").lastChild.textContent = "Changer de fichier";
    const n = etat.an.retires.length;
    $("#nb-retires").innerHTML = icone("shield-check", 20) + `${n} information${n > 1 ? "s" : ""} personnelle${n > 1 ? "s" : ""} retirée${n > 1 ? "s" : ""}`;
    $("#texte-analyse").textContent = etat.an.texte;
    $("#bloc-avant").hidden = false; majBouton();
    $("#bloc-avant h2").scrollIntoView({ block: "start", behavior: "smooth" });
  }
  $("#fichier-cv").onchange = e => e.target.files[0] && importer(e.target.files[0]);
  const depot = $("#depot");
  ["dragenter", "dragover"].forEach(t => depot.addEventListener(t, e => { e.preventDefault(); depot.classList.add("survol"); }));
  ["dragleave", "drop"].forEach(t => depot.addEventListener(t, e => { e.preventDefault(); depot.classList.remove("survol"); }));
  depot.addEventListener("drop", e => e.dataTransfer.files[0] && importer(e.dataTransfer.files[0]));
  if (new URLSearchParams(location.search).has("demo")) $("#cv-demo").hidden = false;
  $("#cv-demo").onclick = () => charger(CV_EXEMPLE, "CV d'exemple (fictif)");
  $("#sans-cv").onclick = () => { etat.pass = []; etat.source = "vous"; aller(2); setTimeout(() => $("#champ-ajout").focus(), 50); };

  // Fournisseur d'IA (multi-provider)
  const prov = () => PROVIDERS.find(p => p.id === etat.provider);
  function majBouton() {
    const p = prov(), local = p.id === "local";
    $("#bloc-accord").hidden = local;
    $("#texte-accord").textContent = `J'accepte que le texte de mon CV, sans mes informations personnelles, soit analysé par ${p.id === "mistral" ? "Mistral (France)" : "un fournisseur européen choisi par PASS-IA"} afin d'identifier mes compétences. Ce texte n'est pas conservé. Je peux retirer mon accord à tout moment.`;
    $("#analyser").disabled = !etat.an || (!local && !$("#accord").checked);
  }
  document.querySelectorAll("input[name=provider]").forEach(r => r.onchange = () => { etat.provider = r.value; majBouton(); });
  $("#accord").onchange = majBouton;

  $("#analyser").onclick = async () => {
    const p = prov(), st = $("#statut-1");
    st.textContent = "Analyse en cours…";
    let comp, source;
    if (p.url) {
      try {
        comp = await M.extraireIA(etat.an.texte, "cv", { mode: "fonction", url: p.url + (p.url.includes("?") ? "&" : "?") + "provider=" + p.id });
        source = `Analyse : ${p.nom} · ${p.pays}. Chaque compétence est prouvée par une citation exacte de votre CV.`;
      } catch (e) { comp = null; source = `${p.nom} n'a pas répondu : analyse faite sur votre appareil.`; }
    }
    if (!comp) {
      comp = M.extraireHorsLigne(etat.an.texte);
      if (!source) source = p.id === "local" ? "Analyse faite sur votre appareil (mode local)." :
        `Prototype : ${p.nom} sera relié par la fonction serveur PASS-IA. En attendant, l'analyse est faite sur votre appareil.`;
    }
    etat.source = source;
    etat.pass = comp.map(c => ({ ...c, partage: true }));
    st.textContent = "";
    aller(2);
  };

  // ---------- Écran 2 : compétences + repère visuel ----------
  const actives = () => etat.pass.filter(c => c.partage !== false);
  const parDomaine = d => REFERENTIEL.filter(c => c.domaine === d);
  function radar() {
    const C = 120, R = 78, pts = [];
    const ang = i => -Math.PI / 2 + i * Math.PI / 2;
    const val = AXES.map(([d]) => { const tot = parDomaine(d).length; return actives().filter(c => parId[c.id].domaine === d).length / tot; });
    const xy = (i, r) => [C + Math.cos(ang(i)) * r, C + Math.sin(ang(i)) * r];
    let g = "";
    for (const k of [0.25, 0.5, 0.75, 1]) g += `<polygon class="grille" points="${AXES.map((_, i) => xy(i, R * k).join(",")).join(" ")}"/>`;
    AXES.forEach((_, i) => { const [x, y] = xy(i, R); g += `<line class="axe" x1="${C}" y1="${C}" x2="${x}" y2="${y}"/>`; });
    AXES.forEach((_, i) => pts.push(xy(i, Math.max(0.04, val[i]) * R)));
    g += `<polygon class="zone" points="${pts.map(p => p.join(",")).join(" ")}"/>`;
    pts.forEach(([x, y]) => g += `<circle class="pt" cx="${x}" cy="${y}" r="5"/>`);
    const lab = [[C, 22, "middle"], [226, C + 5, "end"], [C, 232, "middle"], [14, C + 5, "start"]];
    AXES.forEach(([, a], i) => g += `<text x="${lab[i][0]}" y="${lab[i][1]}" text-anchor="${lab[i][2]}">${a}</text>`);
    return `<svg class="radar" viewBox="0 0 240 240" aria-hidden="true" focusable="false">${g}</svg>`;
  }
  const crans = (n, tot, cls = "") => `<span class="crans" aria-hidden="true">${Array.from({ length: tot }, (_, i) => `<span class="cran ${cls} ${i < n ? "acquise" : "a-apprendre"}"></span>`).join("")}</span>`;
  function afficherPass() {
    $("#source-analyse").textContent = etat.source || "";
    $("#radar").innerHTML = radar();
    $("#jauges").innerHTML = AXES.map(([d, a]) => {
      const tot = parDomaine(d).length, n = actives().filter(c => parId[c.id].domaine === d).length;
      return `<div class="jauge-ligne"><span><strong>${a}</strong> · ${d}</span><span>${n} sur ${tot}</span>${crans(n, tot, "mini")}</div>`;
    }).join("");
    const ia = parDomaine("IA et automatisation"), nIA = ia.filter(c => actives().some(p => p.id === c.id)).length;
    const mot = nIA <= 1 ? "à construire" : nIA <= 3 ? "en bonne voie" : "prêt·e";
    const suivante = ia.find(c => !actives().some(p => p.id === c.id));
    $("#maturite").innerHTML = `<h3>${icone("cpu")} Préparation aux métiers de l'IA : ${nIA} sur ${ia.length}, ${mot}</h3>${crans(nIA, ia.length)}
      ${suivante ? `<p class="aide">Prochaine compétence IA à prouver : ${esc(court(suivante.id))}.</p>` : ""}`;
    // Métiers
    $("#metiers").innerHTML = METIERS.map(m => ({ m, n: m.cles.filter(id => actives().some(p => p.id === id)).length }))
      .sort((a, b) => b.n / b.m.cles.length - a.n / a.m.cles.length)
      .map(({ m, n }) => `<div class="metier"><span><strong>${m.nom}</strong> : ${n} compétence${n > 1 ? "s" : ""} sur ${m.cles.length}</span>${crans(n, m.cles.length, "mini")}</div>`).join("");
    // Pastilles par domaine
    const domaines = [...new Set(REFERENTIEL.map(c => c.domaine))];
    $("#pastilles").innerHTML = domaines.map(d => {
      const liste = etat.pass.filter(c => parId[c.id].domaine === d);
      if (!liste.length) return "";
      return `<div class="domaine"><h3>${esc(d)}</h3><ul class="pastilles">${liste.map(c => `
        <li class="pastille acquise${c.partage === false ? " off" : ""}">
          <button type="button" class="p-corps" data-basculer="${c.id}" aria-pressed="${c.partage !== false}">${icone("check", 20)}${esc(court(c.id))}</button>
          <button type="button" class="p-x" data-retirer="${c.id}" aria-label="Supprimer : ${esc(court(c.id))}" title="Supprimer">${icone("x", 20)}</button>
        </li>`).join("")}</ul>
        <details class="preuves"><summary>Voir les preuves (${liste.length})</summary><dl>${liste.map(c =>
          `<dt>${esc(parId[c.id].label)}</dt><dd>« ${esc(c.preuve)} »<small>${c.source === "IA" ? "Citation vérifiée dans votre CV" : c.source === "vous" ? "Ajoutée par vous" : "Repérée sur votre appareil"}</small></dd>`).join("")}</dl></details></div>`;
    }).join("") || `<p>Aucune compétence pour l'instant. Ajoutez-en une ci-dessous.</p>`;
    // Résumé latéral
    const n = actives().length;
    $("#resume-total").innerHTML = `<strong>${n} compétence${n > 1 ? "s" : ""} retenue${n > 1 ? "s" : ""}</strong> sur ${etat.pass.length}`;
    $("#resume-domaines").innerHTML = domaines.map(d => { const k = actives().filter(c => parId[c.id].domaine === d).length; return k ? `<li>${esc(d)} : ${k}</li>` : ""; }).join("");
    const restantes = REFERENTIEL.filter(c => !etat.pass.some(p => p.id === c.id));
    $("#champ-ajout").innerHTML = `<option value="">Choisissez une compétence (${restantes.length} disponibles)</option>` +
      domaines.map(d => { const l = restantes.filter(c => c.domaine === d); return l.length ? `<optgroup label="${esc(d)}">${l.map(c => `<option value="${c.id}">${esc(c.label)}</option>`).join("")}</optgroup>` : ""; }).join("");
  }
  $("#pastilles").onclick = e => {
    const b = e.target.closest("[data-basculer]"), x = e.target.closest("[data-retirer]");
    if (b) { const c = etat.pass.find(p => p.id === b.dataset.basculer); c.partage = c.partage === false; afficherPass(); $(`[data-basculer="${c.id}"]`).focus(); }
    if (x) { etat.pass = etat.pass.filter(p => p.id !== x.dataset.retirer); afficherPass(); $("#champ-ajout").focus(); }
  };
  $("#form-ajout").onsubmit = e => {
    e.preventDefault();
    const id = $("#champ-ajout").value;
    if (!id) { erreur("#erreur-ajout", "Choisissez d'abord une compétence dans la liste."); $("#champ-ajout").focus(); return; }
    erreur("#erreur-ajout", "");
    etat.pass.push({ id, preuve: "Ajoutée par vous, à prouver en entretien", source: "vous", partage: true });
    afficherPass();
    $("#statut-copie").textContent = `Ajoutée : ${court(id)}.`;
    $("#champ-ajout").focus();
  };
  $("#copier").onclick = async () => {
    const lien = new URL("entreprise.html#pass=" + M.encoderPass(etat.pass), location.href).href;
    try { await navigator.clipboard.writeText(lien); $("#statut-copie").textContent = "Lien copié. Collez-le dans un message à un recruteur."; }
    catch (e) { $("#statut-copie").textContent = "Copie impossible ici. Lien : " + lien; }
  };
  $("#vers-3").onclick = () => aller(3);

  // ---------- Écran 3 : recherche ----------
  $("#metier").innerHTML += METIERS.map(m => `<option value="${m.id}">${m.nom}</option>`).join("");
  $("#vers-4").onclick = () => { etat.besoins = [...document.querySelectorAll("input[name=besoin]:checked")].map(c => c.value); aller(4); };

  // ---------- Écran 4 : offres ----------
  const BESOINS = { teletravail: "Télétravail", horaires: "Horaires souples", partiel: "Temps partiel", accessibles: "Locaux accessibles" };
  const calc = o => M.rapprocher(actives(), o.competences.map(([id, niveau]) => ({ id, niveau })));
  function offresTriees() {
    const metier = $("#metier").value, contrat = $("#contrat").value, ville = $("#ville").value.trim().toLowerCase();
    let l = OFFRES.filter(o => (!metier || o.metier === metier) && (!contrat || o.contrat === contrat) && (!ville || o.ville.toLowerCase().includes(ville)));
    if (!l.length) l = OFFRES.slice();
    return l.map(o => ({ o, r: calc(o) })).sort((a, b) => b.r.couverture - a.r.couverture);
  }
  function afficherOffres() {
    const l = offresTriees();
    $("#offres").innerHTML = l.map(({ o, r }) => {
      const n = r.lignes.filter(x => x.etat === "acquise").length, pr = r.lignes.filter(x => x.etat === "proche").length;
      const besoins = (etat.besoins.length ? etat.besoins : ["teletravail"]).map(b =>
        o[b] === true ? `<span class="etiquette">${icone("check", 18)}${BESOINS[b]} possible</span>` :
        o[b] === null ? `<span class="etiquette">${icone("circle-help", 18)}À demander à l'entreprise : ${BESOINS[b].toLowerCase()}</span>` :
        `<span class="etiquette">${icone("x", 18)}${BESOINS[b]} non annoncé</span>`).join("");
      return `<article class="carte offre">
        ${o.partenaire ? `<span class="etiquette">${icone("handshake", 18)}Partenaire PASS-IA</span>` : ""}
        <h2>${esc(o.poste)}</h2>
        <p>${esc(o.entreprise)} · ${esc(o.ville)} · ${esc(o.contrat)}</p>
        <p><strong>${n} compétences sur ${r.lignes.length}</strong>${pr ? `, et ${pr} proche${pr > 1 ? "s" : ""}` : ""}</p>
        <span class="bande" aria-hidden="true">${r.lignes.map(x => `<span class="cran ${x.etat === "acquise" ? "acquise" : x.etat === "proche" ? "declic" : "a-apprendre"}"></span>`).join("")}</span>
        <div class="etiquettes">${besoins}</div>
        ${o.exp >= 2 ? `<p class="alerte-offre">${icone("triangle-alert", 20)}<span>L'offre demande ${o.exp} ans d'expérience. Vos compétences prouvées comptent : vous pouvez quand même postuler.</span></p>` : ""}
        <details class="offre-detail"><summary>Voir le détail</summary>
          <table><caption class="cache">Compétences demandées et votre Pass</caption><thead><tr><th scope="col">Compétence</th><th scope="col">Demandée</th><th scope="col">Vous</th></tr></thead><tbody>
          ${r.lignes.map(x => `<tr><td>${esc(court(x.id))}</td><td>${x.niveau}</td><td>${x.etat === "acquise" ? "Prouvée" : x.etat === "proche" ? "Proche : " + esc(court(x.voisine)) : "À apprendre"}</td></tr>`).join("")}
          </tbody></table></details>
        <div class="actions" style="margin-top:0"><button type="button" class="bouton secondaire" data-plan="${o.id}">${icone("route", 22)}Préparer cette offre</button></div>
      </article>`;
    }).join("");
  }
  $("#offres").onclick = e => { const b = e.target.closest("[data-plan]"); if (b) { etat.offre = b.dataset.plan; aller(5); } };
  document.querySelectorAll("[data-impartialite]").forEach(b => b.onclick = () => PassImpartialite(OFFRES.find(o => o.id === "o2"), b));

  // ---------- Écran 5 : plan ----------
  function afficherPlan() {
    const l = offresTriees();
    const choisie = OFFRES.find(o => o.id === etat.offre) || l[0].o;
    const r = calc(choisie);
    $("#sous-titre-plan").innerHTML = `Pour l'offre <strong>${esc(choisie.poste)}</strong> (${esc(choisie.entreprise)}), puis pour toutes vos offres.`;
    // Compétence déclic : celle qui manque dans le plus d'offres
    const compte = {};
    for (const { r: rr } of l) rr.lignes.filter(x => x.etat !== "acquise").forEach(x => compte[x.id] = (compte[x.id] || 0) + 1);
    const manquantes = r.lignes.filter(x => x.etat !== "acquise").map(x => x.id).sort((a, b) => (compte[b] || 0) - (compte[a] || 0));
    const d = manquantes[0];
    $("#declic").innerHTML = d ? `<div class="declic-carte">
        <h2><span class="rond-blanc">${icone("key-round", 26)}</span>Apprenez : ${esc(court(d))}</h2>
        <p>C'est la compétence qui manque le plus souvent : elle est demandée dans ${compte[d]} de vos ${l.length} offres.</p>
        <a class="bouton blanc" href="#videos">${icone("play", 22)}Voir les vidéos</a></div>`
      : `<div class="declic-carte"><h2>${icone("check")} Vous avez toutes les compétences demandées</h2><p>Préparez votre entretien avec vos preuves.</p></div>`;
    for (const x of r.lignes) if (!(x.id in etat.niveaux)) etat.niveaux[x.id] = x.etat === "acquise" ? 4 : x.etat === "proche" ? 2 : 0;
    const ordre = r.lignes.slice().sort((a, b) => etat.niveaux[a.id] - etat.niveaux[b.id]);
    $("#niveaux").innerHTML = ordre.map(x => `<div class="niveau" role="group" aria-labelledby="nv-${x.id}">
        <div class="niveau-tete"><span id="nv-${x.id}">${esc(court(x.id))}</span><span>Niveau ${etat.niveaux[x.id]} sur 5</span></div>
        <div class="segments">${[0, 1, 2, 3, 4, 5].map(k => `<button type="button" data-niv="${x.id}" data-k="${k}" class="${k <= etat.niveaux[x.id] && etat.niveaux[x.id] > 0 ? "plein" : ""}" aria-pressed="${k === etat.niveaux[x.id]}" aria-label="${k} sur 5${k === 0 ? ", à revoir" : k === 5 ? ", je suis à l'aise" : ""}">${k}</button>`).join("")}</div>
      </div>`).join("");
    afficherVideos(r);
  }
  function afficherVideos(r) {
    const faibles = r.lignes.filter(x => etat.niveaux[x.id] <= 2);
    $("#videos").innerHTML = faibles.length ? `<ul class="ressources">${faibles.map(x => {
      const q = encodeURIComponent(MOTS_RESSOURCES[x.id] || court(x.id));
      return `<li><strong>${esc(court(x.id))}</strong>
        <a href="https://www.youtube.com/results?search_query=${q}+tuto+fran%C3%A7ais" target="_blank" rel="noopener">${icone("play", 20)}Vidéos YouTube<span class="cache"> (nouvel onglet)</span></a>
        <a href="https://openclassrooms.com/fr/search?query=${q}" target="_blank" rel="noopener">${icone("book-open", 20)}Cours OpenClassrooms<span class="cache"> (nouvel onglet)</span></a></li>`;
    }).join("")}</ul>` : `<p>Toutes vos compétences sont notées 3 ou plus. Bravo.</p>`;
  }
  $("#niveaux").onclick = e => {
    const b = e.target.closest("[data-niv]"); if (!b) return;
    etat.niveaux[b.dataset.niv] = +b.dataset.k; afficherPlan();
    $(`[data-niv="${b.dataset.niv}"][data-k="${b.dataset.k}"]`).focus();
  };

  aller(1, true);
  if (document.querySelector("#bienvenue[open]")) $("#commencer").focus();
})();
