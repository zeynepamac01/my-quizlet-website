(() => {
  const STORAGE_KEY = 'recall.studySets.v1';
  const sampleScript = [
    'What does a feature (X) represent?\tAn input or predictor given to a model.',
    'What does a target (y) represent?\tThe outcome a supervised model is trained to predict.',
    'What is data leakage?\tWhen information unavailable at prediction time influences training or evaluation.',
    'What does recall measure?\tAmong actual positives, the fraction the model detects: TP / (TP + FN).',
  ].join('\n');

  const els = {
    deckList: document.querySelector('#deckList'),
    deckTitle: document.querySelector('#deckTitle'),
    topDeckName: document.querySelector('#topDeckName'),
    cardCount: document.querySelector('#cardCount'),
    deckUpdated: document.querySelector('#deckUpdated'),
    scriptInput: document.querySelector('#scriptInput'),
    parseStatus: document.querySelector('#parseStatus'),
    importButton: document.querySelector('#importButton'),
    newDeckButton: document.querySelector('#newDeckButton'),
    renameDeckButton: document.querySelector('#renameDeckButton'),
    deleteDeckButton: document.querySelector('#deleteDeckButton'),
    exportButton: document.querySelector('#exportButton'),
    loadExampleButton: document.querySelector('#loadExampleButton'),
    examplePreview: document.querySelector('#examplePreview'),
    flashcard: document.querySelector('#flashcard'),
    cardStage: document.querySelector('#cardStage'),
    cardContent: document.querySelector('#cardContent'),
    cardSideLabel: document.querySelector('#cardSideLabel'),
    cardPosition: document.querySelector('#cardPosition'),
    flipHint: document.querySelector('#flipHint'),
    emptyState: document.querySelector('#emptyState'),
    previousButton: document.querySelector('#previousButton'),
    nextButton: document.querySelector('#nextButton'),
    reviewButton: document.querySelector('#reviewButton'),
    knowButton: document.querySelector('#knowButton'),
    reviewCount: document.querySelector('#reviewCount'),
    progressBar: document.querySelector('#progressBar'),
    progressLabel: document.querySelector('#progressLabel'),
    toast: document.querySelector('#toast'),
    tabs: [...document.querySelectorAll('.study-tab')],
    quizQuestion: document.querySelector('#quizQuestion'),
    quizOptions: document.querySelector('#quizOptions'),
    quizProgress: document.querySelector('#quizProgress'),
    quizScore: document.querySelector('#quizScore'),
    quizFeedback: document.querySelector('#quizFeedback'),
    quizPreviousButton: document.querySelector('#quizPreviousButton'),
    quizSubmitButton: document.querySelector('#quizSubmitButton'),
    quizNextButton: document.querySelector('#quizNextButton'),
    retakeQuizButton: document.querySelector('#retakeQuizButton'),
    progressRow: document.querySelector('#progressRow'),
    studyControls: document.querySelector('#studyControls'),
    keyboardNote: document.querySelector('#keyboardNote'),
    createPage: document.querySelector('#createPage'),
    studyPage: document.querySelector('#studyPage'),
    quizPage: document.querySelector('#quizPage'),
    viewButtons: [...document.querySelectorAll('.view-button')],
  };

  const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const blankDeck = (title = 'My first set') => ({ id: uid(), title, updatedAt: Date.now(), cards: [] });
  let decks = readDecks();
  if (!decks.length) decks = [blankDeck('My first set')];
  let activeDeckId = decks[0].id;
  let cardIndex = 0;
  let mode = 'all';
  let page = decks.some((deck) => deck.cards.length) ? 'flashcards' : 'create';
  let isFlipped = false;
  let quizQuestions = [];
  let quizQuestionStates = [];
  let quizIndex = 0;
  let quizScore = 0;
  let quizChoices = [];
  let quizSelection = null;
  let quizUsesText = false;
  let quizAnswerText = '';
  let quizResolved = false;
  let quizFinished = false;
  let toastTimer;

  function readDecks() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (!Array.isArray(saved)) return [];
      return saved.filter((deck) => deck && typeof deck.id === 'string' && Array.isArray(deck.cards)).map((deck) => ({
        id: deck.id,
        title: typeof deck.title === 'string' ? deck.title : 'Untitled set',
        updatedAt: Number(deck.updatedAt) || Date.now(),
        cards: deck.cards.filter((card) => card && typeof card.front === 'string' && typeof card.back === 'string').map((card) => ({
          id: card.id || uid(), front: card.front, back: card.back,
          status: ['again', 'know'].includes(card.status) ? card.status : 'new',
        })),
      }));
    } catch {
      return [];
    }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
  }

  function activeDeck() {
    return decks.find((deck) => deck.id === activeDeckId) || decks[0];
  }

  function currentCards() {
    const deck = activeDeck();
    if (!deck) return [];
    return mode === 'review' ? deck.cards.filter((card) => card.status === 'again') : deck.cards;
  }

  function setStatus(message, isError = false) {
    els.parseStatus.textContent = message;
    els.parseStatus.style.color = isError ? '#b35d4a' : '';
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2200);
  }

  function render() {
    const deck = activeDeck();
    if (!deck) return;
    document.body.classList.toggle('quiz-active', page === 'quiz');
    els.deckTitle.value = deck.title;
    els.topDeckName.textContent = deck.title;
    els.cardCount.textContent = `${deck.cards.length} ${deck.cards.length === 1 ? 'card' : 'cards'}`;
    els.deckUpdated.textContent = deck.cards.length ? `Updated ${new Date(deck.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}` : 'Ready when you are';
    els.reviewCount.textContent = deck.cards.filter((card) => card.status === 'again').length;
    els.createPage.hidden = page !== 'create';
    els.studyPage.hidden = page !== 'flashcards';
    els.quizPage.hidden = page !== 'quiz';
    els.exportButton.hidden = page !== 'flashcards';
    els.viewButtons.forEach((button) => {
      const selected = button.dataset.view === page;
      button.classList.toggle('active', selected);
      if (selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    renderDeckList();
    if (page === 'quiz') renderQuiz();
    else if (page === 'flashcards') renderCard();
    updateTabs();
  }

  function renderDeckList() {
    els.deckList.replaceChildren();
    decks.forEach((deck) => {
      const button = document.createElement('button');
      button.className = `deck-item${deck.id === activeDeckId ? ' active' : ''}`;
      button.type = 'button';
      button.setAttribute('aria-current', deck.id === activeDeckId ? 'page' : 'false');
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('viewBox', '0 0 24 24');
      icon.setAttribute('aria-hidden', 'true');
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', '5'); rect.setAttribute('y', '5'); rect.setAttribute('width', '14'); rect.setAttribute('height', '15'); rect.setAttribute('rx', '2');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M9 10h6M9 14h6');
      icon.append(rect, path);
      const name = document.createElement('span'); name.className = 'deck-item-name'; name.textContent = deck.title;
      const count = document.createElement('span'); count.className = 'deck-item-count'; count.textContent = deck.cards.length;
      button.append(icon, name, count);
      button.addEventListener('click', () => {
        activeDeckId = deck.id; cardIndex = 0; mode = 'all'; page = deck.cards.length ? 'flashcards' : 'create'; isFlipped = false; render();
      });
      els.deckList.append(button);
    });
  }

  function renderCard() {
    const cards = currentCards();
    const allCards = activeDeck().cards;
    const hasCard = cards.length > 0;
    els.flashcard.hidden = !hasCard;
    els.emptyState.hidden = hasCard;
    els.previousButton.disabled = !hasCard;
    els.nextButton.disabled = !hasCard;
    els.reviewButton.disabled = !hasCard;
    els.knowButton.disabled = !hasCard;
    els.flashcard.classList.toggle('flipped', isFlipped && hasCard);

    if (!hasCard) {
      els.cardPosition.textContent = '0 / 0';
      els.cardContent.textContent = 'Your first card is waiting.';
      els.cardSideLabel.textContent = 'FRONT';
      els.flipHint.textContent = 'Click card or press space to flip';
      els.progressBar.style.width = '0%';
      els.progressLabel.textContent = mode === 'review' && allCards.length ? 'Nothing to review right now' : 'Ready to begin';
      return;
    }

    cardIndex = ((cardIndex % cards.length) + cards.length) % cards.length;
    const card = cards[cardIndex];
    els.cardPosition.textContent = `${cardIndex + 1} / ${cards.length}`;
    els.cardContent.textContent = isFlipped ? card.back : card.front;
    els.cardSideLabel.textContent = isFlipped ? 'BACK' : 'FRONT';
    els.flipHint.textContent = isFlipped ? 'Click card or press space to flip back' : 'Click card or press space to reveal';

    const learned = allCards.filter((item) => item.status === 'know').length;
    const reviewed = allCards.filter((item) => item.status !== 'new').length;
    const denominator = mode === 'review' ? cards.length : allCards.length;
    const numerator = mode === 'review' ? 0 : reviewed;
    els.progressBar.style.width = denominator ? `${Math.round((numerator / denominator) * 100)}%` : '0%';
    els.progressLabel.textContent = mode === 'review'
      ? `${cards.length} ${cards.length === 1 ? 'card' : 'cards'} to review`
      : `${learned} know it · ${allCards.length - learned} to learn`;
  }

  function updateTabs() {
    els.tabs.forEach((tab) => {
      const selected = tab.dataset.mode === mode;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-selected', String(selected));
    });
  }

  function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function normalizeAnswer(value) {
    return value.normalize('NFKC').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }

  function startQuiz() {
    page = 'quiz';
    quizQuestions = shuffle(activeDeck().cards.map((card) => card.id));
    quizQuestionStates = [];
    quizIndex = 0; quizScore = 0; quizResolved = false; quizFinished = false;
    quizWasCorrect = false;
    quizSelection = null; quizAnswerText = ''; quizChoices = [];
    prepareQuizQuestion();
    render();
  }

  function prepareQuizQuestion() {
    quizSelection = null; quizAnswerText = ''; quizResolved = false; quizChoices = [];
    quizWasCorrect = false;
    const cardId = quizQuestions[quizIndex];
    const card = activeDeck().cards.find((item) => item.id === cardId);
    if (!card) { quizUsesText = true; return; }
    const savedState = quizQuestionStates[quizIndex];
    if (savedState) {
      quizChoices = savedState.choices;
      quizUsesText = savedState.usesText;
      quizSelection = savedState.selection;
      quizAnswerText = savedState.answerText;
      quizResolved = savedState.resolved;
      quizWasCorrect = savedState.correct;
      return;
    }
    const correct = card.back;
    const correctNormalized = normalizeAnswer(correct);
    const distractors = [...new Set(activeDeck().cards
      .filter((item) => item.id !== card.id && normalizeAnswer(item.back) !== correctNormalized)
      .map((item) => item.back))];
    if (!distractors.length) {
      quizUsesText = true;
    } else {
      quizUsesText = false;
      quizChoices = shuffle([{ text: correct, correct: true }, ...shuffle(distractors).slice(0, 3).map((text) => ({ text, correct: false }))]);
    }
    quizQuestionStates[quizIndex] = {
      choices: quizChoices,
      usesText: quizUsesText,
      selection: null,
      answerText: '',
      resolved: false,
      correct: false,
    };
  }

  function renderQuiz() {
    const total = quizQuestions.length;
    els.quizOptions.replaceChildren();
    els.quizFeedback.hidden = true;
    els.quizPreviousButton.hidden = quizIndex === 0 || !total;
    els.quizSubmitButton.hidden = true;
    els.quizNextButton.hidden = true;
    els.retakeQuizButton.hidden = !quizFinished;
    els.quizQuestion.hidden = false;
    els.quizOptions.hidden = false;

    if (!total) {
      els.quizProgress.textContent = 'NO QUESTIONS YET';
      els.quizScore.textContent = '0 correct';
      els.quizQuestion.textContent = 'Add at least one card to this set to start a quiz.';
      els.quizOptions.hidden = true;
      els.quizPreviousButton.hidden = true;
      return;
    }

    if (quizFinished) {
      const percent = Math.round((quizScore / total) * 100);
      els.quizProgress.textContent = 'QUIZ COMPLETE';
      els.quizScore.textContent = `${quizScore} / ${total} correct`;
      els.quizQuestion.textContent = percent === 100 ? 'Excellent recall.' : percent >= 70 ? 'Nice work. Keep going on the tricky ones.' : 'Good practice. A review round will help these stick.';
      els.quizOptions.hidden = true;
      return;
    }

    const current = activeDeck().cards.find((card) => card.id === quizQuestions[quizIndex]);
    if (!current) { quizFinished = true; renderQuiz(); return; }
    els.quizProgress.textContent = `QUESTION ${quizIndex + 1} OF ${total}`;
    els.quizScore.textContent = `${quizScore} correct`;
    els.quizQuestion.textContent = current.front;

    if (quizUsesText) {
      const input = document.createElement('input');
      input.className = 'typed-answer'; input.type = 'text'; input.id = 'typedQuizAnswer';
      input.placeholder = 'Type your answer'; input.autocomplete = 'off'; input.value = quizAnswerText;
      input.disabled = quizResolved;
      input.addEventListener('input', () => {
        quizAnswerText = input.value;
        quizQuestionStates[quizIndex].answerText = quizAnswerText;
      });
      input.addEventListener('keydown', (event) => { if (event.key === 'Enter' && !quizResolved) checkQuizAnswer(); });
      els.quizOptions.append(input);
      els.quizSubmitButton.hidden = quizResolved;
    } else {
      quizChoices.forEach((choice, index) => {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'quiz-option'; button.textContent = choice.text;
        button.setAttribute('aria-pressed', String(quizSelection === index));
        if (quizSelection === index) button.classList.add('selected');
        if (quizResolved) {
          button.disabled = true;
          if (choice.correct) button.classList.add('correct');
          if (quizSelection === index && !choice.correct) button.classList.add('incorrect');
        }
        button.addEventListener('click', () => {
          if (quizResolved) return;
          quizSelection = index;
          checkQuizAnswer();
        });
        els.quizOptions.append(button);
      });
    }

    if (quizResolved) {
      els.quizFeedback.hidden = false;
      els.quizFeedback.className = `quiz-feedback ${quizWasCorrect ? 'correct-feedback' : 'incorrect-feedback'}`;
      els.quizFeedback.textContent = quizWasCorrect ? 'Correct. Nice recall.' : `Not quite. Answer: ${current.back}`;
      els.quizNextButton.hidden = false;
      els.quizNextButton.textContent = quizIndex + 1 === total ? 'See results' : 'Next question →';
    }
  }

  let quizWasCorrect = false;

  function checkQuizAnswer() {
    if (quizResolved || !quizQuestions.length) return;
    const card = activeDeck().cards.find((item) => item.id === quizQuestions[quizIndex]);
    if (!card) return;
    let correct = false;
    if (quizUsesText) {
      if (!quizAnswerText.trim()) { showToast('Type an answer first.'); return; }
      correct = normalizeAnswer(quizAnswerText) === normalizeAnswer(card.back);
    } else {
      if (quizSelection === null) { showToast('Choose an answer first.'); return; }
      correct = quizChoices[quizSelection]?.correct === true;
    }
    quizWasCorrect = correct;
    quizResolved = true;
    if (correct) quizScore += 1;
    const state = quizQuestionStates[quizIndex];
    state.selection = quizSelection;
    state.answerText = quizAnswerText;
    state.resolved = true;
    state.correct = correct;
    playQuizSound(correct);
    card.status = correct ? 'know' : 'again';
    activeDeck().updatedAt = Date.now();
    save();
    render();
  }

  function nextQuizQuestion() {
    if (!quizResolved) return;
    if (quizIndex + 1 >= quizQuestions.length) {
      quizFinished = true;
    } else {
      quizIndex += 1;
      prepareQuizQuestion();
    }
    renderQuiz();
  }

  function previousQuizQuestion() {
    if (quizIndex <= 0) return;
    quizIndex -= 1;
    quizFinished = false;
    prepareQuizQuestion();
    renderQuiz();
  }

  let quizAudioContext;

  function playQuizSound(correct) {
    const AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextType) return;
    try {
      quizAudioContext ||= new AudioContextType();
      if (quizAudioContext.state === 'suspended') quizAudioContext.resume().catch(() => {});
      const start = quizAudioContext.currentTime;
      const notes = correct ? [659.25, 783.99] : [440, 369.99];
      notes.forEach((frequency, index) => {
        const at = start + index * 0.09;
        const oscillator = quizAudioContext.createOscillator();
        const gain = quizAudioContext.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, at);
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.035, at + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
        oscillator.connect(gain);
        gain.connect(quizAudioContext.destination);
        oscillator.start(at);
        oscillator.stop(at + 0.17);
      });
    } catch {
      // Keep quiz feedback working if audio is unavailable or blocked.
    }
  }

  function move(delta) {
    if (page !== 'flashcards') return;
    const cards = currentCards();
    if (!cards.length) return;
    cardIndex = (cardIndex + delta + cards.length) % cards.length;
    isFlipped = false;
    renderCard();
  }

  function flip() {
    if (page !== 'flashcards') return;
    if (!currentCards().length) return;
    isFlipped = !isFlipped;
    renderCard();
  }

  function rate(status) {
    if (page !== 'flashcards') return;
    const cards = currentCards();
    if (!cards.length) return;
    const current = cards[cardIndex];
    const deckCard = activeDeck().cards.find((card) => card.id === current.id);
    if (!deckCard) return;
    deckCard.status = status;
    activeDeck().updatedAt = Date.now();
    save();
    const remaining = currentCards().length;
    if (!remaining) {
      cardIndex = 0;
      isFlipped = false;
      render();
      showToast(mode === 'review' ? 'Review round complete.' : 'You know this whole set. Nice work.');
      return;
    }
    cardIndex = cardIndex % remaining;
    isFlipped = false;
    render();
  }

  function parseScript(text) {
    const cards = [];
    const errors = [];
    const lines = text.replace(/\r/g, '').split('\n');
    let pendingFront = '';
    let pendingBack = '';
    let qnaMode = false;

    const pushCard = (front, back, lineNo) => {
      const cleanFront = front.trim();
      const cleanBack = back.trim();
      if (!cleanFront || !cleanBack) { errors.push(lineNo); return; }
      cards.push({ id: uid(), front: cleanFront, back: cleanBack, status: 'new' });
    };
    const flushQna = (lineNo) => {
      if (pendingFront || pendingBack) pushCard(pendingFront, pendingBack, lineNo);
      pendingFront = ''; pendingBack = ''; qnaMode = false;
    };

    lines.forEach((raw, index) => {
      const lineNo = index + 1;
      const line = raw.trim();
      if (!line) { if (qnaMode) flushQna(lineNo); return; }
      const q = line.match(/^(?:Q|Question|Front)\s*:\s*(.*)$/i);
      const a = line.match(/^(?:A|Answer|Back)\s*:\s*(.*)$/i);
      if (q) {
        if (qnaMode) flushQna(lineNo);
        pendingFront = q[1]; pendingBack = ''; qnaMode = true; return;
      }
      if (a && qnaMode) { pendingBack = a[1]; flushQna(lineNo); return; }
      if (qnaMode) {
        if (pendingBack) pendingBack += `\n${line}`;
        else pendingFront += `\n${line}`;
        return;
      }

      let splitAt = -1; let delimLength = 1;
      const tabIndex = raw.indexOf('\t');
      const doubleColonIndex = raw.indexOf('::');
      const pipeIndex = raw.indexOf('|');
      if (tabIndex >= 0) splitAt = tabIndex;
      else if (doubleColonIndex >= 0 && (pipeIndex < 0 || doubleColonIndex < pipeIndex)) { splitAt = doubleColonIndex; delimLength = 2; }
      else if (pipeIndex >= 0) splitAt = pipeIndex;
      if (splitAt >= 0) pushCard(raw.slice(0, splitAt), raw.slice(splitAt + delimLength), lineNo);
      else errors.push(lineNo);
    });
    if (qnaMode) flushQna(lines.length || 1);
    return { cards, errors };
  }

  function importCards() {
    const input = els.scriptInput.value.trim();
    if (!input) { setStatus('Paste some cards first.', true); return; }
    const result = parseScript(input);
    if (!result.cards.length) {
      setStatus('No cards found. Use one card per line with a tab between front and back.', true);
      return;
    }
    const deck = activeDeck();
    deck.cards.push(...result.cards);
    deck.updatedAt = Date.now();
    save();
    cardIndex = Math.max(0, deck.cards.length - result.cards.length);
    mode = 'all'; page = 'flashcards'; isFlipped = false;
    els.scriptInput.value = '';
    els.examplePreview.hidden = true;
    const skipped = result.errors.length;
    setStatus(`${result.cards.length} ${result.cards.length === 1 ? 'card' : 'cards'} added${skipped ? ` · skipped ${skipped} line${skipped === 1 ? '' : 's'} without a complete pair` : ''}.`);
    render();
    showToast(`${result.cards.length} cards added.`);
  }

  function addDeck() {
    const deck = blankDeck(`Study set ${decks.length + 1}`);
    decks.unshift(deck); activeDeckId = deck.id; cardIndex = 0; mode = 'all'; page = 'create'; isFlipped = false;
    save(); render(); els.scriptInput.value = ''; setStatus('Paste cards for your new set.');
    els.deckTitle.focus(); els.deckTitle.select();
  }

  function deleteDeck() {
    const deck = activeDeck();
    if (!deck) return;
    if (!window.confirm(`Delete “${deck.title}” and its ${deck.cards.length} cards?`)) return;
    decks = decks.filter((item) => item.id !== deck.id);
    if (!decks.length) decks = [blankDeck('My first set')];
    activeDeckId = decks[0].id; cardIndex = 0; mode = 'all'; page = decks[0].cards.length ? 'flashcards' : 'create'; isFlipped = false;
    save(); render(); showToast('Study set deleted.');
  }

  function exportDeck() {
    const deck = activeDeck();
    if (!deck || !deck.cards.length) { showToast('Add cards before exporting this set.'); return; }
    const content = deck.cards.map((card) => `${card.front.replace(/[\t\r\n]+/g, ' ')}\t${card.back.replace(/[\t\r\n]+/g, ' ')}`).join('\n');
    const blob = new Blob([content], { type: 'text/tab-separated-values;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = `${deck.title.trim().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'study-set'}.tsv`;
    document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url);
    showToast('Set exported as a tab-separated file.');
  }

  els.importButton.addEventListener('click', importCards);
  els.viewButtons.forEach((button) => button.addEventListener('click', () => {
    if (button.dataset.view === 'quiz') { startQuiz(); return; }
    page = button.dataset.view;
    if (page === 'flashcards') { mode = 'all'; cardIndex = 0; isFlipped = false; }
    render();
  }));
  els.newDeckButton.addEventListener('click', addDeck);
  els.deleteDeckButton.addEventListener('click', deleteDeck);
  els.exportButton.addEventListener('click', exportDeck);
  els.previousButton.addEventListener('click', () => move(-1));
  els.nextButton.addEventListener('click', () => move(1));
  els.reviewButton.addEventListener('click', () => rate('again'));
  els.knowButton.addEventListener('click', () => rate('know'));
  els.flashcard.addEventListener('click', flip);
  els.flashcard.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); flip(); }
  });
  els.tabs.forEach((tab) => tab.addEventListener('click', () => {
    mode = tab.dataset.mode; cardIndex = 0; isFlipped = false; render();
  }));
  els.quizPreviousButton.addEventListener('click', previousQuizQuestion);
  els.quizSubmitButton.addEventListener('click', checkQuizAnswer);
  els.quizNextButton.addEventListener('click', nextQuizQuestion);
  els.retakeQuizButton.addEventListener('click', startQuiz);
  els.deckTitle.addEventListener('input', () => {
    const title = els.deckTitle.value.trim() || 'Untitled set';
    activeDeck().title = title; activeDeck().updatedAt = Date.now(); save();
    els.topDeckName.textContent = title; renderDeckList();
  });
  els.renameDeckButton.addEventListener('click', () => { els.deckTitle.focus(); els.deckTitle.select(); });
  els.loadExampleButton.addEventListener('click', () => {
    const isExample = els.scriptInput.value === sampleScript;
    els.scriptInput.value = isExample ? '' : sampleScript;
    els.examplePreview.hidden = isExample;
    els.examplePreview.textContent = isExample ? '' : 'Example loaded: 4 tab-separated cards. Select “Create cards” to add them to this set.';
    setStatus(isExample ? 'Your pasted text stays on this device.' : 'Example ready to import.');
  });
  els.scriptInput.addEventListener('input', () => {
    els.examplePreview.hidden = true;
    const { cards, errors } = parseScript(els.scriptInput.value);
    if (!els.scriptInput.value.trim()) setStatus('Your pasted text stays on this device.');
    else if (cards.length) setStatus(`${cards.length} card${cards.length === 1 ? '' : 's'} detected${errors.length ? ` · ${errors.length} line${errors.length === 1 ? '' : 's'} need a separator` : ''}.`);
    else setStatus('Looking for a tab, |, ::, or Q: / A: pair.', true);
  });
  document.addEventListener('keydown', (event) => {
    const inTextEntry = event.target instanceof HTMLElement && event.target.closest('textarea, input');
    if (page === 'quiz' && !inTextEntry) {
      if (event.key === 'ArrowLeft') { event.preventDefault(); previousQuizQuestion(); return; }
      if (event.key === 'ArrowRight') { event.preventDefault(); nextQuizQuestion(); return; }
    }
    if (event.target instanceof HTMLElement && event.target.closest('textarea, input, button')) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
    else if (event.key === ' ' && !event.repeat) { event.preventDefault(); flip(); }
    else if (event.key === '1') rate('again');
    else if (event.key === '2') rate('know');
  });

  render();
})();
