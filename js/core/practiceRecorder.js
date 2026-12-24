/**
 * Practice record manager
 * Manages practice sessions, score recording, and data persistence
 */
class PracticeRecorder {
    constructor() {
        this.activeSessions = new Map();
        this.sessionListeners = new Map();
        this.sessionStartGenerations = new WeakMap();
        this.autoSaveInterval = 30000; // Auto-save every 30s
        this.autoSaveTimer = null;

        this.practiceTypeCache = new Map();

        // Async initialization
        this.ready = (async () => {
            await window.AppData.ready;
            await this.initialize();
        })();

        this.ready.catch(error => {
            console.error('[PracticeRecorder] Initialization failed', error);
        });
    }

    normalizePracticeType(rawType) {
        const coreContracts = window.PracticeCore && window.PracticeCore.contracts;
        if (coreContracts && typeof coreContracts.normalizePracticeType === 'function') {
            return coreContracts.normalizePracticeType(rawType);
        }
        if (!rawType) return null;
        const normalized = String(rawType).toLowerCase();
        if (normalized.includes('listen')) return 'listening';
        if (normalized.includes('read')) return 'reading';
        return null;
    }

    getCoreContracts() {
        return window.PracticeCore && window.PracticeCore.contracts
            ? window.PracticeCore.contracts
            : null;
    }

    requireCoreContract(name) {
        const coreContracts = this.getCoreContracts();
        if (coreContracts && typeof coreContracts[name] === 'function') {
            return coreContracts[name];
        }
        throw new Error(`PracticeRecorder requires PracticeCore.contracts.${name}`);
    }

    clonePlainObject(value) {
        const coreContracts = this.getCoreContracts();
        if (coreContracts && typeof coreContracts.clonePlainObject === 'function') {
            return coreContracts.clonePlainObject(value);
        }
        if (value == null || typeof value !== 'object') {
            return value ?? null;
        }
        if (Array.isArray(value)) {
            return value.map((item) => this.clonePlainObject(item));
        }
        const clone = {};
        Object.keys(value).forEach((key) => {
            clone[key] = this.clonePlainObject(value[key]);
        });
        return clone;
    }

    activeSessionEntityId(sessionOrId) {
        const rawId = sessionOrId && typeof sessionOrId === 'object'
            ? (sessionOrId.id || sessionOrId.sessionId)
            : sessionOrId;
        const normalized = String(rawId || '').trim();
        if (!normalized) {
            throw new Error('Active practice session requires a stable session id');
        }
        return normalized.startsWith('active-session:') ? normalized : `active-session:${normalized}`;
    }

    async persistActiveSession(session, previousEntityId = null) {
        const entity = Object.assign({}, session, { id: this.activeSessionEntityId(session) });
        const receipt = await window.AppData.recovery.saveActiveSession(entity);
        if (previousEntityId && previousEntityId !== entity.id) {
            await window.AppData.recovery.discardActiveSession(previousEntityId);
        }
        return receipt;
    }

    resolveAnnotationState(recordData = {}, fallbackSources = []) {
        const coreContracts = this.getCoreContracts();
        if (coreContracts && typeof coreContracts.resolveAnnotationState === 'function') {
            return coreContracts.resolveAnnotationState(recordData, fallbackSources);
        }
        const root = recordData && typeof recordData === 'object' ? recordData : {};
        const sources = [root, root.rawData, root.realData, root.rawData?.realData]
            .concat(Array.isArray(fallbackSources) ? fallbackSources : [fallbackSources])
            .filter((source) => source && typeof source === 'object' && !Array.isArray(source));
        const pickArray = (field) => {
            const source = sources.find((candidate) => Array.isArray(candidate[field]));
            return source ? this.clonePlainObject(source[field]) : [];
        };
        const pickString = (field) => {
            const source = sources.find((candidate) => typeof candidate[field] === 'string');
            return source ? source[field] : '';
        };
        const scrollSource = sources.find((candidate) => candidate.scrollY != null && Number.isFinite(Number(candidate.scrollY)));
        return {
            highlights: pickArray('highlights'),
            markedQuestions: pickArray('markedQuestions'),
            noteText: pickString('noteText'),
            notes: pickArray('notes'),
            noteOutlines: pickArray('noteOutlines'),
            scrollY: scrollSource ? Number(scrollSource.scrollY) : 0
        };
    }

    firstFiniteNumber(fallback, ...values) {
        for (const value of values) {
            if (value === undefined || value === null) {
                continue;
            }
            if (typeof value === 'string' && value.trim() === '') {
                continue;
            }
            const num = Number(value);
            if (Number.isFinite(num)) {
                return num;
            }
        }
        return fallback;
    }

    isInTestEnvironment() {
        try {
            if (window.EnvironmentDetector && typeof window.EnvironmentDetector.isInTestEnvironment === 'function') {
                return window.EnvironmentDetector.isInTestEnvironment();
            }
        } catch (error) {
            console.warn('[PracticeRecorder] Environment probe failed; defaulting to production mode:', error);
        }
        return false;
    }

    isSyntheticSessionAllowed(payload = null) {
        const explicitAllow = Boolean(
            payload
            && typeof payload === 'object'
            && (
                payload.allowSyntheticSession === true
                || payload.allowSynthetic === true
                || payload?.results?.allowSyntheticSession === true
                || payload?.results?.allowSynthetic === true
                || payload?.metadata?.allowSyntheticSession === true
                || payload?.metadata?.allowSynthetic === true
                || payload?.results?.metadata?.allowSyntheticSession === true
                || payload?.results?.metadata?.allowSynthetic === true
            )
        );
        if (explicitAllow) {
            return true;
        }
        return this.isInTestEnvironment();
    }

