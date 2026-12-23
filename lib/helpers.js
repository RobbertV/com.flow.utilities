exports.sleep = async function (ms) {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
};

// Translator for user-facing error messages, set once by the app on init (homey.__).
let translate = null;
exports.setTranslator = function (fn) {
    translate = typeof fn === 'function' ? fn : null;
};

// Translate an error key from locales/*.json under 'errors'; falls back to the key when no translator is set.
const t = function (key, tokens) {
    return translate ? translate(`errors.${key}`, tokens) : key;
};

const isPlainObject = (value) => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;

// Only non-empty, trimmed, unique strings are valid variable names.
exports.sanitizeVariables = function (variables) {
    if (!Array.isArray(variables)) return [];
    const names = variables.filter((v) => typeof v === 'string').map((v) => v.trim()).filter((v) => v.length);
    return [...new Set(names)];
};

// Keep only entries that are plain objects with a string token.
const sanitizeEntries = function (entries) {
    if (!Array.isArray(entries)) return [];
    return entries.filter((e) => isPlainObject(e) && typeof e.token === 'string');
};

// Coerce any input into the { VARIABLES, COMPARISONS, TOTALS } settings shape.
exports.normalizeSettings = function (settings) {
    const source = isPlainObject(settings) ? settings : {};
    return {
        VARIABLES: exports.sanitizeVariables(source.VARIABLES),
        COMPARISONS: sanitizeEntries(source.COMPARISONS),
        TOTALS: sanitizeEntries(source.TOTALS)
    };
};

// Read the variable name from an autocomplete flow argument, or throw a readable error.
exports.getVariableName = function (variable) {
    const name = variable && typeof variable === 'object' ? variable.name : variable;
    if (typeof name !== 'string' || !name.trim()) {
        throw new Error(t('invalidVariable'));
    }
    return name;
};

// label is a key under errors.labels: value, number, firstNumber, secondNumber
exports.toFiniteNumber = function (value, label = 'value') {
    const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    if (typeof number !== 'number' || !Number.isFinite(number)) {
        throw new Error(t('invalidNumber', { label: t(`labels.${label}`) }));
    }
    return number;
};

exports.variableAutoComplete = function (ctx, query, all = false) {
    const search = typeof query === 'string' ? query.toLowerCase() : '';
    let variables = exports.sanitizeVariables(ctx.appSettings?.VARIABLES).map((c) => ({ name: c }));
    if (all) variables = [{ name: ctx.homey.__('helpers.all') }, ...variables];
    return variables.filter((c) => c.name.toLowerCase().includes(search));
};

exports.calculateDuration = function (startDate, endDate, numberResult = false, i18n, log) {
    const diffInSeconds = Math.abs((endDate - startDate) / 1000);

    log('[calculateDuration] - diffInSeconds -', diffInSeconds);

    const numberOfHours = parseInt(diffInSeconds) / 3600;
    const days = Math.floor(numberOfHours / 24);
    const remainder = numberOfHours % 24;
    const hours = Math.floor(remainder);
    const minutes = Math.floor(60 * (remainder - hours));
    const seconds = Math.floor(diffInSeconds);

    log(`[calculateDuration] - days: ${days} - hours: ${hours} - minutes: ${minutes} - seconds: ${seconds}`);

    if (numberResult) {
        return seconds;
    }

    if (!days && !hours && !minutes) {
        return `${this.singleOrPluralTime(i18n, seconds, 'second')}`;
    }

    let TimeString = '';
    TimeString += days ? `${this.singleOrPluralTime(i18n, days, 'day')} ` : '';
    TimeString += hours ? `${this.singleOrPluralTime(i18n, hours, 'hour')} ` : '';
    TimeString += this.singleOrPluralTime(i18n, minutes, 'minute');

    return TimeString.trim();
};

exports.convertNumber = function (number, decimals) {
    const value = exports.toFiniteNumber(number, 'number');
    const digits = Math.min(Math.max(Math.trunc(Number(decimals)) || 0, 0), 100);
    return Number(value.toFixed(digits));
};

exports.calculateComparison = function (start, end) {
    const comparison = parseFloat(end) - parseFloat(start);
    return comparison ? Number(comparison.toFixed(2)) : 0;
};

exports.calculationType = function (calcType, value1, value2) {
    let calculationResult = 0;
    value1 = exports.toFiniteNumber(value1, 'firstNumber');
    value2 = exports.toFiniteNumber(value2, 'secondNumber');

    if (calcType === '+') {
        calculationResult = value1 + value2;
    }
    if (calcType === '-') {
        calculationResult = value1 - value2;
    }
    if (calcType === '*') {
        calculationResult = value1 * value2;
    }
    if (calcType === '/') {
        calculationResult = value1 / value2;
    }

    // e.g. division by zero
    if (!Number.isFinite(calculationResult)) {
        throw new Error(t('notFinite'));
    }

    return Number(calculationResult.toFixed(4));
};

exports.convertText = function (type, text) {
    let convertText = typeof text === 'string' ? text : String(text ?? '');

    if (type === 'lowercase') {
        convertText = convertText.toLowerCase();
    }
    if (type === 'uppercase') {
        convertText = convertText.toUpperCase();
    }
    if (type === 'capitalizeFirstLetter') {
        convertText = capitalizeFirstLetter(convertText);
    }
    if (type === 'titleCase') {
        convertText = titleCase(convertText);
    }

    return convertText;
};

exports.formatToken = function (value) {
    return String(value)
        .replace(/[^0-9A-Za-z]/g, '-')
        .replace(/-{2,}/g, '-')
        .toLowerCase();
};

singleOrPluralTime = function (i18n, number, type) {
    if (number === 1) {
        return `${number} ${i18n(`helpers.${type}`)}`;
    }

    return `${number} ${i18n(`helpers.${type}s`)}`;
};

capitalizeFirstLetter = function (string) {
    var splitStr = string.toLowerCase();
    return splitStr.charAt(0).toUpperCase() + splitStr.slice(1);
};

titleCase = function (string) {
    var splitStr = string.toLowerCase().split(' ');
    for (var i = 0; i < splitStr.length; i++) {
        splitStr[i] = splitStr[i].charAt(0).toUpperCase() + splitStr[i].substring(1);
    }
    return splitStr.join(' ');
};

 