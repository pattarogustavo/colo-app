const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// O realtime do Supabase importa o pacote "ws" do Node. No app usamos o
// WebSocket nativo (mesmo shim do Valura).
const WS_SHIM = path.resolve(__dirname, 'shims', 'ws.js');

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'ws' || moduleName.startsWith('ws/lib')) {
    return { filePath: WS_SHIM, type: 'sourceFile' };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
