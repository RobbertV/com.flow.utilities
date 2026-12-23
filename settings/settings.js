let settingsStore = {};
let isSaving = false;
function onHomeyReady(Homey) {
    const _settingsKey = `com.flow.utilities.settings`;

    Homey.get(_settingsKey, initializeSettings);
    Homey.on('settings.set', (key, data) => {
        if (key == _settingsKey) {
            // remove all listneres on update.
            const save = document.getElementById('save');
            const clear = document.getElementById('clear');
            const input = document.getElementById('set_variable');

            save.replaceWith(save.cloneNode(true));
            clear.replaceWith(clear.cloneNode(true));
            input.replaceWith(input.cloneNode(true));

            Homey.get(_settingsKey, initializeSettings);
        }
    });

    Homey.ready();
}

function initializeSettings(err, data) {
    if (err || !data) {
        document.getElementById('error').textContent = err ? String(err) : '';
        return;
    }

    const variables = sanitizeVariables(data['VARIABLES']);
    renderVariables(variables);

    window.VARIABLES = variables;
    settingsStore = {
        VARIABLES: variables,
        COMPARISONS: Array.isArray(data['COMPARISONS']) ? data['COMPARISONS'] : [],
        TOTALS: Array.isArray(data['TOTALS']) ? data['TOTALS'] : []
    };

    init();
    initClear();

    document.getElementById('set_variable').addEventListener('keyup', function (event) {
        if (event.keyCode === 13) {
            event.preventDefault();
            document.getElementById('save').click();
        }
    });
}

function renderVariables(variables) {
    const container = document.getElementById('variables_overview');
    container.replaceChildren();

    [...variables]
        .sort((a, b) => a.localeCompare(b))
        .forEach((name) => {
            const row = document.createElement('div');
            row.className = 'row';

            const label = document.createElement('label');
            label.textContent = name;

            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = 'X';
            button.addEventListener('click', () => remove(name));

            row.append(label, button);
            container.appendChild(row);
        });
}

function remove(name) {
    const clearSingle = Homey.confirm(Homey.__('settings.delete-confirm-single', { var: name }));
    clearSingle.then((confirmResult) => {
        if (confirmResult) {
            const variables = window.VARIABLES.filter((f) => f !== name);

            const settings = {
                ...settingsStore,
                VARIABLES: [...new Set(variables)]
            };

            saveSettings(settings, { successMessage: Homey.__('settings.removed') });
        }
    });
}

function init() {
    document.getElementById('save').addEventListener('click', function (e) {
        const input = document.getElementById('set_variable');
        const existingVariables = window.VARIABLES;
        let variables = [...existingVariables];
        let newVariable = document.getElementById('set_variable').value.trim();

        if (newVariable === '') {
            setNotification({ inputErrorMessage: Homey.__('settings.errors.empty') });
            return;
        }

        if (newVariable) {
            newVariable = capitalize(newVariable);
            if (variables.includes(newVariable)) {
                setNotification({ inputErrorMessage: Homey.__('settings.errors.duplicate') });
                return;
            }

            variables = [...existingVariables, newVariable];
        }

        const settings = {
            ...settingsStore,
            VARIABLES: [...new Set(variables)]
        };

        saveSettings(settings, { successMessage: Homey.__('settings.saved') });
    });
}

function initClear() {
    document.getElementById('clear').addEventListener('click', function (e) {
        const clearAll = Homey.confirm(Homey.__('settings.delete-confirm'));
        clearAll.then((confirmResult) => {
            if (confirmResult) {
                document.getElementById('variables_overview').replaceChildren();
                document.getElementById('set_variable').value = '';

                const settings = {
                    COMPARISONS: [],
                    TOTALS: [],
                    VARIABLES: []
                };

                saveSettings(settings, { successMessage: Homey.__('settings.cleared') });
            }
        });
    });
}

function setSaving(saving) {
    isSaving = saving;
    document.getElementById('saving_overlay').classList.toggle('visible', saving);
}

function saveSettings(settings, notification) {
    // Ignore a second add or remove (e.g. Enter pressed twice) while one is still being saved.
    if (isSaving) return;

    setNotification();
    setSaving(true);

    Homey.api('PUT', '/settings', settings, function (err, result) {
        setSaving(false);

        if (err) {
            setNotification({ errorMessage: String(err) });
            return Homey.alert(String(err));
        } else {
            setNotification(notification);

            document.getElementById('set_variable').value = '';
        }
    });
}

function sanitizeVariables(variables) {
    if (!Array.isArray(variables)) return [];
    const names = variables.filter((v) => typeof v === 'string').map((v) => v.trim()).filter((v) => v.length);
    return [...new Set(names)];
}

function capitalize(value) {
    return value.toLowerCase().charAt(0).toUpperCase() + value.slice(1);
}

function setNotification({ inputErrorMessage = '', errorMessage = '', loadingMessage = '', successMessage = '' } = {}) {
    document.getElementById('inputError').textContent = inputErrorMessage;
    document.getElementById('error').textContent = errorMessage;
    document.getElementById('loading').textContent = loadingMessage;
    document.getElementById('success').textContent = successMessage;
}
