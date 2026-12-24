/**
 * Practice Page Enhancer - Unified Version
 * Consolidates legacy practicePageManager functionality for answer collection and correct-answer extraction
 */

(function patchPracticeEnhancer() {
    const previousEnhancer = window.practicePageEnhancer;
    if (previousEnhancer && typeof previousEnhancer.cleanup === 'function') {
        try {
            previousEnhancer.cleanup();
        } catch (error) {
            console.warn('[PracticeEnhancer] Failed to clean up previous version:', error);
        }
    }

    console.log('[PracticeEnhancer] Initializing enhancer');
    const HOST_MESSAGE_SOURCE = 'exam_host';

    function deriveParentOriginFromReferrer() {
        try {
            if (!document.referrer) return '';
            const parsed = new URL(document.referrer, window.location.href);
            // Chromium: file URL.origin is "file://", postMessage event.origin is "null".
            if (parsed.protocol === 'file:') return '';
            if (!parsed.origin || parsed.origin === 'null' || parsed.origin === 'file://') return '';
            return parsed.origin;
        } catch (_) {
            return '';
        }
    }

    const DEFAULT_ENHANCER_CONFIG = {
        autoInitialize: true,
        excludedSelectors: [
            '#volume-slider',
            '#playback-speed',
            '#notes-panel textarea',
            '#notes-panel input',
            '#settings-panel input',
            '#settings-panel select',
            '[data-answer-ignore="true"]'
        ],
        excludedAncestors: [
            '#speed-control',
            '#volume-container',
            '#notes-panel',
            '#settings-panel'
        ],
        excludedNames: ['timer', 'notes', 'note'],
        questionIdAttributes: [
            'name',
            'id',
            'data-question',
            'data-question-id',
            'data-qid',
            'data-for'
        ],
        datasetExcludeAttribute: 'enhancerExclude'
    };

    const mergeConfig = (baseConfig, overrideConfig) => {
        const result = { ...(baseConfig || {}) };
        if (!overrideConfig || typeof overrideConfig !== 'object') {
            return result;
        }

        Object.entries(overrideConfig).forEach(([key, value]) => {
            if (value === undefined || value === null) {
                return;
            }

            if (Array.isArray(value)) {
                const existing = Array.isArray(result[key]) ? result[key] : [];
                result[key] = Array.from(new Set([...existing, ...value]));
                return;
            }

            if (typeof value === 'object') {
                const existing = (result[key] && typeof result[key] === 'object' && !Array.isArray(result[key]))
                    ? result[key]
                    : {};
                result[key] = mergeConfig(existing, value);
                return;
            }

            result[key] = value;
        });

        return result;
    };

    const detectEnhancerScriptUrl = () => {
        try {
            if (document.currentScript && document.currentScript.src) {
                return document.currentScript.src;
            }
            const scripts = document.querySelectorAll('script[src]');
            for (let idx = scripts.length - 1; idx >= 0; idx -= 1) {
                const script = scripts[idx];
                if (script.src && script.src.includes('practice-page-enhancer.js')) {
                    return script.src;
                }
            }
        } catch (_) {
            // ignore
        }
        return null;
    };

    const resolveEnhancerBaseUrl = () => {
        const scriptUrl = detectEnhancerScriptUrl();
        if (scriptUrl) {
            try {
                return new URL('.', scriptUrl).href;
            } catch (_) {
                // ignore and fallback
            }
        }
        try {
            return new URL('./js/', window.location.href).href;
        } catch (_) {
            return './js/';
        }
    };

    const ENHANCER_BASE_URL = resolveEnhancerBaseUrl();
    const dependencyLoader = {
        cache: new Map(),
        loadScript(url) {
            if (!url) {
                return Promise.reject(new Error('script url missing'));
            }
            if (this.cache.has(url)) {
                return this.cache.get(url);
            }
            const promise = new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.type = 'text/javascript';
                script.defer = true;
                script.src = url;
                script.onload = () => resolve(true);
                script.onerror = (err) => reject(err);
                (document.head || document.body || document.documentElement).appendChild(script);
            });
            this.cache.set(url, promise);
            return promise;
        }
    };

    function sanitizeExamTitle(rawTitle) {
        if (!rawTitle) return '';
        const title = String(rawTitle).trim();
        if (!title) return '';
        const pattern = /ielts\s+listening\s+practice\s*[-–—]?\s*part\s*\d+\s*[:\-–—]?\s*(.+)$/i;
        const match = title.match(pattern);
        if (match && match[1]) {
            return match[1].trim();
        }
        if (/[-–—]/.test(title)) {
            const segments = title.split(/[-–—]/).map((s) => s.trim()).filter(Boolean);
            if (segments.length > 1) {
                return segments[segments.length - 1];
            }
        }
        return title;
    }

    const enhancerMixinRegistry = [];

    const registerPracticeEnhancerMixin = (definition) => {
        if (!definition || typeof definition.apply !== 'function') {
            return;
        }
        enhancerMixinRegistry.push(definition);
    };

    const applyMixinsToEnhancer = (instance) => {
        if (!instance || typeof instance.getPageContext !== 'function') {
            return [];
        }

        const context = instance.getPageContext();
        const sorted = enhancerMixinRegistry
            .slice()
            .sort((a, b) => ((b && b.priority) || 0) - ((a && a.priority) || 0));
        const applied = [];

        sorted.forEach((mixin) => {
            if (!mixin || typeof mixin.apply !== 'function') {
                return;
            }
            try {
                const shouldApply = typeof mixin.shouldActivate === 'function'
                    ? mixin.shouldActivate(context, instance)
                    : true;
                if (shouldApply) {
                    mixin.apply(instance, context);
                    applied.push(mixin.name || 'anonymous-mixin');
                }
            } catch (mixinError) {
                console.warn('[PracticeEnhancer] mixin apply failed:', mixin && mixin.name, mixinError);
            }
        });

        return applied;
    };

    function createStandardInlineMixin() {
        return {
            name: 'standard-inline-practice',
            priority: 5,
            shouldActivate() {
                return true;
            },
            apply(enhancer, context) {
                if (!enhancer || typeof enhancer.registerHook !== 'function') {
                    return;
                }
                enhancer.registerHook('afterBuildPayload', (payload) => {
                    if (!payload) {
                        return;
                    }
                    payload.metadata = payload.metadata || {};
                    if (!payload.metadata.practiceMode) {
                        payload.metadata.practiceMode = 'single';
                    }
                    if (!payload.metadata.variant) {
                        payload.metadata.variant = context && context.isListening
                            ? 'listening-inline'
                            : 'reading-inline';
                    }
                });
            }
        };
    }

    function createListeningSuiteMixin() {
        return {
            name: 'listening-suite-practice',
            priority: 30,
            shouldActivate() {
                if (document.querySelector('[data-submit-suite]') || document.querySelector('.suite-submit-btn')) {
                    return true;
                }

                if (document.querySelectorAll('[data-suite-id]').length > 1) {
                    return true;
                }

                if (!document.getElementById('test-pages-container') || !document.getElementById('part-pills')) {
                    return false;
                }

                return document.querySelectorAll('.test-page').length > 1;
            },
            apply(enhancer) {
                if (!enhancer || typeof enhancer.registerHook !== 'function') {
                    return;
                }
                const suiteButtons = document.querySelectorAll('[data-submit-suite], .suite-submit-btn');
                const suiteContainers = document.querySelectorAll('[data-suite-id], .test-page');
                const suiteCount = Math.max(suiteButtons.length, suiteContainers.length) || 0;

                const ensureSuiteMetadata = (target) => {
                    if (!target) {
                        return;
                    }
                    target.metadata = target.metadata || {};
                    target.metadata.practiceMode = target.metadata.practiceMode || 'suite';
                    target.metadata.variant = target.metadata.variant || 'listening-inline';
                    if (suiteCount && !target.metadata.totalSuites) {
                        target.metadata.totalSuites = suiteCount;
                    }
                    target.practiceMode = target.practiceMode || 'suite';
                };

                enhancer.registerHook('afterBuildPayload', ensureSuiteMetadata);
                enhancer.registerHook('afterSuiteMessageBuilt', ensureSuiteMetadata);
                enhancer.registerHook('beforeSendMessage', (type, data) => {
                    if (type === 'PRACTICE_COMPLETE') {
                        ensureSuiteMetadata(data);
                    }
                });
            }
        };
    }

    registerPracticeEnhancerMixin(createListeningSuiteMixin());
    registerPracticeEnhancerMixin(createStandardInlineMixin());

    const cssEscape = (value) => {
        if (window.CSS && typeof window.CSS.escape === 'function') {
            try {
                return window.CSS.escape(value);
            } catch (_) {
                // ignore and fallback
            }
        }
        return String(value == null ? '' : value).replace(/["\\]/g, '\\$&');
    };

    const initialConfig = mergeConfig(
        DEFAULT_ENHANCER_CONFIG,
        window.practicePageEnhancerConfig || {}
    );

    let cachedPracticePageContext = null;

    const cleanTitleCandidate = (raw) => {
        if (!raw) return '';
        let text = String(raw).replace(/\s+/g, ' ').trim();
        if (!text) return '';
        text = text
            .replace(/^[\d]+[\.\-\s]+/, '')
            .replace(/^PART\s*\d+/i, '')
            .replace(/^P\s*\d+/i, '')
            .replace(/IELTS\s+Listening\s+Practice\s*-?\s*/i, '')
            .replace(/^-+/, '')
            .replace(/^\s*[-:]\s*/, '')
            .replace(/\s+/g, ' ')
            .trim();
        return text;
    };

    const extractLeadingNumber = (text) => {
        if (!text) return null;
        const match = String(text).trim().match(/^(\d{1,4})[\s.\-_]/);
        return match ? parseInt(match[1], 10) : null;
    };

    const extractPartFromText = (text) => {
        if (!text) return null;
        const match = String(text).match(/P(?:ART)?\s*([1-4])/i) || String(text).match(/PART\s*([1-4])/i);
        if (match) {
            return match[1];
        }
        const partWord = String(text).match(/Part\s*([1-4])/i);
        return partWord ? partWord[1] : null;
    };

    const detectFrequencyLabel = (text) => {
        if (!text) return 'unknown';
        if (/\b(?:very[\s-]?high|medium|mid)\b/i.test(text)) return 'medium';
        if (/\b(?:ultra[\s-]?high|high)\b/i.test(text)) return 'high';
        if (/\blow\b/i.test(text)) return 'low';
        return 'unknown';
    };

    const computePracticePageContext = () => {
        const pathname = decodeURIComponent(window.location.pathname || '').replace(/\\/g, '/');
        const segments = pathname.split('/').filter(Boolean);
        const filenameWithExt = segments[segments.length - 1] || '';
        const filename = filenameWithExt.replace(/\.[^.]+$/, '');
        const folderName = segments[segments.length - 2] || '';
        const docTitle = document.title || '';
        const headerTitle = document.querySelector('.header h1, header .header-title')?.textContent || '';
        const pathSignature = [folderName, filename, docTitle, headerTitle].filter(Boolean).join(' || ');
        const part = extractPartFromText(pathSignature);
        const examNumber = extractLeadingNumber(folderName) || extractLeadingNumber(filename);
        const isListening = /listeningpractice/i.test(pathname) || /listening/i.test(docTitle);
        const categoryCode = part ? `P${part}` : 'unknown';
        const categoryLabel = part
            ? (isListening ? `Part ${part}` : `P${part}`)
            : 'unknown';
        const titleCandidates = [headerTitle, filename, docTitle];
        const cleanedTitles = [];
        titleCandidates.forEach(candidate => {
            const cleaned = cleanTitleCandidate(candidate);
            if (cleaned && !cleanedTitles.includes(cleaned)) {
                cleanedTitles.push(cleaned);
            }
        });
        const title = cleanedTitles[0] || (docTitle || '').trim();
        let examId = null;
        if (isListening && part && examNumber != null) {
            const paddedNumber = String(examNumber).padStart(2, '0');
            examId = `listening-p${part}-${paddedNumber}`;
        }
        const frequencyLabel = detectFrequencyLabel(`${pathname} ${docTitle}`);
        return {
            isListening,
            part,
            examNumber,
            examId,
            title,
            categoryCode,
            categoryLabel,
            frequencyLabel
        };
    };

    const getPracticePageContext = (forceRefresh = false) => {
        if (forceRefresh || !cachedPracticePageContext) {
            cachedPracticePageContext = computePracticePageContext();
        }
        return cachedPracticePageContext;
    };

    function extractObjectLiteral(content, startIndex) {
        if (!content || startIndex >= content.length) {
            return null;
        }
        let i = startIndex;
        while (i < content.length && /\s/.test(content[i])) {
            i++;
        }
        if (i >= content.length || content[i] !== '{') {
            return null;
        }
        let depth = 0;
        let literal = '';
        let inString = false;
        let stringQuote = null;
        for (; i < content.length; i++) {
            const char = content[i];
            literal += char;
            if (inString) {
                if (char === '\\') {
                    i++;
                    if (i < content.length) {
                        literal += content[i];
                    }
                    continue;
                }
                if (char === stringQuote) {
                    inString = false;
                    stringQuote = null;
                }
                continue;
            }
            if (char === '"' || char === "'" || char === '`') {
                inString = true;
                stringQuote = char;
                continue;
            }
            if (char === '{') {
                depth++;
            } else if (char === '}') {
                depth--;
                if (depth === 0) {
                    return literal;
                }
            }
        }
        return null;
    }

    const normalizeQuestionKey = (value) => {
        if (value === undefined || value === null) return null;
        const raw = String(value).trim();
        if (!raw) return null;
        const cleaned = raw.replace(/[-_](anchor|nav)$/i, '');

        // Multi-suite key compatibility: prefer normalizing the questionId part of "suiteId::questionId"
        const suiteSeparatorIndex = cleaned.lastIndexOf('::');
        if (suiteSeparatorIndex !== -1 && suiteSeparatorIndex < cleaned.length - 2) {
            const suitePart = cleaned.slice(0, suiteSeparatorIndex);
            const questionPart = cleaned.slice(suiteSeparatorIndex + 2);
            const normalizedQuestionPart = normalizeQuestionKey(questionPart);
            if (normalizedQuestionPart) {
                return `${suitePart}::${normalizedQuestionPart}`;
            }
        }

        if (/^q[\w-]+/i.test(cleaned)) {
            return cleaned.replace(/^Q/, 'q');
        }

        // Resource page naming compatibility (e.g. t2_q16 / set1_q1): extract the trailing q+digits
        let qDigits = null;
        const qDigitPattern = /(?:^|[^a-z0-9])q(\d{1,4})/gi;
        let match = null;
        while ((match = qDigitPattern.exec(cleaned)) !== null) {
            qDigits = match[1];
        }
        if (qDigits) {
            return `q${qDigits}`;
        }

        const digitsMatch = cleaned.match(/^\d+/);
        if (digitsMatch) {
            return 'q' + digitsMatch[0];
        }
        const questionPrefix = cleaned.match(/^question[-_\s]*(\d+)/i);
        if (questionPrefix) {
            return 'q' + questionPrefix[1];
        }
        return cleaned;
    };

    // Embedded CorrectAnswerExtractor so it is always available on practice pages
    if (!window.CorrectAnswerExtractor) {
        window.CorrectAnswerExtractor = class {
            constructor() {
                this.extractionStrategies = [
                    this.extractFromAnswersObject.bind(this),
                    this.extractFromResultsTable.bind(this),
                    this.extractFromDOM.bind(this),
                    this.extractFromScripts.bind(this)
                ];
            }

            extractFromPage(document = window.document) {
                console.log('[CorrectAnswerExtractor] Starting correct answer extraction');

                for (const strategy of this.extractionStrategies) {
                    try {
                        const answers = strategy(document);
                        if (answers && Object.keys(answers).length > 0) {
                            console.log('[CorrectAnswerExtractor] Extraction succeeded:', strategy.name, answers);
                            return this.normalizeAnswers(answers);
                        }
                    } catch (error) {
                        console.warn(`[CorrectAnswerExtractor] Strategy ${strategy.name} failed:`, error);
                    }
                }

                console.warn('[CorrectAnswerExtractor] All extraction strategies failed');
                return {};
            }

            extractFromAnswersObject(document = window.document) {
                const win = document.defaultView || window;

                const possibleAnswerObjects = [
                    'answers', 'correctAnswers', 'examAnswers', 'questionAnswers', 'solutionAnswers'
                ];

                for (const objName of possibleAnswerObjects) {
                    if (win[objName] && typeof win[objName] === 'object') {
                        console.log(`[CorrectAnswerExtractor] Found global object: ${objName}`);
                        return win[objName];
                    }
                }

                return this.extractFromScriptVariables(document);
            }

            extractFromScriptVariables(document = window.document) {
                const scripts = document.querySelectorAll('script');
                const candidateNames = ['correctAnswers', 'answerKey', 'answers'];

                for (const script of scripts) {
                    const content = script.textContent || script.innerHTML || '';

                    for (let i = 0; i < candidateNames.length; i++) {
                        const name = candidateNames[i];
                        const pattern = new RegExp(`(?:const|let|var)\\s+${name}\\s*=`, 'g');
                        let match;
                        while ((match = pattern.exec(content)) !== null) {
                            const literal = extractObjectLiteral(content, match.index + match[0].length);
                            if (!literal) {
                                continue;
                            }
                            try {
                                const answers = this.parseAnswersObject(literal);
                                if (answers && Object.keys(answers).length > 0) {
                                    console.log('[CorrectAnswerExtractor] Extracted answers from script variable:', answers);
                                    return answers;
                                }
                            } catch (error) {
                                console.warn('[CorrectAnswerExtractor] Failed to parse script variable:', error);
                            }
                        }
                    }
                }

                return null;
            }

            parseAnswersObject(objectStr) {
                try {
                    let cleanStr = objectStr
                        .replace(/\/\/.*$/gm, '')
                        .replace(/\/\*[\s\S]*?\*\//g, '')
                        .trim();

                    if (cleanStr.startsWith('{') && cleanStr.endsWith('}')) {
                        cleanStr = cleanStr.replace(/([{,]\s*)([a-zA-Z_$][a-zA-Z0-9_$]*)\s*:/g, '$1"$2":');
                        return JSON.parse(cleanStr);
                    }
                } catch (error) {
                    console.warn('[CorrectAnswerExtractor] JSON parse failed, trying fallback methods:', error);
                }

                return this.manualParseAnswers(objectStr);
            }

            manualParseAnswers(objectStr) {
                const answers = {};
                const keyValuePattern = /([a-zA-Z0-9_]+)\s*:\s*['"`]([^'"`]+)['"`]/g;
                let match;

                while ((match = keyValuePattern.exec(objectStr)) !== null) {
                    const key = match[1];
                    const value = match[2];
                    answers[key] = value;
                }

                return Object.keys(answers).length > 0 ? answers : null;
            }

            extractFromResultsTable(document = window.document) {
                const selectors = [
                    '.results-table', '.answer-table', '.score-table',
                    'table[class*="result"]', 'table[class*="answer"]',
                    '.exam-results table', '#results table'
                ];

                for (const selector of selectors) {
                    const table = document.querySelector(selector);
                    if (table) {
                        return this.parseAnswersFromTable(table);
                    }
                }

                return null;
            }

            extractFromDOM(document = window.document) {
                const answers = {};
                const answerSelectors = [
                    '[data-correct-answer]', '.correct-answer', '.solution',
                    '[class*="correct"]', '[id*="correct"]'
                ];

                for (const selector of answerSelectors) {
                    const elements = document.querySelectorAll(selector);
                    elements.forEach((el, index) => {
                        const questionId = this.extractQuestionId(el) || `q${index + 1}`;
                        const answer = this.extractAnswerFromElement(el);
                        if (answer) {
                            answers[questionId] = answer;
                        }
                    });
                }

                return Object.keys(answers).length > 0 ? answers : null;
            }

            extractFromScripts(document = window.document) {
                const scripts = document.querySelectorAll('script');

                for (const script of scripts) {
                    const content = script.textContent || script.innerHTML;
                    if (content.includes('answer') || content.includes('correct')) {
                        try {
                            const jsonMatch = content.match(/(?:answers?|correct)\s*[:=]\s*(\{[^}]+\}|\[[^\]]+\])/i);
                            if (jsonMatch) {
                                const answers = JSON.parse(jsonMatch[1]);
                                if (answers && typeof answers === 'object') {
                                    return answers;
                                }
                            }
                        } catch (error) {
                            // Continue trying other methods
                        }
                    }
                }

                return null;
            }

            parseAnswersFromTable(table) {
                const answers = {};
                const rows = table.querySelectorAll('tr');

                for (const row of rows) {
                    const cells = row.querySelectorAll('td, th');
                    if (cells.length >= 2) {
                        const questionCell = cells[0];
                        const answerCell = this.findAnswerCell(cells);

                        if (answerCell) {
                            const questionId = this.extractQuestionId(questionCell);
                            const answer = this.extractAnswerFromElement(answerCell);

                            if (questionId && answer) {
                                answers[questionId] = answer;
                            }
                        }
                    }
                }

                return Object.keys(answers).length > 0 ? answers : null;
            }

            findAnswerCell(cells) {
                for (let i = 1; i < cells.length; i++) {
                    const cell = cells[i];
                    const text = cell.textContent.toLowerCase();
                    const className = cell.className.toLowerCase();

                    if (text.includes('correct') || text.includes('answer') ||
                        className.includes('correct') || className.includes('answer')) {
                        return cell;
                    }
                }

                return cells[1];
            }

            extractQuestionId(element) {
                if (element.dataset.questionId) {
                    return element.dataset.questionId;
                }

                if (element.id) {
                    const match = element.id.match(/q(\d+)|question[_-]?(\d+)/i);
                    if (match) {
                        return `q${match[1] || match[2]}`;
                    }
                }

                const text = element.textContent;
                const match = text.match(/(?:Question)\s*[#:]?\s*(\d+)|^(\d+)[.)]/i);
                if (match) {
                    return `q${match[1] || match[2]}`;
                }

                return null;
            }

            extractAnswerFromElement(element) {
                if (element.dataset.correctAnswer) {
                    return element.dataset.correctAnswer;
                }

                if (element.dataset.answer) {
                    return element.dataset.answer;
                }

                let text = element.textContent.trim();
                text = text.replace(/^(?:Correct Answer:?|Answer:?)\s*/i, '');

                if (/^(true|false)$/i.test(text)) {
                    return text.toUpperCase();
                }

                if (/^[A-Z]$/i.test(text)) {
                    return text.toUpperCase();
                }

                return text;
            }

            normalizeAnswers(answers) {
                const normalized = {};

                for (const [key, value] of Object.entries(answers)) {
                    const normalizedKey = key.toString().toLowerCase().startsWith('q')
                        ? key
                        : `q${key}`;

                    let normalizedValue = value;
                    if (typeof value === 'string') {
                        normalizedValue = value.trim();

                        if (/^(true|t|yes|y)$/i.test(normalizedValue)) {
                            normalizedValue = 'TRUE';
                        } else if (/^(false|f|no|n)$/i.test(normalizedValue)) {
                            normalizedValue = 'FALSE';
                        }

                        if (/^[A-Z]$/i.test(normalizedValue)) {
                            normalizedValue = normalizedValue.toUpperCase();
                        }
                    }

                    normalized[normalizedKey] = normalizedValue;
                }

                return normalized;
            }
        };
    }

    window.practicePageEnhancer = {
        sessionId: null,
        examId: null, // Stores unique examId
        parentWindow: null,
        expectedParentOrigin: deriveParentOriginFromReferrer(),
        parentOrigin: '',
        parentOriginIsOpaque: false,
        windowSessionToken: '',
        answers: {},
        correctAnswers: {},
        interactions: [],
        allQuestionIds: [],
        isInitialized: false,
        initRequestTimer: null,
        initializationPromise: null,
        submitInProgress: false,
        hasDispatchedFinalResults: false,
        config: initialConfig,
        customCollectors: [],
        pageContext: null,
        isMultiSuite: false, // Indicates multi-suite mode
        currentSuiteId: null, // Active suite ID
        submittedSuites: new Set(), // Set of submitted suite IDs
        isSubmitting: false, // Submission guard to prevent concurrent submits
        reviewMode: false,
        readOnly: false,
        reviewSessionId: null,
        reviewEntryIndex: 0,
        reviewContext: null,
        suiteReviewMode: false,
        reviewViewMode: null,
        reviewNavBarElement: null,
        mixinsApplied: false,
        activeMixins: [],
        hookHandlers: {},

        registerHook: function (hookName, handler) {
            if (!hookName || typeof handler !== 'function') {
                return;
            }
            if (!this.hookHandlers[hookName]) {
                this.hookHandlers[hookName] = [];
            }
            this.hookHandlers[hookName].push(handler);
        },

        runHooks: function (hookName, ...args) {
            const handlers = this.hookHandlers && this.hookHandlers[hookName];
            if (!handlers || handlers.length === 0) {
                return;
            }
            handlers.forEach((handler) => {
                try {
                    handler.apply(this, args);
                } catch (hookError) {
                    console.warn(`[PracticeEnhancer] hook ${hookName} failed:`, hookError);
                }
            });
        },

        getPracticeTimerSnapshot: function () {
            return window.__IELTS_PRACTICE_TIMER__.getSnapshot();
        },

        resolvePracticeTiming: function () {
            const snapshot = this.getPracticeTimerSnapshot();
            const startTime = Math.floor(Number(snapshot.effectiveStartTimeMs));
            const duration = Math.max(0, Math.round(Number(snapshot.durationSeconds)));
            const actualEndTimeMsRaw = Number(snapshot.actualEndTimeMs);
            const endTime = Number.isFinite(actualEndTimeMsRaw)
                ? Math.floor(actualEndTimeMsRaw)
                : Date.now();
            return {
                startTime,
                endTime,
                duration,
                effectiveEndTime: Math.max(startTime, startTime + duration * 1000)
            };
        },

        activateMixins: function () {
            if (this.mixinsApplied) {
                return;
            }
            if (!this.hookHandlers) {
                this.hookHandlers = {};
            }
            this.activeMixins = applyMixinsToEnhancer(this) || [];
            if (this.activeMixins.length) {
                console.log('[PracticeEnhancer] Enabled mixins:', this.activeMixins.join(', '));
            }
            this.mixinsApplied = true;
        },

        initialize: function () {
            if (this.isInitialized) {
                console.log('[PracticeEnhancer] Already initialized, skipping');
                return Promise.resolve();
            }

            if (this.initializationPromise) {
                console.log('[PracticeEnhancer] Initialization in progress, reusing promise');
                return this.initializationPromise;
            }

            this.initializationPromise = (async () => {
                console.log('[PracticeEnhancer] Starting initialization');
                this.hasDispatchedFinalResults = false;
                this.submitInProgress = false;
                this.reviewMode = false;
                this.readOnly = false;
                this.reviewSessionId = null;
                this.reviewEntryIndex = 0;
                this.reviewContext = null;
                this.suiteReviewMode = false;
                this.reviewViewMode = null;
                this.pageContext = this.getPageContext(true);
                this.activateMixins();
                const suiteSessionIdFromUrl = this.extractSuiteSessionIdFromUrl();
                if (suiteSessionIdFromUrl) {
                    this.enableSuiteMode({ suiteSessionId: suiteSessionIdFromUrl });
                }

                this.enhancerBaseUrl = this.getEnhancerBaseUrl();
                await this.ensureSpellingErrorCollector();

                // Detect multi-suite structure
                this.isMultiSuite = this.detectMultiSuiteStructure();
                console.log('[PracticeEnhancer] Multi-suite mode:', this.isMultiSuite);

                this.setupCommunication();
                this.setupAnswerListeners();
                this.captureQuestionSet();
                this.extractCorrectAnswers(); // Extract correct answers
                this.interceptSubmit();
                this.setupInteractionTracking();
                this.isInitialized = true;
                console.log('[PracticeEnhancer] Initialization completed');

                // Perform an initial answer collection after page load
                if (document.readyState === 'complete') {
                    setTimeout(() => this.collectAllAnswers(), 1000);
                } else {
                    window.addEventListener('load', () => {
                        setTimeout(() => this.collectAllAnswers(), 1000);
                    });
                }
            })().catch((error) => {
                this.initializationPromise = null;
                throw error;
            });

            return this.initializationPromise;
        },

        /**
         * Detect whether the page uses a multi-suite structure
         * @returns {boolean} True if multi-suite structure is detected, otherwise false
         */
        detectMultiSuiteStructure: function () {
            console.log('[PracticeEnhancer] Detecting multi-suite structure');

            // Method 1: Check for multiple elements with data-suite-id
            const suiteElements = document.querySelectorAll('[data-suite-id]');
            if (suiteElements.length > 1) {
                console.log('[PracticeEnhancer] Detected multiple data-suite-id elements:', suiteElements.length);
                return true;
            }

            // Method 2: Check for multiple .suite-container elements
            const suiteContainers = document.querySelectorAll('.suite-container');
            if (suiteContainers.length > 1) {
                console.log('[PracticeEnhancer] Detected multiple suite-container elements:', suiteContainers.length);
                return true;
            }

            // Method 3: Check for multiple .test-page elements (for 100 P1/P4 HTML structure)
            const testPages = document.querySelectorAll('.test-page');
            if (testPages.length > 1) {
                console.log('[PracticeEnhancer] Detected multiple test-page elements:', testPages.length);
                return true;
            }

            // Method 4: Check for suite switcher buttons (pills)
            const pills = document.querySelectorAll('.pill[data-target^="page-test"]');
            if (pills.length > 1) {
                console.log('[PracticeEnhancer] Detected multiple suite switch buttons:', pills.length);
                return true;
            }

            console.log('[PracticeEnhancer] No multi-suite structure detected; using single-suite mode');
            return false;
        },

        /**
         * Dynamic resource pages (e.g. 100 P1/P4) render .test-page after DOMContentLoaded.
         * Misclassifying them as single-suite during init would normalize tX_qY to qY across pages.
         * Runtime fallback: upgrade single-suite to multi-suite and clear unscoped caches.
         */
        ensureMultiSuiteMode: function () {
            if (this.isMultiSuite) {
                return;
            }

            let detected = false;
            try {
                detected = this.detectMultiSuiteStructure();
            } catch (error) {
                console.warn('[PracticeEnhancer] Multi-suite detection failed; keeping single-suite mode:', error);
                detected = false;
            }

            if (!detected) {
                return;
            }

            this.isMultiSuite = true;
            this.purgeUnscopedAnswerCaches();
            console.log('[PracticeEnhancer] Detected multi-suite structure at runtime; switched to multi-suite mode');
        },

        purgeUnscopedAnswerCaches: function () {
            const purgeMap = (map, label) => {
                if (!map || typeof map !== 'object') {
                    return 0;
                }
                let removed = 0;
                Object.keys(map).forEach((key) => {
                    if (!key || key.includes('::')) {
                        return;
                    }
                    delete map[key];
                    removed += 1;
                });
                if (removed > 0) {
                    console.warn(`[PracticeEnhancer] Purged unscoped ${label}: ${removed}`);
                }
                return removed;
            };

            purgeMap(this.answers, 'answer cache');
            purgeMap(this.correctAnswers, 'correct answer cache');
        },

        /**
         * Extract suite identifier from a DOM element
         * @param {HTMLElement} element - Element to inspect for suite ID
         * @returns {string|null} Suite ID, or null if unavailable
         */
        extractSuiteId: function (element) {
            if (!element) {
                return null;
            }

            // Method 1: Read directly from data-suite-id attribute
            if (element.dataset && element.dataset.suiteId) {
                return element.dataset.suiteId;
            }

            // Method 2: Read from nearest ancestor with data-suite-id
            const suiteContainer = element.closest('[data-suite-id]');
            if (suiteContainer && suiteContainer.dataset.suiteId) {
                return suiteContainer.dataset.suiteId;
            }

            // Method 3: Extract from .test-page element ID (for 100 P1/P4 structure)
            const testPage = element.closest('.test-page');
            if (testPage && testPage.id) {
                // Extract "set1" from "page-test1"
                const match = testPage.id.match(/page-test(\d+)/);
                if (match) {
                    return 'set' + match[1];
                }
                // Or use the ID directly
                return testPage.id;
            }

            // Method 4: Extract from the currently active test-page
            const activePage = document.querySelector('.test-page.active');
            if (activePage && activePage.id) {
                const match = activePage.id.match(/page-test(\d+)/);
                if (match) {
                    return 'set' + match[1];
                }
                return activePage.id;
            }

            // Method 5: Extract from .suite-container element
            const suiteContainerByClass = element.closest('.suite-container');
            if (suiteContainerByClass) {
                // Try extracting from ID or other attributes
                if (suiteContainerByClass.id) {
                    return suiteContainerByClass.id;
                }
                if (suiteContainerByClass.dataset.suite) {
                    return suiteContainerByClass.dataset.suite;
                }
            }

            // Default to null (single-suite mode)
            return null;
        },

        getEnhancerBaseUrl: function () {
            if (this.enhancerBaseUrl) {
                return this.enhancerBaseUrl;
            }
            this.enhancerBaseUrl = ENHANCER_BASE_URL;
            return this.enhancerBaseUrl;
        },

        buildFallbackUrls: function (paths) {
            return (paths || []).map((p) => {
                try {
                    return new URL(p, window.location.href).href;
                } catch (_) {
                    return null;
                }
            }).filter(Boolean);
        },

        ensureSpellingErrorCollector: async function () {
            if (window.spellingErrorCollector) {
                return true;
            }

            if (window.SpellingErrorCollector) {
                window.spellingErrorCollector = new window.SpellingErrorCollector();
                return true;
            }

            const tryLoad = async (urls) => {
                for (const url of urls) {
                    if (!url) continue;
                    try {
                        console.log('[PracticeEnhancer] Attempting to load SpellingErrorCollector:', url);
                        await dependencyLoader.loadScript(url);
                        if (!window.spellingErrorCollector && window.SpellingErrorCollector) {
                            window.spellingErrorCollector = new window.SpellingErrorCollector();
                        }
                        if (window.spellingErrorCollector) return true;
                    } catch (error) {
                        console.warn('[PracticeEnhancer] Failed to load SpellingErrorCollector:', error);
                    }
                }
                return false;
            };

            const baseUrl = this.getEnhancerBaseUrl();
            const baseCandidate = new URL('app/spellingErrorCollector.js', baseUrl).href;
            const fallbackUrls = this.buildFallbackUrls([
                '../../../../js/app/spellingErrorCollector.js',
                '../../../js/app/spellingErrorCollector.js',
                '../../js/app/spellingErrorCollector.js',
                '../js/app/spellingErrorCollector.js',
                './js/app/spellingErrorCollector.js'
            ]);

            const loaded = await tryLoad([baseCandidate, ...fallbackUrls]);
            return loaded;
        },

        cleanup: function () {
            console.log('[PracticeEnhancer] Cleaning up resources');
            if (this.answerCollectionInterval) {
                clearInterval(this.answerCollectionInterval);
                this.answerCollectionInterval = null;
            }
            this.stopInitRequestLoop();
            if (this.reviewNavBarElement && this.reviewNavBarElement.parentNode) {
                this.reviewNavBarElement.parentNode.removeChild(this.reviewNavBarElement);
            }
            this.reviewNavBarElement = null;
        },

        configure: function (options = {}) {
            if (!options || typeof options !== 'object') {
                console.warn('[PracticeEnhancer] configure: invalid configuration provided');
                return;
            }
            this.config = mergeConfig(this.config || DEFAULT_ENHANCER_CONFIG, options);
            console.log('[PracticeEnhancer] Configuration updated:', this.config);
            if (this.isInitialized) {
                this.collectAllAnswers();
            }
        },

        registerCollector: function (collector) {
            if (typeof collector !== 'function') {
                console.warn('[PracticeEnhancer] registerCollector: collector must be a function');
                return;
            }
            this.customCollectors.push(collector);
            if (this.isInitialized) {
                try {
                    collector({
                        addAnswer: (questionId, value) => this.addAnswer(questionId, value),
                        enhancer: this
                    });
                } catch (error) {
                    console.error('[PracticeEnhancer] Custom collector failed:', error);
                }
            }
        },

        runCustomCollectors: function () {
            if (!this.customCollectors.length) return;
            this.customCollectors.forEach(collector => {
                try {
                    collector({
                        addAnswer: (questionId, value) => this.addAnswer(questionId, value),
                        enhancer: this
                    });
                } catch (error) {
                    console.error('[PracticeEnhancer] Custom collector failed:', error);
                }
            });
        },

        normalizeQuestionId: function (questionId) {
            return normalizeQuestionKey(questionId);
        },

        addAnswer: function (questionId, value) {
            if (value === undefined || value === null) return null;
            const normalizedId = this.normalizeQuestionId(questionId);
            if (!normalizedId) return null;

            const normalizeSingle = (val) => {
                if (val === undefined || val === null) return null;
                if (typeof val === 'string') {
                    const trimmed = val.trim();
                    return trimmed.length ? trimmed : null;
                }
                if (typeof val === 'number' || typeof val === 'boolean') {
                    return String(val).trim();
                }
                if (typeof val === 'object' && val !== null) {
                    if (typeof val.value === 'string') {
                        return val.value.trim() || null;
                    }
                    if (typeof val.text === 'string') {
                        return val.text.trim() || null;
                    }
                }
                const str = String(val).trim();
                return str.length ? str : null;
            };

            if (Array.isArray(value)) {
                const normalizedArray = value
                    .map((item) => normalizeSingle(item))
                    .filter(Boolean);
                if (!normalizedArray.length) {
                    return null;
                }
                const deduped = [];
                normalizedArray.forEach((item) => {
                    if (!deduped.includes(item)) {
                        deduped.push(item);
                    }
                });
                this.answers[normalizedId] = deduped;
                return normalizedId;
            }

            const normalizedValue = normalizeSingle(value);
            if (normalizedValue === null) {
                return null;
            }
            this.answers[normalizedId] = normalizedValue;
            return normalizedId;
        },

        addCorrectAnswer: function (questionId, value) {
            if (value === undefined || value === null) return null;
            const normalizedId = this.normalizeQuestionId(questionId);
            if (!normalizedId) return null;
            this.correctAnswers[normalizedId] = Array.isArray(value) ? value : String(value).trim();
            return normalizedId;
        },

        normalizeReplayMap: function (rawMap) {
            const normalized = {};
            if (!rawMap || typeof rawMap !== 'object') {
                return normalized;
            }
            Object.entries(rawMap).forEach(([key, value]) => {
                let candidate = key;
                if (typeof candidate === 'string' && candidate.includes('::')) {
                    const split = candidate.split('::');
                    candidate = split[split.length - 1];
                }
                const normalizedKey = this.normalizeQuestionId(candidate);
                if (!normalizedKey) {
                    return;
                }
                normalized[normalizedKey] = value;
            });
            return normalized;
        },

        buildReplayResultsFromEntry: function (entry = {}) {
            const answers = this.normalizeReplayMap(entry.answers || {});
            const correctAnswers = this.normalizeReplayMap(entry.correctAnswerMap || (entry.realData && entry.realData.correctAnswerMap) || {});
            const rawComparison = this.normalizeReplayMap(entry.answerComparison || {});
            const questionIds = new Set([
                ...Object.keys(answers),
                ...Object.keys(correctAnswers),
                ...Object.keys(rawComparison),
                ...(Array.isArray(entry.allQuestionIds)
                    ? entry.allQuestionIds.map((item) => this.normalizeQuestionId(item)).filter(Boolean)
                    : [])
            ]);

            const answerComparison = {};
            questionIds.forEach((questionId) => {
                const rawEntry = rawComparison[questionId];
                const item = (rawEntry && typeof rawEntry === 'object' && !Array.isArray(rawEntry))
                    ? rawEntry
                    : {};
                const userAnswer = Object.prototype.hasOwnProperty.call(item, 'userAnswer')
                    ? item.userAnswer
                    : (Object.prototype.hasOwnProperty.call(answers, questionId) ? answers[questionId] : '');
                const hasCanonicalCorrectAnswer = Object.prototype.hasOwnProperty.call(correctAnswers, questionId);
                const correctAnswer = hasCanonicalCorrectAnswer ? correctAnswers[questionId] : '';
                const isCorrect = hasCanonicalCorrectAnswer
                    ? this.compareAnswers(userAnswer, correctAnswer)
                    : null;
                answerComparison[questionId] = {
                    questionId,
                    userAnswer,
                    correctAnswer,
                    isCorrect
                };
            });

            let scoreInfo = {};
            if (entry.scoreInfo && typeof entry.scoreInfo === 'object') {
                scoreInfo = Object.assign({}, entry.scoreInfo);
            } else {
                scoreInfo = {};
            }
            const derivedScore = this.calculateScoreFromComparison(answerComparison) || { correct: 0, total: questionIds.size, accuracy: 0, percentage: 0 };
            const hasCanonicalCorrectAnswers = Object.keys(correctAnswers).length > 0;
            scoreInfo.correct = hasCanonicalCorrectAnswers || !Number.isFinite(Number(scoreInfo.correct)) ? derivedScore.correct : Number(scoreInfo.correct);
            scoreInfo.total = hasCanonicalCorrectAnswers || !Number.isFinite(Number(scoreInfo.total)) ? derivedScore.total : Number(scoreInfo.total);
            scoreInfo.accuracy = hasCanonicalCorrectAnswers || !Number.isFinite(Number(scoreInfo.accuracy)) ? derivedScore.accuracy : Number(scoreInfo.accuracy);
            scoreInfo.percentage = hasCanonicalCorrectAnswers || !Number.isFinite(Number(scoreInfo.percentage))
                ? derivedScore.percentage
                : Number(scoreInfo.percentage);
            scoreInfo.percentage = Number.isFinite(Number(scoreInfo.percentage))
                ? Number(scoreInfo.percentage)
                : Math.round(scoreInfo.accuracy * 100);

            return {
                answers,
                correctAnswers,
                answerComparison,
                scoreInfo
            };
        },

        applyReplayAnswersToDom: function (answers) {
            if (!answers || typeof answers !== 'object') {
                return;
            }

            Object.entries(answers).forEach(([questionId, rawValue]) => {
                const normalizedId = this.normalizeQuestionId(questionId);
                if (!normalizedId) {
                    return;
                }

                const aliases = Array.from(new Set([
                    normalizedId,
                    normalizedId.replace(/^q/i, ''),
                    `question${normalizedId.replace(/^q/i, '')}`
                ])).filter(Boolean);

                const values = Array.isArray(rawValue)
                    ? rawValue.map((item) => String(item).trim()).filter(Boolean)
                    : String(rawValue == null ? '' : rawValue).split(',').map((item) => item.trim()).filter(Boolean);
                const firstValue = values[0] || '';

                aliases.forEach((alias) => {
                    const escapedAlias = cssEscape(alias);
                    const selector = [
                        `input[name="${escapedAlias}"]`,
                        `textarea[name="${escapedAlias}"]`,
                        `select[name="${escapedAlias}"]`,
                        `input[id="${escapedAlias}"]`,
                        `textarea[id="${escapedAlias}"]`,
                        `select[id="${escapedAlias}"]`
                    ].join(', ');
                    const fields = document.querySelectorAll(selector);
                    fields.forEach((field) => {
                        if (field instanceof HTMLInputElement) {
                            if (field.type === 'radio' || field.type === 'checkbox') {
                                const candidate = String(field.value || field.dataset.option || field.id || '').trim();
                                field.checked = values.includes(candidate);
                            } else {
                                field.value = firstValue;
                            }
                        } else if (field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) {
                            field.value = firstValue;
                        }
                    });
                });
            });
        },

        setReviewMode: function (enabled) {
            this.reviewMode = Boolean(enabled);
            this.readOnly = this.reviewMode;
            document.body.classList.toggle('practice-review-readonly', this.readOnly);

            const controls = document.querySelectorAll('input, textarea, select');
            controls.forEach((control) => {
                if (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement || control instanceof HTMLSelectElement) {
                    control.disabled = this.readOnly;
                }
            });

            const actionButtons = document.querySelectorAll('#submit-btn, #reset-btn, button[type="submit"], [data-submit-suite], .suite-submit-btn');
            actionButtons.forEach((button) => {
                if (button instanceof HTMLButtonElement || button instanceof HTMLInputElement) {
                    button.disabled = this.readOnly;
                }
            });
        },

        ensureReviewNavStyles: function () {
            if (document.getElementById('practice-review-nav-style')) {
                return;
            }
            const style = document.createElement('style');
            style.id = 'practice-review-nav-style';
            style.textContent = `
                #practice-review-nav { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); display: inline-flex; align-items: center; gap: 8px; z-index: 2; }
                #practice-review-nav button { border: 1px solid rgba(148, 163, 184, 0.6); border-radius: 6px; padding: 4px 10px; background: #fff; color: #0f172a; font-size: 12px; font-weight: 600; cursor: pointer; }
                #practice-review-nav button:disabled { opacity: 0.4; cursor: not-allowed; }
            `;
            document.head.appendChild(style);
        },

        captureDraftHighlights: function () {
            if (typeof window.getPracticeHighlights === 'function') {
                try {
                    const direct = window.getPracticeHighlights();
                    return Array.isArray(direct) ? direct.slice() : [];
                } catch (_) {
                    // ignore highlight snapshot failures
                }
            }
            const shared = window.__READING_HIGHLIGHT_SHARED__;
            if (!shared || typeof shared.snapshotHighlights !== 'function') {
                return [];
            }
            const rootsByScope = {
                left: document.querySelector('#passage-left, .passage-left, #reading-passage, .reading-passage, #left-column, .left-column'),
                groups: document.querySelector('#question-groups, .question-groups, #questions-container, .questions-container, #right-column, .right-column')
            };
            if (!rootsByScope.left && !rootsByScope.groups) {
                return [];
            }
            try {
                return shared.snapshotHighlights(rootsByScope);
            } catch (_) {
                return [];
            }
        },

        captureDraftNoteText: function () {
            if (typeof window.getNotesText === 'function') {
                try {
                    const direct = window.getNotesText();
                    return typeof direct === 'string' ? direct : '';
                } catch (_) {
                    // ignore note snapshot failures
                }
            }
            const noteField = document.querySelector(
                '#notes-panel textarea, #notes-panel input[type="text"], #notes-panel input:not([type]), textarea[name="notes"], textarea[name="note"], input[name="notes"], input[name="note"]'
            );
            return noteField && typeof noteField.value === 'string' ? noteField.value : '';
        },

        captureDraftMarkedQuestions: function () {
            if (typeof window.getPracticeMarkedQuestions === 'function') {
                try {
                    const direct = window.getPracticeMarkedQuestions();
                    return Array.isArray(direct) ? direct.slice() : [];
                } catch (_) {
                    // ignore marked-question snapshot failures
                }
            }
            return [];
        },

        buildPracticeDraftSnapshot: function (options = {}) {
            if (options.collectAnswers !== false) {
                this.collectAllAnswers();
            }
            const updatedAt = Number.isFinite(Number(options.updatedAt))
                ? Number(options.updatedAt)
                : Date.now();
            return {
                answers: Object.assign({}, this.answers),
                highlights: this.captureDraftHighlights(),
                noteText: this.captureDraftNoteText(),
                scrollY: Number.isFinite(Number(window.scrollY)) ? Number(window.scrollY) : 0,
                markedQuestions: this.captureDraftMarkedQuestions(),
                updatedAt
            };
        },

        buildReviewNavigatePayload: function (direction, options = {}) {
            const draft = this.buildPracticeDraftSnapshot();
            return {
                direction,
                examId: this.resolveExamId(),
                sessionId: null,
                reviewSessionId: this.reviewSessionId || (this.reviewContext && this.reviewContext.reviewSessionId) || null,
                currentIndex: Number.isInteger(this.reviewEntryIndex) ? this.reviewEntryIndex : 0,
                suiteSessionId: this.suiteSessionId || (this.reviewContext && this.reviewContext.suiteSessionId) || null,
                suiteReviewMode: this.suiteReviewMode === true,
                finalizeOnNext: Boolean(options.finalizeOnNext),
                draft,
                draftUpdatedAt: draft.updatedAt,
                answers: draft.answers,
                highlights: draft.highlights,
                noteText: draft.noteText,
                scrollY: draft.scrollY,
                markedQuestions: draft.markedQuestions
            };
        },

        ensureReviewNavBar: function () {
            if (this.reviewNavBarElement && this.reviewNavBarElement.isConnected) {
                return this.reviewNavBarElement;
            }
            this.ensureReviewNavStyles();

            const bar = document.createElement('div');
            bar.id = 'practice-review-nav';
            bar.innerHTML = `
                <button type="button" data-review-nav="prev">Previous</button>
                <button type="button" data-review-nav="next">Next</button>
            `;
            bar.addEventListener('click', (event) => {
                const button = event.target && event.target.closest
                    ? event.target.closest('button[data-review-nav]')
                    : null;
                if (!button || button.disabled) {
                    return;
                }
                const direction = button.dataset.reviewNav;
                if (!direction) {
                    return;
                }
                this.sendMessage('REVIEW_NAVIGATE', this.buildReviewNavigatePayload(direction, {
                    finalizeOnNext: Boolean(direction === 'next' && bar.dataset && bar.dataset.finalizeOnNext === 'true')
                }));
            });
            const header = document.querySelector('body > header') || document.querySelector('header');
            if (header) {
                try {
                    if (window.getComputedStyle(header).position === 'static') {
                        header.style.position = 'relative';
                        header.dataset.reviewNavPatched = '1';
                    }
                } catch (_) {
                    header.style.position = 'relative';
                    header.dataset.reviewNavPatched = '1';
                }
                header.appendChild(bar);
            } else {
                document.body.insertAdjacentElement('afterbegin', bar);
            }
            this.reviewNavBarElement = bar;
            return bar;
        },

        setReviewNavVisibility: function (visible) {
            const bar = this.ensureReviewNavBar();
            if (bar && bar.style) {
                bar.style.display = visible ? 'inline-flex' : 'none';
            }
        },

        applyReviewContext: function (context = {}) {
            const contextExamId = context && context.examId != null ? String(context.examId).trim() : '';
            const currentExamId = this.examId != null ? String(this.examId).trim() : '';
            if (contextExamId && currentExamId && contextExamId !== currentExamId) {
                return;
            }
            this.reviewContext = context;
            this.suiteReviewMode = Boolean(context.suiteReviewMode);
            const viewMode = context.viewMode === 'answering' ? 'answering' : 'review';
            this.reviewViewMode = viewMode;
            if (context.reviewSessionId) {
                this.reviewSessionId = context.reviewSessionId;
            }
            if (Number.isInteger(context.currentIndex)) {
                this.reviewEntryIndex = context.currentIndex;
            }
            const bar = this.ensureReviewNavBar();
            const shouldShowNav = context.showNav !== false;
            this.setReviewNavVisibility(shouldShowNav);
            const prevBtn = bar.querySelector('button[data-review-nav="prev"]');
            const nextBtn = bar.querySelector('button[data-review-nav="next"]');
            const currentIndex = Number.isFinite(Number(context.currentIndex)) ? Number(context.currentIndex) : this.reviewEntryIndex;
            const total = Number.isFinite(Number(context.total)) ? Number(context.total) : 1;
            bar.dataset.reviewIndex = String(currentIndex);
            bar.dataset.reviewTotal = String(total);
            bar.dataset.viewMode = viewMode;
            bar.dataset.finalizeOnNext = context.finalizeOnNext ? 'true' : 'false';
            if (prevBtn) {
                prevBtn.disabled = !context.canPrev;
            }
            if (nextBtn) {
                nextBtn.disabled = !context.canNext;
            }
            if (viewMode === 'answering') {
                this.setReviewMode(false);
            } else {
                this.setReviewMode(context.readOnly !== false);
            }
        },

        renderReplayFallbackTable: function (results) {
            const resultsEl = document.getElementById('results');
            if (!resultsEl || !results || !results.answerComparison) {
                return;
            }

            const rows = Object.values(results.answerComparison).map((entry) => {
                const label = this.normalizeQuestionId(entry.questionId) || entry.questionId;
                const userAnswer = Array.isArray(entry.userAnswer) ? entry.userAnswer.join(', ') : (entry.userAnswer || 'No Answer');
                const correctAnswer = Array.isArray(entry.correctAnswer) ? entry.correctAnswer.join(', ') : (entry.correctAnswer || '');
                const status = entry.isCorrect ? '✓' : '✗';
                const statusClass = entry.isCorrect ? 'result-correct' : 'result-incorrect';
                return `
                    <tr>
                        <td>${label}</td>
                        <td>${userAnswer}</td>
                        <td>${correctAnswer}</td>
                        <td class="${statusClass}">${status}</td>
                    </tr>
                `;
            }).join('');

            resultsEl.innerHTML = `
                <h4>Review Results</h4>
                <p>Score ${results.scoreInfo?.correct ?? 0} / ${results.scoreInfo?.total ?? 0} · ${results.scoreInfo?.percentage ?? 0}%</p>
                <table class="results-table">
                    <thead>
                        <tr>
                            <th>Question</th>
                            <th>Your Answer</th>
                            <th>Correct Answer</th>
                            <th>Result</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            `;
            resultsEl.style.display = 'block';
        },

        applyReplayRecord: function (payload = {}) {
            const entry = payload && typeof payload.entry === 'object' ? payload.entry : payload;
            const entryExamId = entry && entry.examId != null ? String(entry.examId).trim() : '';
            const currentExamId = this.examId != null ? String(this.examId).trim() : '';
            if (entryExamId && currentExamId && entryExamId !== currentExamId) {
                return;
            }
            const replayResults = this.buildReplayResultsFromEntry(entry || {});
            if (payload.reviewSessionId) {
                this.reviewSessionId = payload.reviewSessionId;
            }
            if (Number.isInteger(payload.reviewEntryIndex)) {
                this.reviewEntryIndex = payload.reviewEntryIndex;
            }
            this.reviewViewMode = 'review';
            this.setReviewMode(payload.readOnly !== false);
            this.answers = Object.assign({}, replayResults.answers);
            this.correctAnswers = Object.assign({}, replayResults.correctAnswers);
            this.allQuestionIds = Object.keys(replayResults.answerComparison || {}).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
            this.applyReplayAnswersToDom(this.answers);
            const replayMarks = Array.isArray(payload.markedQuestions)
                ? payload.markedQuestions
                : (Array.isArray(entry.markedQuestions)
                    ? entry.markedQuestions
                    : (Array.isArray(entry.metadata && entry.metadata.markedQuestions)
                        ? entry.metadata.markedQuestions
                        : []));
            if (typeof window.setPracticeMarkedQuestions === 'function') {
                try {
                    window.setPracticeMarkedQuestions(replayMarks);
                } catch (_) {
                    // ignore mark replay failures
                }
            }

            const finalPayload = Object.assign({
                examId: entry.examId || this.examId,
                sessionId: this.sessionId,
                status: 'final',
                metadata: Object.assign({}, entry.metadata || {}, {
                    practiceMode: 'review',
                    readOnly: true,
                    replay: true
                })
            }, replayResults);
            this.dispatchPracticeResultsEvent(finalPayload);

            setTimeout(() => {
                if (!this.hasRenderableResults()) {
                    this.renderReplayFallbackTable(finalPayload);
                }
            }, 120);
        },

        captureQuestionSet: function () {
            const idSet = new Set(Array.isArray(this.allQuestionIds) ? this.allQuestionIds : []);
            const addCandidate = (candidate) => {
                const normalized = this.normalizeQuestionId(candidate);
                if (normalized) {
                    idSet.add(normalized);
                }
            };

            const navItems = document.querySelectorAll('.practice-nav .q-item');
            navItems.forEach((item) => {
                addCandidate(item.dataset.question || item.textContent || item.getAttribute('data-index'));
            });

            const questionHolders = document.querySelectorAll('[data-question], [data-question-id], [data-qid]');
            questionHolders.forEach((element) => {
                addCandidate(
                    element.dataset.question ||
                    element.dataset.questionId ||
                    element.dataset.qid
                );
            });

            const inputs = document.querySelectorAll('input[name], textarea[name], select[name]');
            inputs.forEach((element) => {
                addCandidate(element.name || element.id);
            });

            const sorted = Array.from(idSet).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
            this.allQuestionIds = sorted;
            return sorted;
        },

        setupCommunication: function () {
            this.parentWindow = window.opener || window.parent;
            if (!this.parentWindow || this.parentWindow === window) {
                console.warn('[PracticeEnhancer] No parent window detected');
                return;
            }
            this.startInitRequestLoop();
            window.addEventListener('message', (event) => {
                const payload = event && event.data ? event.data : null;
                if (!payload || typeof payload.type !== 'string') {
                    return;
                }
                const messageType = String(payload.type).toUpperCase();
                const payloadData = payload.data || {};
                if (!event || event.source !== this.parentWindow || payload.source !== HOST_MESSAGE_SOURCE) {
                    return;
                }

                if (messageType === 'INIT_SESSION' || messageType === 'INIT_EXAM_SESSION') {
                    const initData = payloadData;
                    const incomingOrigin = typeof event.origin === 'string' ? event.origin : '';
                    const declaredOrigin = typeof initData.parentOrigin === 'string' ? initData.parentOrigin : '';
                    const incomingToken = typeof initData.windowSessionToken === 'string'
                        ? initData.windowSessionToken.trim()
                        : '';
                    if (!incomingToken) return;
                    const expectedParentOrigin = this.expectedParentOrigin
                        && this.expectedParentOrigin !== 'file://'
                        && !String(this.expectedParentOrigin).startsWith('file:')
                        ? this.expectedParentOrigin
                        : '';
                    if (expectedParentOrigin) {
                        if (incomingOrigin !== expectedParentOrigin || declaredOrigin !== expectedParentOrigin) {
                            return;
                        }
                        this.parentOrigin = expectedParentOrigin;
                        this.parentOriginIsOpaque = false;
                    } else if (window.location.protocol === 'file:') {
                        const trustedFileOrigin = incomingOrigin === 'null'
                            && (declaredOrigin === 'null' || declaredOrigin === '' || declaredOrigin === 'file://');
                        if (!trustedFileOrigin) {
                            return;
                        }
                        this.parentOrigin = 'null';
                        this.parentOriginIsOpaque = true;
                    } else {
                        const trustedWebOrigin = Boolean(incomingOrigin)
                            && incomingOrigin !== 'null'
                            && incomingOrigin !== 'file://'
                            && declaredOrigin === incomingOrigin;
                        if (!trustedWebOrigin) {
                            return;
                        }
                        this.parentOrigin = incomingOrigin;
                        this.parentOriginIsOpaque = false;
                    }
                    this.windowSessionToken = incomingToken;
                    this.sessionId = initData.sessionId;
                    this.examId = initData.examId; // Store examId
                    if (initData.reviewSessionId) {
                        this.reviewSessionId = initData.reviewSessionId;
                    }
                    if (Number.isInteger(initData.reviewEntryIndex)) {
                        this.reviewEntryIndex = initData.reviewEntryIndex;
                    }
                    if (initData.reviewMode) {
                        this.setReviewMode(initData.readOnly !== false);
                    }
                    if (initData.suiteSessionId) {
                        this.enableSuiteMode(initData);
                    }
                    this.stopInitRequestLoop();
                    console.log('[PracticeEnhancer] Session initialized:', this.sessionId, 'Exam ID:', this.examId);
                    this.sendMessage('SESSION_READY', {
                        pageType: this.detectPageType(),
                        sessionId: this.sessionId,
                        suiteSessionId: this.suiteSessionId || null,
                        url: window.location.href,
                        title: document.title,
                        reviewMode: this.reviewMode,
                        viewMode: this.reviewViewMode || (this.reviewMode ? 'review' : 'answering'),
                        suiteReviewMode: this.suiteReviewMode === true,
                        readOnly: this.readOnly,
                        reviewSessionId: this.reviewSessionId || null,
                        reviewEntryIndex: this.reviewEntryIndex
                    });
                    return;
                }

                const incomingOrigin = typeof event.origin === 'string' ? event.origin : '';
                const incomingToken = typeof payloadData.windowSessionToken === 'string'
                    ? payloadData.windowSessionToken.trim()
                    : '';
                const originMatches = this.parentOriginIsOpaque
                    ? incomingOrigin === 'null'
                    : Boolean(this.parentOrigin && incomingOrigin === this.parentOrigin);
                if (!originMatches || !this.windowSessionToken || incomingToken !== this.windowSessionToken) {
                    return;
                }

                if (messageType === 'REPLAY_PRACTICE_RECORD') {
                    this.applyReplayRecord(payloadData || {});
                    return;
                }

                if (messageType === 'REVIEW_CONTEXT') {
                    this.applyReviewContext(payloadData || {});
                    return;
                }

                if (!this.suiteModeActive) {
                    return;
                }

                if (messageType === 'SUITE_NAVIGATE') {
                    this.handleSuiteNavigation(payloadData || {});
                } else if (messageType === 'SUITE_FORCE_CLOSE') {
                    this.teardownSuiteGuards();
                    if (this._nativeClose) {
                        this._nativeClose();
                    }
                }
            });
            console.log('[PracticeEnhancer] Communication setup completed');
        },

        startInitRequestLoop: function () {
            if (!this.parentWindow || this.parentWindow === window) {
                return;
            }
            if (this.initRequestTimer) {
                return;
            }
            const sendRequest = () => {
                if (this.sessionId) {
                    this.stopInitRequestLoop();
                    return;
                }
                const derivedExamId = this.extractExamIdFromUrl();
                if (!this.examId && derivedExamId) {
                    this.examId = derivedExamId;
                }
                this.sendMessage('REQUEST_INIT', {
                    examId: this.examId || null,
                    derivedExamId,
                    url: window.location.href,
                    title: document.title,
                    timestamp: Date.now()
                });
            };
            sendRequest();
            this.initRequestTimer = setInterval(sendRequest, 2000);
        },

        stopInitRequestLoop: function () {
            if (this.initRequestTimer) {
                clearInterval(this.initRequestTimer);
                this.initRequestTimer = null;
            }
        },

        enableSuiteMode: function (initData = {}) {
            if (this.suiteModeActive) {
                return;
            }

            this.suiteModeActive = true;
            this.suiteSessionId = initData.suiteSessionId || null;
            this.installSuiteGuards();
        },

        installSuiteGuards: function () {
            if (this.suiteGuardsInstalled) {
                return;
            }

            this.suiteGuardsInstalled = true;
            this._nativeClose = typeof window.close === 'function' ? window.close.bind(window) : null;
            this._nativeOpen = typeof window.open === 'function' ? window.open.bind(window) : null;

            const windowName = typeof window.name === 'string'
                ? window.name.trim().toLowerCase()
                : '';

            const isSelfTarget = (rawTarget) => {
                if (rawTarget == null) {
                    return true;
                }

                const normalized = typeof rawTarget === 'string'
                    ? rawTarget.trim().toLowerCase()
                    : String(rawTarget).trim().toLowerCase();

                if (!normalized) {
                    return true;
                }

                if (windowName && normalized === windowName) {
                    return true;
                }

                if (['_self', 'self', '_parent', 'parent', '_top', 'top', 'window', 'this'].includes(normalized)) {
                    return true;
                }

                return false;
            };

            const guardClose = () => {
                this.notifySuiteCloseAttempt('script_request');
                return undefined;
            };

            try { window.close = guardClose; } catch (_) { }
            try { window.self.close = guardClose; } catch (_) { }
            try { window.top.close = guardClose; } catch (_) { }

            if (this._nativeOpen) {
                const originalOpen = this._nativeOpen;
                window.open = (url = '', target = '', features = '') => {
                    if (isSelfTarget(target)) {
                        this.notifySuiteCloseAttempt('self_target_open');
                        return window;
                    }
                    return originalOpen(url, target, features);
                };
            }

            this._suiteBackGuardController = null;
            this._suitePopstateHandler = null;
            this._suiteHistoryGuardPushed = false;
            this._suiteHistoryGuardToken = null;
            this._suiteHistoryBypassPopstate = false;

            const suiteBackGuardFactory = (
                window.SuiteBackGuard && typeof window.SuiteBackGuard.create === 'function'
            )
                ? window.SuiteBackGuard.create
                : (typeof window.createSuiteBackGuard === 'function' ? window.createSuiteBackGuard : null);

            if (suiteBackGuardFactory) {
                this._suiteBackGuardController = suiteBackGuardFactory({
                    getSuiteSessionId: () => this.suiteSessionId || null,
                    onBlocked: () => {
                        this.notifySuiteCloseAttempt('history_back_blocked');
                    }
                });
                if (
                    this._suiteBackGuardController
                    && typeof this._suiteBackGuardController.activate === 'function'
                ) {
                    this._suiteBackGuardController.activate();
                    return;
                }
            }

            // Fallback path when shared back guard helper is unavailable.
            this._suiteHistoryGuardToken = `suite_guard_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
            this._suitePopstateHandler = (event) => {
                if (this._suiteHistoryBypassPopstate) {
                    return;
                }
                const currentToken = event && event.state && event.state.__suiteGuardToken;
                if (currentToken && currentToken === this._suiteHistoryGuardToken) {
                    return;
                }
                try {
                    this._suiteHistoryBypassPopstate = true;
                    const marker = Object.assign({}, (event && event.state && typeof event.state === 'object') ? event.state : {}, {
                        __suiteGuard: true,
                        __suiteGuardToken: this._suiteHistoryGuardToken,
                        suiteSessionId: this.suiteSessionId || null,
                        timestamp: Date.now()
                    });
                    window.history.pushState(marker, document.title, window.location.href);
                    this.notifySuiteCloseAttempt('history_back_blocked');
                } catch (_) {
                    // ignore history failures
                } finally {
                    setTimeout(() => {
                        this._suiteHistoryBypassPopstate = false;
                    }, 0);
                }
            };
            try {
                const marker = Object.assign({}, (window.history.state && typeof window.history.state === 'object') ? window.history.state : {}, {
                    __suiteGuard: true,
                    __suiteGuardToken: this._suiteHistoryGuardToken,
                    suiteSessionId: this.suiteSessionId || null,
                    timestamp: Date.now()
                });
                window.history.pushState(marker, document.title, window.location.href);
                this._suiteHistoryGuardPushed = true;
            } catch (_) {
                this._suiteHistoryGuardPushed = false;
            }
            window.addEventListener('popstate', this._suitePopstateHandler);
        },

        teardownSuiteGuards: function () {
            if (!this.suiteGuardsInstalled) {
                return;
            }

            this.suiteGuardsInstalled = false;

            if (this._nativeClose) {
                try {
                    window.close = this._nativeClose;
                    window.self.close = this._nativeClose;
                    window.top.close = this._nativeClose;
                } catch (_) { }
            }

            if (this._nativeOpen) {
                try {
                    window.open = this._nativeOpen;
                } catch (_) { }
            }

            if (this._suiteBackGuardController && typeof this._suiteBackGuardController.deactivate === 'function') {
                try {
                    this._suiteBackGuardController.deactivate();
                } catch (_) {
                    // ignore guard teardown failures
                }
            }
            this._suiteBackGuardController = null;

            if (this._suitePopstateHandler) {
                try {
                    window.removeEventListener('popstate', this._suitePopstateHandler);
                } catch (_) { }
            }
            if (this._suiteHistoryGuardPushed) {
                try {
                    const state = window.history.state;
                    const currentToken = state && state.__suiteGuardToken;
                    if (currentToken && currentToken === this._suiteHistoryGuardToken) {
                        const restored = Object.assign({}, state);
                        delete restored.__suiteGuard;
                        delete restored.__suiteGuardToken;
                        delete restored.suiteSessionId;
                        delete restored.timestamp;
                        window.history.replaceState(restored, document.title, window.location.href);
                    }
                } catch (_) {
                    // ignore restore failures
                }
            }
            this._suitePopstateHandler = null;
            this._suiteHistoryGuardPushed = false;
            this._suiteHistoryGuardToken = null;
            this._suiteHistoryBypassPopstate = false;

            this.suiteModeActive = false;
            this.suiteSessionId = null;
        },

        notifySuiteCloseAttempt: function (reason) {
            this.sendMessage('SUITE_CLOSE_ATTEMPT', {
                examId: this.examId || null,
                suiteSessionId: this.suiteSessionId || null,
                reason: reason || 'unknown',
                timestamp: Date.now()
            });
        },

        handleSuiteNavigation: function (data) {
            if (!data || !data.url) {
                return;
            }
            const targetSuiteSessionId = data && typeof data.suiteSessionId === 'string'
                ? data.suiteSessionId.trim()
                : '';
            const currentSuiteSessionId = this && typeof this.suiteSessionId === 'string'
                ? this.suiteSessionId.trim()
                : '';
            if (targetSuiteSessionId && currentSuiteSessionId && targetSuiteSessionId !== currentSuiteSessionId) {
                return;
            }

            if (data.examId) {
                this.nextExamId = data.examId;
            }

            try {
                window.location.href = data.url;
            } catch (error) {
                console.warn('[PracticeEnhancer] Suite navigation failed:', error);
            }
        },

        detectPageType: function () {
            const context = this.getPageContext();
            if (context && context.categoryCode && context.categoryCode !== 'unknown') {
                return context.categoryCode;
            }
            const title = document.title || '';
            const url = window.location.href || '';
            if (title.includes('P1') || url.includes('P1')) return 'P1';
            if (title.includes('P2') || url.includes('P2')) return 'P2';
            if (title.includes('P3') || url.includes('P3')) return 'P3';
            if (/Part\s*4/i.test(title) || /Part\s*4/i.test(url) || title.includes('P4') || url.includes('P4')) return 'P4';
            const pathParts = url.split('/');
            for (let part of pathParts) {
                if (part.match(/^P[123]$/i)) {
                    return part.toUpperCase();
                }
                if (part.match(/^P4$/i)) {
                    return 'P4';
                }
            }
            return 'unknown';
        },

        getPageContext: function (forceRefresh = false) {
            const context = getPracticePageContext(forceRefresh);
            this.pageContext = context;
            return context;
        },

        detectPracticeType: function () {
            // Note: do not return categoryCode (it is 'P1'/'P2', etc., not 'listening'/'reading')
            const doc = document;
            const fromBody = doc.body && doc.body.dataset
                ? [
                    doc.body.dataset.practiceType,
                    doc.body.dataset.examType,
                    doc.body.dataset.type
                ]
                : [];
            const meta = doc.querySelector('meta[name="practice-type"], meta[name="exam-type"]');
            const hints = [
                ...fromBody,
                meta ? meta.content : null,
                doc.title || ''
            ];
            const url = (window.location.href || '').toLowerCase();
            const bodyClass = doc.body ? doc.body.className.toLowerCase() : '';
            const joined = hints
                .filter(Boolean)
                .map((hint) => hint.toLowerCase())
                .concat([url, bodyClass]);
            const isListening = joined.some((hint) => /listen|audio|hearing/.test(hint))
                || url.includes('listeningpractice')
                || url.includes('/listening/');
            return isListening ? 'listening' : 'reading';
        },

        // Extract real examId from URL or page metadata
        extractExamIdFromUrl: function () {
            // Prefer explicit config/parameters
            const doc = document;
            const metaExamId = doc.querySelector('meta[name="exam-id"], meta[name="examId"]');
            if (metaExamId && metaExamId.content) {
                return metaExamId.content.trim();
            }
            if (doc.body && doc.body.dataset) {
                if (doc.body.dataset.examId) {
                    return doc.body.dataset.examId.trim();
                }
                if (doc.body.dataset.examid) {
                    return doc.body.dataset.examid.trim();
                }
            }
            const context = this.getPageContext();
            if (context && context.examId) {
                return context.examId;
            }
            try {
                const urlParams = new URLSearchParams(window.location.search || '');
                if (urlParams.has('examId')) {
                    const qp = urlParams.get('examId');
                    if (qp) {
                        return qp.trim();
                    }
                }
            } catch (_) { }

            const url = window.location.href || '';
            const title = document.title || '';
            const pathParts = (window.location.pathname || url).split('/').map((part) => decodeURIComponent(part || '').trim()).filter(Boolean);
            let foundNumber = null;
            let foundPart = null;
            let foundSlug = null;
            let isListening = pathParts.some((part) => /listening/i.test(part));

            const normalizeSlug = (text) => {
                return text
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/gi, '-')
                    .replace(/^-+|-+$/g, '');
            };

            // Try extracting exam number and part from path
            for (let part of pathParts) {
                if (foundNumber === null) {
                    const numMatch = part.match(/^(\d+)[\.\-\s]?/);
                    if (numMatch) {
                        foundNumber = numMatch[1];
                    }
                }
                if (foundPart === null) {
                    const pMatch = part.match(/p(?:art)?\s*([1-4])/i);
                    if (pMatch) {
                        foundPart = pMatch[1];
                    }
                }
                if (!foundSlug && part.length > 6 && /[a-z]/i.test(part)) {
                    foundSlug = normalizeSlug(part);
                }
            }

            // Also include part/number if present in the title
            if (!foundPart || !foundNumber) {
                const titleMatch = title.match(/p(?:art)?\s*([1-4])[^0-9]*?(\d+)?/i);
                if (titleMatch) {
                    if (!foundPart && titleMatch[1]) {
                        foundPart = titleMatch[1];
                    }
                    if (!foundNumber && titleMatch[2]) {
                        foundNumber = titleMatch[2];
                    }
                }
            }

            // Prefer using exam number when building ID
            if (foundNumber) {
                if (foundPart) {
                    const prefix = isListening ? 'listening' : 'p';
                    return `${prefix}${isListening ? '' : foundPart.toLowerCase()}-${foundNumber}`;
                }
                return `${isListening ? 'listening' : 'practice'}-${foundNumber}`;
            }

            if (foundPart && foundSlug) {
                const prefix = isListening ? 'listening' : 'p';
                return `${prefix}${isListening ? '' : foundPart.toLowerCase()}-${foundSlug}`;
            }

            if (foundSlug) {
                return foundSlug;
            }

            // Final fallback: return page type
            return this.detectPageType();
        },

        extractSuiteSessionIdFromUrl: function () {
            try {
                const params = new URLSearchParams(window.location.search || '');
                const suiteSessionId = params.get('suiteSessionId');
                return suiteSessionId ? String(suiteSessionId).trim() : null;
            } catch (_) {
                return null;
            }
        },

        resolveExamId: function () {
            const derived = this.examId || this.extractExamIdFromUrl();
            const sessionPrefix = this.sessionId ? String(this.sessionId).split('_')[0] : null;
            const pageType = this.detectPageType();
            const fallbackBase = derived || sessionPrefix || (pageType ? `practice-${pageType.toLowerCase()}` : null) || `practice-${Date.now()}`;
            const safe = String(fallbackBase || 'practice-unknown').replace(/[^a-zA-Z0-9_-]/g, '-').replace(/--+/g, '-');
            this.examId = safe;
            return safe;
        },

        normalizeAnswerMap: function (answersMap) {
            const normalized = {};
            if (!answersMap || typeof answersMap !== 'object') {
                return normalized;
            }
            Object.entries(answersMap).forEach(([key, value]) => {
                const normalizedKey = this.addCorrectAnswer(key, value);
                if (normalizedKey) {
                    normalized[normalizedKey] = this.correctAnswers[normalizedKey];
                }
            });
            this.correctAnswers = normalized;
            return normalized;
        },

        extractCorrectAnswers: function () {
            console.log('[PracticeEnhancer] Starting correct answer extraction');

            // In multi-suite mode, extract answers for each suite
            if (this.isMultiSuite) {
                console.log('[PracticeEnhancer] Multi-suite mode: extracting correct answers per suite');
                this.extractMultiSuiteCorrectAnswers();
                return;
            }

            // Single-suite mode: use standard logic
            // Use CorrectAnswerExtractor if available
            if (window.CorrectAnswerExtractor) {
                try {
                    const extractor = new CorrectAnswerExtractor();
                    const extractedAnswers = extractor.extractFromPage(document);

                    if (extractedAnswers && Object.keys(extractedAnswers).length > 0) {
                        this.normalizeAnswerMap(extractedAnswers);
                        console.log('[PracticeEnhancer] Extracted correct answers via extractor:', this.correctAnswers);
                    } else {
                        console.warn('[PracticeEnhancer] Extractor found no answers; falling back');
                        this.extractCorrectAnswersBackup();
                    }
                } catch (error) {
                    console.warn('[PracticeEnhancer] Extractor failed; falling back:', error);
                    this.extractCorrectAnswersBackup();
                }
            } else {
                console.warn('[PracticeEnhancer] CorrectAnswerExtractor not loaded; falling back');
                this.extractCorrectAnswersBackup();
            }

            // Delayed extraction retry after full page load
            setTimeout(function () {
                this.extractFromResultsTable();
            }.bind(this), 2000);

            // Periodically check for newly rendered correct answer data
            this.startCorrectAnswerMonitoring();
        },

        /**
         * Multi-suite mode: extract correct answers for all suites
         */
        extractMultiSuiteCorrectAnswers: function () {
            console.log('[PracticeEnhancer] Extracting multi-suite correct answers');

            // Locate all suite containers
            let suiteContainers = document.querySelectorAll('[data-suite-id]');

            if (suiteContainers.length === 0) {
                suiteContainers = document.querySelectorAll('.test-page');
            }

            if (suiteContainers.length === 0) {
                suiteContainers = document.querySelectorAll('.suite-container');
            }

            console.log('[PracticeEnhancer] Found suite containers:', suiteContainers.length);

            // Extract correct answers for each suite
            suiteContainers.forEach((container, index) => {
                const suiteId = this.extractSuiteId(container);
                console.log(`[PracticeEnhancer] Extracting suite ${index + 1}/${suiteContainers.length} correct answers, ID: ${suiteId}`);

                if (suiteId) {
                    this.extractSuiteCorrectAnswers(suiteId, container);
                }
            });

            console.log('[PracticeEnhancer] Multi-suite correct answer extraction completed:', this.correctAnswers);
        },

        /**
         * Extract correct answers for a single suite
         * @param {string} suiteId - Suite ID
         * @param {HTMLElement} suiteContainer - Suite container element (optional)
         */
        extractSuiteCorrectAnswers: function (suiteId, suiteContainer) {
            if (!suiteId) {
                console.warn('[PracticeEnhancer] extractSuiteCorrectAnswers: empty suiteId');
                return;
            }

            // Resolve container if not provided
            if (!suiteContainer) {
                suiteContainer = this.getSuiteContainer(suiteId);
            }

            if (!suiteContainer) {
                console.warn(`[PracticeEnhancer] extractSuiteCorrectAnswers: suite container not found for ${suiteId}`);
                return;
            }

            console.log(`[PracticeEnhancer] Extracting correct answers for suite ${suiteId}`);

            // Method 1: Extract from page global answer object
            // Note: 100 P1/P4 pages may store answers in the App object
            if (window.App && window.App.answerKey) {
                console.log('[PracticeEnhancer] Extracting answers from App.answerKey');
                this.extractFromAppAnswerKey(suiteId);
            }

            // Method 2: Extract from data attributes inside the suite container
            this.extractSuiteAnswersFromDOM(suiteId, suiteContainer);

            // Method 3: Extract from the suite results table (if already rendered)
            this.extractSuiteAnswersFromResultsTable(suiteId, suiteContainer);

            // Method 4: Keep results table / answer object fallbacks (transcript scraping removed)
        },

        /**
         * Extract answers from App.answerKey (for 100 P1/P4 HTML structure)
         * @param {string} suiteId - Suite ID
         */
        extractFromAppAnswerKey: function (suiteId) {
            if (!window.App || !window.App.answerKey) {
                return;
            }

            const answerKey = window.App.answerKey;

            // Extract test number from suiteId (e.g. "set1" -> "1")
            let testNum = null;
            if (suiteId.startsWith('set')) {
                testNum = suiteId.replace('set', '');
            } else if (suiteId.startsWith('page-test')) {
                testNum = suiteId.replace('page-test', '');
            }

            if (!testNum) {
                console.warn('[PracticeEnhancer] Failed to extract test number from suiteId:', suiteId);
                return;
            }

            // Look up answers for the test (answerKey may be an object or array)
            let testAnswers = null;

            if (Array.isArray(answerKey)) {
                // If array, look up by index
                const index = parseInt(testNum) - 1;
                if (index >= 0 && index < answerKey.length) {
                    testAnswers = answerKey[index];
                }
            } else if (typeof answerKey === 'object') {
                // If object, try multiple key conventions
                testAnswers = answerKey[`test${testNum}`] ||
                    answerKey[`t${testNum}`] ||
                    answerKey[testNum];

                // V2 resource page compatibility: flat answerKey map (e.g. { t1_q1: 'xxx', ... })
                if (!testAnswers) {
                    const pattern = new RegExp(`^t${testNum}[_-]`, 'i');
                    const filtered = {};
                    Object.entries(answerKey).forEach(([key, value]) => {
                        if (!key) {
                            return;
                        }
                        const normalizedKey = String(key).trim();
                        if (pattern.test(normalizedKey)) {
                            filtered[normalizedKey] = value;
                        }
                    });
                    if (Object.keys(filtered).length > 0) {
                        testAnswers = filtered;
                    }
                }
            }

            if (!testAnswers) {
                console.warn(`[PracticeEnhancer] No answers found for test ${testNum}`);
                return;
            }

            // Add answers to correctAnswers with suite prefix
            for (const [key, value] of Object.entries(testAnswers)) {
                const prefixedKey = `${suiteId}::${key}`;
                this.addCorrectAnswer(prefixedKey, value);
                console.log(`[PracticeEnhancer] Added correct answer: ${prefixedKey} = ${value}`);
            }
        },

        /**
         * Extract correct answers from the suite container DOM
         * @param {string} suiteId - Suite ID
         * @param {HTMLElement} suiteContainer - Suite container element
         */
        extractSuiteAnswersFromDOM: function (suiteId, suiteContainer) {
            const selectors = [
                '[data-correct-answer]',
                '.correct-answer',
                '.answer-key',
                '[data-answer]'
            ];

            for (const selector of selectors) {
                const elements = suiteContainer.querySelectorAll(selector);
                elements.forEach(element => {
                    const questionId = element.dataset.question ||
                        element.dataset.for ||
                        element.dataset.questionId ||
                        element.id;
                    const correctAnswer = element.dataset.correctAnswer ||
                        element.dataset.answer ||
                        element.textContent.trim();

                    if (questionId && correctAnswer) {
                        const prefixedKey = `${suiteId}::${questionId}`;
                        this.addCorrectAnswer(prefixedKey, correctAnswer);
                    }
                });
            }
        },

        /**
         * Extract correct answers from the suite results table
         * @param {string} suiteId - Suite ID
         * @param {HTMLElement} suiteContainer - Suite container element
         */
        extractSuiteAnswersFromResultsTable: function (suiteId, suiteContainer) {
            // Locate results tables
            const tables = suiteContainer.querySelectorAll('table.results-table, .results-in-page table');

            tables.forEach(table => {
                const rows = table.querySelectorAll('tr');

                for (let i = 1; i < rows.length; i++) { // Skip header row
                    const row = rows[i];
                    const cells = row.querySelectorAll('td');

                    if (cells.length >= 3) {
                        const questionText = cells[0].textContent.trim();
                        const correctAnswer = cells[2].textContent.trim();

                        // Extract question number
                        const questionMatch = questionText.match(/(\d+)/);
                        if (questionMatch && correctAnswer && correctAnswer !== 'N/A' && correctAnswer !== '') {
                            const questionNum = questionMatch[1];
                            const questionKey = 'q' + questionNum;
                            const prefixedKey = `${suiteId}::${questionKey}`;
                            this.addCorrectAnswer(prefixedKey, correctAnswer);
                        }
                    }
                }
            });
        },

        extractCorrectAnswersBackup: function () {
            // Fallback extraction methods
            const sources = ['answers', 'correctAnswers', 'answerKey', 'solutions'];

            for (const source of sources) {
                if (window[source] && typeof window[source] === 'object') {
                    Object.keys(window[source]).forEach(key => {
                        const value = window[source][key];
                        if (value !== undefined && value !== null) {
                            let normalizedKey = key;
                            if (!normalizedKey.startsWith('q') && /^\d+$/.test(normalizedKey)) {
                                normalizedKey = 'q' + normalizedKey;
                            }
                            this.addCorrectAnswer(normalizedKey, value);
                        }
                    });
                }
            }

            // Try extracting from the DOM
            this.extractFromDOM();

            console.log('[PracticeEnhancer] Fallback extracted correct answers:', this.correctAnswers);
        },

        extractFromDOM: function () {
            // Find elements containing correct answers
            const selectors = [
                '[data-correct-answer]',
                '.correct-answer',
                '.answer-key',
                '[data-answer]'
            ];

            const self = this;
            for (let i = 0; i < selectors.length; i++) {
                const selector = selectors[i];
                const elements = document.querySelectorAll(selector);
                for (let j = 0; j < elements.length; j++) {
                    const element = elements[j];
                    const questionId =
                        element.dataset.question ||
                        element.dataset.for ||
                        element.dataset.questionId ||
                        this.extractQuestionId(element) ||
                        element.id;
                    const correctAnswer = element.dataset.correctAnswer ||
                        element.dataset.answer ||
                        element.textContent.trim();

                    if (questionId && correctAnswer) {
                        self.addCorrectAnswer(questionId, correctAnswer);
                    }
                }
            }

        },

        extractFromResultsTable: function () {
            console.log('[PracticeEnhancer] Attempting to extract correct answers from results table');
            const beforeCount = Object.keys(this.correctAnswers).length;

            // Find results container
            const resultsEl = document.getElementById('results');
            if (!resultsEl) {
                console.log('[PracticeEnhancer] No results element found');
                return;
            }

            // Find tables
            const tables = resultsEl.querySelectorAll('table');
            console.log('[PracticeEnhancer] Found tables:', tables.length);

            for (let i = 0; i < tables.length; i++) {
                const table = tables[i];
                const rows = table.querySelectorAll('tr');
                console.log('[PracticeEnhancer] Table', i, 'rows:', rows.length);

                for (let j = 1; j < rows.length; j++) { // Skip header row
                    const row = rows[j];
                    const cells = row.querySelectorAll('td');

                    if (cells.length >= 3) {
                        const questionCell = cells[0];
                        const userAnswerCell = cells[1];
                        const correctAnswerCell = cells[2];

                        const questionText = questionCell.textContent.trim();
                        const userAnswer = userAnswerCell.textContent.trim();
                        const correctAnswer = correctAnswerCell.textContent.trim();

                        console.log('[PracticeEnhancer] Processing row:', questionText, userAnswer, correctAnswer);

                        // Extract question number
                        const questionMatch = questionText.match(/(\d+)/);
                        if (questionMatch && correctAnswer && correctAnswer !== 'N/A' && correctAnswer !== '') {
                            const questionNum = questionMatch[1];
                            const questionKey = 'q' + questionNum;
                            const normalizedKey = this.addCorrectAnswer(questionKey, correctAnswer) || questionKey;

                            // Also update user answer for data consistency
                            if (userAnswer && userAnswer !== 'No Answer') {
                                this.addAnswer(normalizedKey, userAnswer);
                            }

                            console.log('[PracticeEnhancer] Extracted from table:', normalizedKey, 'userAnswer:', userAnswer, 'correctAnswer:', correctAnswer);
                        }
                    }
                }
            }

            console.log('[PracticeEnhancer] Table extraction complete; correctAnswers:', this.correctAnswers);
            console.log('[PracticeEnhancer] Table extraction complete; user answers:', this.answers);
            const afterCount = Object.keys(this.correctAnswers).length;
            if (afterCount > beforeCount) {
                this.broadcastResultsUpdate();
            }
            return afterCount > beforeCount;
        },

        setupAnswerListeners: function () {
            const self = this;

            // Enhanced change event listener
            document.addEventListener('change', function (e) {
                if (!self.isExcludedControl(e.target)) {
                    self.recordAnswer(e.target);
                }
            });

            // Enhanced input event listener
            document.addEventListener('input', function (e) {
                if (!self.isExcludedControl(e.target)) {
                    self.recordAnswer(e.target);
                }
            });

            // Click event listener (for radio buttons and checkboxes)
            document.addEventListener('click', function (e) {
                if (e.target.type === 'radio' || e.target.type === 'checkbox') {
                    if (!self.isExcludedControl(e.target)) {
                        setTimeout(() => self.recordAnswer(e.target), 10);
                    }
                }
            });

            // Drag-and-drop event listener
            document.addEventListener('drop', function (e) {
                setTimeout(function () {
                    self.collectAllAnswers(); // Full collection pass (handles drag answers for both multi-suite and single-suite)
                }, 100);
            });

            // Collect answers on visibility change (instead of polling)
            document.addEventListener('visibilitychange', function () {
                if (document.hidden) {
                    console.log('[PracticeEnhancer] Page hidden; collecting answers');
                    self.collectAllAnswers();
                } else {
                    console.log('[PracticeEnhancer] Page visible; ready to collect answers');
                }
            });

            // Collect answers and clean up before page unload
            window.addEventListener('beforeunload', function () {
                console.log('[PracticeEnhancer] Page unloading; collecting answers and cleaning up');
                self.collectAllAnswers();
                self.cleanup();
            });

            // Collect answers on window blur
            window.addEventListener('blur', function () {
                console.log('[PracticeEnhancer] Page blurred; collecting answers');
                self.collectAllAnswers();
            });

            console.log('[PracticeEnhancer] Enhanced answer listeners configured');
        },

        // Determine whether a control should be excluded (e.g., playback speed, volume slider)
        isExcludedControl: function (element) {
            if (!element) return false;
            const config = this.config || {};

            try {
                const datasetFlag = config.datasetExcludeAttribute || 'enhancerExclude';
                if (element.dataset && (element.dataset[datasetFlag] === 'true' || element.dataset[datasetFlag] === '1')) {
                    return true;
                }

                if (element.dataset && element.dataset.practiceExclude === 'true') {
                    return true;
                }

                const excludedNames = config.excludedNames || [];
                if (excludedNames.length) {
                    if ((element.name && excludedNames.includes(element.name)) ||
                        (element.id && excludedNames.includes(element.id))) {
                        return true;
                    }
                }

                const selectors = config.excludedSelectors || [];
                for (let i = 0; i < selectors.length; i++) {
                    const selector = selectors[i];
                    if (element.matches && element.matches(selector)) {
                        return true;
                    }
                }

                const ancestorSelectors = config.excludedAncestors || [];
                for (let i = 0; i < ancestorSelectors.length; i++) {
                    const selector = ancestorSelectors[i];
                    if (element.closest && element.closest(selector)) {
                        return true;
                    }
                }
            } catch (error) {
                console.warn('[PracticeEnhancer] Failed to check control exclusion:', error);
            }

            return false;
        },

        recordAnswer: function (element) {
            if (!element || this.isExcludedControl(element)) return;

            this.ensureMultiSuiteMode();

            const questionId = this.getQuestionId(element);
            if (!questionId) {
                return;
            }

            const value = this.getInputValue(element);
            const hasValue = Array.isArray(value) ? value.length > 0 : (value !== null && value !== undefined && value !== '');
            if (!hasValue) {
                return;
            }

            let scopedQuestionId = questionId;
            if (this.isMultiSuite) {
                const suiteId = this.extractSuiteId(element);
                if (!suiteId) {
                    return;
                }
                scopedQuestionId = `${suiteId}::${questionId}`;
            }

            const normalizedId = this.addAnswer(scopedQuestionId, value);
            if (!normalizedId) return;
            console.log('[PracticeEnhancer] Recorded answer:', normalizedId, '=', value);

            this.interactions.push({
                type: 'answer',
                questionId: normalizedId,
                value: value,
                timestamp: Date.now(),
                elementType: element.type || element.tagName.toLowerCase()
            });
        },

        collectDropzoneAnswers: function () {
            // Collect drag-and-drop gap-fill answers
            const dropzones = document.querySelectorAll('.dropzone');
            for (let i = 0; i < dropzones.length; i++) {
                const zone = dropzones[i];
                const qName = zone.dataset.target;
                const card = zone.querySelector('.card');
                if (qName && card) {
                    this.addAnswer(qName, card.dataset.value || card.textContent.trim());
                }
            }

            // Collect paragraph matching answers
            const paragraphZones = document.querySelectorAll('.paragraph-dropzone');
            for (let i = 0; i < paragraphZones.length; i++) {
                const zone = paragraphZones[i];
                const paragraph = zone.dataset.paragraph;
                const items = zone.querySelectorAll('.drag-item');
                if (paragraph && items.length > 0) {
                    const itemTexts = [];
                    for (let j = 0; j < items.length; j++) {
                        const item = items[j];
                        itemTexts.push(item.dataset.heading || item.textContent.trim());
                    }
                    this.addAnswer('q' + paragraph.toLowerCase(), itemTexts.join(','));
                }
            }

            // Collect matching answers
            const matchZones = document.querySelectorAll('.match-dropzone');
            for (let i = 0; i < matchZones.length; i++) {
                const zone = matchZones[i];
                const qName = zone.dataset.question;
                const item = zone.querySelector('.drag-item') || zone.querySelector('.drag-item-clone');
                if (qName && item) {
                    const answerValue = item.dataset.option || item.dataset.country || item.dataset.heading || item.textContent.trim();
                    this.addAnswer(qName, answerValue);
                }
            }
        },

        interceptSubmit: function () {
            // Delayed interception to ensure page has finished loading
            setTimeout(function () {
                // Intercept gradeAnswers function
                if (typeof window.gradeAnswers === 'function') {
                    const originalGradeAnswers = window.gradeAnswers;
                    const self = this;
                    window.gradeAnswers = function () {
                        console.log('[PracticeEnhancer] Intercepted gradeAnswers call');

                        // Multi-suite mode: extract current suite ID
                        if (self.isMultiSuite) {
                            const activePage = document.querySelector('.test-page.active');
                            const suiteId = self.extractSuiteId(activePage);
                            if (suiteId) {
                                self.handleSuiteSubmit(suiteId);
                                return;
                            }
                        }

                        // Single-suite mode: use standard logic
                        self.collectAllAnswers();
                        const result = originalGradeAnswers();
                        self.handleSubmit();
                        return result;
                    };
                    console.log('[PracticeEnhancer] Intercepted gradeAnswers successfully');
                } else {
                    console.warn('[PracticeEnhancer] gradeAnswers function not found');
                }

                // Intercept grade function
                if (typeof window.grade === 'function') {
                    const originalGrade = window.grade;
                    const self = this;
                    window.grade = function () {
                        console.log('[PracticeEnhancer] Intercepted grade call');

                        // Multi-suite mode: extract current suite ID
                        if (self.isMultiSuite) {
                            const activePage = document.querySelector('.test-page.active');
                            const suiteId = self.extractSuiteId(activePage);
                            if (suiteId) {
                                self.handleSuiteSubmit(suiteId);
                                return;
                            }
                        }

                        // Single-suite mode: use standard logic
                        self.collectAllAnswers();
                        const result = originalGrade();
                        self.handleSubmit();
                        return result;
                    };
                    console.log('[PracticeEnhancer] Intercepted grade successfully');
                }
            }.bind(this), 1000);

            // Listen for form submissions
            document.addEventListener('submit', (e) => {
                console.log('[PracticeEnhancer] Intercepted form submission');

                // Multi-suite mode: extract current suite ID
                if (this.isMultiSuite) {
                    const form = e.target;
                    const suiteId = this.extractSuiteId(form);
                    if (suiteId) {
                        e.preventDefault();
                        this.handleSuiteSubmit(suiteId);
                        return;
                    }
                }

                // Single-suite mode
                this.collectAllAnswers();
                this.handleSubmit();
            });

            // Listen for submit button clicks (enhanced)
            const self = this;
            document.addEventListener('click', function (e) {
                const target = e.target;

                // Check whether the clicked element is a submit button
                const isSubmitButton = target.tagName === 'BUTTON' &&
                    (target.textContent.includes('Submit') ||
                        target.textContent.includes('Check') ||
                        target.classList.contains('primary') ||
                        target.id === 'submit-btn' ||
                        target.dataset.submitSuite || // Support data-submit-suite attribute
                        (target.onclick && target.onclick.toString().includes('grade')));

                if (!isSubmitButton) {
                    return;
                }

                console.log('[PracticeEnhancer] Detected submit button click:', target);

                // Multi-suite mode: extract suite ID
                if (self.isMultiSuite) {
                    // Prefer reading from button's data-submit-suite attribute
                    let suiteId = target.dataset.submitSuite;

                    // Otherwise extract from the button's suite container
                    if (!suiteId) {
                        suiteId = self.extractSuiteId(target);
                    }

                    // Otherwise extract from the currently active page
                    if (!suiteId) {
                        const activePage = document.querySelector('.test-page.active');
                        suiteId = self.extractSuiteId(activePage);
                    }

                    if (suiteId) {
                        console.log('[PracticeEnhancer] Submitting suite:', suiteId);
                        self.handleSuiteSubmit(suiteId);
                        return;
                    }
                }

                // Single-suite mode
                self.collectAllAnswers();
                self.handleSubmit();
            });

            // Standalone suite page compatibility: hook internal submit function (e.g. App.finishSuite)
            this.ensureExternalSuiteHooks();

            // Periodically check if results have rendered
            this.startResultsMonitoring();

            console.log('[PracticeEnhancer] Submit interception configured');
        },

        /**
         * Install a submit hook for standalone suite resource pages (e.g. App.finishSuite)
         * so PRACTICE_COMPLETE is sent per suite without modifying page scripts.
         */
        ensureExternalSuiteHooks: function () {
            const enhancer = this;
            const attemptHook = () => {
                if (!enhancer.isMultiSuite) {
                    enhancer.isMultiSuite = enhancer.detectMultiSuiteStructure();
                }
                if (!enhancer.isMultiSuite) {
                    return false;
                }

                const app = window.App;
                if (!app || typeof app.finishSuite !== 'function') {
                    return false;
                }
                if (app.finishSuite && app.finishSuite.__practiceEnhancerWrapped) {
                    return true;
                }

                const originalFinishSuite = app.finishSuite;
                const wrappedFinishSuite = function (suiteId) {
                    const result = originalFinishSuite.apply(this, arguments);
                    try {
                        enhancer.handleSuiteSubmit(suiteId);
                    } catch (error) {
                        console.warn('[PracticeEnhancer] App.finishSuite hook failed:', error);
                    }
                    return result;
                };

                wrappedFinishSuite.__practiceEnhancerWrapped = true;
                wrappedFinishSuite.__practiceEnhancerOriginal = originalFinishSuite;
                app.finishSuite = wrappedFinishSuite;

                console.log('[PracticeEnhancer] Hooked App.finishSuite');
                return true;
            };

            if (attemptHook()) {
                return;
            }

            let tries = 0;
            const maxTries = 10;
            const retry = () => {
                tries += 1;
                if (attemptHook() || tries >= maxTries) {
                    return;
                }
                setTimeout(retry, 300);
            };
            setTimeout(retry, 300);
        },

        /**
         * Handle submission of a single suite
         * @param {string} suiteId - Suite ID
         */
        handleSuiteSubmit: function (suiteId) {
            if (this.readOnly) {
                console.info('[PracticeEnhancer] Ignoring suite submit in review mode');
                return;
            }
            if (!suiteId) {
                console.warn('[PracticeEnhancer] handleSuiteSubmit: empty suiteId');
                return;
            }

            // Check if a submission is already in progress
            if (this.isSubmitting) {
                console.warn('[PracticeEnhancer] Submission in progress; blocking concurrent submit');
                return;
            }

            // Check if this suite has already been submitted
            if (this.submittedSuites.has(suiteId)) {
                console.warn(`[PracticeEnhancer] Suite ${suiteId} already submitted; blocking duplicate submit`);
                return;
            }

            console.log(`[PracticeEnhancer] Handling suite submission: ${suiteId}`);

            // Set submitting flag
            this.isSubmitting = true;
            this.currentSuiteId = suiteId;

            try {
                // 1. Collect answers for this suite
                const suiteContainer = this.getSuiteContainer(suiteId);
                if (!suiteContainer) {
                    console.error(`[PracticeEnhancer] Suite container not found: ${suiteId}`);
                    return;
                }

                this.collectSuiteAnswers(suiteContainer, suiteId);

                // 2. Extract correct answers for this suite
                this.extractSuiteCorrectAnswers(suiteId, suiteContainer);

                // 3. Build answer comparison
                const comparison = this.generateSuiteAnswerComparison(suiteId);

                // 4. Calculate score
                const scoreInfo = this.calculateSuiteScore(comparison);

                // 5. Detect spelling errors if applicable
                const spellingErrors = this.detectSuiteSpellingErrors(comparison, suiteId);

                // 6. Build and send completion message
                this.sendSuiteCompleteMessage(suiteId, comparison, scoreInfo, spellingErrors);

                // 7. Mark this suite as submitted
                this.submittedSuites.add(suiteId);

                console.log(`[PracticeEnhancer] Suite ${suiteId} submission completed`);

            } catch (error) {
                console.error(`[PracticeEnhancer] Suite ${suiteId} submission failed:`, error);
            } finally {
                // Reset submitting flag
                this.isSubmitting = false;
                this.currentSuiteId = null;
            }
        },

        /**
         * Resolve the container element for a suite
         * @param {string} suiteId - Suite ID
         * @returns {HTMLElement|null} Suite container element
         */
        getSuiteContainer: function (suiteId) {
            // Method 1: Find by data-suite-id
            let container = document.querySelector(`[data-suite-id="${suiteId}"]`);
            if (container) return container;

            // Method 2: Find by ID (e.g. suiteId "set1" -> "page-test1")
            if (suiteId.startsWith('set')) {
                const pageNum = suiteId.replace('set', '');
                container = document.getElementById(`page-test${pageNum}`);
                if (container) return container;
            }

            // Method 3: Find directly by ID
            container = document.getElementById(suiteId);
            if (container) return container;

            // Method 4: Find the currently active test-page
            container = document.querySelector('.test-page.active');
            if (container) {
                const extractedId = this.extractSuiteId(container);
                if (extractedId === suiteId) {
                    return container;
                }
            }

            return null;
        },

        /**
         * Generate answer comparison for a suite
         * @param {string} suiteId - Suite ID
         * @returns {Object} Answer comparison map
         */
        generateSuiteAnswerComparison: function (suiteId) {
            const comparison = {};
            const prefix = `${suiteId}::`;

            const questionIds = new Set();
            const collectSuiteKeys = (source) => {
                if (!source || typeof source !== 'object') {
                    return;
                }
                Object.keys(source).forEach((key) => {
                    if (!key || !key.startsWith(prefix)) {
                        return;
                    }
                    const questionId = key.substring(prefix.length);
                    if (questionId) {
                        questionIds.add(questionId);
                    }
                });
            };

            collectSuiteKeys(this.answers);
            collectSuiteKeys(this.correctAnswers);

            questionIds.forEach((questionId) => {
                const prefixedKey = `${suiteId}::${questionId}`;
                const userAnswer = this.answers[prefixedKey] ?? null;
                const correctAnswer = this.correctAnswers[prefixedKey] ?? null;

                comparison[questionId] = {
                    userAnswer,
                    correctAnswer,
                    isCorrect: this.compareAnswers(userAnswer, correctAnswer)
                };
            });

            return comparison;
        },

        /**
         * Calculate score for a suite
         * @param {Object} comparison - Answer comparison map
         * @returns {Object} Score summary
         */
        calculateSuiteScore: function (comparison) {
            let correct = 0;
            let total = 0;

            for (const [questionId, comp] of Object.entries(comparison)) {
                total++;
                if (comp.isCorrect) {
                    correct++;
                }
            }

            const accuracy = total > 0 ? (correct / total) : 0;
            const percentage = Math.round(accuracy * 100);

            return {
                correct: correct,
                total: total,
                accuracy: accuracy,
                percentage: percentage
            };
        },

        /**
         * Detect spelling errors in a suite
         * Integrates with SpellingErrorCollector
         * @param {Object} comparison - Answer comparison map
         * @param {string} suiteId - Suite ID
         * @returns {Array} Array of spelling errors
         */
        detectSuiteSpellingErrors: function (comparison, suiteId) {
            console.log('[PracticeEnhancer] Checking suite spelling errors:', suiteId);

            // Check if SpellingErrorCollector is available
            if (!window.spellingErrorCollector) {
                console.warn('[PracticeEnhancer] SpellingErrorCollector not initialized; skipping spelling check');
                return [];
            }

            // Validate input parameters
            if (!comparison || typeof comparison !== 'object') {
                console.warn('[PracticeEnhancer] Invalid answer comparison object');
                return [];
            }

            try {
                // Call SpellingErrorCollector.detectErrors
                // Signature: (answerComparison, suiteId, examId)
                const examId = this.examId || 'unknown';
                const errors = window.spellingErrorCollector.detectErrors(
                    comparison,
                    suiteId,
                    examId
                );

                console.log(`[PracticeEnhancer] Detected ${errors.length} spelling errors`);

                // Return detected errors
                return errors || [];

            } catch (error) {
                console.error('[PracticeEnhancer] Spelling error detection failed:', error);
                // Return empty array on failure to avoid blocking submission
                return [];
            }
        },

        /**
         * Send suite completion message
         * Format follows Requirements 9.1-9.7
         * @param {string} suiteId - Suite ID
         * @param {Object} comparison - Answer comparison map
         * @param {Object} scoreInfo - Score summary
         * @param {Array} spellingErrors - Detected spelling errors
         */
        sendSuiteCompleteMessage: function (suiteId, comparison, scoreInfo, spellingErrors) {
            const prefix = `${suiteId}::`;

            // Extract this suite's answers (scoped locally in page, unprefixed question IDs in message)
            const suiteAnswers = {};
            const suiteCorrectAnswers = {};

            for (const [key, value] of Object.entries(this.answers)) {
                if (key.startsWith(prefix)) {
                    const questionId = key.substring(prefix.length);
                    if (questionId) {
                        suiteAnswers[questionId] = value;
                    }
                }
            }

            for (const [key, value] of Object.entries(this.correctAnswers)) {
                if (key.startsWith(prefix)) {
                    const questionId = key.substring(prefix.length);
                    if (questionId) {
                        suiteCorrectAnswers[questionId] = value;
                    }
                }
            }

            // Build standardized message payload
            // Conforms to Requirements 9.1-9.7
            const timing = this.resolvePracticeTiming();
            const message = {
                // Requirement 9.1: Required base fields
                examId: `${this.examId}_${suiteId}`,  // Requirement 9.2: examId includes suite identifier
                sessionId: this.sessionId,
                suiteSessionId: this.suiteSessionId || null,
                answers: suiteAnswers,                 // Requirement 9.3: Scoped answer map
                correctAnswers: suiteCorrectAnswers,

                // Requirement 9.4: scoreInfo with required fields
                scoreInfo: {
                    correct: scoreInfo.correct,
                    total: scoreInfo.total,
                    accuracy: scoreInfo.accuracy,
                    percentage: scoreInfo.percentage
                },

                // Requirement 9.5: answerComparison with per-question details
                answerComparison: comparison,

                // Requirement 9.6, 9.7: spellingErrors array
                spellingErrors: spellingErrors || [],

                // Additional fields
                suiteId: suiteId,
                timestamp: Date.now(),
                startTime: timing.startTime,
                endTime: timing.endTime,
                duration: timing.duration,
                effectiveEndTime: timing.effectiveEndTime,
                pageType: this.detectPageType(),
                url: window.location.href,
                title: document.title
            };

            this.runHooks('afterSuiteMessageBuilt', message, suiteId);
            console.log('[PracticeEnhancer] Sending suite completion message (standard format):', message);
            this.sendMessage('PRACTICE_COMPLETE', message);
        },

        startCorrectAnswerMonitoring: function () {
            let checkCount = 0;
            const maxChecks = 30;
            const self = this;

            function checkForCorrectAnswers() {
                checkCount++;

                // Try extracting from results table
                const resultsEl = document.getElementById('results');
                if (resultsEl && resultsEl.style.display !== 'none') {
                    const tables = resultsEl.querySelectorAll('table');
                    if (tables.length > 0) {
                        const firstTable = tables[0];
                        const rows = firstTable.querySelectorAll('tr');
                        if (rows.length > 1) { // Has data rows
                            console.log('[PracticeEnhancer] Results table detected; extracting correct answers');
                            self.extractFromResultsTable();
                        }
                    }
                }

                // Continue polling until max attempts reached
                if (checkCount < maxChecks && Object.keys(self.correctAnswers).length === 0) {
                    setTimeout(checkForCorrectAnswers, 1000);
                }
            }

            setTimeout(checkForCorrectAnswers, 3000);
        },

        startResultsMonitoring: function () {
            let checkCount = 0;
            const maxChecks = 60;
            const self = this;

            function checkResults() {
                checkCount++;
                const resultsEl = document.getElementById('results');

                if (resultsEl && resultsEl.style.display !== 'none' && resultsEl.textContent.includes('Final Score')) {
                    console.log('[PracticeEnhancer] Results displayed; extracting score automatically');
                    self.collectAllAnswers();
                    // No extra delay needed; handleSubmit already handles timing
                    self.handleSubmit();
                    return;
                }

                if (checkCount < maxChecks) {
                    setTimeout(checkResults, 500);
                }
            }

            setTimeout(checkResults, 2000);
        },

        collectAllAnswers: function () {
            console.log('[PracticeEnhancer] Starting full answer collection...');
            this.captureQuestionSet();

            // In multi-suite mode, collect answers grouped by suite
            this.ensureMultiSuiteMode();
            if (this.isMultiSuite) {
                console.log('[PracticeEnhancer] Multi-suite mode: collecting answers by suite');
                this.collectMultiSuiteAnswers();
                return;
            }

            // Single-suite mode: use standard logic
            const beforeCount = Object.keys(this.answers).length;

            // 1. Collect all input elements (broad selector) while filtering non-answer controls
            const allInputs = Array.from(document.querySelectorAll('input, textarea, select'))
                .filter(el => !this.isExcludedControl(el));
            console.log('[PracticeEnhancer] Total input elements found:', allInputs.length);

            const processedGroups = {
                checkbox: new Set(),
                radio: new Set()
            };

            allInputs.forEach((input, index) => {
                const questionId = this.getQuestionId(input);
                if (!questionId) {
                    return;
                }

                if (input.type === 'checkbox') {
                    const groupKey = `${questionId}::checkbox::${input.name || input.id || index}`;
                    if (processedGroups.checkbox.has(groupKey)) {
                        return;
                    }
                    processedGroups.checkbox.add(groupKey);
                } else if (input.type === 'radio') {
                    const groupKey = `${questionId}::radio::${input.name || input.id || index}`;
                    if (processedGroups.radio.has(groupKey)) {
                        return;
                    }
                    processedGroups.radio.add(groupKey);
                }

                const value = this.getInputValue(input);

                if (input.type === 'text') {
                    console.log(`[DEBUG] Text Input Found: id='${input.id}', name='${input.name}', derived_questionId='${questionId}', value='${value}'`);
                }

                console.log(`[PracticeEnhancer] Input ${index}: type=${input.type}, name=${input.name}, id=${input.id}, value=${value}, questionId=${questionId}`);

                const hasValue = Array.isArray(value) ? value.length > 0 : (value !== null && value !== undefined && value !== '');
                if (hasValue) {
                    const normalizedId = this.addAnswer(questionId, value);
                    if (normalizedId) {
                        console.log(`[PracticeEnhancer] Recorded answer: ${normalizedId} = ${value}`);
                    }
                }
            });

            // 2. Collect drag-and-drop answers
            this.collectDropzoneAnswers();

            // 3. Collect special-format answers via data attributes
            const answerElements = document.querySelectorAll('[data-user-answer], [data-value]');
            console.log('[PracticeEnhancer] Found data-answer elements:', answerElements.length);

            answerElements.forEach(element => {
                const questionId = element.dataset.question || element.dataset.for || element.id;
                const answer = element.dataset.answer || element.dataset.userAnswer || element.dataset.value;
                if (questionId && answer) {
                    const normalizedId = this.addAnswer(questionId, answer);
                    if (normalizedId) {
                        console.log(`[PracticeEnhancer] Recorded data answer: ${normalizedId} = ${answer}`);
                    }
                }
            });

            // 4. Collect matching answers
            this.collectMatchingAnswers();

            // 5. Collect ordering answers
            this.collectOrderingAnswers();

            // 6. Attempt collection from page-specific structures
            this.collectFromPageStructure();

            // 7. Run custom collectors
            this.runCustomCollectors();

            const afterCount = Object.keys(this.answers).length;
            console.log(`[PracticeEnhancer] Full collection complete: answer count ${beforeCount} -> ${afterCount}`);
            console.log('[PracticeEnhancer] All collected answers:', this.answers);
        },

        /**
         * Multi-suite mode: collect answers across all suites
         */
        collectMultiSuiteAnswers: function () {
            console.log('[PracticeEnhancer] Collecting multi-suite answers');

            // Locate all suite containers
            let suiteContainers = document.querySelectorAll('[data-suite-id]');

            // If no data-suite-id found, look for .test-page elements
            if (suiteContainers.length === 0) {
                suiteContainers = document.querySelectorAll('.test-page');
            }

            // If still none, look for .suite-container elements
            if (suiteContainers.length === 0) {
                suiteContainers = document.querySelectorAll('.suite-container');
            }

            console.log('[PracticeEnhancer] Found suite containers:', suiteContainers.length);

            if (suiteContainers.length === 0) {
                console.warn('[PracticeEnhancer] No suite containers found; falling back to single-suite mode');
                this.isMultiSuite = false;
                return;
            }

            // Collect answers for each suite
            suiteContainers.forEach((container, index) => {
                const suiteId = this.extractSuiteId(container);
                console.log(`[PracticeEnhancer] Collecting suite ${index + 1}/${suiteContainers.length}, ID: ${suiteId}`);

                if (suiteId) {
                    this.collectSuiteAnswers(container, suiteId);
                }
            });

            console.log('[PracticeEnhancer] Multi-suite answer collection completed:', this.answers);
        },

        /**
         * Collect answers for a single suite
         * @param {HTMLElement} suiteContainer - Suite container element
         * @param {string} suiteId - Suite ID (optional; extracted automatically if omitted)
         */
        collectSuiteAnswers: function (suiteContainer, suiteId) {
            if (!suiteContainer) {
                console.warn('[PracticeEnhancer] collectSuiteAnswers: suite container is empty');
                return;
            }

            // Extract suiteId automatically if not provided
            if (!suiteId) {
                suiteId = this.extractSuiteId(suiteContainer);
            }

            if (!suiteId) {
                console.warn('[PracticeEnhancer] collectSuiteAnswers: failed to extract suiteId');
                return;
            }

            console.log(`[PracticeEnhancer] Collecting answers for suite: ${suiteId}`);

            // 1. Collect all input elements in this suite
            const inputs = Array.from(suiteContainer.querySelectorAll('input, textarea, select'))
                .filter(el => !this.isExcludedControl(el));

            console.log(`[PracticeEnhancer] Found inputs in suite ${suiteId}:`, inputs.length);

            inputs.forEach((input) => {
                const questionId = this.getQuestionId(input);
                const value = this.getInputValue(input);

                if (questionId && value !== null && value !== '') {
                    // Prefix answer key with suite ID
                    const prefixedId = `${suiteId}::${questionId}`;
                    const normalizedId = this.addAnswer(prefixedId, value);
                    if (normalizedId) {
                        console.log(`[PracticeEnhancer] Recorded suite answer: ${normalizedId} = ${value}`);
                    }
                }
            });

            // 2. Collect drag-and-drop answers in this suite
            this.collectSuiteDropzoneAnswers(suiteContainer, suiteId);

            // 3. Collect data-attribute answers in this suite
            const answerElements = suiteContainer.querySelectorAll('[data-user-answer], [data-value]');
            answerElements.forEach(element => {
                const questionId = element.dataset.question || element.dataset.for || element.id;
                const answer = element.dataset.answer || element.dataset.userAnswer || element.dataset.value;
                if (questionId && answer) {
                    const prefixedId = `${suiteId}::${questionId}`;
                    const normalizedId = this.addAnswer(prefixedId, answer);
                    if (normalizedId) {
                        console.log(`[PracticeEnhancer] Recorded suite data answer: ${normalizedId} = ${answer}`);
                    }
                }
            });

            // 4. Collect matching and ordering answers in this suite
            this.collectSuiteMatchingAnswers(suiteContainer, suiteId);
            this.collectSuiteOrderingAnswers(suiteContainer, suiteId);
        },

        /**
         * Collect drag-and-drop answers inside a suite
         */
        collectSuiteDropzoneAnswers: function (suiteContainer, suiteId) {
            // Collect drag-and-drop gap-fill answers
            const dropzones = suiteContainer.querySelectorAll('.dropzone');
            for (let i = 0; i < dropzones.length; i++) {
                const zone = dropzones[i];
                const qName = zone.dataset.target;
                const card = zone.querySelector('.card');
                if (qName && card) {
                    const prefixedId = `${suiteId}::${qName}`;
                    this.addAnswer(prefixedId, card.dataset.value || card.textContent.trim());
                }
            }

            // Collect paragraph matching answers
            const paragraphZones = suiteContainer.querySelectorAll('.paragraph-dropzone');
            for (let i = 0; i < paragraphZones.length; i++) {
                const zone = paragraphZones[i];
                const paragraph = zone.dataset.paragraph;
                const items = zone.querySelectorAll('.drag-item');
                if (paragraph && items.length > 0) {
                    const itemTexts = [];
                    for (let j = 0; j < items.length; j++) {
                        const item = items[j];
                        itemTexts.push(item.dataset.heading || item.textContent.trim());
                    }
                    const prefixedId = `${suiteId}::q${paragraph.toLowerCase()}`;
                    this.addAnswer(prefixedId, itemTexts.join(','));
                }
            }

            // Collect matching answers
            const matchZones = suiteContainer.querySelectorAll('.match-dropzone');
            for (let i = 0; i < matchZones.length; i++) {
                const zone = matchZones[i];
                const qName = zone.dataset.question;
                const item = zone.querySelector('.drag-item') || zone.querySelector('.drag-item-clone');
                if (qName && item) {
                    const answerValue = item.dataset.option || item.dataset.country || item.dataset.heading || item.textContent.trim();
                    const prefixedId = `${suiteId}::${qName}`;
                    this.addAnswer(prefixedId, answerValue);
                }
            }
        },

        /**
         * Collect matching answers inside a suite
         */
        collectSuiteMatchingAnswers: function (suiteContainer, suiteId) {
            // Similar to collectMatchingAnswers, prefixed with suiteId
            // Simplified placeholder; mirrors legacy collectMatchingAnswers behavior
        },

        /**
         * Collect ordering answers inside a suite
         */
        collectSuiteOrderingAnswers: function (suiteContainer, suiteId) {
            // Similar to collectOrderingAnswers, prefixed with suiteId
            // Simplified placeholder; mirrors legacy collectOrderingAnswers behavior
        },

        getQuestionId: function (input) {
            if (this.isExcludedControl(input)) return null;
            const config = this.config || {};
            const attributes = config.questionIdAttributes || [];

            const tryReadAttribute = (key) => {
                if (key === 'name') {
                    return input.name || null;
                }
                if (key === 'id') {
                    return input.id ? input.id.replace(/_input$|-input$|_answer$/, '') : null;
                }
                if (key.startsWith('data-')) {
                    const dataKey = key.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
                    if (input.dataset && input.dataset[dataKey]) {
                        return input.dataset[dataKey];
                    }
                    return input.getAttribute(key);
                }
                if (input.dataset && input.dataset[key]) {
                    return input.dataset[key];
                }
                return input.getAttribute ? input.getAttribute(key) : null;
            };

            for (let i = 0; i < attributes.length; i++) {
                const value = tryReadAttribute(attributes[i]);
                if (value) return value;
            }

            if (input.dataset && input.dataset.question) return input.dataset.question;
            if (input.dataset && input.dataset.for) return input.dataset.for;

            let parent = input.parentElement;
            while (parent && parent !== document.body) {
                if (parent.dataset.question) return parent.dataset.question;
                if (parent.id && parent.id.includes('q')) return parent.id;
                parent = parent.parentElement;
            }

            const label = input.id ? document.querySelector(`label[for="${input.id}"]`) : null;
            if (label && label.textContent) {
                const match = label.textContent.match(/(\d+)/);
                if (match) return 'q' + match[1];
            }

            return null;
        },

        getInputValue: function (input) {
            if (!input) return null;
            if (input.type === 'checkbox') {
                const values = this.getCheckboxGroupValues(input);
                return values.length ? values : null;
            }
            if (input.type === 'radio') {
                return this.getRadioGroupValue(input);
            }
            if (input.tagName === 'SELECT' && input.multiple) {
                const selected = Array.from(input.selectedOptions || [])
                    .map((opt) => (opt.value || opt.textContent || '').trim())
                    .filter(Boolean);
                return selected.length ? selected : null;
            }
            if (typeof input.value === 'string') {
                const trimmed = input.value.trim();
                return trimmed.length ? trimmed : null;
            }
            if (typeof input.value !== 'undefined') {
                return input.value;
            }
            const fallback = (input.textContent || '').trim();
            return fallback.length ? fallback : null;
        },

        getGroupElements: function (input, type) {
            if (!input) {
                return [];
            }
            if (!input.name) {
                return [input];
            }
            const scope = input.form || document;
            const selector = `input[type="${type}"][name="${cssEscape(input.name)}"]`;
            try {
                return Array.from(scope.querySelectorAll(selector));
            } catch (error) {
                console.warn('[PracticeEnhancer] Failed to query grouped elements:', error);
                return [input];
            }
        },

        getCheckboxGroupValues: function (input) {
            const elements = this.getGroupElements(input, 'checkbox');
            const values = [];
            elements.forEach((element) => {
                if (!element || this.isExcludedControl(element) || !element.checked) {
                    return;
                }
                const resolved = (element.value || element.textContent || '').trim();
                if (resolved) {
                    values.push(resolved);
                }
            });
            return values;
        },

        getRadioGroupValue: function (input) {
            if (!input) return null;
            const elements = input.name ? this.getGroupElements(input, 'radio') : [input];
            const selected = elements.find((element) => element && element.checked);
            if (!selected) {
                return null;
            }
            const resolved = (selected.value || selected.textContent || '').trim();
            return resolved || null;
        },

        collectFromPageStructure: function () {
            console.log('[PracticeEnhancer] Attempting to collect answers from page structure...');

            // Find all containers that may hold questions
            const questionContainers = document.querySelectorAll(
                '.question, .quiz-question, [class*="question"], [id*="question"], [data-question]'
            );

            console.log('[PracticeEnhancer] Found question containers:', questionContainers.length);

            questionContainers.forEach((container, index) => {
                console.log(`[PracticeEnhancer] Processing question container ${index}:`, container.className, container.id);

                // Find input elements inside the container
                const inputs = Array.from(container.querySelectorAll('input, textarea, select'))
                    .filter(el => !this.isExcludedControl(el));
                inputs.forEach(input => {
                    const questionId = this.getQuestionId(input) || `q${index + 1}`;
                    const value = this.getInputValue(input);

                    if (value !== null && value !== '') {
                        const normalizedId = this.addAnswer(questionId, value);
                        if (normalizedId) {
                            console.log(`[PracticeEnhancer] Collected answer from container: ${normalizedId} = ${value}`);
                        }
                    }
                });
            });
        },

        collectMatchingAnswers: function () {
            // Collect matching question answers
            const matchContainers = document.querySelectorAll('.matching-container, .match-exercise, [class*="match"]');
            matchContainers.forEach(container => {
                const pairs = container.querySelectorAll('.match-pair, .matched-item');
                pairs.forEach(pair => {
                    const questionId = pair.dataset.question || pair.dataset.left;
                    const answer = pair.dataset.answer || pair.dataset.right;
                    if (questionId && answer) {
                        this.addAnswer(questionId, answer);
                    }
                });
            });
        },

        collectOrderingAnswers: function () {
            // Collect ordering question answers
            const orderContainers = document.querySelectorAll('.ordering-container, .sort-exercise, [class*="order"]');
            orderContainers.forEach(container => {
                const items = container.querySelectorAll('.order-item, .sortable-item');
                const orderedAnswers = [];
                items.forEach((item, index) => {
                    const value = item.dataset.value || item.textContent.trim();
                    if (value) {
                        orderedAnswers.push(value);
                    }
                });

                if (orderedAnswers.length > 0) {
                    const questionId = container.dataset.question || 'ordering';
                    this.addAnswer(questionId, orderedAnswers.join(','));
                }
            });
        },

        setupInteractionTracking: function () {
            const self = this;
            document.addEventListener('click', function (e) {
                self.interactions.push({
                    type: 'click',
                    target: e.target.tagName + (e.target.className ? '.' + e.target.className : ''),
                    timestamp: Date.now()
                });
            });

            let scrollTimeout;
            document.addEventListener('scroll', function () {
                clearTimeout(scrollTimeout);
                scrollTimeout = setTimeout(function () {
                    self.interactions.push({
                        type: 'scroll',
                        scrollY: window.scrollY,
                        timestamp: Date.now()
                    });
                }, 500);
            });
        },

        handleSubmit: function () {
            const simulationMode = window.__UNIFIED_READING_SIMULATION_MODE__ === true;
            if (simulationMode) {
                console.info('[PracticeEnhancer] Ignoring submit interception in simulation mode; handled by unified reading page');
                return;
            }
            if (this.readOnly) {
                console.info('[PracticeEnhancer] Ignoring submit in review mode');
                return;
            }
            if (this.hasDispatchedFinalResults) {
                console.log('[PracticeEnhancer] Final results already sent; ignoring duplicate submit');
                return;
            }
            if (this.submitInProgress) {
                console.log('[PracticeEnhancer] Submission already in progress; skipping duplicate trigger');
                return;
            }
            this.submitInProgress = true;

            const derivedExamId = this.extractExamIdFromUrl();
            if (!this.sessionId) {
                this.examId = this.examId || derivedExamId;
                this.sessionId = this.generateFallbackSessionId(this.examId || derivedExamId);
                console.warn('[PracticeEnhancer] Missing sessionId; using locally generated fallback ID:', this.sessionId);
            }
            this.examId = this.examId || derivedExamId;

            this.collectAllAnswers();

            const preliminary = this.buildResultsPayload({
                includeComparison: true,
                includeScore: false
            });
            preliminary.status = 'preliminary';
            this.dispatchPracticeResultsEvent(preliminary);

            const self = this;
            const finalizeSubmission = function () {
                self.extractFromResultsTable();
                if (Object.keys(self.correctAnswers).length === 0) {
                    self.extractCorrectAnswersBackup();
                }

                const finalResults = self.buildResultsPayload({
                    includeComparison: true,
                    includeScore: true
                });
                finalResults.status = 'final';
                self.dispatchPracticeResultsEvent(finalResults);

                const pushResults = function () {
                    console.log('[PracticeEnhancer] Sending practice completion data:', finalResults);
                    self.sendMessage('PRACTICE_COMPLETE', finalResults);
                    self.hasDispatchedFinalResults = true;
                    self.submitInProgress = false;
                };

                if (typeof window.requestIdleCallback === 'function') {
                    window.requestIdleCallback(pushResults, { timeout: 1200 });
                } else {
                    setTimeout(pushResults, 0);
                }
            };

            this.waitForResultsRender(5000)
                .then(finalizeSubmission)
                .catch(function (error) {
                    console.warn('[PracticeEnhancer] Error while waiting for results to render; finishing submit flow directly:', error);
                    finalizeSubmission();
                });
        },

        generateFallbackSessionId: function (examId) {
            const safeId = (examId ? String(examId) : 'session')
                .replace(/[^a-zA-Z0-9_-]/g, '')
                .slice(-32);
            return `${safeId || 'session'}_${Date.now()}`;
        },

        hasRenderableResults: function () {
            const resultsEl = document.getElementById('results');
            if (!resultsEl || resultsEl.style.display === 'none') {
                return false;
            }
            const table = resultsEl.querySelector('table');
            if (table && table.querySelectorAll('tr').length > 1) {
                return true;
            }
            return (resultsEl.textContent || '').trim().length > 0;
        },

        waitForResultsRender: function (timeoutMs) {
            const self = this;
            const limit = typeof timeoutMs === 'number' ? timeoutMs : 1500;
            return new Promise(function (resolve) {
                let resolved = false;
                let observer = null;
                const finish = function () {
                    if (resolved) return;
                    resolved = true;
                    if (observer) {
                        observer.disconnect();
                    }
                    resolve();
                };

                if (self.hasRenderableResults()) {
                    finish();
                    return;
                }

                observer = new MutationObserver(function () {
                    if (self.hasRenderableResults()) {
                        finish();
                    }
                });

                observer.observe(document.body, {
                    childList: true,
                    subtree: true,
                    attributes: true
                });

                setTimeout(finish, limit);
            });
        },

        dispatchPracticeResultsEvent: function (results) {
            try {
                document.dispatchEvent(new CustomEvent('practiceResultsReady', {
                    detail: results
                }));
                if (this.readOnly && results && results.status === 'final') {
                    setTimeout(() => {
                        if (!this.hasRenderableResults()) {
                            this.renderReplayFallbackTable(results);
                        }
                    }, 120);
                }
            } catch (eventError) {
                console.warn('[PracticeEnhancer] Failed to dispatch practiceResultsReady event:', eventError);
            }
        },

        broadcastResultsUpdate: function () {
            const results = this.buildResultsPayload({
                includeComparison: true,
                includeScore: false
            });
            results.status = 'update';
            this.dispatchPracticeResultsEvent(results);
        },

        buildResultsPayload: function (options) {
            const endTime = Date.now();
            const resolvedExamId = this.resolveExamId();
            const includeComparison = options && options.includeComparison;
            const includeScore = options && options.includeScore;
            const context = this.getPageContext();
            const practiceType = this.detectPracticeType();
            const pageType = this.detectPageType();
            const baseMetadata = (window.practicePageMetadata && typeof window.practicePageMetadata === 'object')
                ? window.practicePageMetadata
                : {};
            const metadataPayload = Object.assign({}, baseMetadata);
            const derivedTitle = document.title || resolvedExamId;
            if (context && context.title) {
                metadataPayload.examTitle = metadataPayload.examTitle || context.title;
                metadataPayload.title = metadataPayload.title || context.title;
            }
            if (!metadataPayload.examTitle) {
                metadataPayload.examTitle = derivedTitle;
            }
            if (!metadataPayload.title) {
                metadataPayload.title = metadataPayload.examTitle;
            }
            if (!metadataPayload.type) {
                metadataPayload.type = practiceType;
            }
            if (!metadataPayload.examType) {
                metadataPayload.examType = practiceType;
            }
            if (context && context.frequencyLabel) {
                metadataPayload.frequency = metadataPayload.frequency || context.frequencyLabel;
            }
            if (!metadataPayload.frequency) {
                metadataPayload.frequency = 'unknown';
            }
            if (context && context.categoryLabel && context.categoryLabel !== 'unknown') {
                metadataPayload.category = metadataPayload.category || context.categoryLabel;
            }
            if (!metadataPayload.category && pageType) {
                metadataPayload.category = pageType;
            }
            const resolvedTitleRaw = metadataPayload.examTitle || metadataPayload.title || derivedTitle;
            const normalizedTitle = sanitizeExamTitle(resolvedTitleRaw);
            metadataPayload.examTitle = normalizedTitle || resolvedTitleRaw;
            metadataPayload.title = metadataPayload.title || metadataPayload.examTitle;
            const resolvedTitle = metadataPayload.examTitle || metadataPayload.title || derivedTitle;
            const timing = this.resolvePracticeTiming();
            const answerComparison = includeComparison
                ? this.generateAnswerComparison()
                : {};
            const draftSnapshot = this.buildPracticeDraftSnapshot({
                collectAnswers: false,
                updatedAt: endTime
            });
            if (!Array.isArray(metadataPayload.markedQuestions) && draftSnapshot.markedQuestions.length) {
                metadataPayload.markedQuestions = draftSnapshot.markedQuestions.slice();
            }

            const payload = {
                sessionId: this.sessionId,
                suiteSessionId: this.suiteSessionId || null,
                examId: resolvedExamId,
                derivedExamId: resolvedExamId,
                originalExamId: this.examId,
                startTime: timing.startTime,
                endTime: timing.endTime,
                duration: timing.duration,
                effectiveEndTime: timing.effectiveEndTime,
                answers: Object.assign({}, this.answers),
                correctAnswers: Object.assign({}, this.correctAnswers),
                correctAnswerMap: Object.assign({}, this.correctAnswers),
                answerComparison: answerComparison,
                interactions: Array.isArray(this.interactions) ? this.interactions.slice() : [],
                scoreInfo: includeScore ? this.extractScore() : null,
                practiceType: practiceType,
                type: practiceType,
                pageType: pageType,
                url: window.location.href,
                title: resolvedTitle,
                allQuestionIds: this.captureQuestionSet().slice(),
                highlights: draftSnapshot.highlights.slice(),
                noteText: draftSnapshot.noteText,
                scrollY: draftSnapshot.scrollY,
                markedQuestions: draftSnapshot.markedQuestions.slice(),
                metadata: metadataPayload
            };

            // Add suiteId field when in multi-suite mode
            if (this.isMultiSuite && this.currentSuiteId) {
                payload.suiteId = this.currentSuiteId;
            }

            // Add spellingErrors array field (populated by spelling error collector)
            payload.spellingErrors = [];

            if (includeScore) {
                const comparisonScore = this.calculateScoreFromComparison(answerComparison);
                const scoreInfo = payload.scoreInfo;
                const needsFallback = !scoreInfo
                    || !Number.isFinite(scoreInfo.total)
                    || scoreInfo.total === 0
                    || (!Number.isFinite(scoreInfo.correct) && comparisonScore)
                    || (scoreInfo.correct === 0 && comparisonScore && comparisonScore.correct > 0);

                if (!scoreInfo && comparisonScore) {
                    payload.scoreInfo = comparisonScore;
                } else if (needsFallback && comparisonScore) {
                    payload.scoreInfo = Object.assign({}, comparisonScore, scoreInfo || {});
                    if (!payload.scoreInfo.source && comparisonScore.source) {
                        payload.scoreInfo.source = comparisonScore.source;
                    }
                }
            }

            this.runHooks('afterBuildPayload', payload);

            return payload;
        },

        generateAnswerComparison: function () {
            const comparison = {};

            // Collect all question keys
            const userKeys = Object.keys(this.answers);
            const correctKeys = Object.keys(this.correctAnswers);
            const allQuestions = {};

            // Merge all question keys
            for (let i = 0; i < userKeys.length; i++) {
                allQuestions[userKeys[i]] = true;
            }
            for (let i = 0; i < correctKeys.length; i++) {
                allQuestions[correctKeys[i]] = true;
            }

            const questionKeys = Object.keys(allQuestions);
            for (let i = 0; i < questionKeys.length; i++) {
                const questionKey = questionKeys[i];
                const userAnswer = this.answers[questionKey];
                let correctAnswer = this.correctAnswers[questionKey];

                // In multi-suite mode when answer key contains "::" delimiter,
                // try matching against unprefixed correct answers
                if (!correctAnswer && questionKey.includes('::')) {
                    const parts = questionKey.split('::');
                    if (parts.length === 2) {
                        const questionIdOnly = parts[1];
                        correctAnswer = this.correctAnswers[questionIdOnly];
                    }
                }

                comparison[questionKey] = {
                    userAnswer: userAnswer || null,
                    correctAnswer: correctAnswer || null,
                    isCorrect: this.compareAnswers(userAnswer, correctAnswer)
                };
            }

            console.log('[PracticeEnhancer] Generated answer comparison:', comparison);
            return comparison;
        },

        calculateScoreFromComparison: function (comparison) {
            if (!comparison || typeof comparison !== 'object') {
                return null;
            }

            let correct = 0;
            let total = 0;

            Object.values(comparison).forEach((item) => {
                if (!item || typeof item !== 'object') {
                    return;
                }
                const hasContent = item.userAnswer != null || item.correctAnswer != null;
                if (!hasContent) {
                    return;
                }
                total += 1;
                if (item.isCorrect) {
                    correct += 1;
                }
            });

            if (total === 0) {
                return null;
            }

            const accuracy = correct / total;
            return {
                correct,
                total,
                accuracy,
                percentage: Math.round(accuracy * 100),
                source: 'comparison_fallback'
            };
        },

        splitAnswerTokensLite: function (value) {
            const core = window.AnswerMatchCore;
            if (core && typeof core.splitAnswerTokens === 'function') {
                return core.splitAnswerTokens(value);
            }
            const normalize = (entry) => {
                const text = String(entry == null ? '' : entry)
                    .replace(/[“”]/g, '"')
                    .replace(/[‘’]/g, "'")
                    .replace(/[‐‑‒–—]/g, '-')
                    .replace(/\s+/g, ' ')
                    .trim()
                    .replace(/^[\s"'`()[\]{}<>.,;:!?]+|[\s"'`()[\]{}<>.,;:!?]+$/g, '');
                if (!text) return '';
                const lowered = text.toLowerCase();
                if (['true', 't', 'yes', 'y'].includes(lowered)) return 'true';
                if (['false', 'f', 'no', 'n'].includes(lowered)) return 'false';
                if (['ng', 'notgiven', 'not-given'].includes(lowered)) return 'not given';
                if (/^[a-z]$/i.test(text)) return text.toUpperCase();
                const leadingOption = text.match(/^([A-Za-z])(?:[.)])?\s+/);
                return (leadingOption && text.length > 2) ? leadingOption[1].toUpperCase() : text;
            };
            if (Array.isArray(value)) {
                return Array.from(new Set(value.map(normalize).filter(Boolean)));
            }
            const raw = String(value == null ? '' : value)
                .replace(/[“”]/g, '"')
                .replace(/[‘’]/g, "'")
                .replace(/[‐‑‒–—]/g, '-')
                .replace(/\s+/g, ' ')
                .trim();
            if (!raw) {
                return [];
            }
            let parts = [raw];
            if (/^[A-Za-z](?:\s*[,/;]\s*[A-Za-z])+$/.test(raw)) {
                parts = raw.split(/[,/;]/);
            } else if (/^[A-Za-z](?:\s+[A-Za-z])+$/.test(raw)) {
                parts = raw.split(/\s+/);
            }
            return Array.from(new Set(parts.map(normalize).filter(Boolean)));
        },

        compareAnswersFallbackLite: function (userAnswer, correctAnswer) {
            const actual = this.splitAnswerTokensLite(userAnswer);
            const expected = this.splitAnswerTokensLite(correctAnswer);
            if (!expected.length && !actual.length) {
                return null;
            }
            if (!expected.length || !actual.length) {
                return false;
            }
            const core = window.AnswerMatchCore;
            const areEquivalent = (left, right) => {
                if (core && typeof core.areTokensEquivalent === 'function') {
                    return core.areTokensEquivalent(left, right) === true;
                }
                if (left === right) {
                    return true;
                }
                if (/^[A-Z]$/.test(left) || /^[A-Z]$/.test(right)) {
                    return false;
                }
                const looseLeft = String(left).toLowerCase().replace(/[^a-z0-9]+/g, '');
                const looseRight = String(right).toLowerCase().replace(/[^a-z0-9]+/g, '');
                return !!looseLeft && looseLeft === looseRight;
            };
            const compareSets = (leftValues, rightValues) => {
                if (core && typeof core.compareTokenSets === 'function') {
                    return core.compareTokenSets(leftValues, rightValues) === true;
                }
                const left = Array.from(new Set(leftValues || []));
                const right = Array.from(new Set(rightValues || []));
                return left.length === right.length
                    && left.every((leftItem) => right.some((rightItem) => areEquivalent(leftItem, rightItem)));
            };
            if (Array.isArray(correctAnswer)) {
                if (actual.length === 1) {
                    return expected.some((token) => areEquivalent(token, actual[0]));
                }
                return compareSets(expected, actual);
            }
            if (expected.length > 1 || actual.length > 1) {
                return compareSets(expected, actual);
            }
            return areEquivalent(expected[0], actual[0]);
        },

        compareAnswers: function (userAnswer, correctAnswer) {
            if (window.AnswerMatchCore && typeof window.AnswerMatchCore.compareAnswers === 'function') {
                return window.AnswerMatchCore.compareAnswers(userAnswer, correctAnswer) === true;
            }
            return this.compareAnswersFallbackLite(userAnswer, correctAnswer);
        },

        extractScore: function () {
            const resultsEl = document.getElementById('results');
            if (!resultsEl) {
                console.warn('[PracticeEnhancer] Results element not found');
                return null;
            }

            const text = resultsEl.textContent || '';
            console.log('[PracticeEnhancer] Results text:', text);

            // Match "Final Score: 85% (11/13)" format
            const finalScoreMatch = text.match(/Final\s+Score:\s*(\d+)%\s*\((\d+)\/(\d+)\)/i);
            if (finalScoreMatch) {
                const percentage = parseInt(finalScoreMatch[1]);
                const correct = parseInt(finalScoreMatch[2]);
                const total = parseInt(finalScoreMatch[3]);
                const accuracy = total > 0 ? correct / total : 0;

                console.log('[PracticeEnhancer] Extracted Final Score:', { correct, total, accuracy, percentage });

                return {
                    correct: correct,
                    total: total,
                    accuracy: accuracy,
                    percentage: percentage,
                    source: 'final_score_extraction'
                };
            }

            // Match "Score: 11/13" format
            const scoreMatch = text.match(/Score:\s*(\d+)\/(\d+)/i);
            if (scoreMatch) {
                const correct = parseInt(scoreMatch[1]);
                const total = parseInt(scoreMatch[2]);
                const accuracy = total > 0 ? correct / total : 0;
                const percentage = Math.round(accuracy * 100);

                console.log('[PracticeEnhancer] Extracted Score:', { correct, total, accuracy, percentage });

                return {
                    correct: correct,
                    total: total,
                    accuracy: accuracy,
                    percentage: percentage,
                    source: 'score_extraction'
                };
            }

            // Match "You answered X out of Y questions correctly" format
            const answeredMatch = text.match(/You answered (\d+) out of (\d+) questions? correctly/i);
            if (answeredMatch) {
                const correct = parseInt(answeredMatch[1]);
                const total = parseInt(answeredMatch[2]);
                const accuracy = total > 0 ? correct / total : 0;
                const percentage = Math.round(accuracy * 100);

                console.log('[PracticeEnhancer] Extracted answered-format score:', { correct, total, accuracy, percentage });

                return {
                    correct: correct,
                    total: total,
                    accuracy: accuracy,
                    percentage: percentage,
                    source: 'answered_format_extraction'
                };
            }

            // Match "Accuracy: 85%" format
            const accuracyPercentMatch = text.match(/Accuracy:\s*(\d+)%/i);
            if (accuracyPercentMatch) {
                const percentage = parseInt(accuracyPercentMatch[1]);
                // Validate percentage bounds
                if (percentage >= 0 && percentage <= 100) {
                    return {
                        correct: 0,
                        total: 0,
                        accuracy: percentage / 100,
                        percentage: percentage,
                        source: 'accuracy_percentage_extraction'
                    };
                }
            }

            // Match "Accuracy 85%" format (without colon)
            const accuracyMatch = text.match(/Accuracy\s+(\d+)%/i);
            if (accuracyMatch) {
                const percentage = parseInt(accuracyMatch[1]);
                // Validate percentage bounds
                if (percentage >= 0 && percentage <= 100) {
                    return {
                        correct: 0,
                        total: 0,
                        accuracy: percentage / 100,
                        percentage: percentage,
                        source: 'accuracy_extraction'
                    };
                }
            }

            // Match standalone percentage "85%" strictly to avoid false matches in HTML content
            // Requires a delimiter (space, colon, etc.) or line start before the percentage
            const percentageMatch = text.match(/(?:^|[\s:])(\d+)%(?:[\s,.]|$)/);
            if (percentageMatch) {
                const percentage = parseInt(percentageMatch[1]);
                // Validate percentage bounds to avoid matching stray numbers like "31"
                if (percentage >= 0 && percentage <= 100) {
                    console.log('[PracticeEnhancer] Extracted percentage score:', { percentage });

                    return {
                        correct: 0,
                        total: 0,
                        accuracy: percentage / 100,
                        percentage: percentage,
                        source: 'percentage_extraction'
                    };
                }
            }

            // Try extracting score details from a table
            const correctCells = resultsEl.querySelectorAll('.result-correct');
            const incorrectCells = resultsEl.querySelectorAll('.result-incorrect');
            if (correctCells.length > 0 || incorrectCells.length > 0) {
                const correct = correctCells.length;
                const total = correctCells.length + incorrectCells.length;
                const accuracy = total > 0 ? correct / total : 0;
                const percentage = Math.round(accuracy * 100);

                console.log('[PracticeEnhancer] Extracted score from table:', { correct, total, accuracy, percentage });

                return {
                    correct: correct,
                    total: total,
                    accuracy: accuracy,
                    percentage: percentage,
                    source: 'table_extraction'
                };
            }

            console.warn('[PracticeEnhancer] Unable to extract score from results text:', text);
            return null;
        },

        createSubmissionId: function () {
            try {
                if (window.crypto && typeof window.crypto.randomUUID === 'function') {
                    return `practice-submit-${window.crypto.randomUUID()}`;
                }
            } catch (_) {
                // Fall through to the session-bound fallback.
            }
            return `practice-submit-${this.sessionId || this.examId || 'session'}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        },

        sendMessage: function (type, data) {
            if (!this.parentWindow) {
                console.warn('[PracticeEnhancer] No parent window; cannot send message');
                return false;
            }
            if (this.readOnly && type === 'PRACTICE_COMPLETE') {
                console.info('[PracticeEnhancer] Blocking PRACTICE_COMPLETE in review mode');
                return false;
            }

            const payload = data && typeof data === 'object' ? data : {};
            if (type === 'PRACTICE_COMPLETE' || type === 'PRACTICE_RESULT') {
                payload.sessionId = payload.sessionId || this.sessionId || null;
                payload.submissionId = payload.submissionId || this.createSubmissionId();
            }
            this.runHooks('beforeSendMessage', type, payload);
            const secureData = Object.assign({}, payload, {
                windowSessionToken: this.windowSessionToken || null
            });
            const message = {
                type: type,
                data: secureData,
                source: 'practice_page',
                timestamp: Date.now()
            };

            try {
                const targetOrigin = this.parentOrigin && this.parentOrigin !== 'null'
                    ? this.parentOrigin
                    : (this.expectedParentOrigin || (window.location.protocol === 'file:' ? '*' : ''));
                if (!targetOrigin) {
                    console.warn('[PracticeEnhancer] Missing trusted parent origin; message not sent:', type);
                    return false;
                }
                this.parentWindow.postMessage(message, targetOrigin);
                console.log('[PracticeEnhancer] Message sent:', type);
                return true;
            } catch (error) {
                console.error('[PracticeEnhancer] Failed to send message:', error);
                return false;
            }
        },

        getStatus: function () {
            return {
                isInitialized: this.isInitialized,
                sessionId: this.sessionId,
                hasParentWindow: !!this.parentWindow,
                answersCount: Object.keys(this.answers).length,
                correctAnswersCount: Object.keys(this.correctAnswers).length,
                interactionsCount: this.interactions.length,
                pageType: this.detectPageType()
            };
        }
    };

    // Global helpers for debugging and manual triggers
    window.collectAnswersNow = function () {
        console.log('[PracticeEnhancer] Manually triggering answer collection');
        window.practicePageEnhancer.collectAllAnswers();
        return window.practicePageEnhancer.answers;
    };

    window.getCorrectAnswers = function () {
        console.log('[PracticeEnhancer] Getting correct answers');
        window.practicePageEnhancer.extractCorrectAnswers();
        return window.practicePageEnhancer.correctAnswers;
    };

    // Auto-initialization
    const shouldAutoInitialize = window.practicePageEnhancer.config.autoInitialize !== false;
    const kickOffInitialization = () => {
        window.practicePageEnhancer.initialize().catch((error) => {
            console.error('[PracticeEnhancer] Initialization failed', error);
        });
    };

    if (shouldAutoInitialize) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', kickOffInitialization);
        } else {
            kickOffInitialization();
        }
    } else {
        console.log('[PracticeEnhancer] Auto-initialization disabled; waiting for manual initialize()');
    }

    // Debug helper
    window.debugPracticeEnhancer = () => {
        console.log('=== Practice Page Enhancer Debug Info ===');
        console.log('Status:', window.practicePageEnhancer.getStatus());
        console.log('User answers:', window.practicePageEnhancer.answers);
        console.log('Correct answers:', window.practicePageEnhancer.correctAnswers);
        console.log('Answer comparison:', window.practicePageEnhancer.generateAnswerComparison());
        console.log('Interactions:', window.practicePageEnhancer.interactions);

        // Test score extraction
        const scoreInfo = window.practicePageEnhancer.extractScore();
        console.log('Score extraction test:', scoreInfo);
    };
})();
