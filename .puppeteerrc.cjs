// No install-time browser download: only `npm run test:browser` needs one.
// Browsers resolve from puppeteer's cache or PUPPETEER_EXECUTABLE_PATH.
module.exports = {skipDownload: true};
