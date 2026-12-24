(function initMiniGames(global) {
    'use strict';

    var DEFAULT_VOCAB_SPARK_WORDS = [
        { word: 'meticulous', meaning: 'showing great attention to detail; very careful and precise' },
        { word: 'resilient', meaning: 'able to recover quickly from difficulties or setbacks' },
        { word: 'articulate', meaning: 'able to express ideas clearly and fluently' },
        { word: 'pragmatic', meaning: 'dealing with things sensibly and realistically' },
        { word: 'immerse', meaning: 'to involve oneself deeply in an activity or subject' },
        { word: 'synthesize', meaning: 'to combine separate ideas or elements into a coherent whole' },
        { word: 'discern', meaning: 'to recognize or perceive something clearly' },
        { word: 'alleviate', meaning: 'to make pain, suffering, or a problem less severe' },
        { word: 'coherent', meaning: 'logical, well-organized, and consistent' },
        { word: 'scrutinize', meaning: 'to examine or inspect closely and thoroughly' },
        { word: 'fortify', meaning: 'to strengthen or reinforce against challenge' },
        { word: 'contemplate', meaning: 'to think deeply and carefully about something' },
        { word: 'mitigate', meaning: 'to make something less severe, harmful, or painful' },
        { word: 'propel', meaning: 'to drive or push something forward' },
        { word: 'elaborate', meaning: 'to develop or explain in greater detail' },
        { word: 'culminate', meaning: 'to reach a climax or highest point of development' },
        { word: 'bolster', meaning: 'to support, strengthen, or prop up' },
        { word: 'artistry', meaning: 'creative skill or refined artistic ability' },
        { word: 'vigilant', meaning: 'keeping careful watch for possible danger or difficulties' },
        { word: 'versatile', meaning: 'able to adapt to many different functions or activities' }
    ];

    var vocabSparkLexicon = null;
    var vocabSparkLoadingPromise = null;
    var vocabSparkState = null;
    var vocabSparkFallbackNoticeShown = false;
    var vocabSparkInputBound = false;
    var vocabSparkDeck = [];

    function shuffleArray(list) {
        var array = Array.isArray(list) ? list.slice() : [];
        for (var i = array.length - 1; i > 0; i -= 1) {
            var j = getSecureRandomInt(i + 1);
            var tmp = array[i];
            array[i] = array[j];
            array[j] = tmp;
        }
        return array;
    }

    function getSecureRandomInt(maxExclusive) {
        var max = typeof maxExclusive === 'number' && maxExclusive > 0 ? Math.floor(maxExclusive) : 0;
        if (!max) {
            return 0;
        }

        if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
            var buffer = new Uint32Array(1);
            crypto.getRandomValues(buffer);
            return buffer[0] % max;
        }

        return Math.floor(Math.random() * max);
    }

    function normalizeVocabEntry(entry) {
        if (!entry || typeof entry !== 'object') {
            return null;
        }
        var word = typeof entry.word === 'string' ? entry.word.trim() : '';
        var meaning = typeof entry.meaning === 'string' ? entry.meaning.trim() : '';
        if (!word || !meaning) {
            return null;
        }
        return { word: word, meaning: meaning };
    }

    function ensureVocabSparkInputBindings() {
        if (vocabSparkInputBound) {
            return;
        }
        var input = document.getElementById('mini-game-answer');
        if (!input) {
            return;
        }
        input.addEventListener('keydown', function (event) {
            if (event.key === 'Enter') {
                event.preventDefault();
                handleMiniGameNext('next');
            }
        });
        vocabSparkInputBound = true;
    }

    function clearVocabSparkRevealTimer() {
        if (vocabSparkState && vocabSparkState.revealTimer) {
            clearTimeout(vocabSparkState.revealTimer);
            vocabSparkState.revealTimer = null;
        }
    }

    function resetVocabSparkDeck() {
        vocabSparkDeck = [];
    }

    async function ensureVocabSparkLexicon() {
        if (Array.isArray(vocabSparkLexicon) && vocabSparkLexicon.length) {
            return vocabSparkLexicon.slice();
        }

        if (vocabSparkLoadingPromise) {
            return vocabSparkLoadingPromise.then(function (list) { return list.slice(); });
        }

        var loader = async function () {
            try {
                var response = await fetch('assets/data/vocabulary.json', { cache: 'no-store' });
                if (!response.ok) {
                    throw new Error('HTTP ' + response.status);
                }
                var payload = await response.json();
                var normalized = Array.isArray(payload)
                    ? payload.map(normalizeVocabEntry).filter(Boolean)
                    : [];

                if (!normalized.length) {
                    throw new Error('Vocabulary list is empty');
                }

                vocabSparkLexicon = normalized;
                resetVocabSparkDeck();
                return vocabSparkLexicon.slice();
            } catch (error) {
                console.warn('[VocabSpark] Failed to load vocabulary list; falling back to built-in wordlist:', error);
                vocabSparkLexicon = DEFAULT_VOCAB_SPARK_WORDS.map(normalizeVocabEntry).filter(Boolean);
                if (!vocabSparkLexicon.length) {
                    throw error;
                }
                if (!vocabSparkFallbackNoticeShown && typeof global.showMessage === 'function') {
                    global.showMessage('Failed to load vocabulary list; using built-in words instead', 'warning');
                    vocabSparkFallbackNoticeShown = true;
                }
                resetVocabSparkDeck();
                return vocabSparkLexicon.slice();
            }
        };

        vocabSparkLoadingPromise = loader().finally(function () {
            vocabSparkLoadingPromise = null;
        });

        return vocabSparkLoadingPromise.then(function (list) { return list.slice(); });
    }

    function drawVocabSparkQueue(lexicon, desiredCount) {
        if (desiredCount === void 0) { desiredCount = 10; }
        if (!Array.isArray(lexicon) || !lexicon.length) {
            return [];
        }

        var total = Math.min(Math.max(1, desiredCount), lexicon.length);

        if (!Array.isArray(vocabSparkDeck)) {
            vocabSparkDeck = [];
        }

        var normalizeKey = function (entry) { return String(entry.word || '').toLowerCase(); };

        var ensureDeck = function () {
            var base = shuffleArray(lexicon);
            vocabSparkDeck = base.slice();
        };

        if (!vocabSparkDeck.length) {
            ensureDeck();
        }

        if (vocabSparkDeck.length < total) {
            var carry = vocabSparkDeck.slice();
            ensureDeck();

            if (carry.length) {
                var used = new Set(carry.map(normalizeKey));
                for (var i = 0; i < vocabSparkDeck.length; i += 1) {
                    var entry = vocabSparkDeck[i];
                    var key = normalizeKey(entry);
                    if (!used.has(key)) {
                        carry.push(entry);
                        used.add(key);
                    }
                    if (carry.length >= total) {
                        break;
                    }
                }
                vocabSparkDeck = carry;
            }
        }

        if (vocabSparkDeck.length < total) {
            var filler = shuffleArray(lexicon);
            for (var j = 0; j < filler.length && vocabSparkDeck.length < total; j += 1) {
                vocabSparkDeck.push(filler[j]);
            }
        }

        var queue = vocabSparkDeck.splice(0, total).map(function (entry) { return Object.assign({}, entry); });
        return queue;
    }

    async function startVocabSparkGame() {
        var modal = document.getElementById('mini-game-modal');
        var questionEl = document.getElementById('mini-game-question');
        var feedbackEl = document.getElementById('mini-game-feedback');
        var progressEl = document.getElementById('mini-game-progress');
        var inputWrapper = document.getElementById('mini-game-input-wrapper');
        var answerInput = document.getElementById('mini-game-answer');
        var nextBtn = document.querySelector('.mini-game-next');

        if (!modal || !questionEl || !feedbackEl || !progressEl || !inputWrapper || !answerInput || !nextBtn) {
            if (typeof global.showMessage === 'function') {
                global.showMessage('Mini-game container is missing', 'error');
            }
            return;
        }

        ensureVocabSparkInputBindings();
        clearVocabSparkRevealTimer();

        modal.removeAttribute('hidden');
        modal.classList.add('active');

        questionEl.textContent = 'Loading vocabulary list, please wait...';
        questionEl.classList.remove('reveal');
        inputWrapper.classList.remove('hidden');
        answerInput.value = '';
        answerInput.disabled = true;
        answerInput.classList.remove('is-error');
        feedbackEl.textContent = '';
        progressEl.textContent = '';
        nextBtn.textContent = 'Next';
        nextBtn.disabled = true;
        nextBtn.dataset.gameAction = 'next';

        try {
            var lexicon = await ensureVocabSparkLexicon();
            if (!lexicon.length) {
                throw new Error('Vocabulary list is empty');
            }

            var queue = drawVocabSparkQueue(lexicon, 10);
            if (!queue.length) {
                throw new Error('Vocabulary list is empty');
            }

            vocabSparkState = {
                queue: queue,
                total: queue.length,
                completed: 0,
                score: 0,
                current: null,
                phase: 'answering',
                revealTimer: null
            };

            renderVocabSparkQuestion(true);
        } catch (error) {
            console.error('[VocabSpark] Initialization failed:', error);
            if (typeof global.showMessage === 'function') {
                global.showMessage('Failed to start vocabulary challenge. Please try again later.', 'error');
            }
            closeMiniGame();
        }
    }

    function renderVocabSparkQuestion(initial) {
        if (initial === void 0) { initial = false; }
        if (!vocabSparkState || !Array.isArray(vocabSparkState.queue)) {
            return;
        }

        var questionEl = document.getElementById('mini-game-question');
        var feedbackEl = document.getElementById('mini-game-feedback');
        var progressEl = document.getElementById('mini-game-progress');
        var nextBtn = document.querySelector('.mini-game-next');
        var inputWrapper = document.getElementById('mini-game-input-wrapper');
        var answerInput = document.getElementById('mini-game-answer');

        if (!questionEl || !feedbackEl || !progressEl || !nextBtn || !inputWrapper || !answerInput) {
            return;
        }

        if (!vocabSparkState.queue.length) {
            renderVocabSparkSummary();
            return;
        }

        clearVocabSparkRevealTimer();

        vocabSparkState.current = vocabSparkState.queue[0];
        vocabSparkState.phase = 'answering';

        questionEl.textContent = vocabSparkState.current.meaning;
        questionEl.classList.remove('reveal');
        inputWrapper.classList.remove('hidden');
        answerInput.disabled = false;
        answerInput.value = '';
        answerInput.classList.remove('is-error');
        answerInput.focus();

        feedbackEl.textContent = initial
            ? 'Type the English word that matches the definition'
            : 'Type the English spelling for the next prompt';

        progressEl.textContent = 'Question ' + (vocabSparkState.completed + 1) + ' / ' + vocabSparkState.total;
        nextBtn.textContent = 'Next';
        nextBtn.disabled = false;
        nextBtn.dataset.gameAction = 'next';
    }

    function renderVocabSparkSummary() {
        var questionEl = document.getElementById('mini-game-question');
        var feedbackEl = document.getElementById('mini-game-feedback');
        var progressEl = document.getElementById('mini-game-progress');
        var nextBtn = document.querySelector('.mini-game-next');
        var inputWrapper = document.getElementById('mini-game-input-wrapper');
        var answerInput = document.getElementById('mini-game-answer');

        if (!questionEl || !feedbackEl || !progressEl || !nextBtn || !inputWrapper || !answerInput || !vocabSparkState) {
            return;
        }

        clearVocabSparkRevealTimer();

        questionEl.textContent = '🎉 Vocab Spark challenge complete!';
        questionEl.classList.remove('reveal');
        inputWrapper.classList.add('hidden');
        answerInput.disabled = true;
        answerInput.value = '';
        answerInput.classList.remove('is-error');

        feedbackEl.textContent = 'You got ' + vocabSparkState.score + ' / ' + vocabSparkState.total + ' correct this round';
        progressEl.textContent = '';
        nextBtn.textContent = 'Play Again';
        nextBtn.disabled = false;
        nextBtn.dataset.gameAction = 'restart';
        vocabSparkState.phase = 'summary';
    }

    function evaluateVocabSparkAnswer() {
        if (!vocabSparkState || !vocabSparkState.current) {
            return;
        }

        var questionEl = document.getElementById('mini-game-question');
        var feedbackEl = document.getElementById('mini-game-feedback');
        var nextBtn = document.querySelector('.mini-game-next');
        var answerInput = document.getElementById('mini-game-answer');

        if (!questionEl || !feedbackEl || !nextBtn || !answerInput) {
            return;
        }

        var raw = answerInput.value || '';
        var normalized = raw.trim();
        if (!normalized) {
            feedbackEl.textContent = 'Please type the English word matching the definition first.';
            answerInput.focus();
            return;
        }

        var expected = String(vocabSparkState.current.word || '').trim();
        if (normalized.toLowerCase() === expected.toLowerCase()) {
            vocabSparkState.queue.shift();
            vocabSparkState.completed += 1;
            vocabSparkState.score += 1;
            feedbackEl.textContent = '✅ Correct! Moving to the next word.';
            answerInput.value = '';
            answerInput.classList.remove('is-error');

            if (!vocabSparkState.queue.length) {
                renderVocabSparkSummary();
                return;
            }

            setTimeout(function () {
                renderVocabSparkQuestion();
            }, 360);
            return;
        }

        feedbackEl.textContent = '❌ Correct spelling: ' + expected;
        answerInput.classList.add('is-error');
        answerInput.disabled = true;
        nextBtn.disabled = true;
        questionEl.classList.add('reveal');
        questionEl.textContent = 'Correct spelling: ' + expected;
        vocabSparkState.phase = 'revealing';

        clearVocabSparkRevealTimer();
        vocabSparkState.revealTimer = setTimeout(function () {
            if (!vocabSparkState || vocabSparkState.phase === 'summary') {
                return;
            }

            questionEl.textContent = vocabSparkState.current.meaning;
            questionEl.classList.remove('reveal');
            answerInput.disabled = false;
            answerInput.value = '';
            answerInput.classList.remove('is-error');
            answerInput.focus();
            feedbackEl.textContent = 'Try again to lock in the spelling.';
            nextBtn.disabled = false;
            vocabSparkState.phase = 'answering';
        }, 3000);
    }

    function handleMiniGameNext(action) {
        if (action === 'restart') {
            startVocabSparkGame();
            return;
        }

        if (!vocabSparkState) {
            return;
        }

        if (vocabSparkState.phase === 'summary') {
            startVocabSparkGame();
            return;
        }

        if (vocabSparkState.phase === 'revealing') {
            return;
        }

        evaluateVocabSparkAnswer();
    }

    function closeMiniGame() {
        var modal = document.getElementById('mini-game-modal');
        if (!modal) {
            return;
        }

        clearVocabSparkRevealTimer();
        modal.classList.remove('active');
        modal.setAttribute('hidden', 'hidden');

        var questionEl = document.getElementById('mini-game-question');
        var feedbackEl = document.getElementById('mini-game-feedback');
        var progressEl = document.getElementById('mini-game-progress');
        var inputWrapper = document.getElementById('mini-game-input-wrapper');
        var answerInput = document.getElementById('mini-game-answer');

        if (questionEl) {
            questionEl.textContent = 'Ready to spark your vocabulary?';
            questionEl.classList.remove('reveal');
        }
        if (feedbackEl) {
            feedbackEl.textContent = '';
        }
        if (progressEl) {
            progressEl.textContent = '';
        }
        if (inputWrapper) {
            inputWrapper.classList.remove('hidden');
        }
        if (answerInput) {
            answerInput.value = '';
            answerInput.disabled = false;
            answerInput.classList.remove('is-error');
        }

        vocabSparkState = null;
    }

    function bindMiniGameModal() {
        var modal = document.getElementById('mini-game-modal');
        if (!modal) {
            return;
        }

        modal.addEventListener('click', function (event) {
            if (event.target === modal) {
                closeMiniGame();
                return;
            }

            var control = event.target.closest('[data-game-action]');
            if (control) {
                event.preventDefault();
                var action = control.dataset.gameAction;
                if (action === 'close') {
                    closeMiniGame();
                    return;
                }
                handleMiniGameNext(action);
            }
        });

        ensureVocabSparkInputBindings();
    }

    async function launchMiniGame(gameId) {
        if (gameId === 'vocab-spark') {
            await startVocabSparkGame();
            return;
        }

        if (typeof global.showMessage === 'function') {
            global.showMessage('Mini-game coming soon. Stay tuned!', 'info');
        }
    }

    function init() {
        bindMiniGameModal();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    global.__legacyLaunchMiniGame = launchMiniGame;
    global.launchMiniGame = launchMiniGame;
    global.VocabSparkGame = {
        start: startVocabSparkGame,
        close: closeMiniGame
    };
})(typeof window !== 'undefined' ? window : this);
