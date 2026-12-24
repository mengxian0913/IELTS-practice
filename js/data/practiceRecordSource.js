/**
 * Practice record source classifier -- single authoritative definition of
 * "what counts as a real practice record".
 *
 * Background (why this file exists):
 * This rule was historically duplicated across two disconnected implementations
 * with divergent semantics:
 *   - UI side: js/main.js `updatePracticeView` only checked top-level `dataSource`;
 *   - Projector side: js/data/v2/appData.js `computeStats` / `computeAchievementProgress`
 *     only checked `metadata.source === 'onboarding-demo'`.
 * As a result, `demo` / `e2e-seed` records were hidden in the practice history page
 * yet still counted toward accuracy statistics and achievement unlocks.
 *
 * Therefore there must be only one implementation shared by all consumers. This file
 * is bundled into core-foundation / reading-page / practice-page-enhancer /
 * listening-record-bridge / listening-wrapper (for appData.js projectors) and browse
 * (for js/main.js view filtering). appData.js requires this module at startup and
 * throws if missing to prevent falling back to a local copy.
 *
 * ---------------------------------------------------------------------------
 * Semantics (two dimensions; hitting either marks a record as non-real)
 *
 * 1) dataSource (top-level, falling back to metadata.dataSource)
 *    - missing / null / empty string => **real record**
 *    - 'real'                        => real record
 *    - any other explicit value      => non-real (demo / seed / placeholder)
 *
 *    "Missing means real" is a hard invariant and must not be narrowed: production
 *    code only writes 'real' in a few places (practiceRecorder / examSessionMixin),
 *    while suite aggregates, listening bridge, and legacy migrated records never set it.
 *    Treating unset values as non-real previously caused the entire history page to go blank.
 *
 * 2) metadata.source
 *    Exact match against known demo/seed markers only; **never substring match**.
 *    This field is overloaded: suite records write 'listening' / 'reading' (content type
 *    tags in js/app/suitePracticeMixin.js), and messaging channels write 'practice_page' /
 *    'inline_collector' / 'suite_placeholder' / 'listening_record_bridge' / 'data_collector'
 *    (collection channel tags). Any fuzzy match risks misclassifying real records as demos.
 *
 * Note: `record.source` and `realData.source` are collection-channel tags, not source
 * labels, so they are excluded from classification.
 */
