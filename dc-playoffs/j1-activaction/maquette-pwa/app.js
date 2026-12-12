if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
const bar = document.getElementById("install"), btn = document.getElementById("install-btn");
let promptEvt;
// Android / Chrome : vrai bouton d'installation
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); promptEvt = e; bar.hidden = false; });
btn.onclick = async () => { if (promptEvt) { promptEvt.prompt(); await promptEvt.userChoice; bar.hidden = true; } };
// iPhone : l'installation se fait à la main, on l'explique
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = window.navigator.standalone;
if (ios && !standalone) { document.getElementById("install-txt").innerHTML = "Pour l'installer : <b>Partager</b>, puis <b>Sur l'écran d'accueil</b>"; btn.hidden = true; bar.hidden = false; }
