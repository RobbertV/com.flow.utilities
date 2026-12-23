const { normalizeSettings } = require('./lib/helpers');

module.exports = {
    async settings({ homey, body }) {
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
            throw new Error(homey.__('errors.invalidSettings'));
        }
        await homey.app.updateSettings(normalizeSettings(body), true);

        // Always return a value: an API handler that resolves to undefined
        // leaves the settings page waiting until the request times out.
        return { success: true };
    }
};
