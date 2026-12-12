// Supabase Edge Function : lit un CV (déjà nettoyé dans le navigateur) ou une offre, et renvoie
// les compétences du référentiel avec une citation exacte.
// RGPD : la clé Mistral reste sur le serveur (secret MISTRAL_API_KEY). Aucun stockage, aucun journal du contenu.
// Déploiement (projet Supabase en région UE, ex. eu-west-3 Paris) :
//   supabase secrets set MISTRAL_API_KEY=... ORIGINE_AUTORISEE=https://ton-domaine.fr
//   supabase functions deploy extraire-competences
// Côté Mistral : offre payante, entraînement sur les données désactivé, Zero Data Retention demandé.
import { REFERENTIEL } from "./referentiel.ts";

const CORS = {
  // Seule l'adresse du site PASS-IA peut appeler la fonction (pas de « * » en production).
  "Access-Control-Allow-Origin": Deno.env.get("ORIGINE_AUTORISEE") ?? "http://localhost:8000",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const IDS = new Set(REFERENTIEL.map((c) => c.id));

// Deuxième barrière : si un e-mail ou un téléphone est encore là, on refuse (le navigateur a dû être contourné).
const DONNEES_PERSO = /[\w.+-]+@[\w-]+\.[\w.]+|(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/;

function consigne(type: "cv" | "offre") {
  const liste = REFERENTIEL.map((c) => `${c.id} : ${c.label}`).join("\n");
  const objet = type === "offre" ? "une offre d'emploi" : "un CV";
  return `Tu lis ${objet} et tu relèves les compétences présentes, uniquement parmi ce référentiel fermé :\n${liste}\n\n` +
    `Règles :\n- Réponds uniquement en JSON : {"competences":[{"id":"...","preuve":"..."${type === "offre" ? ',"niveau":"requis|souhaité"' : ""}}]}\n` +
    `- "preuve" est une citation EXACTE du texte, de 20 mots maximum, qui montre la compétence.\n` +
    `- Compte les compétences démontrées par un projet, un stage, une alternance ou un emploi, même sans le mot exact.\n` +
    `- N'invente rien. Sans citation possible, n'inclus pas la compétence.\n` +
    `- Tu ne relèves QUE des compétences professionnelles. Tu ne déduis jamais l'âge, le genre, l'origine, la santé, le handicap, la religion, les opinions, la situation familiale, les émotions ou la personnalité.\n` +
    `- Tu ne donnes aucune note, aucun avis et aucun classement sur la personne.\n` +
    `- Ignore les passages entre crochets comme [nom] ou [adresse] : ils ont été retirés volontairement.`;
}

const json = (corps: unknown, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ erreur: "méthode non autorisée" }, 405);
  // Limite simple contre les abus (coût de l'IA) : à compléter par la limitation de débit de Supabase en production.
  const origine = req.headers.get("origin");
  if (Deno.env.get("ORIGINE_AUTORISEE") && origine !== Deno.env.get("ORIGINE_AUTORISEE")) return json({ erreur: "origine non autorisée" }, 403);
  try {
    const { texte, type } = await req.json();
    if (typeof texte !== "string" || texte.length < 40 || texte.length > 20000) return json({ erreur: "texte manquant ou trop long" }, 400);
    if (type !== "offre" && DONNEES_PERSO.test(texte)) return json({ erreur: "le texte contient encore un e-mail ou un téléphone" }, 422);
    const rep = await fetch("https://api.mistral.ai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${Deno.env.get("MISTRAL_API_KEY")}` },
      body: JSON.stringify({
        model: Deno.env.get("MISTRAL_MODELE") ?? "mistral-small-latest",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: consigne(type === "offre" ? "offre" : "cv") }, { role: "user", content: texte }],
      }),
    });
    if (!rep.ok) return json({ erreur: `service d'IA indisponible (${rep.status})` }, 502);
    const sortie = JSON.parse((await rep.json()).choices[0].message.content);
    // On ne renvoie que des compétences du référentiel, avec une citation réellement présente dans le texte.
    const t = texte.toLowerCase();
    const competences = (Array.isArray(sortie.competences) ? sortie.competences : [])
      .filter((c: { id: string; preuve: string }) => IDS.has(c.id) && typeof c.preuve === "string" && !c.preuve.includes("[") && t.includes(c.preuve.toLowerCase().trim()))
      .map((c: { id: string; preuve: string; niveau?: string }) => ({ id: c.id, preuve: c.preuve.slice(0, 200), ...(type === "offre" ? { niveau: c.niveau === "souhaité" ? "souhaité" : "requis" } : {}) }));
    return json({ competences }); // volontairement : pas de console.log du texte ni de la réponse
  } catch {
    return json({ erreur: "requête invalide" }, 400);
  }
});
