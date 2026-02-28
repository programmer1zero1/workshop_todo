/**
 * Expo config. Loads Firebase config from google-services.json so the
 * Firebase JS SDK can use it (via expo.extra).
 */
const path = require('path');
const fs = require('fs');

function loadFirebaseConfigFromGoogleServices() {
  const filePath = path.resolve(__dirname, 'google-services.json');
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const project = data.project_info;
  const client = data.client?.[0];
  if (!project || !client) return null;

  const projectId = project.project_id;
  const apiKey = client.api_key?.[0]?.current_key;
  const appId = client.client_info?.mobilesdk_app_id;

  if (!projectId || !apiKey || !appId) return null;

  return {
    apiKey,
    authDomain: `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket: project.storage_bucket || `${projectId}.firebasestorage.app`,
    messagingSenderId: project.project_number || '',
    appId,
  };
}

const firebaseConfig = loadFirebaseConfigFromGoogleServices();

// If app.json references an iOS Google Services file that doesn't exist,
// remove it so Expo config parsing doesn't fail.
const iosPlistPath = path.resolve(__dirname, 'GoogleService-Info.plist');
const hasIosGoogleServices = fs.existsSync(iosPlistPath);

module.exports = ({ config }) => {
  const output = {
    ...config,
    extra: {
      ...config?.extra,
      firebase: firebaseConfig,
    },
  };
  if (config?.ios?.googleServicesFile && !hasIosGoogleServices) {
    const { googleServicesFile, ...restIos } = config.ios;
    output.ios = restIos; // drop googleServicesFile so Expo doesn't try to load missing plist
  }
  return output;
};