(function initPracticeRecordSource(global) {
    'use strict';

    // The same source is inlined into multiple bundles (both core-foundation and browse run
    // in the browser); guard idempotently so repeated loads never silently overwrite.
    if (global.PracticeRecordSource && global.PracticeRecordSource.__stable === true) {
        return;
    }

    /** Explicit dataSource values recognized as real user practice. */
    const REAL_DATA_SOURCES = Object.freeze(['real']);

    /**
     * metadata.source values classified as demo / seed / fixture data (exact match,
     * case- and whitespace-insensitive). Production code only writes 'onboarding-demo'
     * (js/components/onboardingTour.js); the others are legacy and test fixture equivalents
     * listed explicitly instead of inferred via fuzzy matching.
     */
    const DEMO_SOURCE_MARKERS = Object.freeze([
        'onboarding-demo',
        'onboarding_demo',
        'onboardingdemo',
        'demo',
        'e2e-seed',
        'e2e_seed'
    ]);

    /** Only onboarding tour markers may request temporary history-list preview. */
    const ONBOARDING_PREVIEW_MARKERS = Object.freeze([
        'onboarding-demo',
        'onboarding_demo',
        'onboardingdemo'
    ]);

    const realDataSourceSet = new Set(REAL_DATA_SOURCES);
    const demoSourceSet = new Set(DEMO_SOURCE_MARKERS);
    const onboardingPreviewMarkerSet = new Set(ONBOARDING_PREVIEW_MARKERS);

    function normalize(value) {
        if (value === undefined || value === null) return '';
        return String(value).trim().toLowerCase();
    }

    function asObject(value) {
        return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    }

    function hasOwn(object, field) {
        return Object.prototype.hasOwnProperty.call(object, field);
    }

    /** Read record dataSource label: top-level first, falling back to metadata (also used by light projections). */
    function readDataSource(record) {
        if (hasOwn(record, 'dataSource')) return normalize(record.dataSource);
        const metadata = asObject(record.metadata);
        return hasOwn(metadata, 'dataSource') ? normalize(metadata.dataSource) : '';
    }

    function readMetadataSource(record) {
        return normalize(asObject(record.metadata).source);
    }

    /**
     * Single classification entry point: whether a record counts as real user practice.
     * History list rendering, practice.stats projection, and achievements.progress projection
     * must all use this so all three agree.
     */
    function isRealPracticeRecord(record) {
        if (!record || typeof record !== 'object') return false;

        const dataSource = readDataSource(record);
        // Missing/empty always counts as real (see "missing means real" in file header).
        if (dataSource !== '' && !realDataSourceSet.has(dataSource)) return false;

        if (demoSourceSet.has(readMetadataSource(record))) return false;

        return true;
    }

    /** Complement of isRealPracticeRecord for valid record objects (non-objects are neither real nor demo). */
    function isDemoPracticeRecord(record) {
        if (!record || typeof record !== 'object') return false;
        return !isRealPracticeRecord(record);
    }

    function filterRealPracticeRecords(records) {
        return (Array.isArray(records) ? records : []).filter(isRealPracticeRecord);
    }

    // -----------------------------------------------------------------------
    // Onboarding preview allowlist (affects rendering only, never stats or achievements)
    //
    // The onboarding tour's "review mode" step writes a demo record into authoritative
    // practice records, waits for it to appear in the history list (js/components/onboardingTour.js
    // `_injectDemoRecord` -> `_waitForSelector`), and deletes it immediately afterward.
    //
    // By the rules above, that record is demo data (metadata.source = 'onboarding-demo'),
    // so it stays excluded from practice.stats / achievements.progress. To show that row
    // during the tour, we maintain an explicit, ID-scoped, temporary rendering exception.
    //
    // Key design: this exception exists only in the view-layer allowlist and is invisible
    // to projectors, preserving a single source of truth for real-vs-demo classification.
    // -----------------------------------------------------------------------
    const previewRecordIds = new Set();

    function normalizeId(value) {
        if (value === undefined || value === null) return '';
        return String(value).trim();
    }

    /** Register a demo record ID allowed to preview in the practice history list (called when the tour step starts). */
    function allowPreviewRecordId(recordId) {
        const id = normalizeId(recordId);
        if (id) previewRecordIds.add(id);
        return id !== '';
    }

    /** Revoke preview permission (called when the tour finishes, is skipped, or cleans up demo records). */
    function clearPreviewRecordId(recordId) {
        if (recordId === undefined) {
            previewRecordIds.clear();
            return true;
        }
        return previewRecordIds.delete(normalizeId(recordId));
    }

    function isPreviewRecord(record) {
        if (!previewRecordIds.size || !record || typeof record !== 'object') return false;
        if (!onboardingPreviewMarkerSet.has(readMetadataSource(record))) return false;
        const id = normalizeId(record.id || record.recordId);
        return Boolean(id && previewRecordIds.has(id));
    }

    /**
     * Render filter for the practice history list: real records + explicitly registered
     * onboarding preview records. Stats and achievements must always use filterRealPracticeRecords.
     */
    function filterRecordsForHistoryView(records) {
        return (Array.isArray(records) ? records : [])
            .filter((record) => isRealPracticeRecord(record) || isPreviewRecord(record));
    }

    const api = Object.freeze({
        __stable: true,
        REAL_DATA_SOURCES,
        DEMO_SOURCE_MARKERS,
        ONBOARDING_PREVIEW_MARKERS,
        isRealPracticeRecord,
        isDemoPracticeRecord,
        filterRealPracticeRecords,
        allowPreviewRecordId,
        clearPreviewRecordId,
        isPreviewRecord,
        filterRecordsForHistoryView
    });

    global.PracticeRecordSource = api;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})(typeof window !== 'undefined' ? window : globalThis);
