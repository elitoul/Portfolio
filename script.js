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
   3. CARTES : CONSTRUCTION
========================================= */

const listeArcanes = document.getElementById("arcanes-liste");
const liensNav = document.querySelectorAll("nav a");

// Les 5 cartes d'accueil, verso visible. Un clic fait défiler jusqu'au chapitre.
const cartesAccueil = CARTES.map((carte) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "carte-btn";
    bouton.setAttribute("aria-label", `Aller à « ${carte.section} » (${carte.nom}, arcane ${carte.numero})`);

    const tarot = creerTarot(carte, false);
    bouton.appendChild(tarot);
    bouton.addEventListener("click", () => allerA(carte.id));
    listeArcanes.appendChild(bouton);

    return { tarot, inner: tarot.querySelector(".tarot-inner") };
});

// Une carte par chapitre (collée à gauche pendant la lecture)
const cartesChapitres = Array.from(document.querySelectorAll(".chapitre")).map((section) => {
    const zone = section.querySelector(".chapitre-carte");
    const carte = CARTES.find((c) => c.cle === zone.dataset.carte);
    const tarot = creerTarot(carte, false);
    zone.appendChild(tarot);
    zone.setAttribute("role", "img");
    zone.setAttribute("aria-label", `Carte ${carte.nom}, arcane ${carte.numero}`);

    return { section, zone, tarot, inner: tarot.querySelector(".tarot-inner") };
});


/* =========================================
   4. ANIMATION DES CARTES PILOTÉE PAR LE SCROLL
   À chaque défilement, on calcule l'avancement (0 → 1) de chaque carte
   à partir de la position de sa section dans la fenêtre, puis on en
   déduit son angle, sa taille et son inclinaison.

   Carte d'accueil : se retourne (verso → recto), les unes après les autres.
   Carte de chapitre :
     - à l'arrivée du chapitre : se retourne (verso → recto) et se « détache » (un peu plus grande, légèrement inclinée) ;
     - pendant la lecture : reste collée à gauche, illustration visible ;
     - en bas du texte : retrouve sa position initiale (taille normale, droite), face recto.
========================================= */

const borner = (x) => Math.max(0, Math.min(1, x));
const adoucir = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const grandEcran = window.matchMedia("(min-width: 769px)");

function mettreAJour() {
    const vh = window.innerHeight;

    // --- Cartes d'accueil ---
    const haut = listeArcanes.getBoundingClientRect().top;
    const base = borner((vh * 0.92 - haut) / (vh * 0.45));
    cartesAccueil.forEach((c, i) => {
        const a = reduireMouvement ? 1 : borner(base * 1.5 - i * 0.12);
        c.inner.style.transform = `rotateY(${180 * adoucir(a)}deg)`;
    });

    // --- Cartes de chapitre ---
    cartesChapitres.forEach((c) => {
        const r = c.section.getBoundingClientRect();

        // a : retournement, dans les premiers 55 % de hauteur d'écran défilés
        const a = reduireMouvement ? 1 : borner((vh * 0.8 - r.top) / (vh * 0.55));
        // b : retour à la position initiale, sur les derniers 70 % d'écran du chapitre
        const b = reduireMouvement || !grandEcran.matches ? 1 : borner((vh * 1.7 - r.bottom) / (vh * 0.7));

        const detachee = adoucir(a) * (1 - b);
        const echelle = grandEcran.matches ? 1 + 0.12 * detachee : 1;
        const inclinaison = grandEcran.matches ? -3 * detachee : 0;

        c.inner.style.transform = `rotateY(${180 * adoucir(a)}deg)`;
        c.tarot.style.transform = `rotate(${inclinaison}deg) scale(${echelle})`;
    });

    marquerNavigation(vh);
}

// Lien actif dans la navbar : le chapitre qui occupe le milieu de l'écran
function marquerNavigation(vh) {
    let actif = "accueil";
    cartesChapitres.forEach((c) => {
        const r = c.section.getBoundingClientRect();
        if (r.top <= vh * 0.4 && r.bottom > vh * 0.4) actif = c.section.id;
    });
    liensNav.forEach((lien) => lien.classList.toggle("active", lien.getAttribute("href") === "#" + actif));
}

// requestAnimationFrame : au maximum un calcul par image affichée (fluide)
let enAttente = false;
function surDefilement() {
    if (enAttente) return;
    enAttente = true;
    requestAnimationFrame(() => {
        mettreAJour();
        enAttente = false;
    });
}
window.addEventListener("scroll", surDefilement, { passive: true });
window.addEventListener("resize", surDefilement);


/* =========================================
   5. NAVIGATION : DÉFILEMENT DOUX VERS UNE SECTION
   (la navbar et les cartes d'accueil sont de simples raccourcis :
   la lecture normale se fait uniquement au scroll)
========================================= */

function allerA(id) {
    const cible = document.getElementById(id);
    cible.scrollIntoView({ behavior: reduireMouvement ? "auto" : "smooth", block: "start" });
}

liensNav.forEach((lien) => {
    lien.addEventListener("click", (e) => {
        e.preventDefault();
        const id = lien.getAttribute("href").slice(1);
        history.replaceState(null, "", "#" + id);
        allerA(id);
    });
});

// Lien direct (ex. portfolio/#projets) : on se place sur la section après l'intro
function ouvrirDepuisAdresse() {
    const id = location.hash.slice(1);
    const cible = id && document.getElementById(id);
    if (cible) cible.scrollIntoView({ behavior: "auto", block: "start" });
    mettreAJour();
}

// Le flux RSS de la veille se charge dès que la section approche de l'écran
new IntersectionObserver((entrees, observateur) => {
    if (entrees.some((e) => e.isIntersecting)) {
        chargerFlux();
        observateur.disconnect();
    }
}, { rootMargin: "400px" }).observe(document.getElementById("veille"));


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

mettreAJour();
lancerIntro();
