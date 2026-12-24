/**
 * SpellingErrorCollector - Spelling Error Collection Component
 * 
 * Features:
 * 1. Detect spelling errors in listening gap-fill questions
 * 2. Collect misspelled words and save them to vocabulary lists
 * 3. Manage multiple vocabulary lists (P1, P4, Master)
 * 4. Support error count tracking and deduplication
 * 
 * Data structures:
 * - SpellingError: Individual spelling error record
 * - VocabularyList: Vocabulary list structure
 */

(function() {
    'use strict';

    const PROPER_NOUN_STOPWORDS = new Set([
        'cambridge', 'oxford', 'london', 'sydney', 'melbourne', 'canada', 'australia',
        'britain', 'america', 'europe', 'asia', 'africa', 'nasa', 'nesa', 'ielts'
    ]);

    /**
     * Spelling error record data structure
     * @typedef {Object} SpellingError
     * @property {string} word - Correct word
     * @property {string} userInput - User's misspelled input
     * @property {string} questionId - Question ID
     * @property {string} suiteId - Suite ID (optional)
     * @property {string} examId - Exam ID
     * @property {number} timestamp - Error timestamp
     * @property {number} errorCount - Number of errors
     * @property {string} source - Source identifier ('p1' | 'p4' | 'other')
     * @property {Object} [metadata] - Additional metadata
     * @property {string} [metadata.context] - Context information
     * @property {string} [metadata.difficulty] - Difficulty level
     */

    /**
     * Vocabulary list data structure
     * @typedef {Object} VocabularyList
     * @property {string} id - Unique list ID
     * @property {string} name - List name
     * @property {string} source - Source identifier ('p1' | 'p4' | 'all' | 'user')
     * @property {SpellingError[]} words - Word list
     * @property {number} createdAt - Creation timestamp
     * @property {number} updatedAt - Last updated timestamp
     * @property {Object} stats - Statistics
     * @property {number} stats.totalWords - Total words
     * @property {number} stats.masteredWords - Mastered words
     * @property {number} stats.reviewingWords - Reviewing words
     */

    /**
     * SpellingErrorCollector class
     */
    class SpellingErrorCollector {
        constructor() {
            console.log('[SpellingErrorCollector] Initializing spelling error collector');
            
            // Temporary cache for detected errors
            this.errorCache = new Map();
            
            this.collectionIds = {
                p1: 'spelling-errors-p1',
                p4: 'spelling-errors-p4',
                master: 'spelling-errors-master',
                custom: 'custom'
            };

            this.lexiconCache = null;
            this.lexiconLoadingPromise = null;
            
            // Initialization complete flag
            this.initialized = false;
            
            // Run initialization
            this.init();
        }

        /**
         * Initialize component
         */
        async init() {
            try {
                if (!window.AppData || !window.AppData.vocab) throw new Error('AppData.vocab is unavailable');
                await window.AppData.ready;
                this.initialized = true;
                console.log('[SpellingErrorCollector] Initialization complete');
            } catch (error) {
                console.error('[SpellingErrorCollector] Initialization failed:', error);
                this.initialized = false;
            }
        }

        /**
         * Ensure initialization is complete
         * @returns {Promise<void>}
         */
        async ensureInitialized() {
            if (this.initialized) {
                return;
            }
            
            // Wait for initialization to complete
            let attempts = 0;
            while (!this.initialized && attempts < 50) {
                await new Promise(resolve => setTimeout(resolve, 100));
                attempts++;
            }
            
            if (!this.initialized) {
                throw new Error('SpellingErrorCollector initialization timed out');
            }
        }

        /**
         * Detect source (p1 or p4) from examId
         * @param {string} examId - Exam ID
         * @returns {string} Source identifier ('p1' | 'p4' | 'other')
         */
        detectSource(examId) {
            if (!examId || typeof examId !== 'string') {
                return 'other';
            }
            
            const lowerExamId = examId.toLowerCase();
            
            // Detect P1
            if (lowerExamId.includes('p1') || lowerExamId.includes('part1') || lowerExamId.includes('part-1')) {
                return 'p1';
            }
            
            // Detect P4
            if (lowerExamId.includes('p4') || lowerExamId.includes('part4') || lowerExamId.includes('part-4')) {
                return 'p4';
            }
            
            // Detect P1/P4 in path
            if (lowerExamId.includes('100 p1') || lowerExamId.includes('100p1')) {
                return 'p1';
            }
            
            if (lowerExamId.includes('100 p4') || lowerExamId.includes('100p4')) {
                return 'p4';
            }
            
            return 'other';
        }

        /**
         * Create an empty vocabulary list
         * @param {string} listId - Vocabulary list ID
         * @param {string} source - Source identifier
         * @returns {VocabularyList} Newly created vocabulary list object
         */
        createEmptyList(listId, source) {
            const names = {
                p1: 'P1 Spelling Errors',
                p4: 'P4 Spelling Errors',
                master: 'All Spelling Errors',
                custom: 'Custom Wordlist'
            };
            
            return {
                id: listId,
                name: names[listId] || names[source] || 'Wordlist',
                source: source,
                words: [],
                createdAt: Date.now(),
                updatedAt: Date.now(),
                stats: {
                    totalWords: 0,
                    masteredWords: 0,
                    reviewingWords: 0
                }
            };
        }

        normalizeListSource(listId, fallback) {
            if (listId === 'master') {
                return 'all';
            }
            if (listId === 'p1' || listId === 'p4' || listId === 'custom') {
                return listId;
            }
            return fallback || 'other';
        }

        normalizeVocabListShape(rawList, listId, source) {
            const normalizedSource = this.normalizeListSource(listId, source);
            const base = this.createEmptyList(listId, normalizedSource);

            if (Array.isArray(rawList)) {
                return {
                    ...base,
                    words: rawList.filter((entry) => entry && typeof entry === 'object'),
                    updatedAt: Date.now()
                };
            }

            if (!rawList || typeof rawList !== 'object') {
                return null;
            }

            const words = Array.isArray(rawList.words)
                ? rawList.words.filter((entry) => entry && typeof entry === 'object')
                : [];

            return {
                ...base,
                ...rawList,
                id: listId,
                source: rawList.source || normalizedSource,
                words,
                stats: {
                    ...base.stats,
                    ...(rawList.stats && typeof rawList.stats === 'object' ? rawList.stats : {}),
                    totalWords: words.length
                }
            };
        }

        normalizeLexiconLookupKey(word) {
            return String(word || '').trim().toLowerCase().replace(/[^a-z'-]+/g, '');
        }

        getEmbeddedLexicon() {
            const embedded = window.__EMBEDDED_WORDLISTS__;
            return embedded && Array.isArray(embedded.ielts_core)
                ? embedded.ielts_core
                : [];
        }

        resolveAssetUrl(relativePath) {
            const fallback = relativePath;
            if (typeof document === 'undefined') {
                return fallback;
            }

            const scripts = Array.from(document.querySelectorAll('script[src]'));
            const ownerScript = document.currentScript || scripts.find((script) => {
                const src = script.getAttribute('src') || '';
                return /(?:js\/bundles\/|js\\bundles\\|js\/app\/|js\\app\\)/i.test(src);
            });
            const src = ownerScript && (ownerScript.src || ownerScript.getAttribute('src'));
            if (!src) {
                return fallback;
            }

            try {
                const markerIndex = src.search(/\/js\/(?:bundles|app)\//i);
                if (markerIndex !== -1) {
                    const root = src.slice(0, markerIndex + 1);
                    return new URL(relativePath, root).href;
                }
                return new URL(relativePath, document.baseURI || window.location.href).href;
            } catch (_) {
                return fallback;
            }
        }

        async fetchJson(url) {
            if (typeof fetch !== 'function') {
                throw new Error('fetch_unavailable');
            }
            const response = await fetch(url, { cache: 'no-store' });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            return response.json();
        }

        readJsonViaXHR(url) {
            return new Promise((resolve, reject) => {
                if (typeof XMLHttpRequest === 'undefined') {
                    reject(new Error('xhr_unavailable'));
                    return;
                }
                try {
                    const xhr = new XMLHttpRequest();
                    xhr.open('GET', url, true);
                    xhr.overrideMimeType('application/json');
                    xhr.onreadystatechange = () => {
                        if (xhr.readyState !== 4) {
                            return;
                        }
                        const isSuccess = (xhr.status >= 200 && xhr.status < 300) || xhr.status === 0;
                        if (!isSuccess) {
                            reject(new Error(`HTTP ${xhr.status}`));
                            return;
                        }
                        try {
                            resolve(JSON.parse(xhr.responseText));
                        } catch (error) {
                            reject(error);
                        }
                    };
                    xhr.onerror = () => reject(new Error('xhr_network_error'));
                    xhr.send();
                } catch (error) {
                    reject(error);
                }
            });
        }

        async ensureCoreLexicon() {
            const embedded = this.getEmbeddedLexicon();
            if (embedded.length) {
                this.lexiconCache = embedded;
                return embedded;
            }
            if (Array.isArray(this.lexiconCache)) {
                return this.lexiconCache;
            }
            if (this.lexiconLoadingPromise) {
                return this.lexiconLoadingPromise;
            }

            this.lexiconLoadingPromise = (async () => {
                const url = this.resolveAssetUrl('assets/wordlists/ielts_core.json');
                try {
                    const payload = await this.fetchJson(url);
                    this.lexiconCache = Array.isArray(payload) ? payload : [];
                } catch (fetchError) {
                    try {
                        const payload = await this.readJsonViaXHR(url);
                        this.lexiconCache = Array.isArray(payload) ? payload : [];
                    } catch (xhrError) {
                        console.warn('[SpellingErrorCollector] Failed to load core lexicon; using placeholder definitions:', xhrError.message || fetchError.message || xhrError);
                        this.lexiconCache = [];
                    }
                } finally {
                    this.lexiconLoadingPromise = null;
                }
                return this.lexiconCache;
            })();

            return this.lexiconLoadingPromise;
        }

        findLexiconEntry(word) {
            const key = this.normalizeLexiconLookupKey(word);
            if (!key) {
                return null;
            }
            const sources = [this.getEmbeddedLexicon(), this.lexiconCache];
            for (const source of sources) {
                if (!Array.isArray(source) || !source.length) {
                    continue;
                }
                const found = source.find((entry) => (
                    entry
                    && typeof entry.word === 'string'
                    && this.normalizeLexiconLookupKey(entry.word) === key
                    && typeof entry.meaning === 'string'
                    && entry.meaning.trim()
                ));
                if (found) {
                    return found;
                }
            }
            return null;
        }

        buildSpellingNote(entry, errorCount) {
            const userInput = entry && entry.userInput ? String(entry.userInput).trim() : '(not recorded)';
            let note = `You spelled: ${userInput}`;
            if (errorCount > 1) {
                note += ` (${errorCount} mistakes)`;
            }
            return note;
        }

        buildSourceNote(entry) {
            const sourceParts = [];
            if (entry && entry.examId) {
                sourceParts.push(`Source: ${entry.examId}`);
            }
            if (entry && entry.questionId) {
                sourceParts.push(`Question ${entry.questionId}`);
            }
            return sourceParts.join(' - ');
        }

        isGeneratedSpellingNote(note) {
            return typeof note === 'string' && note.trim().startsWith('You spelled:');
        }

        buildVocabEntryFromError(error, existing, listSource) {
            if (!error || typeof error !== 'object') {
                return null;
            }
            const word = typeof error.word === 'string' ? error.word.trim() : '';
            if (!word) {
                return null;
            }

            const incomingCount = Math.max(1, Number(error.errorCount) || 1);
            const existingCount = existing ? Math.max(0, Number(existing.errorCount) || 0) : 0;
            const errorCount = existing ? existingCount + incomingCount : incomingCount;
            const timestamp = error.timestamp || Date.now();
            const lexiconEntry = this.findLexiconEntry(word);
            const existingMeaning = existing && typeof existing.meaning === 'string' ? existing.meaning.trim() : '';
            const errorMeaning = typeof error.meaning === 'string' ? error.meaning.trim() : '';
            const meaning = lexiconEntry && typeof lexiconEntry.meaning === 'string' && lexiconEntry.meaning.trim()
                ? lexiconEntry.meaning.trim()
                : (errorMeaning || existingMeaning || 'No definition available');
            const example = lexiconEntry && typeof lexiconEntry.example === 'string' && lexiconEntry.example.trim()
                ? lexiconEntry.example.trim()
                : (error.example || existing?.example || this.buildSourceNote(error));
            const spellingNote = this.buildSpellingNote({ ...existing, ...error }, errorCount);
            const sourceNote = this.buildSourceNote(error);
            const existingNote = existing && typeof existing.note === 'string' ? existing.note.trim() : '';
            const noteParts = [spellingNote, sourceNote];
            if (existingNote && !this.isGeneratedSpellingNote(existingNote) && !noteParts.includes(existingNote)) {
                noteParts.push(existingNote);
            }
            const normalizedWord = this.normalizeLexiconLookupKey(word) || word.toLowerCase();
            const source = error.source || existing?.source || listSource || 'other';

            return {
                ...(existing || {}),
                ...error,
                id: existing?.id || error.id || `spelling-${source}-${normalizedWord}`,
                word,
                meaning,
                example,
                note: noteParts.filter(Boolean).join('; '),
                spellingNote,
                source,
                errorCount,
                timestamp,
                easeFactor: existing?.easeFactor ?? error.easeFactor ?? null,
                interval: existing?.interval ?? error.interval ?? 1,
                repetitions: existing?.repetitions ?? error.repetitions ?? 0,
                intraCycles: existing?.intraCycles ?? error.intraCycles ?? 0,
                correctCount: existing?.correctCount ?? error.correctCount ?? 0,
                lastReviewed: existing?.lastReviewed ?? error.lastReviewed ?? null,
                nextReview: existing?.nextReview ?? error.nextReview ?? null,
                createdAt: existing?.createdAt || error.createdAt || new Date(timestamp).toISOString(),
                updatedAt: new Date().toISOString()
            };
        }

        /**
         * Load vocabulary list
         * @param {string} listId - Vocabulary list ID
         * @returns {Promise<VocabularyList|null>} Vocabulary list object or null
         */
        async loadVocabList(listId) {
            try {
                await this.ensureInitialized();
                
                const collectionId = this.collectionIds[listId] || listId;
                const collections = await window.AppData.vocab.listCollections();
                const list = collections[collectionId];
                const normalizedList = this.normalizeVocabListShape(list, listId, listId);
                
                if (normalizedList) {
                    console.log(`[SpellingErrorCollector] Loaded vocabulary list: ${listId}, words: ${normalizedList.words.length}`);
                    return normalizedList;
                }
                
                console.log(`[SpellingErrorCollector] Vocabulary list not found: ${listId}`);
                return null;
            } catch (error) {
                console.error(`[SpellingErrorCollector] Failed to load vocabulary list: ${listId}`, error);
                throw error;
            }
        }

        /**
         * Save vocabulary list
         * @param {VocabularyList} vocabList - Vocabulary list object
         * @returns {Promise<boolean>} Whether save succeeded
         */
        async saveVocabList(vocabList) {
            try {
                await this.ensureInitialized();
                vocabList = this.prepareVocabList(vocabList);
                if (!vocabList) return false;
                const collectionId = this.collectionIds[vocabList.id] || vocabList.id;
                await window.AppData.vocab.saveCollection(collectionId, vocabList);
                console.log(`[SpellingErrorCollector] Saved vocabulary list: ${vocabList.id}, words: ${vocabList.words.length}`);
                
                return true;
            } catch (error) {
                console.error('[SpellingErrorCollector] Failed to save vocabulary list:', error);
                return false;
            }
        }

        prepareVocabList(vocabList) {
            if (!vocabList || !vocabList.id) {
                console.error('[SpellingErrorCollector] Invalid vocabulary list object');
                return null;
            }
            if (!Array.isArray(vocabList.words)) vocabList.words = [];
            const normalized = this.normalizeVocabListShape(vocabList, vocabList.id, vocabList.source) || vocabList;
            normalized.stats = normalized.stats || {};
            normalized.stats.totalWords = normalized.words.length;
            normalized.updatedAt = Date.now();
            return normalized;
        }

        /**
         * Get word count for a vocabulary list
         * @param {string} listId - Vocabulary list ID
         * @returns {Promise<number>} Word count
         */
        async getWordCount(listId) {
            try {
                const list = await this.loadVocabList(listId);
                return list ? list.words.length : 0;
            } catch (error) {
                console.error(`[SpellingErrorCollector] Failed to get word count: ${listId}`, error);
                throw error;
            }
        }

        /**
         * Detect spelling errors from an answer comparison map
         * @param {Object} answerComparison - Answer comparison map: { questionId: { userAnswer, correctAnswer, isCorrect } }
         * @param {string} suiteId - Suite ID (optional)
         * @param {string} examId - Exam ID
         * @returns {SpellingError[]} Array of detected spelling errors
         */
        detectErrors(answerComparison, suiteId, examId) {
            console.log('[SpellingErrorCollector] Detecting spelling errors');

            if (!answerComparison || typeof answerComparison !== 'object') {
                console.warn('[SpellingErrorCollector] Invalid answer comparison object');
                return [];
            }

            const errors = [];
            const source = this.detectSource(examId);

            // Iterate over all answer comparisons
            for (const [questionId, comparison] of Object.entries(answerComparison)) {
                // Skip correct answers
                if (comparison.isCorrect) {
                    continue;
                }

                const detected = this.findSpellingError(comparison);
                if (detected) {
                    const error = {
                        word: detected.word,
                        userInput: detected.userInput,
                        questionId: questionId,
                        suiteId: suiteId || null,
                        examId: examId,
                        timestamp: Date.now(),
                        errorCount: 1,
                        source: source,
                        acceptedAnswers: detected.acceptedAnswers,
                        canonicalAnswer: detected.canonicalAnswer,
                        reasonCode: detected.reasonCode,
                        confidence: detected.confidence,
                        tokenIndex: detected.tokenIndex,
                        metadata: {
                            comparisonMode: detected.mode,
                            correctAnswer: comparison.correctAnswer
                        }
                    };

                    errors.push(error);
                    console.log(`[SpellingErrorCollector] Detected spelling error: ${questionId} - "${detected.userInput}" -> "${detected.word}"`);
                }
            }

            console.log(`[SpellingErrorCollector] Detection complete: found ${errors.length} spelling errors`);
            return errors;
        }

        /**
         * Determine whether an answer comparison represents a spelling error
         * @param {Object} comparison - Answer comparison object { userAnswer, correctAnswer, isCorrect }
         * @returns {boolean} True if it is a spelling error
         */
        isSpellingError(comparison) {
            return !!this.findSpellingError(comparison);
        }

        findSpellingError(comparison) {
            if (!comparison || comparison.isCorrect) {
                return false;
            }

            const { userAnswer, correctAnswer } = comparison;
            if (!userAnswer || !correctAnswer) {
                return null;
            }

            const userTokens = this.extractAnswerTokens(userAnswer);
            if (!userTokens.length) {
                return null;
            }

            const candidates = this.extractAcceptedAnswers(comparison);
            for (const candidate of candidates) {
                const correctTokens = this.extractAnswerTokens(candidate);
                if (!correctTokens.length) {
                    continue;
                }

                const tokenMatch = this.matchSpellingTokens(userTokens, correctTokens);
                if (tokenMatch) {
                    return {
                        word: tokenMatch.correctToken,
                        userInput: tokenMatch.userToken,
                        acceptedAnswers: candidates,
                        canonicalAnswer: candidate,
                        reasonCode: tokenMatch.reasonCode,
                        confidence: tokenMatch.confidence,
                        tokenIndex: tokenMatch.tokenIndex,
                        mode: correctTokens.length > 1 ? 'phrase-token' : 'single-token'
                    };
                }
            }

            return null;
        }

        extractAcceptedAnswers(comparison) {
            if (!comparison || typeof comparison !== 'object') {
                return [];
            }

            const rawCandidates = [];
            if (Array.isArray(comparison.acceptedAnswers)) {
                rawCandidates.push(...comparison.acceptedAnswers);
            }
            if (comparison.correctAnswer != null) {
                rawCandidates.push(comparison.correctAnswer);
            }

            const candidates = [];
            rawCandidates.forEach((raw) => {
                if (raw == null) {
                    return;
                }
                if (Array.isArray(raw)) {
                    raw.forEach((item) => rawCandidates.push(item));
                    return;
                }
                String(raw)
                    .split(/\s*(?:\/|\||;)\s*/)
                    .forEach((part) => {
                        const cleaned = this.cleanAnswerText(part);
                        if (cleaned && !candidates.some((existing) => existing.toLowerCase() === cleaned.toLowerCase())) {
                            candidates.push(cleaned);
                        }
                    });
            });

            return candidates;
        }

        cleanAnswerText(text) {
            if (text == null) {
                return '';
            }
            return String(text)
                .replace(/[“”]/g, '"')
                .replace(/[‘’]/g, "'")
                .replace(/[—–]/g, '-')
                .replace(/\s+/g, ' ')
                .replace(/^[\s"'.,;:!?()[\]{}]+|[\s"'.,;:!?()[\]{}]+$/g, '')
                .trim();
        }

        normalizeToken(token) {
            return this.cleanAnswerText(token)
                .toLowerCase()
                .replace(/^[^a-z]+|[^a-z]+$/g, '')
                .replace(/[^a-z'-]/g, '');
        }

        extractAnswerTokens(text) {
            const cleaned = this.cleanAnswerText(text);
            if (!cleaned) {
                return [];
            }
            return cleaned
                .split(/[\s,]+/)
                .map((token) => this.cleanAnswerText(token))
                .filter((token) => this.isLearningWord(token));
        }

        isLearningWord(text) {
            if (!this.isWord(text)) {
                return false;
            }
            const trimmed = this.cleanAnswerText(text);
            const lettersOnly = trimmed.replace(/[^A-Za-z]/g, '');
            if (!lettersOnly) {
                return false;
            }
            if (/^[A-Z]{2,4}$/.test(lettersOnly)) {
                return false;
            }
            return true;
        }

        hasEmbeddedLexicon() {
            const embedded = window.__EMBEDDED_WORDLISTS__;
            return !!(embedded && Array.isArray(embedded.ielts_core) && embedded.ielts_core.length);
        }

        isKnownLexiconWord(text) {
            const token = this.normalizeToken(text);
            if (!token) {
                return false;
            }
            const embedded = window.__EMBEDDED_WORDLISTS__;
            const wordlist = embedded && Array.isArray(embedded.ielts_core) ? embedded.ielts_core : [];
            return wordlist.some((entry) => {
                if (!entry || typeof entry.word !== 'string') {
                    return false;
                }
                return this.normalizeToken(entry.word) === token;
            });
        }

        isAcronymToken(text) {
            const lettersOnly = this.cleanAnswerText(text).replace(/[^A-Za-z]/g, '');
            return /^[A-Z]{2,}$/.test(lettersOnly);
        }

        isLikelyProperNounAnswer(text) {
            const cleaned = this.cleanAnswerText(text);
            const token = this.normalizeToken(cleaned);
            if (!cleaned || !token) {
                return false;
            }
            if (PROPER_NOUN_STOPWORDS.has(token)) {
                return true;
            }
            if (!/^[A-Z][a-z]+(?:[-'][A-Z]?[a-z]+)*$/.test(cleaned)) {
                return false;
            }
            if (this.isKnownLexiconWord(cleaned)) {
                return false;
            }
            return this.hasEmbeddedLexicon();
        }

        matchSpellingTokens(userTokens, correctTokens) {
            if (!Array.isArray(userTokens) || !Array.isArray(correctTokens)) {
                return null;
            }

            const limit = Math.min(userTokens.length, correctTokens.length);
            for (let i = 0; i < limit; i++) {
                const userToken = userTokens[i];
                const correctToken = correctTokens[i];
                if (this.normalizeToken(userToken) === this.normalizeToken(correctToken)) {
                    continue;
                }
                const analysis = this.analyzeTokenSimilarity(userToken, correctToken);
                if (analysis && analysis.isSimilar) {
                    return {
                        userToken,
                        correctToken,
                        tokenIndex: i,
                        reasonCode: analysis.reasonCode,
                        confidence: analysis.confidence
                    };
                }
            }

            if (correctTokens.length === 1) {
                const correctToken = correctTokens[0];
                for (let i = 0; i < userTokens.length; i++) {
                    const userToken = userTokens[i];
                    if (this.normalizeToken(userToken) === this.normalizeToken(correctToken)) {
                        continue;
                    }
                    const analysis = this.analyzeTokenSimilarity(userToken, correctToken);
                    if (analysis && analysis.isSimilar) {
                        return {
                            userToken,
                            correctToken,
                            tokenIndex: i,
                            reasonCode: analysis.reasonCode,
                            confidence: analysis.confidence
                        };
                    }
                }
            }

            return null;
        }

        /**
         * Determine whether text is a single vocabulary word
         * Excludes numbers, long phrases, special symbols, etc.
         * @param {string} text - Text to check
         * @returns {boolean} True if text is a word
         */
        isWord(text) {
            // Empty value check
            if (!text || typeof text !== 'string') {
                return false;
            }
            
            const trimmed = text.trim();
            
            // Empty string
            if (!trimmed) {
                return false;
            }
            
            // Exclude pure numbers
            if (/^\d+$/.test(trimmed)) {
                return false;
            }
            
            // Exclude date formats (e.g. "2023-01-01", "01/01/2023")
            if (/^\d{1,4}[-/]\d{1,2}[-/]\d{1,4}$/.test(trimmed)) {
                return false;
            }
            
            // Exclude time formats (e.g. "10:30", "10:30:45")
            if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(trimmed)) {
                return false;
            }
            
            // Exclude long phrases (more than 3 words)
            const words = trimmed.split(/\s+/);
            if (words.length > 3) {
                return false;
            }
            
            // Exclude text with special symbols (allow hyphens and apostrophes)
            if (/[^a-zA-Z\s'-]/.test(trimmed)) {
                return false;
            }
            
            // Exclude overly short text (fewer than 2 characters)
            if (trimmed.length < 2) {
                return false;
            }
            
            // Exclude overly long text (more than 50 characters, likely a sentence)
            if (trimmed.length > 50) {
                return false;
            }
            
            // Must contain at least one letter
            if (!/[a-zA-Z]/.test(trimmed)) {
                return false;
            }
            
            // Passed all checks; treat as a word
            return true;
        }

        /**
         * Check spelling similarity
         * Uses edit distance to determine whether two words are spelled similarly
         * @param {string} input - User input
         * @param {string} correct - Correct answer
         * @returns {boolean} True if spellings are similar
         */
        isSimilarSpelling(input, correct) {
            const analysis = this.analyzeTokenSimilarity(input, correct);
            return !!(analysis && analysis.isSimilar);
        }

        analyzeTokenSimilarity(input, correct) {
            if (!input || !correct) {
                return null;
            }

            const inputNorm = this.normalizeToken(input);
            const correctNorm = this.normalizeToken(correct);
            if (!inputNorm || !correctNorm) {
                return null;
            }

            if (this.isAcronymToken(correct) || this.isLikelyProperNounAnswer(correct)) {
                return null;
            }

            if (inputNorm === correctNorm) {
                return {
                    isSimilar: true,
                    reasonCode: this.cleanAnswerText(input) === this.cleanAnswerText(correct) ? 'same' : 'case_or_punctuation',
                    confidence: 0.99
                };
            }

            if (this.isLikelyInflectionVariant(inputNorm, correctNorm)) {
                return null;
            }

            const distance = this.damerauLevenshteinDistance(inputNorm, correctNorm);
            const maxLen = Math.max(inputNorm.length, correctNorm.length);
            if (maxLen === 0) {
                return null;
            }

            const similarity = 1 - (distance / maxLen);
            const threshold = this.resolveSimilarityThreshold(maxLen);
            const isSimilar = similarity >= threshold;
            if (isSimilar) {
                console.log(`[SpellingErrorCollector] Similar spelling: "${input}" vs "${correct}", similarity: ${(similarity * 100).toFixed(1)}%`);
                return {
                    isSimilar: true,
                    reasonCode: this.isAdjacentTransposition(inputNorm, correctNorm) ? 'transpose' : 'edit',
                    confidence: Number(similarity.toFixed(3))
                };
            }

            return null;
        }

        resolveSimilarityThreshold(length) {
            if (length <= 3) {
                return 1;
            }
            if (length <= 5) {
                return 0.78;
            }
            if (length <= 8) {
                return 0.75;
            }
            return 0.8;
        }

        isLikelyInflectionVariant(inputNorm, correctNorm) {
            const pair = [inputNorm, correctNorm].sort((a, b) => a.length - b.length);
            const shorter = pair[0];
            const longer = pair[1];
            if (!shorter || !longer || shorter === longer) {
                return false;
            }
            const suffixes = ['s', 'es', 'ed', 'ing'];
            if (suffixes.some((suffix) => longer === shorter + suffix)) {
                return true;
            }
            if (shorter.endsWith('y') && longer === shorter.slice(0, -1) + 'ies') {
                return true;
            }
            if (shorter.endsWith('e') && longer === shorter + 'd') {
                return true;
            }
            if (shorter.endsWith('e') && longer === shorter.slice(0, -1) + 'ing') {
                return true;
            }
            if (shorter.endsWith('is') && longer === shorter.slice(0, -2) + 'es') {
                return true;
            }
            return false;
        }

        isAdjacentTransposition(inputNorm, correctNorm) {
            if (!inputNorm || !correctNorm || inputNorm.length !== correctNorm.length) {
                return false;
            }
            const diff = [];
            for (let i = 0; i < inputNorm.length; i++) {
                if (inputNorm[i] !== correctNorm[i]) {
                    diff.push(i);
                    if (diff.length > 2) {
                        return false;
                    }
                }
            }
            if (diff.length !== 2 || diff[1] !== diff[0] + 1) {
                return false;
            }
            const first = diff[0];
            const second = diff[1];
            return inputNorm[first] === correctNorm[second]
                && inputNorm[second] === correctNorm[first];
        }

        /**
         * Compute the Levenshtein edit distance between two strings.
         * Edit distance is the minimum number of single-character edits
         * (insertions, deletions, or substitutions) required to transform one string into another.
         * 
         * @param {string} a - First string
         * @param {string} b - Second string
         * @returns {number} Edit distance
         */
        levenshteinDistance(a, b) {
            // Edge cases
            if (!a) return b ? b.length : 0;
            if (!b) return a.length;
            
            const aLen = a.length;
            const bLen = b.length;
            
            // Create distance matrix
            // matrix[i][j] is the edit distance from a[0..i-1] to b[0..j-1]
            const matrix = [];
            
            // Initialize first column (empty string to prefixes of b)
            for (let i = 0; i <= bLen; i++) {
                matrix[i] = [i];
            }
            
            // Initialize first row (empty string to prefixes of a)
            for (let j = 0; j <= aLen; j++) {
                matrix[0][j] = j;
            }
            
            // Fill matrix
            for (let i = 1; i <= bLen; i++) {
                for (let j = 1; j <= aLen; j++) {
                    // No operation needed when characters match
                    if (b.charAt(i - 1) === a.charAt(j - 1)) {
                        matrix[i][j] = matrix[i - 1][j - 1];
                    } else {
                        // Take minimum of the three operations
                        matrix[i][j] = Math.min(
                            matrix[i - 1][j - 1] + 1, // substitution
                            matrix[i][j - 1] + 1,     // insertion
                            matrix[i - 1][j] + 1      // deletion
                        );
                    }
                }
            }
            
            // Return bottom-right cell, the edit distance for the full strings
            return matrix[bLen][aLen];
        }

        damerauLevenshteinDistance(a, b) {
            if (!a) return b ? b.length : 0;
            if (!b) return a.length;

            const aLen = a.length;
            const bLen = b.length;
            const matrix = Array.from({ length: aLen + 1 }, () => Array(bLen + 1).fill(0));

            for (let i = 0; i <= aLen; i++) {
                matrix[i][0] = i;
            }
            for (let j = 0; j <= bLen; j++) {
                matrix[0][j] = j;
            }

            for (let i = 1; i <= aLen; i++) {
                for (let j = 1; j <= bLen; j++) {
                    const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j - 1] + cost
                    );
                    if (
                        i > 1
                        && j > 1
                        && a[i - 1] === b[j - 2]
                        && a[i - 2] === b[j - 1]
                    ) {
                        matrix[i][j] = Math.min(matrix[i][j], matrix[i - 2][j - 2] + 1);
                    }
                }
            }

            return matrix[aLen][bLen];
        }

        /**
         * Save spelling errors to vocabulary lists
         * @param {SpellingError[]} errors - Array of errors
         * @returns {Promise<boolean>} Whether save succeeded
         */
        async saveErrors(errors) {
            console.log('[SpellingErrorCollector] Saving spelling errors');
            
            if (!errors || !Array.isArray(errors) || errors.length === 0) {
                console.log('[SpellingErrorCollector] No errors to save');
                return true;
            }
            
            try {
                await this.ensureInitialized();
                await this.ensureCoreLexicon();
                const errorsBySource = this.groupErrorsBySource(errors);
                const pendingCollections = {};
                for (const [source, sourceErrors] of Object.entries(errorsBySource)) {
                    let vocabList = await this.loadVocabList(source);
                    if (!vocabList) vocabList = this.createEmptyList(source, source);
                    this.mergeErrorsToList(vocabList, sourceErrors);
                    const prepared = this.prepareVocabList(vocabList);
                    if (!prepared) throw new Error(`Failed to prepare ${source} spelling error list`);
                    pendingCollections[this.collectionIds[source] || source] = prepared;
                }

                let masterList = await this.loadVocabList('master');
                if (!masterList) masterList = this.createEmptyList('master', 'all');
                this.mergeErrorsToList(masterList, errors);
                const preparedMaster = this.prepareVocabList(masterList);
                if (!preparedMaster) throw new Error('Failed to prepare master spelling error list');
                pendingCollections[this.collectionIds.master] = preparedMaster;

                await window.AppData.vocab.saveCollections(pendingCollections);
                
                console.log(`[SpellingErrorCollector] Saved ${errors.length} spelling errors`);
                return true;
            } catch (error) {
                console.error('[SpellingErrorCollector] Failed to save errors:', error);
                return false;
            }
        }

        /**
         * Group errors by source
         * @param {SpellingError[]} errors - Array of errors
         * @returns {Object} Grouped errors { source: errors[] }
         */
        groupErrorsBySource(errors) {
            const grouped = {};
            
            for (const error of errors) {
                const source = error.source || 'other';
                if (!grouped[source]) {
                    grouped[source] = [];
                }
                grouped[source].push(error);
            }
            
            return grouped;
        }

        /**
         * Save errors to the vocabulary list for a specific source
         * @param {string} source - Source identifier ('p1' | 'p4' | 'other')
         * @param {SpellingError[]} errors - Array of errors
         * @returns {Promise<boolean>} Whether save succeeded
         */
        async saveErrorsToList(source, errors) {
            if (!errors || errors.length === 0) {
                return true;
            }
            
            const listId = source; // 'p1' or 'p4'
            
            // Load existing list
            let vocabList = await this.loadVocabList(listId);
            
            // Create new list if it does not exist
            if (!vocabList) {
                vocabList = this.createEmptyList(listId, source);
                console.log(`[SpellingErrorCollector] Created new vocabulary list: ${listId}`);
            }
            
            // Merge errors into list
            this.mergeErrorsToList(vocabList, errors);
            
            // Save list
            return await this.saveVocabList(vocabList);
        }

        /**
         * Merge errors into a vocabulary list
         * Handles duplicate words and updates error counts
         * @param {VocabularyList} vocabList - Vocabulary list object
         * @param {SpellingError[]} errors - Array of errors
         */
        mergeErrorsToList(vocabList, errors) {
            for (const error of errors) {
                if (!error || typeof error.word !== 'string' || !error.word.trim()) {
                    continue;
                }
                // Normalize word (lowercase)
                const normalizedWord = error.word.toLowerCase().trim();
                
                // Check if the word already exists
                const existingIndex = vocabList.words.findIndex(w => 
                    w && typeof w.word === 'string' && w.word.toLowerCase().trim() === normalizedWord
                );
                
                if (existingIndex !== -1) {
                    // Word exists; update error count and latest details
                    const existing = vocabList.words[existingIndex];
                    vocabList.words[existingIndex] = this.buildVocabEntryFromError(error, existing, vocabList.source);
                    
                    console.log(`[SpellingErrorCollector] Updated existing word: ${error.word}, errorCount: ${vocabList.words[existingIndex].errorCount}`);
                } else {
                    // New word; add to list
                    const entry = this.buildVocabEntryFromError(error, null, vocabList.source);
                    if (!entry) {
                        continue;
                    }
                    vocabList.words.push(entry);
                    
                    console.log(`[SpellingErrorCollector] Added new word: ${error.word}`);
                }
            }
        }

        /**
         * Sync errors to the master vocabulary list
         * The master list contains errors from all sources
         * @param {SpellingError[]} errors - Array of errors
         * @returns {Promise<boolean>} Whether sync succeeded
         */
        async syncToMasterList(errors) {
            if (!errors || errors.length === 0) {
                return true;
            }
            
            console.log('[SpellingErrorCollector] Syncing to master vocabulary list');
            
            const listId = 'master';
            
            // Load master list
            let masterList = await this.loadVocabList(listId);
            
            // Create new list if it does not exist
            if (!masterList) {
                masterList = this.createEmptyList(listId, 'all');
                console.log('[SpellingErrorCollector] Created master vocabulary list');
            }
            
            // Merge all errors
            this.mergeErrorsToList(masterList, errors);
            
            // Save master list
            return await this.saveVocabList(masterList);
        }

        /**
         * Remove a word from a vocabulary list
         * @param {string} listId - Vocabulary list ID
         * @param {string} word - Word to remove
         * @returns {Promise<boolean>} Whether removal succeeded
         */
        async removeWord(listId, word) {
            try {
                const vocabList = await this.loadVocabList(listId);
                
                if (!vocabList) {
                    console.warn(`[SpellingErrorCollector] Vocabulary list not found: ${listId}`);
                    return false;
                }
                
                const normalizedWord = word.toLowerCase().trim();
                const originalLength = vocabList.words.length;
                
                // Filter out the word to remove
                vocabList.words = vocabList.words.filter(w => 
                    w.word.toLowerCase().trim() !== normalizedWord
                );
                
                if (vocabList.words.length < originalLength) {
                    if (!await this.saveVocabList(vocabList)) {
                        return false;
                    }
                    console.log(`[SpellingErrorCollector] Removed word from list ${listId}: ${word}`);
                    return true;
                } else {
                    console.log(`[SpellingErrorCollector] Word not found in list ${listId}: ${word}`);
                    return false;
                }
            } catch (error) {
                console.error('[SpellingErrorCollector] Failed to remove word:', error);
                return false;
            }
        }

        /**
         * Clear a vocabulary list
         * @param {string} listId - Vocabulary list ID
         * @returns {Promise<boolean>} Whether clearing succeeded
         */
        async clearList(listId) {
            try {
                const vocabList = await this.loadVocabList(listId);
                
                if (!vocabList) {
                    console.warn(`[SpellingErrorCollector] Vocabulary list not found: ${listId}`);
                    return false;
                }
                
                vocabList.words = [];
                vocabList.updatedAt = Date.now();
                
                if (!await this.saveVocabList(vocabList)) {
                    return false;
                }
                console.log(`[SpellingErrorCollector] Cleared vocabulary list: ${listId}`);
                
                return true;
            } catch (error) {
                console.error('[SpellingErrorCollector] Failed to clear vocabulary list:', error);
                return false;
            }
        }
    }

    // Export to global scope
    window.SpellingErrorCollector = SpellingErrorCollector;
    
    // Create global instance
    if (!window.spellingErrorCollector) {
        window.spellingErrorCollector = new SpellingErrorCollector();
        console.log('[SpellingErrorCollector] Global instance created');
    }

})();
