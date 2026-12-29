function getEnv(name) {
  if (typeof globalThis.Netlify !== 'undefined' && globalThis.Netlify.env) {
    return globalThis.Netlify.env.get(name) || process.env[name];
  }
  return process.env[name];
}

module.exports = { getEnv };
