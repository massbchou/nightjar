// Secrets: counted on the end screen ("secrets found: N / M").
// G.registerSecret(id, name) at load time; G.findSecret(id) when the player finds it (idempotent).
(function () {
  G.data.secrets = {};
  G.registerSecret = (id, name) => { G.data.secrets[id] = { id, name }; };
  G.findSecret = (id) => {
    if (!G.data.secrets[id]) throw new Error('Unknown secret ' + id);
    const f = G.state.flags.secrets || (G.state.flags.secrets = {});
    if (f[id]) return false;
    f[id] = Date.now();
    console.log('[secret] found', id);
    if (G.ui) G.ui.toast('* secret found *');
    G.emit('secret', id);
    return true;
  };
  G.secretsFound = () => Object.keys(G.state.flags.secrets || {}).length;
  G.secretsTotal = () => Object.keys(G.data.secrets).length;
})();
