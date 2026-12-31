// Secrets: counted on the end screen ("secrets found: N / M").
// G.registerSecret(id, name) at load time; G.findSecret(id) when the player finds it (idempotent).
(function () {
  G.data.secrets = {};
  G.registerSecret = (id, name) => { G.put('secret', G.data.secrets, id, { id, name }); };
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
  G.secretsFound = () => Object.keys(G.state.flags.secrets || {}).filter((id) => G.data.secrets[id]).length;   // one that was taken out of the game doesn't count
  G.secretsTotal = () => Object.keys(G.data.secrets).length;
})();
