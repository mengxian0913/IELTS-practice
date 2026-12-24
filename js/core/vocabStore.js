(function(window) {
    // Vocabulary list metadata configuration
    const VOCAB_LISTS = Object.freeze({
        'default': {
            id: 'default',
            name: 'IELTS Core Wordlist',
            icon: '📚',
            source: 'builtin'
        },
        'spelling-errors-p1': {
            id: 'spelling-errors-p1',
            name: 'P1 Spelling Errors',
            icon: '📝',
            source: 'p1'
        },
        'spelling-errors-p4': {
            id: 'spelling-errors-p4',
            name: 'P4 Spelling Errors',
            icon: '📝',
            source: 'p4'
        },
        'spelling-errors-master': {
            id: 'spelling-errors-master',
            name: 'All Spelling Errors',
            icon: '📚',
            source: 'all'
        },
        'custom': {
            id: 'custom',
            name: 'Custom Wordlist',
            icon: '✏️',
            source: 'user'
        },
        'reading-highlights': {
            id: 'reading-highlights',
            name: 'Reading Highlights',
            icon: '📖',
            source: 'reading-highlight'
        }
    });

    const DEFAULT_CONFIG = Object.freeze({
        dailyNew: 20,
        reviewLimit: 100,
        masteryCount: 4,
        theme: 'auto',
        notify: true
    });

    const DEFAULT_LIST_ID = 'default';
    const DEFAULT_LEXICON_URL = 'assets/wordlists/ielts_core.json';
    const LIST_CACHE_TTL_MS = 5 * 60 * 1000;
    const SPELLING_ERROR_LIST_IDS = new Set(['spelling-errors-p1', 'spelling-errors-p4', 'spelling-errors-master']);
    const CONFIG_LIMITS = Object.freeze({
        dailyNew: { min: 0, max: 200 },
        reviewLimit: { min: 1, max: 300 },
        masteryCount: { min: 1, max: 10 }
    });
    const VALID_THEMES = new Set(['auto', 'light', 'dark']);

    const state = {
        words: [],
        wordIndex: new Map(),
        config: { ...DEFAULT_CONFIG },
        ready: false,
        readyPromise: null,
        readyResolvers: [],
        loadingPromise: null,
        lastLoadSource: 'init',
        activeListId: DEFAULT_LIST_ID,
        listCache: new Map(),
        bundledPhoneticIndex: null,
        commitSubscriptionAttached: false,
        activeRefreshToken: 0
    };

    function cloneValue(value) {
        if (value === undefined) return undefined;
        if (typeof structuredClone === 'function') {
            try { return structuredClone(value); } catch (_) { /* fall through */ }
        }
        return JSON.parse(JSON.stringify(value));
    }

    function emitReady(value) {
        if (state.ready) {
            return;
        }
        state.ready = true;
        while (state.readyResolvers.length) {
            const resolve = state.readyResolvers.shift();
            try {
                resolve(value);
            } catch (error) {
                console.error('[VocabStore] ready resolve failed:', error);
            }
        }
    }

    function ensureReadyPromise() {
        if (!state.readyPromise) {
            state.readyPromise = new Promise((resolve) => {
                state.readyResolvers.push(resolve);
            });
        }
        return state.readyPromise;
    }

    function getNow() {
        return new Date().toISOString();
    }

    function generateId(seed) {
        if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
            var seedStr = seed ? String(seed).trim() : '';
            if (seedStr) {
                var hash = 0;
                for (var i = 0; i < seedStr.length; i++) {
                    hash = ((hash << 5) - hash) + seedStr.charCodeAt(i);
                    hash |= 0;
                }
                return 'word-' + Math.abs(hash).toString(36);
            }
            return crypto.randomUUID();
        }
        const base = seed ? String(seed).trim().toLowerCase().replace(/[^a-z0-9]+/gi, '-') : 'word';
        return `${base}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }

    function normalizePhoneticValue(value) {
        if (typeof value !== 'string') {
            return '';
        }
        return value.trim().replace(/^\/+|\/+$/g, '').trim();
    }

    function normalizePhoneticLookupKey(word) {
        return String(word || '').trim().toLowerCase();
    }

    function getBundledPhonetic(word) {
        if (!state.bundledPhoneticIndex) {
            const index = new Map();
            const embedded = window.__EMBEDDED_WORDLISTS__;
            const entries = embedded && Array.isArray(embedded.ielts_core)
                ? embedded.ielts_core
                : [];
            entries.forEach((entry) => {
                const key = normalizePhoneticLookupKey(entry && entry.word);
                const phonetic = normalizePhoneticValue(entry && entry.phonetic);
                if (key && phonetic && !index.has(key)) {
                    index.set(key, phonetic);
                }
            });
            state.bundledPhoneticIndex = index;
        }
        return state.bundledPhoneticIndex.get(normalizePhoneticLookupKey(word)) || '';
    }

    function getBundledPhoneticEntries() {
        getBundledPhonetic('');
        return Array.from(state.bundledPhoneticIndex.entries()).map(([word, phonetic]) => ({ word, phonetic }));
    }

    function resolveWordPhonetic(record) {
        if (!record || normalizePhoneticValue(record.phonetic)) {
            return record;
        }
        const phonetic = getBundledPhonetic(record.word);
        return phonetic ? { ...record, phonetic } : record;
    }

    function normalizeWordRecord(entry) {
        if (!entry || typeof entry !== 'object') {
            return null;
        }
        const baseWord = typeof entry.word === 'string' ? entry.word.trim() : '';
        const baseMeaning = typeof entry.meaning === 'string' ? entry.meaning.trim() : '';
        if (!baseWord || !baseMeaning) {
            return null;
        }
        const id = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : generateId(baseWord);
        const example = typeof entry.example === 'string' ? entry.example.trim() : '';
        const note = typeof entry.note === 'string' ? entry.note.trim() : '';
        const source = typeof entry.source === 'string' ? entry.source.trim() : '';
        const phonetic = normalizePhoneticValue(entry.phonetic);
        const freq = typeof entry.freq === 'number' && Number.isFinite(entry.freq) ? Math.min(1, Math.max(0, entry.freq)) : null;
        
        // SM-2 fields
        const easeFactor = typeof entry.easeFactor === 'number' && Number.isFinite(entry.easeFactor)
            ? Math.min(3.0, Math.max(1.3, entry.easeFactor))
            : null; // New words have no EF yet
        
        const interval = typeof entry.interval === 'number' && Number.isFinite(entry.interval) && entry.interval >= 0
            ? Math.floor(entry.interval)
            : 1;
        
        const repetitions = typeof entry.repetitions === 'number' && Number.isFinite(entry.repetitions) && entry.repetitions >= 0
            ? Math.floor(entry.repetitions)
            : 0;

        // Intra-session cycle count
        const intraCycles = typeof entry.intraCycles === 'number' && Number.isFinite(entry.intraCycles) && entry.intraCycles >= 0
            ? Math.floor(entry.intraCycles)
            : 0;

        const correctCountValue = Number(entry.correctCount);
        const correctCount = Number.isFinite(correctCountValue) && correctCountValue >= 0 ? Math.floor(correctCountValue) : 0;
        
        const lastReviewed = entry.lastReviewed && !Number.isNaN(new Date(entry.lastReviewed).getTime())
            ? new Date(entry.lastReviewed).toISOString()
            : null;
        const nextReview = entry.nextReview && !Number.isNaN(new Date(entry.nextReview).getTime())
            ? new Date(entry.nextReview).toISOString()
            : null;
        const createdAt = entry.createdAt && !Number.isNaN(new Date(entry.createdAt).getTime())
            ? new Date(entry.createdAt).toISOString()
            : getNow();
        const updatedAt = entry.updatedAt && !Number.isNaN(new Date(entry.updatedAt).getTime())
            ? new Date(entry.updatedAt).toISOString()
            : createdAt;

        const record = {
            id,
            word: baseWord,
            meaning: baseMeaning,
            example,
            note,
            
            // SM-2 fields
            easeFactor,
            interval,
            repetitions,
            intraCycles,
            correctCount,
            
            lastReviewed,
            nextReview,
            createdAt,
            updatedAt
        };
        if (freq !== null) {
            record.freq = freq;
        }
        if (source) {
            record.source = source;
        }
        if (phonetic) {
            record.phonetic = phonetic;
        }
        [
            'userInput',
            'questionId',
            'suiteId',
            'examId',
            'errorCount',
            'timestamp',
            'acceptedAnswers',
            'canonicalAnswer',
            'reasonCode',
            'confidence',
            'tokenIndex',
            'metadata',
            'spellingNote'
        ].forEach((key) => {
            if (entry[key] !== undefined) {
                record[key] = entry[key];
            }
        });
        return record;
    }

    function normalizeLexiconLookupKey(word) {
        return String(word || '').trim().toLowerCase().replace(/[^a-z'-]+/g, '');
    }

    function isSpellingFallbackMeaning(meaning) {
        return typeof meaning === 'string' && meaning.trim().startsWith('You spelled:');
    }

    function isUsableLexiconEntry(entry) {
        return entry
            && typeof entry === 'object'
            && typeof entry.word === 'string'
            && entry.word.trim()
            && typeof entry.meaning === 'string'
            && entry.meaning.trim()
            && !isSpellingFallbackMeaning(entry.meaning);
    }

    function findLexiconEntry(word) {
        const key = normalizeLexiconLookupKey(word);
        if (!key) {
            return null;
        }

        const embedded = window.__EMBEDDED_WORDLISTS__;
        const embeddedCore = embedded && Array.isArray(embedded.ielts_core)
            ? embedded.ielts_core
            : [];
        const cacheDefault = getFreshCachedList(DEFAULT_LIST_ID);
        const cachedWords = cacheDefault && Array.isArray(cacheDefault.words)
            ? cacheDefault.words
            : [];
        const sources = [embeddedCore, cachedWords, state.words];

        for (const source of sources) {
            if (!Array.isArray(source) || !source.length) {
                continue;
            }
            const found = source.find((entry) => (
                isUsableLexiconEntry(entry)
                && normalizeLexiconLookupKey(entry.word) === key
            ));
            if (found) {
                return found;
            }
        }

        return null;
    }

    function rebuildIndex() {
        state.wordIndex = new Map();
        state.words.forEach((word) => {
            state.wordIndex.set(word.id, word);
        });
    }

    async function requireVocabData() {
        if (!window.AppData || !window.AppData.vocab) throw new Error('AppData.vocab is unavailable');
        await window.AppData.ready;
        return window.AppData.vocab;
    }

    async function readListData(listId) {
        const vocab = await requireVocabData();
        if (listId === DEFAULT_LIST_ID) return vocab.listWords();
        const collections = await vocab.listCollections();
        return Object.prototype.hasOwnProperty.call(collections, listId) ? collections[listId] : null;
    }

    async function saveListData(listId, value) {
        const vocab = await requireVocabData();
        const words = value && typeof value === 'object' && Array.isArray(value.words) ? value.words : value;
        await vocab.replaceListWords({ listId, words: Array.isArray(words) ? words : [] });
        return true;
    }

    async function saveConfigData(configPatch = state.config) {
        const vocab = await requireVocabData();
        await vocab.patchConfig(Object.assign({}, configPatch, { activeListId: state.activeListId }));
        return true;
    }

    function mergeConfig(config) {
        const base = { ...DEFAULT_CONFIG };
        if (!config || typeof config !== 'object' || Array.isArray(config)) {
            return base;
        }
        Object.keys(CONFIG_LIMITS).forEach((key) => {
            const value = config[key];
            const limits = CONFIG_LIMITS[key];
            if (typeof value !== 'number' || !Number.isFinite(value)) {
                return;
            }
            base[key] = Math.min(limits.max, Math.max(limits.min, Math.floor(value)));
        });
        if (typeof config.theme === 'string' && VALID_THEMES.has(config.theme)) {
            base.theme = config.theme;
        }
        if (typeof config.notify === 'boolean') {
            base.notify = config.notify;
        }
        return base;
    }

    function setWordsInternal(words) {
        state.words = words;
        rebuildIndex();
    }

    function getFreshCachedList(listId) {
        const cached = state.listCache.get(listId);
        if (!cached) {
            return null;
        }
        if (!cached.timestamp || (Date.now() - cached.timestamp) >= LIST_CACHE_TTL_MS) {
            state.listCache.delete(listId);
            return null;
        }
        return cached.data || cached;
    }

    function refreshActiveListFromStorage() {
        const refreshToken = ++state.activeRefreshToken;
        const listId = state.activeListId;
        Promise.resolve()
            .then(() => readListData(listId))
            .then((storedData) => {
                if (refreshToken !== state.activeRefreshToken || listId !== state.activeListId) {
                    return;
                }
                setWordsInternal(normalizeStoredListWords(storedData, listId));
                state.lastLoadSource = 'appData-v2-commit';
            })
            .catch((error) => {
                console.error('[VocabStore] Failed to refresh active wordlist after commit:', error);
            });
    }

    function handleDataCommitted(event) {
        const logicalKeys = new Set((event && Array.isArray(event.targets) ? event.targets : [])
            .map((target) => (typeof target === 'string' ? target : target && target.logicalKey))
            .filter(Boolean));
        let shouldRefreshActiveList = false;

        if (logicalKeys.has('vocab.words')) {
            state.listCache.delete(DEFAULT_LIST_ID);
            shouldRefreshActiveList = state.activeListId === DEFAULT_LIST_ID;
        }
        if (logicalKeys.has('vocab.lists')) {
            Array.from(state.listCache.keys()).forEach((listId) => {
                if (listId !== DEFAULT_LIST_ID) {
                    state.listCache.delete(listId);
                }
            });
            shouldRefreshActiveList = shouldRefreshActiveList || state.activeListId !== DEFAULT_LIST_ID;
        }

        if (shouldRefreshActiveList) {
            refreshActiveListFromStorage();
        }
    }

    function ensureCommitSubscription() {
        if (state.commitSubscriptionAttached) {
            return;
        }
        const backups = window.AppData && window.AppData.backups;
        if (!backups || typeof backups.onDataCommitted !== 'function') {
            return;
        }
        backups.onDataCommitted(handleDataCommitted);
        state.commitSubscriptionAttached = true;
    }

    function isSpellingErrorList(listId) {
        return SPELLING_ERROR_LIST_IDS.has(listId);
    }

    function projectLegacyReadingHighlightPhonetic(entry, listId) {
        if (listId !== 'reading-highlights' || !entry || normalizePhoneticValue(entry.phonetic)) {
            return entry;
        }
        const note = typeof entry.note === 'string' ? entry.note.trim() : '';
        const match = /^Phonetic:\s*([^;]+)(?:;|$)/i.exec(note);
        const phonetic = normalizePhoneticValue(match && match[1]);
        return phonetic ? { ...entry, phonetic } : entry;
    }

    function isSpellingErrorEntry(entry) {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
            return false;
        }
        if (isSpellingFallbackMeaning(entry.meaning)) {
            return true;
        }
        return [
            'userInput',
            'questionId',
            'examId',
            'errorCount',
            'spellingNote',
            'acceptedAnswers',
            'canonicalAnswer',
            'reasonCode'
        ].some((key) => Object.prototype.hasOwnProperty.call(entry, key));
    }

    function normalizeListEntry(entry, listId) {
        const projectedEntry = projectLegacyReadingHighlightPhonetic(entry, listId);
        const normalized = isSpellingErrorList(listId) && isSpellingErrorEntry(projectedEntry)
            ? (convertSpellingErrorToWord(projectedEntry, listId) || normalizeWordRecord(projectedEntry))
            : normalizeWordRecord(projectedEntry);
        return resolveWordPhonetic(normalized);
    }

    function normalizeMutationWord(entry, listId) {
        return listId === 'reading-highlights'
            ? normalizeListEntry(entry, listId)
            : resolveWordPhonetic(normalizeWordRecord(entry));
    }

    function normalizeMutationInputWord(entry, listId) {
        return normalizeWordRecord(projectLegacyReadingHighlightPhonetic(entry, listId));
    }

    function normalizeStoredListWords(storedData, listId = DEFAULT_LIST_ID) {
        const listWords = storedData && typeof storedData === 'object' && Array.isArray(storedData.words)
            ? storedData.words
            : (Array.isArray(storedData) ? storedData : null);
        if (!listWords) {
            return [];
        }
        return listWords.map((entry) => normalizeListEntry(entry, listId)).filter(Boolean);
    }

    async function fetchJsonWithFileFallback(url) {
        const primary = await fetch(url, { cache: 'no-store' });
        if (!primary.ok) {
            throw new Error(`HTTP ${primary.status}`);
        }
        return primary.json();
    }

    async function readJsonViaXHR(url) {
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
                        const parsed = JSON.parse(xhr.responseText);
                        resolve(parsed);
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

    function isLikelySpellingErrorSnapshot(words) {
        if (!Array.isArray(words) || words.length === 0) {
            return false;
        }
        let taggedCount = 0;
        words.forEach((entry) => {
            const meaning = typeof entry?.meaning === 'string' ? entry.meaning : '';
            if (meaning.startsWith('You spelled:')) {
                taggedCount += 1;
            }
        });
        return taggedCount / words.length >= 0.6;
    }

    async function loadBundledDefaultLexicon() {
        let payload;
        const embeddedWordlists = window.__EMBEDDED_WORDLISTS__;
        if (embeddedWordlists && Array.isArray(embeddedWordlists.ielts_core) && embeddedWordlists.ielts_core.length) {
            payload = embeddedWordlists.ielts_core;
        }
        if (!payload) {
        try {
            payload = await fetchJsonWithFileFallback(DEFAULT_LEXICON_URL);
        } catch (fetchError) {
            const isFileProtocol = typeof window !== 'undefined'
                && window.location
                && window.location.protocol === 'file:';
            if (!isFileProtocol) {
                throw fetchError;
            }
            payload = await readJsonViaXHR(DEFAULT_LEXICON_URL);
        }
        }
        const validator = window.VocabDataIO;
        if (validator && typeof validator.validateSchema === 'function' && !validator.validateSchema(payload)) {
            throw new Error('default_lexicon_schema_invalid');
        }
        const entries = validator && typeof validator.normalizeEntry === 'function'
            ? (Array.isArray(payload) ? payload.map(validator.normalizeEntry).filter(Boolean) : [])
            : (Array.isArray(payload) ? payload : []);
        return entries
            .map((entry) => normalizeWordRecord({ ...entry, box: 1, correctCount: 0, lastReviewed: null, nextReview: null }))
            .filter(Boolean);
    }

    async function loadState() {
        if (state.loadingPromise) {
            return state.loadingPromise;
        }
        state.loadingPromise = (async () => {
            const vocab = await requireVocabData();
            const storedConfig = await vocab.getConfig();
            const storedActiveList = storedConfig && storedConfig.activeListId;

            state.activeListId = typeof storedActiveList === 'string' && VOCAB_LISTS[storedActiveList]
                ? storedActiveList
                : DEFAULT_LIST_ID;

            const storedWords = await readListData(state.activeListId);
            const normalizedWords = normalizeStoredListWords(storedWords, state.activeListId);
            if (normalizedWords.length) {
                setWordsInternal(normalizedWords);
                state.lastLoadSource = 'appData-v2';
            }

            state.config = mergeConfig(storedConfig);
        })()
            .catch((error) => {
                console.error('[VocabStore] Initialization load failed:', error);
                throw error;
            })
            .finally(() => {
                state.loadingPromise = null;
            });
        return state.loadingPromise;
    }

    async function ensureDefaultLexicon() {
        try {
            const storedDefault = await readListData(DEFAULT_LIST_ID);
            const storedDefaultWords = storedDefault && typeof storedDefault === 'object' && Array.isArray(storedDefault.words)
                ? storedDefault.words
                : (Array.isArray(storedDefault) ? storedDefault : []);
            const normalizedStored = normalizeStoredListWords(storedDefault, DEFAULT_LIST_ID);
            const pollutedBySpellingList = isLikelySpellingErrorSnapshot(normalizedStored);
            if (normalizedStored.length && !pollutedBySpellingList) {
                let backfilled = normalizedStored.map((word) => {
                    if (normalizePhoneticValue(word.phonetic)) {
                        return word;
                    }
                    const bundledPhonetic = getBundledPhonetic(word.word);
                    return bundledPhonetic ? { ...word, phonetic: bundledPhonetic } : word;
                });
                const hasBackfill = storedDefaultWords.some((word) => (
                    !normalizePhoneticValue(word && word.phonetic)
                    && Boolean(getBundledPhonetic(word && word.word))
                ));
                let backfillPersisted = false;
                if (hasBackfill) {
                    const vocab = await requireVocabData();
                    if (typeof vocab.backfillListWordPhonetics === 'function') {
                        try {
                            const receipt = await vocab.backfillListWordPhonetics({
                                listId: DEFAULT_LIST_ID,
                                entries: getBundledPhoneticEntries()
                            });
                            backfilled = normalizeStoredListWords(receipt.words, DEFAULT_LIST_ID);
                            backfillPersisted = true;
                        } catch (error) {
                            console.warn('[VocabStore] Failed to persist phonetic backfill for default wordlist; using in-memory data for this session:', error);
                        }
                    } else {
                        console.warn('[VocabStore] AppData phonetic backfill API unavailable; using in-memory data only for this session');
                    }
                    state.listCache.delete(DEFAULT_LIST_ID);
                }
                if (state.activeListId === DEFAULT_LIST_ID) {
                    setWordsInternal(backfilled);
                    if (hasBackfill) {
                        state.lastLoadSource = backfillPersisted
                            ? 'appData-v2-phonetic-backfill'
                            : 'appData-v2-phonetic-runtime';
                    }
                }
                return backfilled;
            }
            if (pollutedBySpellingList) {
                console.warn('[VocabStore] Detected spelling-error snapshot in default wordlist; restoring IELTS Core Wordlist');
            }

            const normalized = await loadBundledDefaultLexicon();
            if (!normalized.length) {
                console.warn('[VocabStore] Default lexicon is empty');
                return [];
            }
            await saveListData(DEFAULT_LIST_ID, normalized);
            if (state.activeListId === DEFAULT_LIST_ID) {
                setWordsInternal(normalized);
                state.lastLoadSource = 'default';
            }
            state.listCache.set(DEFAULT_LIST_ID, {
                data: {
                    id: DEFAULT_LIST_ID,
                    name: VOCAB_LISTS[DEFAULT_LIST_ID].name,
                    icon: VOCAB_LISTS[DEFAULT_LIST_ID].icon,
                    source: VOCAB_LISTS[DEFAULT_LIST_ID].source,
                    words: normalized,
                    stats: {
                        totalWords: normalized.length,
                        masteredWords: normalized.filter(w => (w.correctCount || 0) >= (state.config.masteryCount || 4)).length,
                        reviewingWords: normalized.filter(w => w.lastReviewed && !w.nextReview).length
                    }
                },
                timestamp: Date.now()
            });
            return normalized;
        } catch (error) {
            console.error('[VocabStore] Failed to load default lexicon:', error);
            throw error;
        }
    }

    async function bootstrap() {
        await loadState();
        await ensureDefaultLexicon();
        emitReady(true);
    }

    function getWords() {
        return cloneValue(state.words);
    }

    async function mergeWords(words) {
        const normalized = Array.isArray(words)
            ? words.map((word) => normalizeMutationInputWord(word, state.activeListId)).filter(Boolean)
            : [];
        const vocab = await requireVocabData();
        const receipt = await vocab.mergeListWords({ listId: state.activeListId, words: normalized });
        const committedWords = Array.isArray(receipt.words) ? receipt.words : [];
        setWordsInternal(committedWords.map((word) => normalizeMutationWord(word, state.activeListId)).filter(Boolean));
        state.listCache.delete(state.activeListId);
        return {
            words: getWords(),
            addedCount: Number(receipt.addedCount) || 0,
            updatedCount: Number(receipt.updatedCount) || 0
        };
    }

    async function updateWord(id, patch = {}) {
        if (!id || !state.wordIndex.has(id)) {
            return null;
        }
        const vocab = await requireVocabData();
        const normalizedPatch = { ...patch };
        if (Object.prototype.hasOwnProperty.call(normalizedPatch, 'phonetic')) {
            const phonetic = normalizePhoneticValue(normalizedPatch.phonetic);
            if (phonetic) {
                normalizedPatch.phonetic = phonetic;
            } else {
                delete normalizedPatch.phonetic;
            }
        }
        const receipt = await vocab.patchWord({ listId: state.activeListId, wordId: id, patch: normalizedPatch });
        const updated = normalizeMutationWord(receipt.word, state.activeListId);
        const index = state.words.findIndex((word) => word.id === id);
        if (index >= 0 && updated) {
            state.words.splice(index, 1, updated);
            state.wordIndex.set(id, updated);
            state.listCache.delete(state.activeListId);
            return cloneValue(updated);
        }
        return null;
    }

    function getConfig() {
        return { ...state.config };
    }

    async function setConfig(config) {
        const next = mergeConfig(config);
        await saveConfigData(next);
        state.config = next;
        return getConfig();
    }

    async function replaceProgress(words, config, listId) {
        if (!config || typeof config !== 'object' || Array.isArray(config)) {
            throw new Error('Progress backup is missing valid configuration');
        }
        const requestedListId = typeof listId === 'string' ? listId.trim() : '';
        if (!requestedListId || !VOCAB_LISTS[requestedListId]) {
            throw new Error('Progress backup references an unknown wordlist');
        }
        const normalized = Array.isArray(words)
            ? words.map((word) => normalizeMutationInputWord(word, requestedListId)).filter(Boolean)
            : [];
        const nextConfig = mergeConfig({ ...config, activeListId: requestedListId });
        const vocab = await requireVocabData();
        const receipt = await vocab.replaceProgress({ listId: requestedListId, words: normalized, config: nextConfig });
        const committedWords = Array.isArray(receipt && receipt.words)
            ? receipt.words.map((word) => normalizeMutationWord(word, requestedListId)).filter(Boolean)
            : normalized;
        state.config = nextConfig;
        state.activeListId = requestedListId;
        setWordsInternal(committedWords);
        state.listCache.delete(requestedListId);
        return { words: getWords(), config: getConfig() };
    }

    function getDueWords(referenceTime = new Date()) {
        const scheduler = window.VocabScheduler;
        const now = referenceTime instanceof Date ? referenceTime : new Date(referenceTime);
        const due = [];
        state.words.forEach((word) => {
            if (!word.nextReview) {
                return;
            }
            const next = new Date(word.nextReview);
            if (!Number.isNaN(next.getTime()) && next <= now) {
                due.push({ ...word });
            }
        });
        if (scheduler && typeof scheduler.pickDailyTask === 'function') {
            return scheduler.pickDailyTask(due, due.length, { now });
        }
        return due;
    }

    function getNewWords(limit = state.config.dailyNew) {
        const target = typeof limit === 'number' && limit > 0 ? Math.floor(limit) : state.config.dailyNew;
        const fresh = state.words.filter((word) => !word.lastReviewed || !word.nextReview);
        return fresh.slice(0, target).map((word) => ({ ...word }));
    }

    function sourceForSpellingList(errorSource, listId) {
        if (errorSource === 'p1' || listId === 'spelling-errors-p1') {
            return 'P1 Listening Practice';
        }
        if (errorSource === 'p4' || listId === 'spelling-errors-p4') {
            return 'P4 Listening Practice';
        }
        if (errorSource === 'all' || errorSource === 'master' || listId === 'spelling-errors-master') {
            return 'Combined Practice';
        }
        if (typeof errorSource === 'string' && errorSource.trim()) {
            return errorSource.trim();
        }
        return 'Listening Practice';
    }

    function convertSpellingErrorToWord(error, listId) {
        if (!error || typeof error !== 'object') {
            return null;
        }

        // Spelling-error list format: { word, userInput, questionId, examId, timestamp, errorCount, source }
        // VocabStore format: { id, word, meaning, example, note, easeFactor, interval, repetitions, ... }
        
        const word = typeof error.word === 'string' ? error.word.trim() : '';
        if (!word) {
            return null;
        }

        const userInput = error.userInput || '(not recorded)';
        const examId = error.examId || '';
        const questionId = error.questionId || '';
        const errorCount = error.errorCount || 1;

        const lexiconEntry = findLexiconEntry(word);
        let spellingNote = `You spelled: ${userInput}`;
        if (errorCount > 1) {
            spellingNote += ` (${errorCount} errors)`;
        }
        
        const sourceParts = [];
        if (examId) {
            sourceParts.push(`Source: ${examId}`);
        }
        if (questionId) {
            sourceParts.push(`Question ${questionId}`);
        }
        const sourceNote = sourceParts.join(' - ');
        const note = [spellingNote, sourceNote].filter(Boolean).join('; ');

        const existingMeaning = typeof error.meaning === 'string' && error.meaning.trim() && !isSpellingFallbackMeaning(error.meaning)
            ? error.meaning.trim()
            : '';
        const fallbackMeaning = 'No definition available';
        const meaning = lexiconEntry && typeof lexiconEntry.meaning === 'string' && lexiconEntry.meaning.trim()
            ? lexiconEntry.meaning.trim()
            : (existingMeaning || fallbackMeaning);
        const example = lexiconEntry && typeof lexiconEntry.example === 'string' && lexiconEntry.example.trim()
            ? lexiconEntry.example.trim()
            : (error.example || sourceNote);

        // Generate ID
        const id = typeof error.id === 'string' && error.id.trim() ? error.id.trim() : generateId(word);
        const source = sourceForSpellingList(error.source, listId);

        return normalizeWordRecord({
            ...error,
            id,
            word,
            meaning,
            example,
            note,
            source,
            userInput,
            examId,
            questionId,
            errorCount,
            spellingNote,
            // New word without prior review history
            easeFactor: error.easeFactor ?? null,
            interval: error.interval ?? 1,
            repetitions: error.repetitions ?? 0,
            intraCycles: error.intraCycles ?? 0,
            correctCount: error.correctCount ?? 0,
            lastReviewed: error.lastReviewed ?? null,
            nextReview: error.nextReview ?? null,
            createdAt: error.timestamp ? new Date(error.timestamp).toISOString() : getNow(),
            updatedAt: getNow()
        });
    }

    async function loadList(listId) {
        if (!listId || typeof listId !== 'string') {
            console.warn('[VocabStore] loadList: invalid listId');
            return null;
        }

        const listConfig = VOCAB_LISTS[listId];
        if (!listConfig) {
            console.warn('[VocabStore] loadList: unknown wordlist ID:', listId);
            return null;
        }

        // Check cache (with TTL)
        const cached = getFreshCachedList(listId);
        if (cached) {
            console.log(`[VocabStore] Loaded wordlist from cache: ${listId}`);
            return cached;
        }

        try {
            let storedData = await readListData(listId);
            if (listId === DEFAULT_LIST_ID && (!storedData || (Array.isArray(storedData) && storedData.length === 0))) {
                const ensured = await ensureDefaultLexicon();
                storedData = ensured;
            }
            let normalizedWords = normalizeStoredListWords(storedData, listId);
            if (!normalizedWords.length && listId === DEFAULT_LIST_ID) {
                normalizedWords = await ensureDefaultLexicon();
            }
            if (!normalizedWords.length) {
                console.log(`[VocabStore] Wordlist is empty or has unknown format: ${listId}`);
            }

            const listData = {
                id: listConfig.id,
                name: listConfig.name,
                icon: listConfig.icon,
                source: listConfig.source,
                words: normalizedWords,
                stats: {
                    totalWords: normalizedWords.length,
                    masteredWords: normalizedWords.filter(w => (w.correctCount || 0) >= (state.config.masteryCount || 4)).length,
                    reviewingWords: normalizedWords.filter(w => w.lastReviewed && !w.nextReview).length
                }
            };

            // Cache wordlist data with timestamp
            state.listCache.set(listId, {
                data: listData,
                timestamp: Date.now()
            });
            console.log(`[VocabStore] Loaded wordlist: ${listId}, word count: ${normalizedWords.length}`);
            return listData;
        } catch (error) {
            console.error('[VocabStore] loadList failed:', error);
            throw error;
        }
    }

    async function setActiveList(listIdOrData) {
        let listId;
        let listData;

        if (typeof listIdOrData === 'string') {
            listId = listIdOrData;
            listData = await loadList(listId);
        } else if (listIdOrData && typeof listIdOrData === 'object' && listIdOrData.id) {
            listData = listIdOrData;
            listId = listData.id;
        } else {
            console.warn('[VocabStore] setActiveList: invalid arguments');
            return false;
        }

        if (!listData || !VOCAB_LISTS[listId]) {
            console.warn('[VocabStore] setActiveList: wordlist does not exist:', listId);
            return false;
        }

        try {
            const vocab = await requireVocabData();
            await vocab.activateList(listId);
            state.activeListId = listId;
            setWordsInternal(listData.words || []);
            state.listCache.delete(listId);

            return true;
        } catch (error) {
            console.error('[VocabStore] setActiveList failed:', error);
            return false;
        }
    }

    async function getListWordCount(listId) {
        if (!listId || !VOCAB_LISTS[listId]) {
            return 0;
        }

        // Return immediately if this is the active wordlist
        if (listId === state.activeListId) {
            return state.words.length;
        }

        // Try reading from cache
        const cached = getFreshCachedList(listId);
        if (cached) {
            return cached.words ? cached.words.length : 0;
        }

        // Read from storage
        try {
            const storedData = await readListData(listId);
            
            // Check whether stored data uses the spelling-error list shape
            if (storedData && typeof storedData === 'object' && Array.isArray(storedData.words)) {
                return storedData.words.length;
            } else if (Array.isArray(storedData)) {
                return storedData.length;
            }
            
            return 0;
        } catch (error) {
            console.error('[VocabStore] getListWordCount failed:', error);
            throw error;
        }
    }

    function getAvailableLists() {
        return Object.values(VOCAB_LISTS).map(list => ({
            id: list.id,
            name: list.name,
            icon: list.icon,
            source: list.source
        }));
    }

    function getActiveListId() {
        return state.activeListId;
    }

    function normalizeReadingHighlightPayload(payload) {
        if (!payload || typeof payload !== 'object') {
            return null;
        }
        const word = typeof payload.word === 'string' ? payload.word.trim() : '';
        if (!word) {
            return null;
        }
        const selectedText = typeof payload.selectedText === 'string' ? payload.selectedText.trim() : '';
        const meaning = typeof payload.meaning === 'string' && payload.meaning.trim()
            ? payload.meaning.trim()
            : (typeof payload.definition === 'string' && payload.definition.trim() ? payload.definition.trim() : 'Definition pending');
        const noteParts = [
            payload.partOfSpeech ? `POS: ${String(payload.partOfSpeech).trim()}` : '',
            selectedText && selectedText !== word ? `Highlight: ${selectedText}` : '',
            payload.sourceLabel ? `Source: ${String(payload.sourceLabel).trim()}` : '',
            payload.license ? `License: ${String(payload.license).trim()}` : ''
        ].filter(Boolean);
        const context = payload.context && typeof payload.context === 'object' ? payload.context : {};
        if (context.title) {
            noteParts.push(`Passage: ${String(context.title).trim()}`);
        }
        if (context.examId) {
            noteParts.push(`Exam: ${String(context.examId).trim()}`);
        }
        return normalizeWordRecord({
            id: generateId(`reading-highlight:${word}`),
            word,
            meaning,
            phonetic: normalizePhoneticValue(payload.phonetic),
            example: typeof payload.example === 'string' ? payload.example.trim() : '',
            note: noteParts.join('; '),
            easeFactor: null,
            interval: 1,
            repetitions: 0,
            intraCycles: 0,
            correctCount: 0,
            lastReviewed: null,
            nextReview: null,
            createdAt: getNow(),
            updatedAt: getNow()
        });
    }

    async function upsertReadingHighlightWord(payload) {
        const normalized = normalizeReadingHighlightPayload(payload);
        if (!normalized) {
            return null;
        }
        await init();
        const listId = 'reading-highlights';
        const storedData = await readListData(listId);
        const words = normalizeStoredListWords(storedData, listId);
        const key = normalized.word.toLowerCase();
        const existingIndex = words.findIndex((entry) => String(entry.word || '').trim().toLowerCase() === key);
        let committedWord = normalized;
        if (existingIndex >= 0) {
            const existing = words[existingIndex];
            committedWord = normalizeWordRecord({
                ...existing,
                ...normalized,
                id: existing.id || normalized.id,
                createdAt: existing.createdAt || normalized.createdAt,
                note: existing.note || normalized.note,
                easeFactor: existing.easeFactor,
                interval: existing.interval,
                repetitions: existing.repetitions,
                intraCycles: existing.intraCycles,
                correctCount: existing.correctCount,
                lastReviewed: existing.lastReviewed,
                nextReview: existing.nextReview,
                updatedAt: getNow()
            });
            words.splice(existingIndex, 1, committedWord);
        } else {
            words.push(normalized);
        }
        await saveListData(listId, words.filter(Boolean));
        state.listCache.delete(listId);
        if (state.activeListId === listId) {
            setWordsInternal(words.map((word) => resolveWordPhonetic(word)).filter(Boolean));
        }
        return cloneValue(resolveWordPhonetic(committedWord));
    }

    async function init() {
        ensureReadyPromise();
        // Subscribe before reading to avoid a lost-update window between initial read and external commits.
        ensureCommitSubscription();
        if (!state.ready) {
            await bootstrap();
        }
        return state.readyPromise;
    }

    const api = {
        init,
        getWords,
        mergeWords,
        updateWord,
        getConfig,
        setConfig,
        replaceProgress,
        getDueWords,
        getNewWords,
        loadList,
        setActiveList,
        getListWordCount,
        getAvailableLists,
        getActiveListId,
        upsertReadingHighlightWord,
        get VOCAB_LISTS() {
            return VOCAB_LISTS;
        },
        get state() {
            return {
                ready: state.ready,
                lastLoadSource: state.lastLoadSource,
                activeListId: state.activeListId
            };
        }
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    } else {
        window.VocabStore = api;
    }
})(typeof window !== 'undefined' ? window : globalThis);
