/* PASS-IA · espace entreprise : offre décrite par compétences, alertes « exigences qui excluent », profils anonymes. */
(function () {
  const $ = s => document.querySelector(s);
  const M = window.Moteur, parId = M.parId;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const court = id => parId[id].label.replace(/\s*\(.*\)\s*$/, "");
  const base = Object.fromEntries(OFFRES.find(o => o.id === "o2").competences);
  const domaines = [...new Set(REFERENTIEL.map(c => c.domaine))];
  $("#grille-ent").innerHTML = domaines.map(d => `<fieldset class="sans-bord groupe"><legend><h4>${esc(d)}</h4></legend>${
    REFERENTIEL.filter(c => c.domaine === d).map(c => `<div class="ligne-comp"><label for="n-${c.id}">${esc(c.label)}</label>
      <select class="champ petit" id="n-${c.id}" data-id="${c.id}"><option value="">Non demandée</option><option value="requis"${base[c.id] === "requis" ? " selected" : ""}>Requise</option><option value="souhaité"${base[c.id] === "souhaité" ? " selected" : ""}>Souhaitée</option></select></div>`).join("")
  }</fieldset>`).join("");

  function offre() { return [...document.querySelectorAll("#grille-ent select")].filter(s => s.value).map(s => ({ id: s.dataset.id, niveau: s.value })); }
  const crans = lignes => `<span class="bande" aria-hidden="true">${lignes.map(x => `<span class="cran ${x.etat === "acquise" ? "acquise" : x.etat === "proche" ? "declic" : "a-apprendre"}"></span>`).join("")}</span>`;

  function majAlertes() {
    const exp = +$("#exp").value || 0, a = [];
    if (exp >= 2) a.push(`${exp} ans d'expérience demandés pour un poste junior : cette exigence écarte les profils que vous cherchez. Décrivez plutôt le niveau attendu sur chaque compétence.`);
    if ($("#diplome").checked) a.push("Diplôme exigé : il écarte les reconversions, les diplômes étrangers et les certifications. Écrivez « ou expérience équivalente ».");
    $("#alertes-ent").innerHTML = a.map(t => `<p class="alerte-offre">${icone("triangle-alert", 20)}<span>${t}</span></p>`).join("");
  }
  function majProfils() {
    const o = offre();
    if (!o.length) { $("#profils").innerHTML = "<p>Choisissez au moins une compétence.</p>"; return; }
    $("#profils").innerHTML = PROFILS_ANONYMES.map(p => ({ p, r: M.rapprocher(p.competences.map(id => ({ id, preuve: "" })), o) }))
      .sort((a, b) => b.r.couverture - a.r.couverture)
      .map(({ p, r }) => { const n = r.lignes.filter(x => x.etat === "acquise").length;
        return `<div class="metier"><span><strong>${p.code}</strong> : ${n} compétences sur ${r.lignes.length}</span>${crans(r.lignes)}
          <button type="button" class="bouton secondaire" data-contact="${p.code}">${icone("handshake", 22)}Demander une mise en relation</button></div>`; }).join("")
      + `<p class="statut" id="statut-contact" role="status"></p>`;
    const poste = $("#poste").value.trim() || "Votre offre";
    if (recu) afficherRecu(o, poste);
  }
  $("#profils").onclick = e => { const b = e.target.closest("[data-contact]"); if (b) $("#statut-contact").textContent = `Démonstration : demande transmise à un conseiller PASS-IA pour ${b.dataset.contact}. La personne choisit d'accepter ou non.`; };
  document.addEventListener("change", e => { if (e.target.closest("#grille-ent") || e.target.id === "diplome") { majAlertes(); majProfils(); } });
  $("#exp").oninput = majAlertes; $("#poste").oninput = majProfils;

  // Pass reçu par lien (#pass=…) : seulement des compétences et leurs preuves, jamais d'identité.
  let recu = null;
  try { const m = location.hash.match(/pass=([^&]+)/); if (m) recu = M.decoderPass(decodeURIComponent(m[1])).filter(c => parId[c.id]); } catch (e) { recu = null; }
  function afficherRecu(o, poste) {
    const r = M.rapprocher(recu, o), n = r.lignes.filter(x => x.etat === "acquise").length;
    $("#pass-recu").hidden = false;
    $("#pass-recu").innerHTML = `<h2>${icone("link")} Pass reçu par lien</h2>
      <p>Pour « ${esc(poste)} » : <strong>${n} compétences sur ${r.lignes.length}</strong></p>${crans(r.lignes)}
      <ul class="pastilles">${recu.map(c => `<li class="pastille acquise"><span class="p-corps">${icone("check", 20)}${esc(court(c.id))}</span></li>`).join("")}</ul>
      <details class="preuves"><summary>Voir les preuves (${recu.length})</summary><dl>${recu.map(c => `<dt>${esc(parId[c.id].label)}</dt><dd>« ${esc(c.preuve)} »</dd>`).join("")}</dl></details>
      <p class="aide">Ce Pass ne contient ni nom, ni âge, ni photo. Pour rencontrer la personne, répondez-lui par le canal où vous avez reçu le lien.</p>`;
  }
  document.querySelectorAll("[data-impartialite]").forEach(b => b.onclick = () =>
    PassImpartialite({ poste: $("#poste").value.trim() || "Votre offre", competences: offre().map(x => [x.id, x.niveau]) }, b));
  majAlertes(); majProfils();
})();
