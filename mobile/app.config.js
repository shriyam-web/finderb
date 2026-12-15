/**
 * Dynamic Expo config so EAS Build can inject google-services.json via
 * GOOGLE_SERVICES_JSON file env (the file is gitignored).
 */
const appJson = require('./app.json');

module.exports = () => {
  const expo = { ...appJson.expo };
  expo.android = {
    ...expo.android,
    googleServicesFile:
      process.env.GOOGLE_SERVICES_JSON || expo.android?.googleServicesFile || './google-services.json',
  };
  return { expo };
};
