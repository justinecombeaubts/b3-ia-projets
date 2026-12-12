/* PASS-IA · éléments communs : affichage, écoute, compte (démo), preuve d'impartialité. */
(function () {
  const $ = s => document.querySelector(s);
  const doc = document.documentElement;
  let ouvreur = null;
  function ouvrir(d, depuis) { ouvreur = depuis || document.activeElement; d.showModal(); }
  document.querySelectorAll("dialog").forEach(d => {
    d.addEventListener("close", () => { if (ouvreur && document.contains(ouvreur)) ouvreur.focus(); });
    d.querySelectorAll("[data-fermer]").forEach(b => b.onclick = () => d.close());
  });
  window.PassUI = { ouvrir };

  // Lien « sources préférées » de Google : sur le vrai domaine, on prend l'adresse du site ; sinon le domaine prévu dans config.js.
  const lg = $("#lien-google");
  if (lg) {
    const h = location.hostname, local = !h || h === "localhost" || /^\d+\.\d+\.\d+\.\d+$/.test(h);
    const dom = local ? (typeof DOMAINE_PUBLIC !== "undefined" ? DOMAINE_PUBLIC : "pass-ia.fr") : h.replace(/^www\./, "");
    lg.href = "https://www.google.com/preferences/source?q=" + encodeURIComponent(dom);
  }

  // Affichage
  const prefs = (() => { try { return JSON.parse(localStorage.getItem("passia-affichage") || "{}"); } catch (e) { return {}; } })();
  document.querySelectorAll("[data-pref]").forEach(c => {
    c.checked = prefs[c.dataset.pref] === c.value;
    c.onchange = () => {
      if (c.checked) { prefs[c.dataset.pref] = c.value; doc.dataset[c.dataset.pref] = c.value; }
      else { delete prefs[c.dataset.pref]; delete doc.dataset[c.dataset.pref]; }
      localStorage.setItem("passia-affichage", JSON.stringify(prefs));
    };
  });
  const bA = $("#ouvrir-affichage"); if (bA) bA.onclick = () => ouvrir($("#affichage"), bA);

  // Écouter : lit l'écran bloc par bloc, surligne le bloc lu et fait défiler la page au rythme de la voix.
  // Synthèse vocale du navigateur : rien n'est envoyé.
  const bE = $("#ecouter");
  if (bE) {
    if (!("speechSynthesis" in window)) bE.hidden = true;
    let file = [], actif = null, enCours = false;
    const fin = () => { enCours = false; if (actif) actif.classList.remove("en-lecture"); actif = null; file = []; bE.setAttribute("aria-pressed", "false"); };
    const suivant = () => {
      if (actif) actif.classList.remove("en-lecture");
      if (!enCours || !file.length) return fin();
      actif = file.shift();
      actif.classList.add("en-lecture");
      const anim = document.documentElement.dataset.animations === "non" || matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      actif.scrollIntoView({ block: "center", behavior: anim });
      const u = new SpeechSynthesisUtterance(actif.innerText.trim()); u.lang = "fr-FR"; u.rate = 0.95;
      u.onend = suivant; u.onerror = fin;
      speechSynthesis.speak(u);
    };
    bE.onclick = () => {
      if (enCours) { enCours = false; speechSynthesis.cancel(); return fin(); }
      const zone = document.querySelector(".ecran:not([hidden])") || document.querySelector("main");
      file = [...zone.querySelectorAll("h1, h2, h3, h4, p, li, dt, dd, label.choix, .metier, .jauge-ligne, summary, th")]
        .filter(el => el.offsetParent !== null && el.innerText.trim() && !el.closest("details:not([open]) > :not(summary)")
          && !el.querySelector("h1, h2, h3, h4, p, li, dt, dd, label.choix, .metier, .jauge-ligne"));
      if (!file.length) return;
      enCours = true; bE.setAttribute("aria-pressed", "true"); speechSynthesis.cancel(); suivant();
    };
    addEventListener("pagehide", () => speechSynthesis.cancel());
  }

  // Compte (démonstration)
  document.querySelectorAll("[data-compte]").forEach(b => b.onclick = () => {
    const ins = b.dataset.compte === "inscription";
    $("#titre-compte").textContent = ins ? "Créer votre espace" : "Connexion";
    $("#intro-compte").textContent = ins
      ? "Facultatif. Votre espace garde vos comparaisons d'offres, votre parcours et vos simulations d'entretien, pour les retrouver plus tard."
      : "Retrouvez vos comparaisons d'offres, votre parcours et vos simulations d'entretien.";
    $("#bloc-accord-conseil").hidden = !ins;
    $("#statut-compte").textContent = ""; $("#erreur-compte").hidden = true;
    ouvrir($("#compte"), b);
  });
  const f = $("#form-compte");
  if (f) f.onsubmit = e => {
    e.preventDefault();
    const champ = $("#email-compte"), err = $("#erreur-compte");
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(champ.value.trim());
    err.hidden = ok; champ.setAttribute("aria-invalid", ok ? "false" : "true");
    if (!ok) { err.innerHTML = icone("triangle-alert", 20) + "Indiquez une adresse e-mail complète, par exemple prenom@exemple.fr"; champ.focus(); return; }
    $("#statut-compte").textContent = "Démonstration : en production, un lien de connexion serait envoyé à cette adresse.";
  };

  // Preuve d'impartialité : deux CV aux compétences identiques, profils différents, même calcul.
  function varianteCV(cv) {
    return cv.replace(/^.*$/m, "Mamadou Diallo")
      .replace(/\d{2} ans/, "47 ans")
      .replace(/Nationalité : [^·\n]*/, "Nationalité : malienne ")
      .replace(/(EXPÉRIENCES)/, "RQTH : reconnaissance de la qualité de travailleur handicapé\nMme, mariée, 3 enfants\n\n$1");
  }
  window.PassImpartialite = function (offre, depuis) {
    const M = window.Moteur, A = CV_EXEMPLE, B = varianteCV(CV_EXEMPLE);
    const calc = cv => {
      const an = M.anonymiser(cv);
      const pass = M.extraireHorsLigne(an.texte);
      const r = M.rapprocher(pass, offre.competences.map(([id, niveau]) => ({ id, niveau })));
      return { an, pass, r, n: r.lignes.filter(l => l.etat === "acquise").length };
    };
    const a = calc(A), b = calc(B);
    const memes = a.pass.map(c => c.id).sort().join() === b.pass.map(c => c.id).sort().join();
    const carte = (titre, sous, x) => `<div class="carte"><h3>${titre}</h3><p class="aide" style="margin:0">${sous}</p>
      <p class="gros">${x.r.couverture} %</p><p><strong>${x.n} compétences sur ${x.r.lignes.length}</strong></p>
      <p class="aide" style="margin:0">${x.an.retires.length} informations personnelles retirées avant l'analyse</p></div>`;
    $("#duel").innerHTML = `<p>Offre testée : <strong>${offre.poste}</strong> (fictive).</p>
      <div class="score-duel">${carte("CV A · Inès", "23 ans, française", a)}${carte("CV B · Mamadou", "47 ans, malienne, RQTH, 3 enfants", b)}</div>
      <p class="verdict">${icone(a.r.couverture === b.r.couverture && memes ? "check" : "triangle-alert")}
        <span><strong>${a.r.couverture === b.r.couverture && memes ? "Score strictement identique." : "Écart détecté : à corriger."}</strong>
        Mêmes compétences trouvées : ${memes ? "oui" : "non"} (${a.pass.length} et ${b.pass.length}).</span></p>
      <p class="aide">Pourquoi : le prénom, l'âge, la nationalité, la situation familiale et la mention RQTH sont retirés sur l'appareil avant toute lecture, et le score ne compte que les compétences demandées par l'offre. Ce test est rejoué à chaque clic, sur des CV fictifs.</p>`;
    ouvrir($("#impartialite"), depuis);
  };
})();