    async recordRejectedCompletionPayload(payload, context = {}) {
        try {
            const snapshot = {
                id: `rejected_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
                createdAt: new Date().toISOString(),
                context: Object.assign({}, context),
                payload: payload && typeof payload === 'object'
                    ? {
                        examId: payload.examId || null,
                        sessionId: payload.sessionId || null,
                        originalExamId: payload.originalExamId || null,
                        derivedExamId: payload.derivedExamId || null,
                        rawExamId: payload.rawExamId || null,
                        suiteSessionId: payload.suiteSessionId || null,
                        metadata: payload.metadata || payload.results?.metadata || null
                    }
                    : null
            };
            await window.AppData.recovery.saveRejectedCompletion(snapshot);
            const existing = await window.AppData.recovery.listRejectedCompletions();
            const list = (Array.isArray(existing) ? existing : [])
                .slice()
                .sort((left, right) => Date.parse(right.updatedAt || right.createdAt || 0) - Date.parse(left.updatedAt || left.createdAt || 0));
            for (const stale of list.slice(50)) {
                await window.AppData.recovery.discardRejectedCompletion(stale.id || stale.sessionId || stale.recordId);
            }
        } catch (error) {
            console.warn('[PracticeRecorder] Failed to record rejected completion payload:', error);
        }
    }

    lookupExamIndexEntry(examId, examIndex = []) {
        if (!examId) return null;

        const entry = (Array.isArray(examIndex) ? examIndex : [])
            .find(item => item && item.id === examId) || null;
        if (entry) this.practiceTypeCache.set(examId, entry);
        return entry;
    }

    resolvePracticeType(session = {}, examEntry = null) {
        const examId = session.examId;
        const metadata = session.metadata || {};
        const cachedEntry = this.practiceTypeCache.get(examId);
        const entry = examEntry || cachedEntry || null;

        const normalized = this.normalizePracticeType(
            metadata.type
            || metadata.examType
            || entry?.type
        );
        if (normalized) return normalized;

        if (entry) {
            const entryType = this.normalizePracticeType(entry.type);
            if (entryType) return entryType;
        }

        if (examId && String(examId).toLowerCase().includes('listening')) {
            return 'listening';
        }

        return 'reading';
    }

    resolveRecordDate(session = {}, fallbackEndTime) {
        const metadataDate = session.metadata?.date;
        const sourceDate = metadataDate
            || session.date
            || fallbackEndTime
            || session.endTime
            || session.startTime;
        const date = sourceDate ? new Date(sourceDate) : new Date();
        return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
    }

    getDateOnlyIso(value) {
        if (!value) return null;
        if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return value;
        }
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) {
            return null;
        }
        const year = parsed.getFullYear();
        const month = String(parsed.getMonth() + 1).padStart(2, '0');
        const day = String(parsed.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    getLocalDayStart(value) {
        if (!value) return null;
        if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
            const [year, month, day] = value.split('-').map(part => Number(part));
            if ([year, month, day].some(num => Number.isNaN(num))) {
                return null;
            }
            return new Date(year, month - 1, day).getTime();
        }
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) {
            return null;
        }
        return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime();
    }

    updateStreakDays(stats, practiceRecord) {
        if (!stats) return;

        const resolvedDate = practiceRecord?.date
            || practiceRecord?.endTime
            || practiceRecord?.startTime
            || this.resolveRecordDate(practiceRecord || {});
        const recordDay = this.getDateOnlyIso(resolvedDate);
        if (!recordDay) return;

        const practiceDays = Array.isArray(stats.practiceDays) ? stats.practiceDays.slice() : [];
        if (!practiceDays.includes(recordDay)) {
            practiceDays.push(recordDay);
        }

        const validDays = practiceDays
            .map(day => ({ day, start: this.getLocalDayStart(day) }))
            .filter(item => item.start !== null)
            .sort((a, b) => a.start - b.start);

        if (validDays.length === 0) {
            stats.practiceDays = [];
            stats.streakDays = 0;
            stats.lastPracticeDate = null;
            return;
        }

        let currentStreak = 1;

        for (let index = 1; index < validDays.length; index += 1) {
            const previous = validDays[index - 1];
            const current = validDays[index];
            const diff = Math.round((current.start - previous.start) / (1000 * 60 * 60 * 24));

            if (diff === 1) {
                currentStreak += 1;
            } else if (diff > 1) {
                currentStreak = 1;
            }
        }

        stats.practiceDays = validDays.map(item => item.day);
        stats.streakDays = currentStreak;
        stats.lastPracticeDate = validDays[validDays.length - 1].day;
    }

    buildRecordMetadata(session = {}, examEntry, type) {
        const metadata = { ...(session.metadata || {}) };
        const examId = session.examId;

        const derivedTitle = metadata.examTitle || metadata.title || examEntry?.title || examId || 'Unknown Exam';
        const derivedCategory = metadata.category || examEntry?.category || 'Unknown';
        const derivedFrequency = metadata.frequency || examEntry?.frequency || 'unknown';

        metadata.examTitle = derivedTitle;
        metadata.category = derivedCategory;
        metadata.frequency = derivedFrequency;
        metadata.type = type;
        metadata.examType = metadata.examType || type;

        return metadata;
    }

    /**
     * Initialize practice recorder
     */
    async initialize() {
        console.log('[PracticeRecorder] Initialization complete');

        // Restore active sessions
        await this.restoreActiveSessions();

        // Recover temporary records
        await this.recoverTemporaryRecords();

        // Set up message listeners
        this.setupMessageListeners();

        // Start auto-save
        this.startAutoSave();

        // Save data on page unload (native addEventListener required for global events)
        window.addEventListener('beforeunload', () => {
            this.saveAllSessions().catch(error => {
                console.error('[PracticeRecorder] Failed to save sessions on page unload:', error);
            });
        });
    }

    /**
     * Restore active sessions
     */
    async restoreActiveSessions() {
        const raw = await window.AppData.recovery.listActiveSessions();
        const storedSessions = (Array.isArray(raw) ? raw : [])
            .filter((sessionData) => sessionData.schema !== 'suite-session-v2');

        storedSessions
            .slice()
            .sort((left, right) => Date.parse(left.updatedAt || left.lastActivity || 0) - Date.parse(right.updatedAt || right.lastActivity || 0))
            .forEach(sessionData => {
            this.activeSessions.set(sessionData.examId, {
                ...sessionData,
                id: this.activeSessionEntityId(sessionData),
                status: 'restored',
                lastActivity: new Date().toISOString()
            });
        });

        console.log(`Restored ${storedSessions.length} active sessions`);
    }

    /**
     * Set up message listeners
     */
    setupMessageListeners() {
        // Listen for messages from exam windows (native addEventListener required)
        window.addEventListener('message', (event) => {
            this.handleExamMessage(event);
        });

        // Listen for page visibility changes (native addEventListener required)
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                this.checkSessionStatus();
            }
        });
    }

    /**
     * Handle messages from exam windows
     */
    handleExamMessage(event) {
        const normalized = this.normalizeIncomingMessage(event && event.data);
        if (!normalized) {
            return;
        }
        const { type, data } = normalized;

        // Completion persistence belongs exclusively to the exam host protocol.  The
        // recorder is invoked there only after source/origin/token validation, so a
        // second global listener must never race it into a duplicate save.
        if (type === 'session_completed') {
            return;
        }

        switch (type) {
            case 'session_started':
                this.handleSessionStarted(data);
                break;
            case 'session_progress':
                this.handleSessionProgress(data);
                break;
            case 'session_paused':
                this.handleSessionPaused(data);
                break;
            case 'session_resumed':
                this.handleSessionResumed(data);
                break;
            case 'session_error':
                this.handleSessionError(data);
                break;
            default:
                break;
        }
    }

    normalizeIncomingMessage(rawMessage) {
        if (!rawMessage || typeof rawMessage !== 'object') {
            return null;
        }

        const rawType = typeof rawMessage.type === 'string' ? rawMessage.type.trim() : '';
        if (!rawType) {
            return null;
        }

        const typeMap = {
            PRACTICE_COMPLETE: 'session_completed',
            practice_complete: 'session_completed',
            practice_completed: 'session_completed',
            PracticeComplete: 'session_completed',
            SESSION_COMPLETE: 'session_completed',
            session_complete: 'session_completed',
            sessionCompleted: 'session_completed',
            SESSION_PROGRESS: 'session_progress',
            session_progress: 'session_progress',
            practice_progress: 'session_progress'
        };

        const normalizedType = typeMap[rawType] || rawType;
        const payload = rawMessage.data || {};

        if (normalizedType === 'session_completed') {
            const shaped = this.ensureCompletionPayloadShape(payload);
            if (!shaped) {
                console.warn('[PracticeRecorder] Ignored unrecognized practice completion payload');
                return null;
            }
            return { type: 'session_completed', data: shaped };
        }

        if (!payload || typeof payload !== 'object') {
            return null;
        }

        return { type: normalizedType, data: payload };
    }

    ensureCompletionPayloadShape(data) {
        if (!data || typeof data !== 'object') {
            return null;
        }

        if (data.examId && data.results) {
            return data;
        }

        return this.normalizePracticeCompletePayload(data);
    }

    normalizePracticeCompletePayload(payload) {
        if (!payload || typeof payload !== 'object') {
            return null;
        }

        const scoreInfo = payload.scoreInfo || {};
        const toNumber = (value, fallback = 0) => {
            const num = Number(value);
            return Number.isFinite(num) ? num : fallback;
        };

        const normalizedComparison = this.normalizeAnswerComparison(
            payload.answerComparison || payload.realData?.answerComparison || null
        );

        const answerMap = this.mergeAnswerSources(
            payload.answerMap,
            payload.answers,
            payload.realData?.answers,
            this.convertComparisonToAnswerMap(normalizedComparison, 'userAnswer')
        );
        const correctAnswerMap = this.resolveRecordCorrectAnswerMap(
            Object.assign({}, payload, { answerComparison: normalizedComparison })
        );
        const answerDetails = this.buildCanonicalAnswerDetails(
            answerMap,
            correctAnswerMap,
            payload.answerDetails,
            scoreInfo.details,
            payload.realData?.scoreInfo?.details,
            normalizedComparison
        );
        const answerList = this.convertAnswerMapToArray(answerMap, correctAnswerMap);
        const annotations = this.resolveAnnotationState(payload);
        const questionTypeMap = payload.questionTypeMap && typeof payload.questionTypeMap === 'object'
            ? { ...payload.questionTypeMap }
            : (payload.realData?.questionTypeMap && typeof payload.realData.questionTypeMap === 'object'
                ? { ...payload.realData.questionTypeMap }
                : {});
        const totalQuestions = toNumber(
            payload.totalQuestions ?? scoreInfo.total ?? scoreInfo.totalQuestions,
            Object.keys(answerMap).length
        );
        const correctAnswers = this.firstFiniteNumber(
            0,
            payload.correctAnswers,
            payload.correctAnswersCount,
            scoreInfo.correct,
            scoreInfo.score,
            payload.score
        );
        const accuracy = typeof payload.accuracy === 'number'
            ? payload.accuracy
            : (typeof scoreInfo.accuracy === 'number'
                ? scoreInfo.accuracy
                : (totalQuestions > 0 ? correctAnswers / totalQuestions : 0));
        const percentage = typeof scoreInfo.percentage === 'number'
            ? scoreInfo.percentage
            : Math.round(accuracy * 100);
        const duration = toNumber(
            payload.duration,
            (payload.endTime && payload.startTime)
                ? Math.round((new Date(payload.endTime) - new Date(payload.startTime)) / 1000)
                : 0
        );

        const examId = payload.examId || payload.metadata?.examId || payload.originalExamId || payload.derivedExamId || null;
        if (!examId) {
            return null;
        }

        return {
            examId,
            sessionId: payload.sessionId || null,
            originalExamId: payload.originalExamId || payload.metadata?.originalExamId || null,
            derivedExamId: payload.derivedExamId || payload.metadata?.derivedExamId || null,
            rawExamId: payload.examId || null,
            results: {
                score: toNumber(scoreInfo.score, correctAnswers),
                totalQuestions,
                correctAnswers,
                accuracy,
                percentage,
                duration,
                answers: answerList,
                answerMap,
                correctAnswerMap,
                answerDetails,
                answerComparison: normalizedComparison,
                questionTypePerformance: payload.questionTypePerformance || {},
                interactions: payload.interactions || [],
                ...annotations,
                questionTypeMap,
                startTime: payload.startTime || null,
                endTime: payload.endTime || null,
                metadata: Object.assign({}, payload.metadata || {}, {
                    markedQuestions: this.clonePlainObject(annotations.markedQuestions)
                }),
                source: scoreInfo.source || payload.pageType || 'practice_page',
                realData: Object.assign({}, payload.realData || {}, {
                    answers: answerMap,
                    correctAnswers: correctAnswerMap,
                    correctAnswerMap,
                    answerComparison: normalizedComparison,
                    ...this.clonePlainObject(annotations),
                    questionTypeMap,
                    scoreInfo: Object.assign({}, scoreInfo, { details: answerDetails })
                })
            }
        };
    }

    buildSyntheticCompletionSession(examId, results = {}, fallbackSessionId = null) {
        const durationSec = Number(results?.duration) || 0;
        const endTime = results?.endTime
            ? new Date(results.endTime).toISOString()
            : new Date().toISOString();
        const startTime = results?.startTime
            ? new Date(results.startTime).toISOString()
            : new Date(new Date(endTime).getTime() - durationSec * 1000).toISOString();

        const metadata = Object.assign({}, results?.metadata || {});
        if (results?.title && !metadata.examTitle) {
            metadata.examTitle = results.title;
        }
        if (results?.pageType && !metadata.category) {
            metadata.category = results.pageType;
        }
        const inferredType = this.normalizePracticeType(
            results?.type
            || metadata.type
            || metadata.examType
            || results?.pageType
            || (Array.isArray(results?.questionTypePerformance) ? 'reading' : null)
        );
        if (inferredType) {
            metadata.type = inferredType;
            metadata.examType = inferredType;
        }

        return {
            examId,
            sessionId: fallbackSessionId || this.generateSessionId(examId || 'synthetic'),
            startTime,
            lastActivity: endTime,
            status: 'completed',
            progress: {
                currentQuestion: results?.totalQuestions || 0,
                totalQuestions: results?.totalQuestions || 0,
                answeredQuestions: results?.totalQuestions || 0,
                timeSpent: durationSec
            },
            answers: this.normalizeAnswerMap(results?.answers || {}),
            metadata
        };
    }

    normalizeAnswerValue(value) {
        return this.requireCoreContract('normalizeAnswerValue')(value);
    }

    normalizeAnswerMap(rawAnswers = {}) {
        return this.requireCoreContract('normalizeAnswerMap')(rawAnswers);
    }

    mergeAnswerSources(...sources) {
        return this.requireCoreContract('mergeAnswerSources')(...sources);
    }

    resolveRecordCorrectAnswerMap(record = {}, ...prioritySources) {
        return this.requireCoreContract('resolveRecordCorrectAnswerMap')(record, { prioritySources });
    }

    convertComparisonToAnswerMap(comparison, key = 'correctAnswer') {
        return this.requireCoreContract('convertComparisonToMap')(comparison, key);
    }

    normalizeAnswerComparison(comparison) {
        return this.requireCoreContract('normalizeAnswerComparison')(comparison);
    }

    convertAnswerMapToArray(answerMap = {}, correctMap = {}) {
        return this.requireCoreContract('buildAnswerArray')(answerMap, correctMap);
    }

    convertAnswerArrayToMap(answerList = []) {
        return this.normalizeAnswerMap(answerList);
    }

    buildAnswerDetails(answerMap = {}, correctMap = {}) {
        return this.requireCoreContract('buildAnswerDetails')(answerMap, correctMap);
    }

    buildCanonicalAnswerDetails(answerMap = {}, correctMap = {}, ...detailSources) {
        const details = {};
        detailSources.forEach((source) => {
            if (!source || typeof source !== 'object') {
                return;
            }
            Object.entries(source).forEach(([questionId, detail]) => {
                if (!detail || typeof detail !== 'object') {
                    return;
                }
                details[questionId] = Object.assign({}, details[questionId] || {}, detail);
            });
        });

        const canonicalDetails = this.buildAnswerDetails(answerMap, correctMap);
        Object.entries(canonicalDetails || {}).forEach(([questionId, detail]) => {
            details[questionId] = Object.assign({}, details[questionId] || {}, detail);
        });
        return details;
    }

    deriveCorrectMapFromDetails(details) {
        return this.requireCoreContract('deriveCorrectMapFromDetails')(details);
    }

    /**
     * Start a practice session
     */
    startPracticeSession(examId, examData = {}) {
        const requestedSessionId = examData && examData.sessionId != null
            ? String(examData.sessionId).trim()
            : '';
        const existing = this.activeSessions.has(examId)
            ? this.activeSessions.get(examId)
            : null;
        // Prefer an explicit host session id so INIT/COMPLETE and the recorder share one
        // identity.  Reuse an existing active session when the host rebinds the same exam.
        const sessionId = requestedSessionId
            || (existing && existing.sessionId)
            || this.generateSessionId(examId);
        const startTime = (existing && existing.startTime)
            || new Date().toISOString();
        const previousEntityId = existing
            ? this.activeSessionEntityId(existing)
            : null;

        const sessionData = {
            id: this.activeSessionEntityId(sessionId),
            sessionId,
            examId,
            startTime,
            lastActivity: new Date().toISOString(),
            status: existing ? (existing.status || 'started') : 'started',
            progress: Object.assign({
                currentQuestion: 0,
                totalQuestions: examData.totalQuestions || 0,
                answeredQuestions: 0,
                timeSpent: 0
            }, existing && existing.progress ? existing.progress : {}),
            answers: existing && existing.answers ? existing.answers : [],
            metadata: Object.assign({
                examTitle: examData.title || '',
                category: examData.category || '',
                frequency: examData.frequency || '',
                userAgent: navigator.userAgent,
                screenResolution: `${screen.width}x${screen.height}`,
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                // Library configuration ID captured at launch: written into session metadata
                // when provided and forwarded to record metadata via handleSessionCompleted.
                libraryConfigurationId: (examData && examData.libraryConfigurationId != null)
                    ? examData.libraryConfigurationId
                    : null
            }, existing && existing.metadata ? existing.metadata : {})
        };
        if (examData && examData.libraryConfigurationId != null) {
            sessionData.metadata.libraryConfigurationId = examData.libraryConfigurationId;
        }
        if (examData && examData.title) {
            sessionData.metadata.examTitle = examData.title;
        }

        // Store session
        this.activeSessions.set(examId, sessionData);
        this.persistActiveSession(sessionData, previousEntityId).catch(error => {
            console.error('[PracticeRecorder] Failed to save active session:', error);
        });

        // Set up session listener
        this.setupSessionListener(examId);

        console.log(`Practice session started for exam: ${examId}`);

        // Dispatch event
        this.dispatchSessionEvent('sessionStarted', { examId, sessionData });

        return sessionData;
    }

    /**
     * Handle session start
     */
    handleSessionStarted(data) {
        const examId = data && data.examId != null ? String(data.examId).trim() : '';
        const sessionId = data && data.sessionId != null ? String(data.sessionId).trim() : '';
        const metadata = data && data.metadata && typeof data.metadata === 'object'
            ? data.metadata
            : null;

        if (!examId || !sessionId) {
            return;
        }

        // Host handshake (SESSION_READY / INIT rebind) must create the active session when
        // the full PracticeRecorder was hot-upgraded after a fallback start, or when the
        // early startPracticeSession raced ahead of the host expectedSessionId.
        if (!this.activeSessions.has(examId)) {
            this.startPracticeSession(examId, Object.assign({}, metadata || {}, {
                sessionId,
                title: metadata && (metadata.title || metadata.examTitle) || '',
                category: metadata && metadata.category || '',
                frequency: metadata && metadata.frequency || '',
                libraryConfigurationId: metadata && metadata.libraryConfigurationId != null
                    ? metadata.libraryConfigurationId
                    : null
            }));
            const created = this.activeSessions.get(examId);
            if (created) {
                created.status = 'active';
                this.activeSessions.set(examId, created);
            }
            console.log(`Session created on host confirm: ${examId}`);
            return;
        }

        let session = this.activeSessions.get(examId);
        const previousEntityId = this.activeSessionEntityId(session);
        // A host start supersedes pending cleanup even if its ID, status, and
        // timestamp are unchanged. Keep this generation out of stored sessions.
        this.sessionStartGenerations.set(session, (this.sessionStartGenerations.get(session) || 0) + 1);
        session.sessionId = sessionId;
        session.id = this.activeSessionEntityId(sessionId);
        session.status = 'active';
        session.lastActivity = new Date().toISOString();

        if (metadata) {
            session.metadata = { ...session.metadata, ...metadata };
        }

        this.activeSessions.set(examId, session);
        this.persistActiveSession(session, previousEntityId).catch(error => {
            console.error('[PracticeRecorder] Failed to save active session:', error);
        });

        console.log(`Session confirmed started: ${examId}`);
    }

    /**
     * Handle session progress update
     */
    handleSessionProgress(data) {
        const { examId, progress, answers } = data;

        if (!this.activeSessions.has(examId)) return;

        let session = this.activeSessions.get(examId);
        session.lastActivity = new Date().toISOString();
        session.progress = { ...session.progress, ...progress };

        if (answers) {
            session.answers = Array.isArray(answers)
                ? this.convertAnswerArrayToMap(answers)
                : answers;
        }

        this.activeSessions.set(examId, session);

        // Dispatch progress event
        this.dispatchSessionEvent('sessionProgress', { examId, progress });
    }

    /**
     * Handle session completion
     */
    async handleSessionCompleted(rawData) {
        const payload = this.ensureCompletionPayloadShape(rawData);
        if (!payload) {
            console.warn('[PracticeRecorder] Cannot handle session completion: missing required data');
            return;
        }

        const { results } = payload;
        const examIndex = await window.resolveActiveLibraryIndex();
        const candidateExamIds = [
            payload.examId,
            payload.originalExamId,
            payload.derivedExamId,
            payload.rawExamId
        ].map((id) => (typeof id === 'string' ? id.trim() : '')).filter(Boolean);

        let resolvedExamId = candidateExamIds[0] || null;
        let session = null;

        for (const candidateId of candidateExamIds) {
            if (candidateId && this.activeSessions.has(candidateId)) {
                resolvedExamId = candidateId;
                session = this.activeSessions.get(candidateId);
                break;
            }
        }

        if (!session && payload.sessionId) {
            for (const [storedExamId, storedSession] of this.activeSessions.entries()) {
                if (storedSession && storedSession.sessionId === payload.sessionId) {
                    resolvedExamId = storedExamId;
                    session = storedSession;
                    break;
                }
            }
        }

        if (!resolvedExamId) {
            resolvedExamId = payload.examId || payload.originalExamId || payload.derivedExamId || `unknown_${Date.now()}`;
        }

        if (session && payload.sessionId && session.sessionId !== payload.sessionId) {
            session.sessionId = payload.sessionId;
        }

        let syntheticSession = false;
        if (!session) {
            if (!this.isSyntheticSessionAllowed(payload)) {
                console.error('[PracticeRecorder] Active session missing; rejecting synthetic save in production:', {
                    resolvedExamId,
                    sessionId: payload.sessionId || null,
                    candidates: candidateExamIds
                });
                await this.recordRejectedCompletionPayload(payload, {
                    reason: 'missing_active_session',
                    resolvedExamId,
                    candidateExamIds
                });
                return null;
            }
            session = this.buildSyntheticCompletionSession(resolvedExamId, results, payload.sessionId);
            syntheticSession = true;
            console.warn('[PracticeRecorder] No matching active session found; enabling synthetic save in test environment:', resolvedExamId);
        }

        const resolvedEndTime = (() => {
            if (results?.endTime) return new Date(results.endTime).toISOString();
            if (session && session.lastActivity) return new Date(session.lastActivity).toISOString();
            if (results?.startTime && Number.isFinite(results?.duration)) {
                const startTs = new Date(results.startTime).getTime();
                return new Date(startTs + (Number(results.duration) || 0) * 1000).toISOString();
            }
            return new Date().toISOString();
        })();

        const resolvedStartTime = (() => {
            if (session?.startTime) return new Date(session.startTime).toISOString();
            if (results?.startTime) return new Date(results.startTime).toISOString();
            return new Date(new Date(resolvedEndTime).getTime() - (Number(results?.duration) || 0) * 1000).toISOString();
        })();

        session.startTime = resolvedStartTime;

        const examEntry = this.lookupExamIndexEntry(resolvedExamId, examIndex)
            || this.lookupExamIndexEntry(payload.originalExamId, examIndex)
            || this.lookupExamIndexEntry(payload.derivedExamId, examIndex);
        const type = this.resolvePracticeType({ ...session, examId: resolvedExamId }, examEntry);
        const recordDate = this.resolveRecordDate({ ...session, endTime: resolvedEndTime }, resolvedEndTime);
        let metadata = this.buildRecordMetadata(
            { ...session, examId: resolvedExamId, metadata: Object.assign({}, session.metadata, results?.metadata || {}) },
            examEntry,
            type
        );
        let suiteSessionId = payload.suiteSessionId
            || metadata?.suiteSessionId
            || session?.metadata?.suiteSessionId
            || null;
        if (!suiteSessionId) {
            suiteSessionId = this.resolveSuiteSessionFromApp(resolvedExamId);
        }
        if (suiteSessionId && !metadata.suiteSessionId) {
            metadata = Object.assign({}, metadata, { suiteSessionId });
        }
        if (suiteSessionId && !metadata.practiceMode) {
            metadata = Object.assign({}, metadata, { practiceMode: 'suite' });
        }

        const answerMap = this.mergeAnswerSources(
            results?.answerMap,
            Array.isArray(results?.answers) ? this.convertAnswerArrayToMap(results.answers) : results?.answers,
            results?.realData?.answers,
            session.answers,
            this.convertComparisonToAnswerMap(results?.answerComparison, 'userAnswer')
        );

        const correctAnswerMap = this.resolveRecordCorrectAnswerMap(Object.assign({}, results || {}, {
            rawData: Object.assign({}, results?.rawData || {}, {
                correctAnswerMap: session?.correctAnswerMap || results?.rawData?.correctAnswerMap
            })
        }));

        const answerDetails = this.buildCanonicalAnswerDetails(
            answerMap,
            correctAnswerMap,
            results?.answerDetails,
            results?.scoreInfo?.details,
            results?.realData?.scoreInfo?.details,
            results?.answerComparison
        );
        const answerList = this.convertAnswerMapToArray(answerMap, correctAnswerMap);
        const scoreInfo = Object.assign({}, results?.scoreInfo || {});
        if (!scoreInfo.details || Object.keys(scoreInfo.details || {}).length === 0) {
            scoreInfo.details = answerDetails;
        }

        const normalizedComparison = this.normalizeAnswerComparison(
            results?.answerComparison || results?.realData?.answerComparison || null
        );

        const explicitDurationSeconds = Number(results?.duration);
        const hasExplicitDuration = Number.isFinite(explicitDurationSeconds) && explicitDurationSeconds >= 0;
        const durationMs = hasExplicitDuration
            ? Math.floor(explicitDurationSeconds * 1000)
            : Math.max(new Date(resolvedEndTime) - new Date(resolvedStartTime), 0);
        const resolvedCorrectAnswers = this.firstFiniteNumber(
            0,
            results?.correctAnswers,
            results?.correctAnswersCount,
            scoreInfo.correct,
            scoreInfo.score,
            results?.score
        );
        const resolvedScore = this.firstFiniteNumber(resolvedCorrectAnswers, results?.score, scoreInfo.score, resolvedCorrectAnswers);
        const resolvedTotalQuestions = this.firstFiniteNumber(
            Object.keys(answerMap).length || Object.keys(correctAnswerMap).length,
            results?.totalQuestions,
            scoreInfo.total,
            scoreInfo.totalQuestions,
            session.progress?.totalQuestions
        );
        const resolvedAccuracy = this.firstFiniteNumber(
            resolvedTotalQuestions > 0 ? resolvedCorrectAnswers / resolvedTotalQuestions : 0,
            results?.accuracy,
            scoreInfo.accuracy
        );
        const annotations = this.resolveAnnotationState(results || {}, [session || {}]);
        metadata.markedQuestions = this.clonePlainObject(annotations.markedQuestions);

        const practiceRecord = {
            id: `record_${session.sessionId || this.generateSessionId(resolvedExamId)}`,
            examId: resolvedExamId,
            sessionId: session.sessionId || payload.sessionId || this.generateSessionId(resolvedExamId),
            startTime: resolvedStartTime,
            endTime: resolvedEndTime,
            duration: Math.floor(durationMs / 1000),
            status: 'completed',
            type,
            date: recordDate,
            score: resolvedScore,
            totalQuestions: resolvedTotalQuestions,
            correctAnswers: resolvedCorrectAnswers,
            accuracy: resolvedAccuracy,
            answers: answerMap,
            answerList,
            answerDetails,
            correctAnswerMap,
            scoreInfo,
            questionTypePerformance: results?.questionTypePerformance || {},
            ...annotations,
            metadata,
            suiteSessionId,
            createdAt: resolvedEndTime,
            realData: Object.assign({}, results?.realData || {}, {
                answers: answerMap,
                correctAnswers: correctAnswerMap,
                correctAnswerMap,
                scoreInfo,
                interactions: results?.interactions || [],
                isRealData: true,
                source: results?.source || 'practice_page',
                ...this.clonePlainObject(annotations)
            })
        };

        if (normalizedComparison && Object.keys(normalizedComparison).length > 0) {
            practiceRecord.answerComparison = normalizedComparison;
            practiceRecord.realData.answerComparison = normalizedComparison;
        }

        const allowSuiteStandaloneSave = payload?.allowStandaloneSave
            || results?.allowStandaloneSave
            || metadata?.allowStandaloneSave;

        if (suiteSessionId && !allowSuiteStandaloneSave) {
            console.log(`[PracticeRecorder] Suite entry ${resolvedExamId} belongs to ${suiteSessionId}; skipping standalone record save.`);
            if (!syntheticSession && this.activeSessions.has(resolvedExamId)) {
                this.endPracticeSession(resolvedExamId);
            }
            return practiceRecord;
        }

        if (suiteSessionId && allowSuiteStandaloneSave && metadata && !metadata.suiteStandaloneSave) {
            metadata = Object.assign({}, metadata, { suiteStandaloneSave: true });
            practiceRecord.metadata = metadata;
        }

        try {
            const savedRecord = await this.savePracticeRecord(practiceRecord);

            if (!syntheticSession && this.activeSessions.has(resolvedExamId)) {
                this.endPracticeSession(resolvedExamId);
            }

            console.log(`Practice session completed: ${resolvedExamId}`);

            this.dispatchSessionEvent('sessionCompleted', { examId: resolvedExamId, practiceRecord: savedRecord });

            return savedRecord;
        } catch (error) {
            console.error('[PracticeRecorder] Error handling completed session:', error);
            try {
                await this.saveToTemporaryStorage(practiceRecord);
            } catch (recoveryError) {
                console.error('[PracticeRecorder] Both canonical and recovery commits failed:', recoveryError);
                error.recoveryError = recoveryError;
            }
            throw error;
        }
    }

    resolveSuiteSessionFromApp(examId) {
        if (!examId) {
            return null;
        }
        try {
            const appInstance = typeof window !== 'undefined' ? window.app : null;
            if (!appInstance) {
                return null;
            }
            if (appInstance.suiteExamMap && typeof appInstance.suiteExamMap.get === 'function') {
                const mappedId = appInstance.suiteExamMap.get(examId);
                if (mappedId) {
                    return mappedId;
                }
            }
            const currentSession = appInstance.currentSuiteSession;
            if (currentSession && Array.isArray(currentSession.sequence)) {
                const match = currentSession.sequence.find(entry => entry && entry.examId === examId);
                if (match && currentSession.id) {
                    return currentSession.id;
                }
            }
            const stateSuite = appInstance.state && appInstance.state.suite;
            if (stateSuite && Array.isArray(stateSuite.sequence)) {
                const match = stateSuite.sequence.find(entry => entry && entry.examId === examId);
                if (match && stateSuite.sessionId) {
                    return stateSuite.sessionId;
                }
            }
        } catch (error) {
            console.warn('[PracticeRecorder] Failed to resolve suite session from app state:', error);
        }
        return null;
    }

    /**
     * Handle session pause
     */
    handleSessionPaused(data) {
        const { examId } = data;

        if (!this.activeSessions.has(examId)) return;

        let session = this.activeSessions.get(examId);
        session.status = 'paused';
        session.lastActivity = new Date().toISOString();

        this.activeSessions.set(examId, session);
        this.saveActiveSessions().catch(error => {
            console.error('[PracticeRecorder] Failed to save active session:', error);
        });

        console.log(`Session paused: ${examId}`);
    }

    /**
     * Handle session resume
     */
    handleSessionResumed(data) {
        const { examId } = data;

        if (!this.activeSessions.has(examId)) return;

        let session = this.activeSessions.get(examId);
        session.status = 'active';
        session.lastActivity = new Date().toISOString();

        this.activeSessions.set(examId, session);
        this.saveActiveSessions().catch(error => {
            console.error('[PracticeRecorder] Failed to save active session:', error);
        });

        console.log(`Session resumed: ${examId}`);
    }

    /**
     * Handle session error
     */
    handleSessionError(data) {
        const { examId, error } = data;

        if (!this.activeSessions.has(examId)) return;

        let session = this.activeSessions.get(examId);
        session.status = 'error';
        session.error = error;
        session.lastActivity = new Date().toISOString();

        this.activeSessions.set(examId, session);
        this.saveActiveSessions().catch(error => {
            console.error('[PracticeRecorder] Failed to save active session:', error);
        });

        console.error(`Session error for ${examId}:`, error);

        // Dispatch error event
        this.dispatchSessionEvent('sessionError', { examId, error });
    }

    /**
     * End practice session
     */
    async endPracticeSession(examId, reason = 'completed') {
        if (!this.activeSessions.has(examId)) return false;

        const session = this.activeSessions.get(examId);
        const sessionStartGeneration = this.sessionStartGenerations.get(session) || 0;
        let sessionEntityId;
        try {
            sessionEntityId = this.activeSessionEntityId(session);
        } catch (error) {
            console.error('[PracticeRecorder] Active session missing stable identifier; original checkpoint preserved:', error);
            this.dispatchSessionEvent('sessionError', { examId, error });
            return false;
        }

        // Create an interrupted record if the session did not finish
        if (reason !== 'completed' && session.status !== 'completed') {
            const endTime = new Date().toISOString();
            const duration = new Date(endTime) - new Date(session.startTime);

            const interruptedRecord = {
                id: `interrupted_${session.sessionId}`,
                examId,
                sessionId: session.sessionId,
                startTime: session.startTime,
                endTime,
                duration: Math.floor(duration / 1000),
                status: 'interrupted',
                reason,
                progress: session.progress,
                answers: session.answers,
                metadata: session.metadata,
                createdAt: endTime
            };

            try {
                // The active checkpoint is the only durable copy until the
                // interrupted record commits. Never discard it on a failed
                // conversion (quota, backend loss, validation, etc.).
                await this.saveInterruptedRecord(interruptedRecord);
            } catch (error) {
                console.error('[PracticeRecorder] Failed to save interrupted record:', error);
                this.dispatchSessionEvent('sessionError', { examId, error });
                return false;
            }
        }

        // The interrupted save may outlive a replacement or an in-place host
        // rebind. Only the original object, identity, and start generation own cleanup.
        if (this.activeSessions.get(examId) !== session
            || this.activeSessionEntityId(session) !== sessionEntityId
            || (this.sessionStartGenerations.get(session) || 0) !== sessionStartGeneration) {
            return true;
        }

        // Clean up session
        this.activeSessions.delete(examId);
        this.cleanupSessionListener(examId);
        try {
            await window.AppData.recovery.discardActiveSession(sessionEntityId);
        } catch (error) {
            console.error('[PracticeRecorder] Failed to clear active session:', error);
        }

        // A new session can also start while the old checkpoint is discarded.
        if (this.activeSessions.has(examId)) {
            return true;
        }

        console.log(`Practice session ended: ${examId} (${reason})`);

        // Dispatch end event
        this.dispatchSessionEvent('sessionEnded', { examId, reason });
        return true;
    }

    /**
     * Set up session listener
     */
    setupSessionListener(examId) {
        // Periodically check session activity
        const listener = setInterval(() => {
            this.checkSessionActivity(examId);
        }, 60000); // Check every minute

        this.sessionListeners.set(examId, listener);
    }

    /**
     * Clear session listener
     */
    cleanupSessionListener(examId) {
        if (this.sessionListeners.has(examId)) {
            clearInterval(this.sessionListeners.get(examId));
            this.sessionListeners.delete(examId);
        }
    }

    /**
     * Check session activity
     */
    checkSessionActivity(examId) {
        if (!this.activeSessions.has(examId)) return;

        let session = this.activeSessions.get(examId);
        const now = new Date();
        const lastActivity = new Date(session.lastActivity);
        const inactiveTime = now - lastActivity;

        // Mark as timed out after 30 minutes of inactivity
        if (inactiveTime > 30 * 60 * 1000) {
            console.warn(`Session timeout detected for exam: ${examId}`);
            this.endPracticeSession(examId, 'timeout');
        }
    }

    /**
     * Check status of all sessions
     */
    checkSessionStatus() {
        for (const examId of this.activeSessions.keys()) {
            this.checkSessionActivity(examId);
        }
    }

    /**
     * Start auto-save
     */
    startAutoSave() {
        if (this.autoSaveTimer) {
            clearInterval(this.autoSaveTimer);
        }

        this.autoSaveTimer = setInterval(() => {
            this.saveAllSessions().catch(error => {
                console.error('[PracticeRecorder] Auto-save failed:', error);
            });
        }, this.autoSaveInterval);
    }

    /**
     * Save all sessions
     */
    async saveAllSessions() {
        await this.saveActiveSessions();
        console.log('Auto-saved all active sessions');
    }

    /**
     * Save active sessions to storage
     */
    async saveActiveSessions() {
        for (const session of this.activeSessions.values()) {
            await this.persistActiveSession(session);
        }
    }

    /**
     * Save practice record
     */
    async savePracticeRecord(record, options = {}) {
        const maxRetries = 3;
        const storageReadyRecord = this.prepareRecordForStorage(record);
        const saveOperationId = storageReadyRecord.operationId || this.generateOperationId('practice-complete');

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`[PracticeRecorder] Saving practice record (attempt ${attempt}/${maxRetries}):`, record.id);

                const receipt = await window.AppData.practice.completeAttempt({
                    record: storageReadyRecord,
                    operationId: saveOperationId
                });
                const savedRawRecord = receipt.record;
                const savedRecord = this.restoreRecordAnswerState(savedRawRecord, record);
                console.log(`[PracticeRecorder] AppData.practice saved: ${savedRecord.id}`);

                const verified = await this.verifyRecordSaved(savedRecord.id);
                if (!verified) {
                    console.warn('[PracticeRecorder] Record not immediately visible after save; background sync will reconcile');
                } else {
                    console.log('[PracticeRecorder] Record save verified');
                }
                return savedRecord;
            } catch (error) {
                console.error(
                    `[PracticeRecorder] AppData.practice save failed (attempt ${attempt}):`,
                    {
                        error: error?.message,
                        validationErrors: error?.validationErrors || null,
                        recordSummary: this.buildRecordLogSummary(storageReadyRecord)
                    },
                    error
                );

                if (attempt === maxRetries || this.isCriticalError(error)) {
                    return await this.retrySaveWithStandardizedRecord(record, saveOperationId);
                }

                const delay = attempt * 100;
                console.log(`[PracticeRecorder] Retrying after ${delay}ms...`);
                await this.wait(delay);
            }
        }

        return await this.retrySaveWithStandardizedRecord(record, saveOperationId);
    }

    /**
     * Retry saving through the unified API using a standardized payload.
     */
    async retrySaveWithStandardizedRecord(record, operationId = null) {
        try {
            console.log('[PracticeRecorder] Retrying save with standardized record');

            const examIndex = await window.resolveActiveLibraryIndex();
            const standardizedRecord = this.normalizeRecordForAppData(record, examIndex);
            const receipt = await window.AppData.practice.completeAttempt({
                record: standardizedRecord,
                operationId: operationId || standardizedRecord.operationId || this.generateOperationId('practice-complete')
            });
            return receipt.record;
        } catch (error) {
            console.error('[PracticeRecorder] Standardized retry save failed:', {
                error: error?.message,
                validationErrors: error?.validationErrors || null,
                recordSummary: this.buildRecordLogSummary(record)
            }, error);
            throw error;
        }
    }

    /**
     * Standardize record format for unified API retry save.
     */
    normalizeRecordForAppData(recordData, examIndex = []) {
        const now = new Date().toISOString();
        const resolvedExamId = this.inferExamId(recordData);
        const endTime = recordData.endTime && !Number.isNaN(new Date(recordData.endTime).getTime())
            ? new Date(recordData.endTime).toISOString()
            : now;
        const examEntry = this.lookupExamIndexEntry(resolvedExamId, examIndex);
        const inferredType = this.normalizePracticeType(
            recordData.type
            || recordData.metadata?.type
            || examEntry?.type
            || (resolvedExamId && String(resolvedExamId).toLowerCase().includes('listening') ? 'listening' : null)
        ) || 'reading';
        const metadata = this.buildRecordMetadata(
            {
                examId: resolvedExamId,
                metadata: recordData.metadata
            },
            examEntry,
            inferredType
        );
        const recordDate = recordData.date
            || this.resolveRecordDate(
                {
                    examId: resolvedExamId,
                    startTime: recordData.startTime,
                    endTime,
                    metadata: recordData.metadata
                },
                endTime
            );
        const startTime = recordData.startTime && !Number.isNaN(new Date(recordData.startTime).getTime())
            ? new Date(recordData.startTime).toISOString()
            : recordDate;
        const resolvedTitle = recordData.title
            || metadata.examTitle
            || metadata.title
            || examEntry?.title
            || recordData.examId
            || 'Untitled Practice';
        const answerMap = this.mergeAnswerSources(
            recordData.answerMap,
            recordData.answers,
            recordData.realData?.answers,
            recordData.answerList,
            this.convertComparisonToAnswerMap(recordData.answerComparison || recordData.realData?.answerComparison, 'userAnswer')
        );
        const correctAnswerMap = this.resolveRecordCorrectAnswerMap(recordData);
        const answerDetails = this.buildCanonicalAnswerDetails(
            answerMap,
            correctAnswerMap,
            recordData.answerDetails,
            recordData.scoreInfo?.details,
            recordData.realData?.scoreInfo?.details,
            recordData.answerComparison || recordData.realData?.answerComparison
        );
        const resolvedCorrectAnswers = this.firstFiniteNumber(
            0,
            recordData.correctAnswers,
            recordData.correctAnswersCount,
            recordData.scoreInfo?.correct,
            recordData.scoreInfo?.score,
            recordData.realData?.scoreInfo?.correct,
            recordData.realData?.scoreInfo?.score,
            recordData.score
        );
        const annotations = this.resolveAnnotationState(recordData, [recordData.metadata || {}]);
        metadata.markedQuestions = this.clonePlainObject(annotations.markedQuestions);

        return {
            // Basic info
            id: recordData.id || this.generateRecordId(),
            examId: resolvedExamId,
            sessionId: recordData.sessionId,
            title: resolvedTitle,

            // Timing info
            startTime,
            endTime,
            duration: Number(recordData.duration) || 0,
            date: recordDate,

            // Score info
            status: recordData.status || 'completed',
            type: inferredType,
            score: Number(recordData.score) || 0,
            totalQuestions: Number(recordData.totalQuestions) || 0,
            correctAnswers: resolvedCorrectAnswers,
            accuracy: Number(recordData.accuracy) || 0,

            // Answer details
            answers: answerMap,
            answerList: this.convertAnswerMapToArray(answerMap, correctAnswerMap),
            answerDetails,
            correctAnswerMap,
            scoreInfo: Object.assign({}, recordData.scoreInfo || {}, { details: answerDetails }),
            questionTypePerformance: recordData.questionTypePerformance || {},
            ...annotations,
            realData: Object.assign({}, recordData.realData || {}, {
                answers: answerMap,
                correctAnswers: correctAnswerMap,
                correctAnswerMap,
                scoreInfo: Object.assign({}, recordData.realData?.scoreInfo || {}, { details: answerDetails }),
                ...this.clonePlainObject(annotations)
            }),

            // Metadata
            metadata,

            // System info
            version: '0.6.2-fix',
            createdAt: recordData.createdAt || now,
            updatedAt: now
        };
    }

    /**
     * Verify whether a record was saved
     */
    async verifyRecordSaved(recordId) {
        try {
            return Boolean(await window.AppData.practice.get(recordId, { projection: 'light' }));
        } catch (error) {
            console.error('[PracticeRecorder] Error verifying record save', error);
            return false;
        }
    }

    /**
     * Check whether an error is fatal
     */
    isCriticalError(error) {
        const criticalMessages = [
            'QuotaExceededError',
            'localStorage not available',
            'Storage quota exceeded'
        ];

        return criticalMessages.some(msg =>
            error.message && error.message.includes(msg)
        );
    }

    wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    buildRecordLogSummary(record) {
        if (!record || typeof record !== 'object') {
            return null;
        }
        return {
            id: record.id,
            examId: record.examId,
            type: record.type || record.metadata?.type || null,
            status: record.status,
            totalQuestions: record.totalQuestions,
            correctAnswers: record.correctAnswers,
            correctAnswersType: typeof record.correctAnswers
        };
    }

    prepareRecordForStorage(record) {
        if (!record) {
            return record;
        }
        const clone = Object.assign({}, record);
        if (!clone.examId) {
            const inferredExamId = this.inferExamId(record);
            if (inferredExamId) {
                clone.examId = inferredExamId;
                clone.metadata = Object.assign({}, clone.metadata || {}, { examId: inferredExamId });
            }
        }
        // normalizeAnswerMap already filters noisy keys and invalid values
        const answerMap = this.mergeAnswerSources(
            record.answerMap,
            record.answers,
            record.realData?.answers,
            record.answerList,
            this.convertComparisonToAnswerMap(record.answerComparison || record.realData?.answerComparison, 'userAnswer')
        );
        const correctMap = this.resolveRecordCorrectAnswerMap(record);
        const annotations = this.resolveAnnotationState(record, [record.metadata || {}]);

        const answerList = this.convertAnswerMapToArray(answerMap, correctMap);
        clone.answerList = answerList;
        // AppData v2 stores canonical answer maps in the detail entity. Converting
        // `answers` to the legacy array shape here makes persisted review records
        // unreadable to consumers that intentionally accept maps only.
        clone.answers = answerMap;
        clone.correctAnswerMap = correctMap;
        clone.questionTypeMap = this.clonePlainObject(
            record.questionTypeMap || record.realData?.questionTypeMap || {}
        );
        clone.interactions = this.clonePlainObject(
            Array.isArray(record.interactions)
                ? record.interactions
                : (Array.isArray(record.realData?.interactions) ? record.realData.interactions : [])
        );
        clone.answerDetails = this.buildCanonicalAnswerDetails(
            answerMap,
            correctMap,
            record.answerDetails,
            record.scoreInfo?.details,
            record.realData?.scoreInfo?.details,
            record.answerComparison || record.realData?.answerComparison
        );
        clone.scoreInfo = Object.assign({}, clone.scoreInfo || {}, { details: clone.answerDetails });
        Object.assign(clone, this.clonePlainObject(annotations));
        clone.metadata = Object.assign({}, clone.metadata || {}, {
            markedQuestions: this.clonePlainObject(annotations.markedQuestions)
        });

        if (clone.answerComparison) {
            clone.answerComparison = this.normalizeAnswerComparison(clone.answerComparison);
        }

        clone.realData = Object.assign({}, clone.realData || {}, {
            answers: answerMap,
            correctAnswers: correctMap,
            correctAnswerMap: correctMap,
            scoreInfo: Object.assign({}, clone.realData?.scoreInfo || {}, { details: clone.answerDetails }),
            ...this.clonePlainObject(annotations)
        });
        if (clone.realData.answerComparison) {
            clone.realData.answerComparison = this.normalizeAnswerComparison(clone.realData.answerComparison);
        }
        return clone;
    }

    restoreRecordAnswerState(savedRecord, sourceRecord) {
        const clone = Object.assign({}, savedRecord || {});
        if (Array.isArray(clone.answers)) {
            clone.answerList = clone.answers.slice();
            clone.answers = this.convertAnswerArrayToMap(clone.answerList);
        } else if (!clone.answers && sourceRecord && sourceRecord.answers) {
            clone.answers = sourceRecord.answers;
        }
        clone.correctAnswerMap = this.resolveRecordCorrectAnswerMap({
            correctAnswerMap: clone.correctAnswerMap,
            realData: clone.realData,
            rawData: sourceRecord || {},
            correctAnswers: clone.correctAnswers,
            answerDetails: clone.answerDetails,
            scoreInfo: clone.scoreInfo,
            answerComparison: clone.answerComparison || clone.realData?.answerComparison
        });
        const details = this.buildCanonicalAnswerDetails(
            clone.answers || {},
            clone.correctAnswerMap,
            clone.answerDetails,
            clone.scoreInfo?.details,
            clone.realData?.scoreInfo?.details,
            sourceRecord?.answerDetails,
            sourceRecord?.scoreInfo?.details,
            sourceRecord?.realData?.scoreInfo?.details,
            clone.answerComparison || clone.realData?.answerComparison,
            sourceRecord?.answerComparison || sourceRecord?.realData?.answerComparison
        );
        clone.answerDetails = details;
        clone.scoreInfo = Object.assign({}, clone.scoreInfo || {}, {
            details
        });
        clone.realData = Object.assign({}, clone.realData || {}, {
            answers: clone.answers,
            correctAnswers: clone.correctAnswerMap,
            correctAnswerMap: clone.correctAnswerMap,
            scoreInfo: Object.assign({}, clone.realData?.scoreInfo || {}, { details })
        });
        const annotations = this.resolveAnnotationState(clone, [sourceRecord || {}]);
        Object.assign(clone, this.clonePlainObject(annotations));
        clone.realData = Object.assign({}, clone.realData, this.clonePlainObject(annotations));
        return clone;
    }

    /**
     * Manually update user statistics
     */
    async updateUserStatsManually(practiceRecord) {
        try {
            await this.updateUserStats(practiceRecord);
            return true;
        } catch (error) {
            console.error('[PracticeRecorder] Failed to manually update user stats:', error);
            return false;
        }
    }

    /**
     * Save to temporary recovery storage
     */
    async saveToTemporaryStorage(record) {
        const recordId = String(record && (record.id || record.sessionId) || `record-${Date.now()}`);
        const receipt = await window.AppData.recovery.saveDraft({
            id: `practice-record:${recordId}`,
            recordId,
            kind: 'practice_record_recovery',
            record: this.clonePlainObject(record),
            tempSavedAt: new Date().toISOString(),
            needsRecovery: true
        });

        try {
            const drafts = await window.AppData.recovery.listDrafts();
            const recoveryDrafts = (Array.isArray(drafts) ? drafts : [])
                .filter((draft) => draft && draft.kind === 'practice_record_recovery')
                .sort((left, right) => Date.parse(left.updatedAt || left.tempSavedAt || 0) - Date.parse(right.updatedAt || right.tempSavedAt || 0));
            for (const stale of recoveryDrafts.slice(0, Math.max(0, recoveryDrafts.length - 50))) {
                await window.AppData.recovery.discardDraft(stale.id);
            }
        } catch (error) {
            console.warn('[PracticeRecorder] Failed to prune recovery drafts; committed draft unaffected:', error);
        }
        console.log('[PracticeRecorder] Record saved to temporary storage:', record.id);
        return receipt;
    }

    /**
     * Save interrupted record
     */
    async saveInterruptedRecord(record) {
        await window.AppData.recovery.saveInterrupted(record);
        const existing = await window.AppData.recovery.listInterrupted();
        const records = (Array.isArray(existing) ? existing : [])
            .slice()
            .sort((left, right) => Date.parse(right.updatedAt || right.createdAt || 0) - Date.parse(left.updatedAt || left.createdAt || 0));
        for (const stale of records.slice(100)) {
            await window.AppData.recovery.discardInterrupted(stale.id || stale.sessionId || stale.recordId);
        }
        console.log(`Interrupted record saved: ${record.id}`);
    }

    /**
     * Update user statistics
     */
    async updateUserStats(practiceRecord) {
        await window.AppData.practice.getStats();
    }

    async listPracticeRecordsForStats() {
        const records = await window.AppData.practice.list({ projection: 'light' });
        return Array.isArray(records) ? records : [];
    }

    /**
     * Get active sessions
     */
    getActiveSessions() {
        return Array.from(this.activeSessions.values());
    }

    /**
     * Get practice records
     */
    async getPracticeRecords(filters = {}) {
        try {
            // Filter fields (examId/metadata.category/startTime/date/accuracy) and the sole
            // internal consumer getDataIntegrityReport -> validateRecordIntegrity
            // (id/examId/startTime/endTime/accuracy/duration) are all covered by light projection.
            const records = await window.AppData.practice.list({ projection: 'light' });
            const list = Array.isArray(records) ? records : [];
            if (Object.keys(filters).length === 0) {
                return list;
            }
            return list.filter(record => {
                if (filters.examId && record.examId !== filters.examId) return false;
                if (filters.category && record.metadata && record.metadata.category !== filters.category) return false;
                if (filters.startDate && new Date(record.startTime || record.date) < new Date(filters.startDate)) return false;
                if (filters.endDate && new Date(record.startTime || record.date) > new Date(filters.endDate)) return false;
                if (filters.minAccuracy && record.accuracy < filters.minAccuracy) return false;
                if (filters.maxAccuracy && record.accuracy > filters.maxAccuracy) return false;

                return true;
            });
        } catch (error) {
            console.error('Failed to get practice records from AppData.practice:', error);
            return [];
        }
    }

    getDefaultUserStats() {
        return {
            totalPractices: 0,
            totalTimeSpent: 0,
            averageScore: 0,
            categoryStats: {},
            questionTypeStats: {},
            streakDays: 0,
            practiceDays: [],
            lastPracticeDate: null,
            achievements: []
        };
    }

    convertRecordsToCSV(records) {
        const list = Array.isArray(records) ? records : [];
        if (list.length === 0) return '';
        const headers = [
            'ID', 'Exam ID', 'Start Time', 'End Time', 'Duration (s)',
            'Status', 'Score', 'Total Questions', 'Correct', 'Accuracy',
            'Category', 'Frequency', 'Exam Title'
        ];
        const rows = list.map(record => {
            const metadata = record && record.metadata ? record.metadata : {};
            return [
                record?.id ?? '',
                record?.examId ?? '',
                record?.startTime ?? '',
                record?.endTime ?? '',
                record?.duration ?? '',
                record?.status ?? '',
                record?.score ?? '',
                record?.totalQuestions ?? '',
                record?.correctAnswers ?? '',
                `${Math.round((Number(record?.accuracy) || 0) * 100)}%`,
                metadata.category || '',
                metadata.frequency || '',
                metadata.examTitle || ''
            ];
        });
        return [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');
    }

    /**
     * Get user statistics
     */
    async getUserStats() {
        return Object.assign(this.getDefaultUserStats(), await window.AppData.practice.getStats());
    }

    /**
     * Export practice data
     */
    async exportData(format = 'json') {
        const normalizedFormat = String(format || 'json').toLowerCase();
        if (normalizedFormat === 'csv') {
            const records = await this.listPracticeRecordsForStats();
            return this.convertRecordsToCSV(records);
        }
        if (normalizedFormat !== 'json') {
            throw new Error(`Unsupported export format: ${format}`);
        }
        const snapshot = await window.AppData.backups.export({ domains: ['practice'] });
        return JSON.stringify(snapshot, null, 2);
    }

    /**
     * Import practice data
     */
    async importData(data, options = {}) {
        const mergeMode = options.merge === false || options.mergeMode === 'replace'
            ? 'replace'
            : (options.mergeMode || 'merge');
        const payload = Array.isArray(data) ? { records: data } : data;
        const preview = await window.AppData.backups.previewImport(payload, { practiceMode: mergeMode });
        const backup = options.createBackup === false
            ? null
            : await window.AppData.backups.create({ type: 'pre-import' });
        const receipt = await window.AppData.backups.commitImport(preview.id, {
            operationId: options.operationId,
            confirmDestructive: mergeMode === 'replace'
        });
        try {
            await window.AppData.backups.recordImport({ type: preview.format, keys: preview.keys, backupId: backup && backup.id, practice: preview.practice });
        } catch (historyError) {
            console.warn('[PracticeRecorder] Import committed, but failed to write import history:', historyError);
        }
        return Object.assign({}, receipt, { backupId: backup && backup.id });
    }

    /**
     * Create data backup
     */
    createBackup(backupName = null) {
        return window.AppData.backups.create({ id: backupName || undefined, type: 'practice-recorder' });
    }

    /**
     * Restore data backup
     */
    restoreBackup(backupId) {
        return window.AppData.backups.restore(backupId);
    }

    /**
     * Get backup list
     */
    getBackups() {
        try {
            return window.AppData.backups.list();
        } catch (error) {
            console.error('Failed to get backups:', error);
            return [];
        }
    }

    /**
     * Get storage statistics
     */
    getStorageStats() {
        try {
            return window.AppData.status();
        } catch (error) {
            console.error('Failed to get storage stats:', error);
            return null;
        }
    }

    generateRecordId() {
        return `record_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    generateOperationId(prefix = 'operation') {
        try {
            if (window.crypto && typeof window.crypto.randomUUID === 'function') {
                return `${prefix}_${window.crypto.randomUUID()}`;
            }
        } catch (_) {
            // fall through to timestamp entropy
        }
        return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 12)}`;
    }

    /**
     * Generate session ID (optionally prefixed with examId to align with host expectedSessionId)
     */
    generateSessionId(examId) {
        const suffix = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const normalizedExamId = typeof examId === 'string'
            ? examId.trim().replace(/\s+/g, '-')
            : (examId != null ? String(examId).trim().replace(/\s+/g, '-') : '');
        if (normalizedExamId) {
            return `${normalizedExamId}_${suffix}`;
        }
        return `session_${suffix}`;
    }

    extractExamIdFromRecordId(recordId) {
        if (typeof recordId !== 'string') return null;
        const match = recordId.match(/^record_([^_]+)_/);
        return match && match[1] ? match[1] : null;
    }

    inferExamId(record = {}) {
        if (!record || typeof record !== 'object') return null;
        if (record.examId) return record.examId;
        if (record.metadata?.examId) return record.metadata.examId;
        if (Array.isArray(record.suiteEntries)) {
            const suiteExam = record.suiteEntries.find(entry => entry && entry.examId);
            if (suiteExam) return suiteExam.examId;
        }
        return this.extractExamIdFromRecordId(record.id);
    }

    /**
     * Dispatch session event
     */
    dispatchSessionEvent(eventType, data) {
        const event = new CustomEvent(`practice${eventType}`, {
            detail: data
        });
        document.dispatchEvent(event);
    }

    /**
     * Process real practice data
     */
    async handleRealPracticeData(examId, realData) {
        console.log('[PracticeRecorder] Processing real practice data:', examId, realData);

        try {
            // Validate data integrity
            const validatedData = this.validateRealData(realData);

            if (!validatedData) {
                if (this.isSyntheticSessionAllowed(realData)) {
                    console.warn('[PracticeRecorder] Data validation failed; using fallback data in test environment');
                    return await this.handleFallbackData(examId);
                }
                console.error('[PracticeRecorder] Data validation failed; rejecting fallback data in production:', examId);
                return null;
            }

            // Look up exam metadata
            const examIndex = await window.resolveActiveLibraryIndex();
            const examList = Array.isArray(examIndex) ? examIndex : [];
            const exam = examList.find(e => e.id === examId);

            if (!exam) {
                console.error('[PracticeRecorder] Exam metadata not found:', examId);
                return;
            }

            // Build enhanced practice record
            const practiceRecord = this.createRealPracticeRecord(exam, validatedData);

            // AppData schedules stats projections after the authoritative commit.
            const savedRecord = await this.savePracticeRecord(practiceRecord);

            // Clean up active session
            this.endPracticeSession(examId);

            // Dispatch completion event
            this.dispatchSessionEvent('realDataProcessed', {
                examId,
                practiceRecord: savedRecord,
                dataSource: 'real'
            });

            console.log('[PracticeRecorder] Real data processed:', savedRecord.id);
            return savedRecord;

        } catch (error) {
            console.error('[PracticeRecorder] Failed to process real data:', error);
            if (this.isSyntheticSessionAllowed(realData)) {
                return await this.handleFallbackData(examId);
            }
            return null;
        }
    }

    /**
     * Validate real practice data
     */
    validateRealData(realData) {
        if (!realData || typeof realData !== 'object') {
            return null;
        }

        // Check required fields
        const requiredFields = ['sessionId', 'duration'];
        for (const field of requiredFields) {
            if (!realData.hasOwnProperty(field)) {
                console.warn(`[PracticeRecorder] Missing required field: ${field}`);
                return null;
            }
        }

        // Check field types
        if (typeof realData.duration !== 'number' || realData.duration < 0) {
            console.warn('[PracticeRecorder] Invalid practice duration');
            return null;
        }

        // Check answers payload
        if (realData.answers && typeof realData.answers !== 'object') {
            console.warn('[PracticeRecorder] Invalid answers payload format');
            return null;
        }

        // Check score info
        if (realData.scoreInfo) {
            const { correct, total, accuracy, percentage } = realData.scoreInfo;

            if (correct !== undefined && total !== undefined) {
                if (typeof correct !== 'number' || typeof total !== 'number' ||
                    correct < 0 || total < 0 || correct > total) {
                    console.warn('[PracticeRecorder] Invalid score data');
                    return null;
                }
            }

            if (accuracy !== undefined) {
                if (typeof accuracy !== 'number' || accuracy < 0 || accuracy > 1) {
                    console.warn('[PracticeRecorder] Invalid accuracy value');
                    return null;
                }
            }
        }

        return realData;
    }

    /**
     * Create real practice record
     */
    createRealPracticeRecord(exam, realData) {
        const now = new Date();
        const recordId = `real_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        // Extract score info
        const scoreInfo = realData.scoreInfo || {};
        const score = scoreInfo.correct || 0;
        const answerComparison = this.normalizeAnswerComparison(
            realData.answerComparison || realData.realData?.answerComparison || null
        );
        const answerMap = this.mergeAnswerSources(
            realData.answerMap,
            realData.answers,
            this.convertComparisonToAnswerMap(answerComparison, 'userAnswer')
        );
        const correctAnswerMap = this.resolveRecordCorrectAnswerMap(
            Object.assign({}, realData, { answerComparison })
        );
        const questionTypeMap = realData.questionTypeMap && typeof realData.questionTypeMap === 'object'
            ? { ...realData.questionTypeMap }
            : {};
        const answerList = this.convertAnswersFormat(
            answerMap,
            correctAnswerMap,
            answerComparison,
            questionTypeMap
        );
        const totalQuestions = scoreInfo.total || Object.keys(correctAnswerMap).length || Object.keys(answerMap).length;
        const accuracy = scoreInfo.accuracy || (totalQuestions > 0 ? score / totalQuestions : 0);
        const annotations = this.resolveAnnotationState(realData);

        const practiceRecord = {
            // Basic info
            id: recordId,
            examId: exam.id,
            sessionId: realData.sessionId,

            // Timing info
            startTime: realData.startTime ? new Date(realData.startTime).toISOString() :
                new Date(Date.now() - realData.duration * 1000).toISOString(),
            endTime: realData.endTime ? new Date(realData.endTime).toISOString() : now.toISOString(),
            duration: realData.duration || 0,

            // Score info
            status: 'completed',
            score: score,
            totalQuestions: totalQuestions,
            correctAnswers: score, // Correct answer count equals score
            accuracy: accuracy,

            // Answer details
            answers: answerList,
            correctAnswerMap,
            answerComparison,
            questionTypeMap,
            questionTypePerformance: this.extractQuestionTypePerformance(realData),
            ...annotations,

            // Metadata
            metadata: {
                examTitle: exam.title || '',
                category: exam.category || '',
                frequency: exam.frequency || '',
                markedQuestions: this.clonePlainObject(annotations.markedQuestions),
                collectionMethod: 'automatic',
                dataQuality: this.assessDataQuality(realData),
                processingTime: Date.now(),
                // Library configuration ID captured at launch: prefer explicit value from
                // realData/metadata; otherwise write null (preserving key) so AppData does
                // not fall back to whichever library happens to be active at submit time.
                libraryConfigurationId: (realData
                    && realData.libraryConfigurationId !== undefined
                    && realData.libraryConfigurationId !== null)
                    ? realData.libraryConfigurationId
                    : (realData
                        && realData.metadata
                        && realData.metadata.libraryConfigurationId !== undefined
                        && realData.metadata.libraryConfigurationId !== null)
                        ? realData.metadata.libraryConfigurationId
                        : null
            },

            // Additional real-data details
            realData: Object.assign({}, realData, {
                sessionId: realData.sessionId,
                answers: answerMap,
                correctAnswers: correctAnswerMap,
                correctAnswerMap,
                answerComparison,
                questionTypeMap,
                answerHistory: realData.answerHistory || {},
                interactions: realData.interactions || [],
                ...this.clonePlainObject(annotations),
                scoreInfo: scoreInfo,
                pageType: realData.pageType,
                url: realData.url,
                source: scoreInfo.source || 'data_collector'
            }),

            // System info
            dataSource: 'real',
            isRealData: true,
            createdAt: now.toISOString()
        };

        return practiceRecord;
    }

    /**
     * Convert answer format to canonical record format
     */
    convertAnswersFormat(answers, correctAnswerMap = {}, answerComparison = {}, questionTypeMap = {}) {
        if (!answers || typeof answers !== 'object') {
            return [];
        }

        return Object.entries(answers).map(([questionId, answer], index) => ({
            questionId: questionId,
            answer: answer,
            correct: (() => {
                const comparisonEntry = answerComparison && typeof answerComparison === 'object'
                    ? answerComparison[questionId]
                    : null;
                if (comparisonEntry && typeof comparisonEntry.isCorrect === 'boolean') {
                    return comparisonEntry.isCorrect;
                }
                const correctAnswer = correctAnswerMap && Object.prototype.hasOwnProperty.call(correctAnswerMap, questionId)
                    ? correctAnswerMap[questionId]
                    : '';
                return correctAnswer !== '' && String(answer).trim().toLowerCase() === String(correctAnswer).trim().toLowerCase();
            })(),
            timeSpent: 0,
            questionType: (() => {
                const comparisonEntry = answerComparison && typeof answerComparison === 'object'
                    ? answerComparison[questionId]
                    : null;
                return (comparisonEntry && (comparisonEntry.questionType || comparisonEntry.type))
                    || questionTypeMap[questionId]
                    || 'unknown';
            })(),
            timestamp: new Date().toISOString()
        }));
    }

    /**
     * Extract question-type performance data
     */
    extractQuestionTypePerformance(realData) {
        // Extract question-type performance from realData, or return an empty object
        if (realData.questionTypePerformance) {
            return realData.questionTypePerformance;
        }

        // Try extracting from scoreInfo if available
        if (realData.scoreInfo) {
            const { correct, total } = realData.scoreInfo;
            if (correct !== undefined && total !== undefined) {
                return {
                    'general': {
                        total: total,
                        correct: correct,
                        accuracy: total > 0 ? correct / total : 0
                    }
                };
            }
        }

        return {};
    }

    /**
     * Assess data quality
     */
    assessDataQuality(realData) {
        let quality = 'good';
        const issues = [];

        // Check data completeness
        if (!realData.scoreInfo) {
            issues.push('no_score_info');
            quality = 'fair';
        }

        if (!realData.answers || Object.keys(realData.answers).length === 0) {
            issues.push('no_answers');
            quality = 'poor';
        }

        if (!realData.interactions || realData.interactions.length === 0) {
            issues.push('no_interactions');
            if (quality === 'good') quality = 'fair';
        }

        // Check duration sanity
        if (realData.duration < 60) { // Under 1 minute
            issues.push('too_short');
            quality = 'questionable';
        } else if (realData.duration > 7200) { // Over 2 hours
            issues.push('too_long');
            if (quality === 'good') quality = 'fair';
        }

        return {
            level: quality,
            issues: issues,
            confidence: this.calculateConfidence(quality, issues)
        };
    }

    /**
     * Calculate data reliability score
     */
    calculateConfidence(quality, issues) {
        const baseConfidence = {
            'excellent': 0.95,
            'good': 0.85,
            'fair': 0.70,
            'poor': 0.50,
            'questionable': 0.30
        };

        let confidence = baseConfidence[quality] || 0.50;

        // Adjust reliability based on detected issues
        const penaltyMap = {
            'no_score_info': 0.10,
            'no_answers': 0.20,
            'no_interactions': 0.05,
            'too_short': 0.15,
            'too_long': 0.05
        };

        issues.forEach(issue => {
            confidence -= penaltyMap[issue] || 0.05;
        });

        return Math.max(0.1, Math.min(1.0, confidence));
    }

    /**
     * Handle fallback data when real data is unavailable
     */
    async handleFallbackData(examId) {
        console.log('[PracticeRecorder] Using fallback data handler');

        // Check for an active session
        if (this.activeSessions.has(examId)) {
            let session = this.activeSessions.get(examId);

            // Generate simulated results
            const simulatedResults = this.generateSimulatedResults(session);

            // Reuse standard completion handler
            return await this.handleSessionCompleted({
                examId: examId,
                results: simulatedResults
            });
        } else {
            console.warn('[PracticeRecorder] No active session; cannot generate fallback data');
            return null;
        }
    }

    /**
     * Generate simulated results
     */
    generateSimulatedResults(session) {
        const duration = Math.floor((Date.now() - new Date(session.startTime).getTime()) / 1000);
        const estimatedQuestions = session.progress.totalQuestions || 13;

        // Generate a plausible simulated score
        const baseScore = Math.floor(estimatedQuestions * 0.7); // 70% baseline
        const variation = Math.floor(Math.random() * (estimatedQuestions * 0.3)); // +/-30% variance
        const score = Math.max(0, Math.min(estimatedQuestions, baseScore + variation - estimatedQuestions * 0.15));

        return {
            score: score,
            totalQuestions: estimatedQuestions,
            accuracy: score / estimatedQuestions,
            duration: duration,
            answers: {},
            isSimulated: true,
            simulationReason: 'real_data_unavailable'
        };
    }

    /**
     * Establish communication with a practice page
     */
    setupPracticePageCommunication(examWindow, sessionId) {
        console.log('[PracticeRecorder] Setting up practice page communication:', sessionId);

        // ExamSystemApp can call this to establish communication;
        // actual message handling is already registered in initialize().

        // Add session-specific handshake here if needed
        if (examWindow && !examWindow.closed) {
            // Send recorder-ready signal
            examWindow.postMessage({
                type: 'RECORDER_READY',
                data: {
                    sessionId: sessionId,
                    timestamp: Date.now()
                }
            }, window.location.protocol === 'file:' ? '*' : window.location.origin);
        }
    }

    /**
     * Recover records saved in temporary storage
     */
    async recoverTemporaryRecords() {
        try {
            const tempRecords = await window.AppData.recovery.listDrafts();
            const list = (Array.isArray(tempRecords) ? tempRecords : []).filter((draft) => (
                draft
                && (draft.kind === 'practice_record_recovery' || draft.needsRecovery === true)
            ));

            if (list.length === 0) {
                console.log('[PracticeRecorder] No temporary records to recover');
                return;
            }

            console.log(`[PracticeRecorder] Found ${list.length} temporary record(s); starting recovery`);

            let recoveredCount = 0;
            for (const tempRecord of list) {
                try {
                    const sourceRecord = tempRecord.record && typeof tempRecord.record === 'object'
                        ? tempRecord.record
                        : tempRecord;
                    const { tempSavedAt, needsRecovery, kind, ...cleanRecord } = sourceRecord;
                    const sanitized = this.sanitizeRecoveredRecord(cleanRecord);
                    if (!sanitized) {
                        console.warn('[PracticeRecorder] Skipping unrecoverable temporary record (missing examId or invalid fields)', cleanRecord?.id);
                        continue;
                    }

                    // Try saving normally
                    await this.savePracticeRecord(sanitized);
                    await window.AppData.recovery.discardDraft(tempRecord.id);
                    recoveredCount++;

                    console.log(`[PracticeRecorder] Recovered record: ${sanitized.id}`);

                } catch (error) {
                    console.error(`[PracticeRecorder] Failed to recover record: ${tempRecord.id}`, error);
                }
            }
            console.log(`[PracticeRecorder] Recovered ${recoveredCount} temporary record(s)`);

        } catch (error) {
            console.error('[PracticeRecorder] Error recovering temporary records', error);
        }
    }

    sanitizeRecoveredRecord(record) {
        if (!record || typeof record !== 'object') return null;
        const clone = Object.assign({}, record);
        const inferredExamId = this.inferExamId(clone);
        if (!inferredExamId) return null;
        clone.examId = inferredExamId;
        clone.metadata = Object.assign({}, clone.metadata || {}, { examId: inferredExamId });

        const numericFields = ['score', 'totalQuestions', 'correctAnswers', 'accuracy', 'duration'];
        numericFields.forEach((field) => {
            if (clone[field] !== undefined && clone[field] !== null) {
                const num = Number(clone[field]);
                if (Number.isFinite(num)) {
                    clone[field] = num;
                } else {
                    delete clone[field];
                }
            }
        });
        if (clone.accuracy > 1 && clone.accuracy <= 100) {
            clone.accuracy = clone.accuracy / 100;
        }
        return clone;
    }

    /**
     * Get data integrity report
     */
    async getDataIntegrityReport() {
        try {
            const report = {
                timestamp: new Date().toISOString(),
                practiceRecords: {
                    total: 0,
                    valid: 0,
                    corrupted: 0
                },
                temporaryRecords: {
                    total: 0,
                    needsRecovery: 0
                },
                activeSessions: {
                    total: this.activeSessions.size,
                    active: 0,
                    stale: 0
                },
                storage: {
                    available: true,
                    quota: 'unknown'
                }
            };

            // Check practice records
            const records = await this.getPracticeRecords();
            const recordList = Array.isArray(records) ? records : [];
            report.practiceRecords.total = recordList.length;

            recordList.forEach(record => {
                if (this.validateRecordIntegrity(record)) {
                    report.practiceRecords.valid++;
                } else {
                    report.practiceRecords.corrupted++;
                }
            });

            // Check temporary records
            const tempRecords = await window.AppData.recovery.listDrafts();
            const tempList = Array.isArray(tempRecords) ? tempRecords : [];
            report.temporaryRecords.total = tempList.length;
            report.temporaryRecords.needsRecovery = tempList.filter(r => r && r.needsRecovery).length;

            // Check active sessions
            const now = Date.now();
            this.activeSessions.forEach(session => {
                const lastActivity = new Date(session.lastActivity).getTime();
                const inactiveTime = now - lastActivity;

                if (inactiveTime < 30 * 60 * 1000) { // Within 30 minutes
                    report.activeSessions.active++;
                } else {
                    report.activeSessions.stale++;
                }
            });

            // Check storage status
            try {
                const storageInfo = window.AppData.status();
                report.storage.quota = storageInfo;
            } catch (error) {
                report.storage.available = false;
            }

            return report;

        } catch (error) {
            console.error('[PracticeRecorder] Failed to generate integrity report', error);
            return null;
        }
    }

    /**
     * Validate record integrity
     */
    validateRecordIntegrity(record) {
        const requiredFields = ['id', 'examId', 'startTime', 'endTime'];

        for (const field of requiredFields) {
            if (!record[field]) {
                return false;
            }
        }

        // Validate timestamp format
        try {
            new Date(record.startTime);
            new Date(record.endTime);
        } catch (error) {
            return false;
        }

        // Validate numeric ranges
        if (record.accuracy !== undefined && (record.accuracy < 0 || record.accuracy > 1)) {
            return false;
        }

        if (record.duration !== undefined && record.duration < 0) {
            return false;
        }

        return true;
    }

    /**
     * Destroy practice recorder
     */
    destroy() {
        // Clear auto-save timer
        if (this.autoSaveTimer) {
            clearInterval(this.autoSaveTimer);
        }

        // Clear session listeners
        for (const listener of this.sessionListeners.values()) {
            clearInterval(listener);
        }
        this.sessionListeners.clear();

        // Save all pending session data
        this.saveAllSessions().catch(error => {
            console.error('[PracticeRecorder] Failed to save sessions on destroy:', error);
        });

        console.log('PracticeRecorder destroyed');
    }
}

// Expose globally
window.PracticeRecorder = PracticeRecorder;
// The practice bundle is loaded on demand and may arrive after the bootstrap
// fallback's bounded polling window. Upgrade immediately when the real class
// becomes available so suite submissions never remain on the light recorder.
if (window.app && typeof window.app.instantiatePracticeRecorder === 'function') {
    window.app.instantiatePracticeRecorder();
}
