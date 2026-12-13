/* =========================================
   1. DONNÉES ET OUTILS
========================================= */

// Les cinq cartes, dans l'ordre obligatoire (gauche → droite).
// id      = identifiant de la section (id HTML)
// image   = fichier du recto
// numero  = nombre romain (cadre du haut)
// section = nom de la section (cadre du haut)
// nom     = nom de l'arcane (cadre du bas)
const CARTES = [
    { id: "apropos",   cle: "ermite",   numero: "IX",  section: "À propos de moi",     nom: "Ermite" },
    { id: "formation", cle: "pape",     numero: "V",   section: "Ma formation",        nom: "Pape" },
    { id: "projets",   cle: "bateleur", numero: "I",   section: "Mes projets",         nom: "Bateleur" },
    { id: "veille",    cle: "papesse",  numero: "II",  section: "Veille informatique", nom: "Papesse" },
    { id: "contact",   cle: "soleil",   numero: "XIX", section: "Contact",             nom: "Soleil" }
];

const reduireMouvement = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Petite pause utilisable avec "await"
const attendre = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Construit une carte 3D (verso + recto avec ses inscriptions)
function creerTarot(carte, retournee) {
    const tarot = document.createElement("div");
    tarot.className = "tarot" + (retournee ? " retournee" : "");

    tarot.innerHTML = `
        <div class="tarot-inner">
            <div class="tarot-face tarot-verso">
                <img src="./assets/tarot-dos.jpg" alt="">
            </div>
            <div class="tarot-face tarot-recto">
                <img src="./assets/tarot-${carte.cle}.jpg" alt="">
                <div class="tarot-haut">
                    <span class="tarot-num">${carte.numero}</span>
                    <span class="tarot-section">${carte.section}</span>
                </div>
                <div class="tarot-bas">${carte.nom}</div>
            </div>
        </div>`;
    return tarot;
}

function placer(element, boite) {
    element.style.left = boite.left + "px";
    element.style.top = boite.top + "px";
    element.style.width = boite.width + "px";
    element.style.height = boite.height + "px";
}


/* =========================================
   2. ÉCRAN DE CHARGEMENT (≈ 7 secondes)
========================================= */

const intro = document.getElementById("intro");
const DUREE_INTRO = reduireMouvement ? 1800 : 7000;
let introTerminee = false;

function terminerIntro() {
    if (introTerminee) return;
    introTerminee = true;
    intro.classList.add("fini");
    document.body.classList.remove("chargement");
    setTimeout(() => intro.remove(), 1000);
    ouvrirDepuisAdresse();
}

function lancerIntro() {
    document.body.classList.add("chargement");

    // 1) Le texte est découpé en mots, révélés les uns après les autres
    const texte = document.getElementById("intro-text");
    const mots = texte.textContent.trim().split(" ");
    texte.textContent = "";
    texte.setAttribute("aria-label", mots.join(" "));

    const spans = mots.map((mot) => {
        const span = document.createElement("span");
        span.className = "mot";
        span.setAttribute("aria-hidden", "true");
        span.textContent = mot;
        texte.appendChild(span);
        return span;
    });

    const debut = reduireMouvement ? 0 : 1000;
    const pas = reduireMouvement ? 0 : 650;
    spans.forEach((span, i) => setTimeout(() => span.classList.add("visible"), debut + i * pas));

    // 2) Les lucioles (canvas)
    if (!reduireMouvement) animerLucioles();

    // 3) Fin de l'animation
    document.getElementById("intro-skip").addEventListener("click", terminerIntro);
    setTimeout(terminerIntro, DUREE_INTRO);
}

