'use strict';

module.exports = {
    async getSettings({ homey }) {
        // Use the app's validated in-memory copy instead of the raw stored value.
        return homey.app.appSettings;
    }
};
