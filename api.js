const { normalizeSettings } = require('./lib/helpers');

module.exports = {
    async settings({ homey, body }) {
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
            throw new Error('Invalid settings: expected an object');
        }
        return homey.app.updateSettings(normalizeSettings(body), true);
    }
};
