const axios = require('axios');

const checkService = async (name, url) => {
    const start = Date.now();
    const timestamp = new Date().toISOString();
    try {
        const response = await axios.get(url, { timeout: 5000 });

        return {
            name,
            url,
            status: response.status >= 200 && response.status < 300 ? 'UP' : 'DOWN',
            latency: `${Date.now() - start}ms`,
            code: response.status,
            last_checked: timestamp
        };
    } catch (error) {
        return {
            name,
            url,
            status: 'DOWN',
            latency: `${Date.now() - start}ms`,
            error: error.message,
            last_checked: timestamp
        };
    }
};

module.exports = { checkService };