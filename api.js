const { normalizeSettings } = require('./lib/helpers');

module.exports = {
    async settings({ homey, body }) {
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
            throw new Error(homey.__('errors.invalidSettings'));
        }
        return homey.app.updateSettings(normalizeSettings(body), true);
    }
};
