// Starter field notes. Generic, spoiler-free. Nothing discovers these automatically:
// call G.discover(id) from wherever fits. (The attic registers its own n_jar / n_dark pages.)
// Markup: see js/scenes/notes.js (**bold**, *italic*, {ff|glow}, {dim|faded}, [[note-id]]).
G.registerNote({
  id: 'fireflies', title: 'fireflies', cat: 'creatures',
  text: 'They\'re small and bright, and warm if you hold them.\n\n' +
    'They drift in from somewhere and settle into the jar. At first it was {ff|about one a second}.\n\n' +
    'They don\'t seem to mind being counted.',
});
G.registerNote({
  id: 'holding-close', title: 'holding them close', cat: 'things',
  text: 'You held a handful of [[fireflies]] to your chest, and they went *in*.\n\n' +
    'You feel sturdier, and warm all the way through.\n\n' +
    '{dim|They aren\'t coming back out.}',
});
G.registerNote({
  id: 'letting-go', title: 'letting them go', cat: 'things',
  text: 'Open the lid and one wanders out and flies a lap around the room.\n\n' +
    'Wherever it goes, you can **see** for a while, until it\'s gone.\n\n' +
    'They don\'t come back to the jar.',
});
G.registerNote({
  id: 'field-notes', title: 'these notes', cat: 'things',
  text: 'Your notebook, for writing down what you find.\n\n' +
    'Pages marked {ff|(new)} are ones you haven\'t reread yet.',
});
