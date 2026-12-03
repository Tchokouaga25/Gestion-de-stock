// Menu mobile : ouverture, fermeture au clic sur un lien et avec la touche Échap
const button = document.querySelector('.menu-btn');
const menu = document.getElementById('menu');

const setOpen = (open) => {
    button.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('open', open);
};

button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
});
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.classList.contains('open')) {
        setOpen(false);
        button.focus();
    }
});

// Barre de lecture pour les navigateurs sans animation-timeline
if (!CSS.supports('animation-timeline: scroll()')) {
    const nav = document.querySelector('.nav');
    const update = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        nav.style.setProperty('--read', max > 0 ? window.scrollY / max : 0);
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
}

// Apparition douce des sections au défilement, jouée une seule fois.
// Sans JavaScript, rien n'est masqué.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const targets = document.querySelectorAll(
    '.two > div, .section-head, .cards li, .benefits li, .plan, #faq details, .final .wrap, .footer-grid');

if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
        // Les éléments qui entrent ensemble se suivent de près (délai plafonné)
        entries.filter((entry) => entry.isIntersecting).forEach(({ target }, i) => {
            observer.unobserve(target);
            target.classList.remove('to-reveal');
            target.animate(
                [{ opacity: 0, transform: reduceMotion ? 'none' : 'translateY(40px)' }, { opacity: 1, transform: 'none' }],
                { duration: 600, delay: Math.min(i * 80, 400), easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards' });
        });
    }, { rootMargin: '0px 0px -10% 0px' });

    // Ce qui est déjà à l'écran (ou au-dessus) reste en place
    targets.forEach((target) => {
        if (target.getBoundingClientRect().top < window.innerHeight) return;
        target.classList.add('to-reveal');
        observer.observe(target);
    });

    // Accroche : les mouvements continus s'arrêtent quand elle sort de l'écran
    const hero = document.querySelector('.hero');
    new IntersectionObserver(([entry]) => hero.classList.toggle('offscreen', !entry.isIntersecting))
        .observe(hero);

    // Chiffres d'exemple : comptage unique quand ils deviennent visibles.
    // Les prix ne sont pas animés : ils doivent se lire immédiatement.
    if (!reduceMotion) {
        const count = (element) => {
            const text = element.textContent; // valeur d'origine, restituée à la fin
            const separator = text.match(/\D/)?.[0] ?? '';
            const total = Number(text.replace(/\D/g, ''));
            let start;
            const frame = (now) => {
                start ??= now;
                const progress = Math.min((now - start) / 900, 1);
                const value = Math.round(total * (1 - (1 - progress) ** 3));
                element.textContent = progress < 1
                    ? String(value).replace(/\B(?=(\d{3})+$)/g, separator)
                    : text;
                if (progress < 1) requestAnimationFrame(frame);
            };
            requestAnimationFrame(frame);
        };
        const counter = new IntersectionObserver((entries) => {
            entries.filter((entry) => entry.isIntersecting).forEach(({ target }) => {
                counter.unobserve(target);
                count(target);
            });
        }, { threshold: 1 });
        document.querySelectorAll('.kpis dd').forEach((element) => counter.observe(element));

        // Les barres de mouvements poussent depuis leur base quand le graphique est visible
        const chart = document.querySelector('.bars');
        const bars = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            bars.disconnect();
            chart.querySelectorAll('i').forEach((bar, i) => bar.animate(
                [{ transform: 'scaleY(0)', transformOrigin: 'bottom' }, { transform: 'none', transformOrigin: 'bottom' }],
                { duration: 600, delay: 400 + i * 50, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards' }));
        }, { threshold: 0.6 });
        bars.observe(chart);
    }

    // Menu : indique la section en cours de lecture (bande fine au milieu de l'écran)
    const links = new Map([...menu.querySelectorAll('a[href^="#"]')]
        .map((link) => [document.querySelector(link.hash), link]));
    const spy = new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting }) => {
            if (isIntersecting) links.get(target).setAttribute('aria-current', 'location');
            else links.get(target).removeAttribute('aria-current');
        });
    }, { rootMargin: '-40% 0px -59% 0px' });
    links.forEach((link, section) => spy.observe(section));
}
