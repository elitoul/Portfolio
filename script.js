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

// Mode « statique » : pas d'animation de cartes (le CSS adapte la mise en page)
if (reduireMouvement) document.documentElement.classList.add("statique");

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
   3. LES CINQ CARTES : COUCHE FIXE
   Les cartes vivent dans une couche « position: fixed » au-dessus de la page.
   Leur position, leur taille et leur angle sont recalculés à chaque défilement.
========================================= */

const zoneArcanes = document.querySelector(".arcanes-zone");
const emplacement = document.getElementById("arcanes-liste");   // espace réservé à la rangée
const chapitres = Array.from(document.querySelectorAll(".chapitre"));
const entete = document.querySelector("body > header");
const liensNav = document.querySelectorAll("nav a");

// Ces deux constantes doivent rester identiques au CSS (.chapitre : 100vh et 70vh)
const PISTE = 1.0;        // espace vide avant le texte, en hauteurs d'écran
const MARGE_BAS = 0.7;    // espace après le texte, en hauteurs d'écran

let cartes = [];

if (reduireMouvement) {
    // --- Mode statique : rangée ordinaire + une carte collée dans chaque chapitre ---
    CARTES.forEach((carte) => {
        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.className = "carte-btn";
        bouton.setAttribute("aria-label", `Aller à « ${carte.section} »`);
        bouton.appendChild(creerTarot(carte, true));
        bouton.addEventListener("click", () => allerA(carte.id));
        emplacement.appendChild(bouton);
    });
    chapitres.forEach((section) => {
        const zone = section.querySelector(".chapitre-carte");
        const carte = CARTES.find((c) => c.cle === zone.dataset.carte);
        zone.appendChild(creerTarot(carte, true));
    });
} else {
    // --- Mode animé : couche fixe (voile, bandeau du dock, cartes, emplacements fantômes) ---
    const voile = Object.assign(document.createElement("div"), { id: "voile" });
    const dockbar = Object.assign(document.createElement("div"), { id: "dockbar" });
    voile.setAttribute("aria-hidden", "true");
    dockbar.setAttribute("aria-hidden", "true");
    document.body.append(voile, dockbar);

    cartes = CARTES.map((carte) => {
        const element = document.createElement("div");
        element.className = "carte-fixe";
        element.tabIndex = 0;
        element.setAttribute("role", "link");
        element.setAttribute("aria-label", `Aller à « ${carte.section} » (${carte.nom}, arcane ${carte.numero})`);

        const tarot = creerTarot(carte, false);
        element.appendChild(tarot);

        const fantome = document.createElement("div");
        fantome.className = "fantome";
        fantome.setAttribute("aria-hidden", "true");
        document.body.append(fantome, element);

        // Un clic (ou Entrée) est un raccourci vers le chapitre
        element.addEventListener("click", () => allerA(carte.id));
        element.addEventListener("keydown", (e) => { if (e.key === "Enter") allerA(carte.id); });

        return { carte, element, fantome, inner: tarot.querySelector(".tarot-inner") };
    });
    cartes.voile = voile;
    cartes.dockbar = dockbar;
}


/* =========================================
   4. CALCUL DES POSITIONS
========================================= */

const borner = (x) => Math.max(0, Math.min(1, x));
const adoucir = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);   // easing cubique
const entre = (a, b, t) => a + (b - a) * t;
const melanger = (A, B, t) => ({ x: entre(A.x, B.x, t), y: entre(A.y, B.y, t), w: entre(A.w, B.w, t), h: entre(A.h, B.h, t) });

let M = {};   // mesures de la fenêtre, recalculées au redimensionnement

function mesurer() {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const mobile = vw <= 768;

    const Wd = mobile ? 40 : Math.min(58, vw * 0.045);                    // largeur d'une carte dans le dock
    const gd = mobile ? 8 : 14;
    const hautDock = 2 * Wd + 26;
    const Wb = mobile ? Math.floor((vw - 32 - 24) / 5) : Math.min(180, vw * 0.13, vh * 0.25);   // rangée d'accueil
    const gb = mobile ? 6 : Math.min(28, vw * 0.02);
    const hautCarte = entete.offsetHeight + 20;                           // la carte rangée se place sous la navbar
    const Wl = mobile ? 58 : Math.min(220, (vh - hautCarte - hautDock - 24) / 2, vw * 0.2);   // carte rangée à gauche
    const gauche = chapitres[0].querySelector(".chapitre-corps").getBoundingClientRect().left;
    const Wc = Math.min(Math.min(vh * 0.72, 580) / 2, vw * 0.8);          // carte au centre

    M = { vw, vh, mobile, Wd, gd, hautDock, Wb, gb, hautCarte, Wl, gauche, Wc };

    document.documentElement.style.setProperty("--col", Wl + "px");
    emplacement.style.height = 2 * Wb + "px";
    emplacement.style.width = 5 * Wb + 4 * gb + "px";
    if (cartes.dockbar) cartes.dockbar.style.height = M.hautDock + "px";
}

// Trois « lieux » pour une carte :
function rangee(i) {   // 1) sa place dans la rangée d'accueil (suit la page)
    const r = emplacement.getBoundingClientRect();
    return { x: r.left + i * (M.Wb + M.gb), y: r.top, w: M.Wb, h: 2 * M.Wb };
}
function dock(i) {     // 2) sa place dans le dock fixe, en bas de l'écran
    const total = 5 * M.Wd + 4 * M.gd;
    return { x: (M.vw - total) / 2 + i * (M.Wd + M.gd), y: M.vh - 14 - 2 * M.Wd, w: M.Wd, h: 2 * M.Wd };
}
function centre() {    // 3) le centre de l'écran, en grand
    return { x: (M.vw - M.Wc) / 2, y: (M.vh - 2 * M.Wc) / 2 + 16, w: M.Wc, h: 2 * M.Wc };
}
function aGauche() {   // 4) à gauche du texte pendant la lecture
    return { x: M.gauche, y: M.hautCarte, w: M.Wl, h: 2 * M.Wl };
}
function poser(element, r) {
    element.style.left = r.x + "px";
    element.style.top = r.y + "px";
    element.style.width = r.w + "px";
    element.style.height = r.h + "px";
}