function animerLucioles() {
    const canvas = document.getElementById("lucioles");
    const ctx = canvas.getContext("2d");
    const couleurs = ["240,173,120", "240,173,120", "255,224,150", "185,154,245", "145,201,229"];
    let largeur, hauteur;

    function adapter() {
        const ratio = window.devicePixelRatio || 1;
        largeur = canvas.clientWidth;
        hauteur = canvas.clientHeight;
        canvas.width = largeur * ratio;
        canvas.height = hauteur * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    adapter();
    window.addEventListener("resize", adapter);

    const nombre = largeur < 600 ? 28 : 55;
    const lucioles = Array.from({ length: nombre }, () => ({
        x: Math.random() * largeur,
        y: Math.random() * hauteur,
        rayon: 2 + Math.random() * 3,
        vitesse: 0.15 + Math.random() * 0.45,
        angle: Math.random() * Math.PI * 2,
        phase: Math.random() * Math.PI * 2,
        rythme: 0.8 + Math.random() * 1.6,
        couleur: couleurs[Math.floor(Math.random() * couleurs.length)]
    }));

    function dessiner(temps) {
        if (introTerminee) return;
        ctx.clearRect(0, 0, largeur, hauteur);

        lucioles.forEach((l) => {
            // Déplacement : trajectoire qui ondule doucement
            l.angle += (Math.random() - 0.5) * 0.12;
            l.x += Math.cos(l.angle) * l.vitesse;
            l.y += Math.sin(l.angle) * l.vitesse - 0.05;

            // Si elle sort de l'écran, elle revient de l'autre côté
            if (l.x < -20) l.x = largeur + 20;
            if (l.x > largeur + 20) l.x = -20;
            if (l.y < -20) l.y = hauteur + 20;
            if (l.y > hauteur + 20) l.y = -20;

            // Scintillement
            const lueur = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(temps / 1000 * l.rythme + l.phase));
            const halo = l.rayon * 7;
            const degrade = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, halo);
            degrade.addColorStop(0, `rgba(${l.couleur},${lueur})`);
            degrade.addColorStop(0.25, `rgba(${l.couleur},${lueur * 0.35})`);
            degrade.addColorStop(1, `rgba(${l.couleur},0)`);
            ctx.fillStyle = degrade;
            ctx.beginPath();
            ctx.arc(l.x, l.y, halo, 0, Math.PI * 2);
            ctx.fill();
        });
        requestAnimationFrame(dessiner);
    }
    requestAnimationFrame(dessiner);
}


/* =========================================
   3. CARTES D'ACCUEIL ET COUVERTURES DE CHAPITRE
========================================= */

const listeArcanes = document.getElementById("arcanes-liste");
const voile = document.getElementById("voile");
let animationEnCours = false;

// Les 5 cartes, verso visible
CARTES.forEach((carte) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "carte-btn";
    bouton.dataset.id = carte.id;
    bouton.setAttribute("aria-label", `Ouvrir « ${carte.section} » (${carte.nom}, arcane ${carte.numero})`);
    bouton.appendChild(creerTarot(carte, false));
    bouton.addEventListener("click", () => selectionner(bouton, carte));
    listeArcanes.appendChild(bouton);
});

// Couverture de chaque chapitre : la carte, déjà retournée
document.querySelectorAll(".chapitre-carte").forEach((zone) => {
    const carte = CARTES.find((c) => c.cle === zone.dataset.carte);
    zone.appendChild(creerTarot(carte, true));
    zone.setAttribute("role", "img");
    zone.setAttribute("aria-label", `Carte ${carte.nom}, arcane ${carte.numero}`);
});


/* =========================================
   4. OUVERTURE D'UN CHAPITRE
========================================= */

const chapitres = document.querySelectorAll(".chapitre");
const liensNav = document.querySelectorAll("nav a");
let chapitreOuvert = null;

function marquerNav(id) {
    liensNav.forEach((lien) => lien.classList.toggle("active", lien.getAttribute("href") === "#" + id));
}

// Affiche un seul chapitre à la fois et place la page dessus
function afficherChapitre(id, avecAttente) {
    chapitres.forEach((section) => { section.hidden = section.id !== id; });
    const section = document.getElementById(id);
    const zoneCarte = section.querySelector(".chapitre-carte");

    section.classList.toggle("sans-delai", !avecAttente);
    zoneCarte.classList.toggle("attente", avecAttente);   // carte invisible tant que la carte volante n'est pas arrivée

    // Placement instantané (le défilement doux serait trop lent ici)
    window.scrollTo({ top: section.offsetTop, behavior: "instant" });

    chapitreOuvert = id;
    marquerNav(id);

    if (id === "veille") chargerFlux();
    return zoneCarte;
}

function fermerChapitre() {
    chapitres.forEach((section) => { section.hidden = true; });
    chapitreOuvert = null;
    marquerNav("accueil");
}

// Navigation (navbar) : accès direct, sans animation de carte
function allerA(id) {
    if (id === "accueil") {
        fermerChapitre();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
    }
    afficherChapitre(id, false);
}

liensNav.forEach((lien) => {
    lien.addEventListener("click", (e) => {
        e.preventDefault();
        const id = lien.getAttribute("href").slice(1);
        history.replaceState(null, "", "#" + id);
        allerA(id);
    });
});

