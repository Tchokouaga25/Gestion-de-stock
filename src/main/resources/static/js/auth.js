// Afficher / masquer un mot de passe
document.querySelectorAll('[data-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
        const input = document.getElementById(button.dataset.toggle);
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        button.setAttribute('aria-pressed', String(show));
    });
});

// Indicateur de robustesse (page d'inscription)
const meter = document.querySelector('.meter');
if (meter) {
    const input = document.getElementById('password');
    const label = document.getElementById('strengthLabel');
    const labels = ['Faible', 'Moyen', 'Bon', 'Excellent'];

    input.addEventListener('input', () => {
        const value = input.value;
        const score = [value.length >= 8, /[A-Z]/.test(value), /[0-9]/.test(value), /[^A-Za-z0-9]/.test(value)]
            .filter(Boolean).length;
        meter.dataset.score = score;
        label.textContent = value ? labels[score - 1] || labels[0] : '';
    });
}

// Inscription en plusieurs étapes. Un seul formulaire : l'envoi au serveur est inchangé.
// Ce bloc doit rester avant la gestion de l'envoi, pour pouvoir l'intercepter.
const wizard = document.querySelector('[data-wizard]');
if (wizard) {
    const steps = [...wizard.querySelectorAll('[data-step]')];
    const progress = wizard.querySelector('.progress');
    const last = steps.length - 1;
    let current = 0;

    const show = (index, focus = true) => {
        // Sens de l'animation ; aucune au premier affichage (la carte entre déjà)
        if (focus) steps[index].dataset.enter = index < current ? 'back' : 'next';
        current = index;
        steps.forEach((step, i) => { step.hidden = i !== index; });
        const title = steps[index].querySelector('legend');
        progress.querySelector('p').textContent = `Étape ${index + 1} sur ${steps.length} · ${title.textContent}`;
        progress.querySelectorAll('.strength span').forEach((bar, i) => bar.classList.toggle('done', i <= index));
        if (focus) {
            title.focus({ preventScroll: true });
            progress.scrollIntoView({ block: 'nearest' });
        }
    };

    // Affiche ou retire l'erreur d'un champ, avec le même style que les erreurs du serveur
    const setError = (input, message) => {
        const field = input.closest('.field');
        let error = field.querySelector('.field-error');
        if (!message) {
            error?.remove();
            input.removeAttribute('aria-invalid');
            input.removeAttribute('aria-describedby');
            return;
        }
        if (!error) {
            error = document.createElement('span');
            error.className = 'field-error';
            field.append(error);
        }
        error.id = `${input.id}-error`;
        error.textContent = message;
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', error.id);
    };

    // Mêmes règles que RegisterRequest ; le serveur revalide tout à l'envoi
    const check = (input) => {
        const value = input.value;
        const [min, max] = (input.dataset.length || '0,Infinity').split(',').map(Number);
        let message = '';
        if (input.type === 'checkbox' ? !input.checked : !value.trim()) message = input.dataset.required;
        else if (value.length < min || value.length > max) message = input.dataset.lengthMessage;
        else if (input.validity.typeMismatch) message = input.dataset.typeMessage;
        else if (input.dataset.match && value !== document.getElementById(input.dataset.match).value) message = input.dataset.matchMessage;
        setError(input, message);
        return !message;
    };

    // Vérifie l'étape affichée et place le curseur sur le premier champ en erreur
    const validateStep = () => {
        const invalid = [...steps[current].querySelectorAll('[data-required]')].filter((input) => !check(input));
        invalid[0]?.focus();
        return !invalid.length;
    };

    const next = () => {
        if (validateStep()) show(current + 1);
    };

    progress.hidden = false;
    wizard.querySelectorAll('[data-next], [data-back]').forEach((button) => { button.hidden = false; });
    wizard.querySelectorAll('[data-next]').forEach((button) => button.addEventListener('click', next));
    wizard.querySelectorAll('[data-back]').forEach((button) => button.addEventListener('click', () => show(current - 1)));
    wizard.addEventListener('input', (event) => {
        if (event.target.matches('[data-required][aria-invalid]')) check(event.target);
        // Si le champ de référence change, la confirmation déjà signalée est revérifiée
        const confirmation = wizard.querySelector(`[data-match="${event.target.id}"][aria-invalid]`);
        if (confirmation) check(confirmation);
    });

    // La touche Entrée avant la dernière étape passe à la suite au lieu d'envoyer.
    // À la dernière étape, l'envoi est bloqué tant qu'un champ est en erreur.
    wizard.addEventListener('submit', (event) => {
        if (current === last && validateStep()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (current !== last) next();
    });

    // Retour du serveur : ouvrir la première étape en erreur
    const invalidStep = steps.findIndex((step) => step.querySelector('[aria-invalid="true"]'));
    const serverError = wizard.parentElement.querySelector(':scope > .alert-error')?.textContent;
    let start = 0;
    if (invalidStep >= 0) start = invalidStep;
    // Erreur métier : ouvrir l'étape qui contient le champ concerné
    else if (serverError && !serverError.includes('entreprise')) start = serverError.includes('email') ? 1 : last;
    show(start, false);
}

// Retour visuel pendant l'envoi et protection contre le double envoi
document.querySelectorAll('form').forEach((form) => {
    const button = form.querySelector('[type="submit"]');
    const initialText = button.textContent;

    form.addEventListener('submit', (event) => {
        if (button.getAttribute('aria-busy') === 'true') {
            event.preventDefault();
            return;
        }
        button.setAttribute('aria-busy', 'true');
        button.textContent = button.dataset.busy;
    });

    // Retour arrière du navigateur : le bouton redevient utilisable
    window.addEventListener('pageshow', () => {
        button.removeAttribute('aria-busy');
        button.textContent = initialText;
    });
});
