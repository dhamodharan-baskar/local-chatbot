// Waiting indicator shown in the reply bubble until the first token arrives.
const LOADER_PHRASES = [
  'Reading between the lines of code',
  'Untangling the logic',
  'Chasing down edge cases',
  'Consulting the rubber duck',
  'Counting the brackets',
  'Following the call stack',
  'Turning coffee into tokens',
  'Looking for the missing semicolon',
  'Warming up the neurons',
  'Thinking locally, no cloud involved',
  'Naming things, the hard part',
  'Weighing up the trade-offs'
];
const SLOW_PHRASE = 'Still working. The first reply is slower while the model loads';
const PHRASE_INTERVAL_MS = 2500;
const SLOW_AFTER_SECONDS = 15;

/** Shows the loader inside `parent` and returns a function that removes it. */
function showLoader(parent) {
  const loader = document.createElement('div');
  loader.className = 'loader';
  // Hidden from screen readers, which would otherwise announce every phrase; #status covers them.
  loader.setAttribute('aria-hidden', 'true');

  const dots = document.createElement('span');
  dots.className = 'loader-dots';
  for (let i = 0; i < 3; i++) dots.appendChild(document.createElement('span'));
  const phrase = document.createElement('span');
  phrase.className = 'loader-phrase';
  const elapsed = document.createElement('span');
  elapsed.className = 'loader-elapsed';
  loader.append(dots, phrase, elapsed);
  parent.appendChild(loader);

  const startedAt = Date.now();
  const secondsWaited = () => Math.floor((Date.now() - startedAt) / 1000);
  let slowPhraseShown = false;

  function nextPhrase() {
    if (!slowPhraseShown && secondsWaited() >= SLOW_AFTER_SECONDS) {
      slowPhraseShown = true;
      return SLOW_PHRASE;
    }
    const others = LOADER_PHRASES.filter(text => text !== phrase.textContent);
    return others[Math.floor(Math.random() * others.length)];
  }
  function updatePhrase() {
    phrase.textContent = nextPhrase();
  }
  function updateElapsed() {
    elapsed.textContent = secondsWaited() + 's';
  }

  updatePhrase();
  updateElapsed();
  const phraseTimer = setInterval(updatePhrase, PHRASE_INTERVAL_MS);
  const elapsedTimer = setInterval(updateElapsed, 1000);

  return () => {
    clearInterval(phraseTimer);
    clearInterval(elapsedTimer);
    loader.remove();
  };
}