document.querySelectorAll("[data-retour]").forEach((lien) => {
    lien.addEventListener("click", (e) => {
        e.preventDefault();
        fermerChapitre();
        history.replaceState(null, "", "#arcanes");
        document.getElementById("arcanes").scrollIntoView({ behavior: "smooth", block: "center" });
    });
});

// Lien direct (ex. portfolio/#projets) : ouvre le chapitre après l'intro
function ouvrirDepuisAdresse() {
    const id = location.hash.slice(1);
    if (CARTES.some((c) => c.id === id)) allerA(id);
}

// Surligne « Accueil » quand on remonte au-dessus du chapitre ouvert
window.addEventListener("scroll", () => {
    if (!chapitreOuvert) { marquerNav("accueil"); return; }
    const section = document.getElementById(chapitreOuvert);
    marquerNav(window.scrollY < section.offsetTop - 200 ? "accueil" : chapitreOuvert);
}, { passive: true });


/* =========================================
   5. SÉLECTION D'UNE CARTE (clic / toucher)
   1) la carte se détache et grandit au centre
   2) rotation 3D de 180° → le recto apparaît
   3) la carte rétrécit jusqu'à sa place dans le chapitre
========================================= */

async function selectionner(bouton, carte) {
    if (animationEnCours) return;
    animationEnCours = true;
    history.replaceState(null, "", "#" + carte.id);

    // Mouvement réduit : pas d'animation, on ouvre directement
    if (reduireMouvement) {
        afficherChapitre(carte.id, false);
        animationEnCours = false;
        return;
    }

    // Carte volante : même apparence, mais positionnée en "fixed" au-dessus de la page
    const depart = bouton.getBoundingClientRect();
    const volante = document.createElement("div");
    volante.className = "carte-volante";
    placer(volante, depart);
    const tarot = creerTarot(carte, false);
    volante.appendChild(tarot);
    document.body.appendChild(volante);
    bouton.classList.add("choisie");
    voile.classList.add("actif");
    volante.getBoundingClientRect();   // force le navigateur à enregistrer le point de départ

    // 1) Détachement + agrandissement, au centre de l'écran
    let hauteur = Math.min(window.innerHeight * 0.78, 640);
    let largeur = hauteur / 2;
    if (largeur > window.innerWidth * 0.8) {
        largeur = window.innerWidth * 0.8;
        hauteur = largeur * 2;
    }
    placer(volante, {
        left: (window.innerWidth - largeur) / 2,
        top: (window.innerHeight - hauteur) / 2,
        width: largeur,
        height: hauteur
    });
    await attendre(700);

    // 2) Rotation 3D de 180° autour de l'axe vertical (rotateY(180deg) dans le CSS)
    tarot.classList.add("retournee");
    await attendre(1900);   // 1,1 s de rotation + temps de lecture

    // 3) Le chapitre apparaît ; la carte rétrécit vers sa place à côté du résumé
    const zoneCarte = afficherChapitre(carte.id, true);
    const cible = zoneCarte.getBoundingClientRect();
    voile.classList.remove("actif");
    placer(volante, cible);
    await attendre(750);

    zoneCarte.classList.remove("attente");
    volante.remove();
    bouton.classList.remove("choisie");
    animationEnCours = false;
}


/* =========================================
   6. VEILLE : FLUX RSS
   Les flux sont lus via le service rss2json (les navigateurs interdisent
   de lire directement un flux d'un autre site : règle CORS).
   Si la lecture échoue, le texte par défaut reste affiché.
========================================= */

let fluxCharges = false;

async function chargerFlux() {
    if (fluxCharges) return;
    fluxCharges = true;

    document.querySelectorAll(".flux-bloc[data-feed]").forEach(async (bloc) => {
        try {
            const controle = new AbortController();
            const minuteur = setTimeout(() => controle.abort(), 7000);
            const url = "https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(bloc.dataset.feed);
            const reponse = await fetch(url, { signal: controle.signal });
            clearTimeout(minuteur);

            const donnees = await reponse.json();
            if (donnees.status !== "ok" || !donnees.items.length) return;

            const liste = bloc.querySelector(".flux-liste");
            liste.textContent = "";
            donnees.items.slice(0, 3).forEach((article) => {
                const li = document.createElement("li");
                li.textContent = article.title;     // textContent : pas d'injection de HTML
                liste.appendChild(li);
            });
        } catch (erreur) {
            /* Échec silencieux : le texte par défaut reste affiché */
        }
    });
}


/* =========================================
   7. DÉMARRAGE
========================================= */

lancerIntro();