/* =========================================
   5. ANIMATION PILOTÉE PAR LE SCROLL
   Pour chaque carte, on mesure l'avancement s de son chapitre
   (en hauteurs d'écran, 0 = le chapitre entre par le bas) puis :
     s 0 → 0,4      grossit : du dock jusqu'au centre
     s 0,4 → 0,8    se retourne (verso → recto)
     s 0,8 → 1,2    rétrécit et se range à gauche, le texte arrive à droite
     lecture        reste à gauche
     fin du texte   retourne dans le dock, face recto
========================================= */

function mettreAJour() {
    const { vh } = M;

    if (cartes.length) {
        // d : la rangée d'accueil rétrécit vers le dock pendant qu'on quitte l'accueil
        const zone = zoneArcanes.getBoundingClientRect();
        const finDock = vh - zone.height;   // quand la zone monte jusque-là, le premier chapitre entre
        const d = adoucir(borner((0.4 * vh - zone.top) / (0.4 * vh - finDock)));
        cartes.dockbar.style.opacity = d;
        let voile = 0;

        cartes.forEach((c, i) => {
            const r = chapitres[i].getBoundingClientRect();
            const s = (vh - r.top) / vh;                               // avancement d'entrée
            const finTexte = r.bottom - MARGE_BAS * vh;                // position du bas du texte
            const retour = borner((0.6 * vh - finTexte) / (0.3 * vh)); // 0 → 1 : retour vers le dock

            const A = melanger(rangee(i), dock(i), d);                 // sa place « au repos »
            const B = centre();
            const C = aGauche();
            let rect = A, angle = 0, grand = 0, enVoyage = false;

            if (retour >= 1)  { rect = A; angle = 180; }
            else if (retour > 0) { rect = melanger(C, A, adoucir(retour)); angle = 180; enVoyage = true; }
            else if (s <= 0)  { rect = A; angle = 0; }
            else if (s < 0.4) { const t = adoucir(s / 0.4); rect = melanger(A, B, t); grand = t; enVoyage = true; }
            else if (s < 0.8) { rect = B; angle = 180 * adoucir((s - 0.4) / 0.4); grand = 1; enVoyage = true; }
            else if (s < 1.2) { const t = adoucir((s - 0.8) / 0.4); rect = melanger(B, C, t); angle = 180; grand = 1 - t; enVoyage = true; }
            else              { rect = C; angle = 180; enVoyage = true; }

            poser(c.element, rect);
            c.inner.style.transform = `rotateY(${angle}deg)`;
            c.element.style.zIndex = enVoyage ? 320 : 300;
            c.element.style.pointerEvents = enVoyage ? "none" : "auto";
            c.element.style.filter = `drop-shadow(0 ${6 + 26 * grand}px ${14 + 26 * grand}px rgba(0,0,0,${0.45 + 0.25 * grand}))`;

            // Emplacement vide en pointillés quand la carte est partie
            poser(c.fantome, melanger(rangee(i), dock(i), d));
            c.fantome.style.opacity = enVoyage && d > 0.95 ? 1 : 0;

            voile = Math.max(voile, grand);
        });
        cartes.voile.style.opacity = voile;
    }

    marquerNavigation();
}

// Lien actif dans la navbar : le dernier chapitre dont la carte est rangée à gauche
function marquerNavigation() {
    const { vh } = M;
    let actif = "accueil";
    chapitres.forEach((section) => {
        const r = section.getBoundingClientRect();
        const s = (vh - r.top) / vh;
        const finTexte = r.bottom - MARGE_BAS * vh;
        const aLaFin = reduireMouvement ? r.bottom > vh * 0.4 : finTexte > 0.3 * vh;
        if ((reduireMouvement ? r.top <= vh * 0.4 : s > 0.9) && aLaFin) actif = section.id;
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
window.addEventListener("resize", () => { mesurer(); surDefilement(); });


/* =========================================
   6. NAVIGATION : RACCOURCIS
   La lecture se fait uniquement au scroll ; la navbar et les cartes
   rangées servent de raccourcis vers un chapitre précis.
========================================= */

function allerA(id, doux = true) {
    let haut = 0;
    if (id !== "accueil") {
        // on se place là où la carte est déjà rangée à gauche et où le texte commence
        const r = document.getElementById(id).getBoundingClientRect();
        haut = window.scrollY + r.top + (reduireMouvement ? 0 : 0.6 * M.vh);
    }
    window.scrollTo({ top: haut, behavior: doux && !reduireMouvement ? "smooth" : "auto" });
}

liensNav.forEach((lien) => {
    lien.addEventListener("click", (e) => {
        e.preventDefault();
        const id = lien.getAttribute("href").slice(1);
        history.replaceState(null, "", "#" + id);
        allerA(id);
    });
});

// Lien direct (ex. portfolio/#projets) : on se place sur le chapitre après l'intro
function ouvrirDepuisAdresse() {
    const id = location.hash.slice(1);
    if (id && document.getElementById(id) && id !== "accueil") allerA(id, false);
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

mesurer();
mettreAJour();
lancerIntro();
