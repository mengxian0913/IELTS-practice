import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
const checkOnly = process.argv.includes('--check');

const bundles = {
    'js/bundles/runtime-entry.bundle.js': [
        'js/presentation/threeBackground.js',
        'js/runtime/bootScreen.js',
        'js/runtime/lazyLoader.js',
        'js/utils/suitePreference.js',
        'js/presentation/app-actions.js'
    ],
    'js/bundles/core-foundation.bundle.js': [
        'js/utils/environmentDetector.js',
        'js/utils/logger.js',
        'js/data/practiceRecordSource.js',
        'js/data/v2/dataCatalog.js',
        'js/data/v2/dataKernel.js',
        'js/data/v2/appData.js',
        'js/core/externalBackupService.js',
        'js/services/practiceCloud.js',
        'js/core/siteDataReset.js',
        'js/core/practiceCore.js',
        'js/core/resourceCore.js',
        'assets/generated/reading-exams/manifest.js',
        'js/app/state-service.js',
        'js/services/libraryDiscovery.js',
        'js/services/libraryManager.js'
    ],
    'js/bundles/ui-shell.bundle.js': [
        'js/utils/dom.js',
        'js/services/overviewStats.js',
        'js/views/overviewView.js',
        'js/presentation/navigation-controller.js',
        'js/presentation/message-center.js',
        'js/utils/practiceTimerPreferences.js',
        'js/components/practiceSettingsPanel.js',
        'js/components/libraryManagerPanel.js',
        'js/app/main-entry.js',
        'js/presentation/indexInteractions.js',
        'js/presentation/emojiIconizer.js'
    ],
    'js/bundles/legacy-app.bundle.js': [
        'js/boot-fallbacks.js',
        'js/app.js',
        'js/components/onboardingTour.js'
    ],
    'js/bundles/browse.bundle.js': [
        'js/views/legacyViewBundle.js',
        'js/data/practiceRecordSource.js',
        'js/app/examActions.js',
        'js/app/spellingErrorCollector.js',
        'js/app/examSessionMixin.js',
        'js/app/browseController.js',
        'js/components/PDFHandler.js',
        'js/components/BrowseStateManager.js',
        'js/utils/suiteBackGuard.js',
        'js/utils/answerMatchCore.js',
        'js/utils/answerComparisonUtils.js',
        'js/utils/BrowsePreferencesUtils.js',
        'js/main.js'
    ],
    'js/bundles/diagnostics.bundle.js': [
        'js/components/SystemDiagnostics.js',
        'js/components/PerformanceOptimizer.js',
        'js/utils/dataConsistencyManager.js',
        'js/utils/performance.js'
    ],
    'js/bundles/practice.bundle.js': [
        'js/app/spellingErrorCollector.js',
        'js/utils/markdownExporter.js',
        'js/components/practiceRecordModal.js',
        'js/components/practiceHistoryEnhancer.js',
        'js/utils/answerSanitizer.js',
        'js/core/practiceRecorder.js'
    ],
    'js/bundles/session.bundle.js': [
        'js/app/suitePracticeMixin.js'
    ],
    'js/bundles/reading-page.bundle.js': [
        'js/data/practiceRecordSource.js',
        'js/data/v2/dataCatalog.js',
        'js/data/v2/dataKernel.js',
        'js/data/v2/appData.js',
        'js/runtime/readingExamRegistry.js',
        'js/runtime/readingExplanationRegistry.js',
        'js/runtime/readingHighlightShared.js',
        'js/utils/answerSanitizer.js',
        'js/utils/answerMatchCore.js',
        'assets/wordlists/ielts_core.bundle.js',
        'assets/wordlists/ecdict_reading.bundle.js',
        'js/core/dictionaryService.js',
        'js/runtime/reviewHighlightDictionary.js',
        'js/utils/practiceTimerPreferences.js',
        'js/runtime/unifiedReadingPage.js'
    ],
    'js/bundles/practice-page-enhancer.bundle.js': [
        'js/data/practiceRecordSource.js',
        'js/data/v2/dataCatalog.js',
        'js/data/v2/dataKernel.js',
        'js/data/v2/appData.js',
        'js/utils/suiteBackGuard.js',
        'js/utils/answerMatchCore.js',
        'js/app/spellingErrorCollector.js',
        'js/practice-page-enhancer.js'
    ],
    'js/bundles/listening-record-bridge.bundle.js': [
        'js/data/practiceRecordSource.js',
        'js/data/v2/dataCatalog.js',
        'js/data/v2/dataKernel.js',
         'js/data/v2/appData.js',
         'js/utils/answerMatchCore.js',
         'js/app/spellingErrorCollector.js',
         'js/utils/safeObjectLiteralParser.js',
         'js/listeningRecordBridge.js'
     ],
    'js/bundles/listening-wrapper.bundle.js': [
        'js/data/practiceRecordSource.js',
        'js/data/v2/dataCatalog.js',
        'js/data/v2/dataKernel.js',
        'js/data/v2/appData.js',
        'js/utils/practiceTimerPreferences.js',
        'js/runtime/listeningSuiteController.js',
        'js/listeningUnifiedWrapper.js'
    ],
    'js/bundles/more.bundle.js': [
        'assets/wordlists/ielts_core.bundle.js',
        'js/utils/vocabDataIO.js',
        'js/core/vocabScheduler.js',
        'js/core/vocabStore.js',
        'js/app/vocabListSwitcher.js',
        'js/components/vocabDashboardCards.js',
        'js/components/vocabSessionView.js',
        'js/presentation/moreView.js',
        'js/presentation/miniGames.js',
        'js/services/achievementManager.js'
    ],
    'js/bundles/theme.bundle.js': [
        'js/theme-switcher.js'
    ]
};

function readSource(relativePath) {
    const absolutePath = path.join(root, relativePath);
    if (!fs.existsSync(absolutePath)) {
        throw new Error(`Missing bundle input: ${relativePath}`);
    }
    return fs.readFileSync(absolutePath, 'utf8')
        .replace(/\r\n?/g, '\n')
        .split('\n')
        .map((line) => line.replace(/[ \t]+$/g, ''))
        .join('\n')
        .replace(/\s*$/, '\n');
}

// ============================================================================
// Global symbol conflict check
//
// Bundles concatenate multiple source files without module scope isolation.
// If two files write to the same global symbol, the later one silently
// overwrites the earlier one.
//
// Two write paths are inspected:
//   1. `global.X = ...` / `window.X = ...` / `Object.defineProperty(global|window, 'X', ...)`
//      at any indentation level (commonly inside IIFEs).
//   2. Top-level (column 0) declarations in non-IIFE files:
//      `function X` / `async function X` / `var|let|const X` / `class X`.
//
// Comments, strings, template literals, and regex literals are masked first
// so text inside them is not mistaken for code.
// ============================================================================

/**
 * Legacy known symbol conflicts whitelist.
 *
 * - Whitelisted conflicts emit warnings and do not block builds.
 * - Any newly introduced conflict exits with code 1.
 */
const KNOWN_SYMBOL_CONFLICTS = {
    'js/bundles/browse.bundle.js': {
        __browseFilterMode: ['js/app/examActions.js', 'js/app/browseController.js', 'js/main.js'],
        __browsePath: ['js/app/examActions.js', 'js/app/browseController.js', 'js/main.js'],
        __readingMemorizeBrowseMode: ['js/app/examActions.js', 'js/main.js'],
        __browseMemorizeFilterMode: ['js/app/examActions.js', 'js/main.js'],
        clearPendingBrowseAutoScroll: ['js/utils/BrowsePreferencesUtils.js', 'js/main.js'],
        pdfHandler: ['js/components/PDFHandler.js', 'js/main.js'],
        browseStateManager: ['js/components/BrowseStateManager.js', 'js/main.js']
    },
    'js/bundles/practice-page-enhancer.bundle.js': {
        spellingErrorCollector: ['js/app/spellingErrorCollector.js', 'js/practice-page-enhancer.js']
    }
};

// Keywords after which `/` starts a regex literal rather than division.
const REGEX_ALLOWED_AFTER_KEYWORDS = new Set([
    'return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete',
    'void', 'throw', 'case', 'do', 'else', 'yield', 'await'
]);

/**
 * Replace contents of comments, strings, template chunks, and regex literals
 * with spaces (preserving newlines and length) so regex scans ignore them.
 */
function maskSource(source) {
    const out = source.split('');
    const length = source.length;
    const blank = (from, to) => {
        for (let index = from; index < to && index < length; index += 1) {
            if (out[index] !== '\n') out[index] = ' ';
        }
    };

    // Track brace depth inside template `${...}` interpolations.
    const templateBraceDepth = [];
    const readTemplateChunk = (from) => {
        let index = from;
        while (index < length) {
            if (source[index] === '\\') { index += 2; continue; }
            if (source[index] === '`') return { end: index, interpolated: false };
            if (source[index] === '$' && source[index + 1] === '{') return { end: index, interpolated: true };
            index += 1;
        }
        return { end: length, interpolated: false };
    };

    let cursor = 0;
    let previousChar = '';
    let previousWord = '';
    const regexAllowedHere = () => {
        if (!previousChar) return true;
        if (/[\w$]/.test(previousChar)) return REGEX_ALLOWED_AFTER_KEYWORDS.has(previousWord);
        return previousChar !== ')' && previousChar !== ']';
    };

    while (cursor < length) {
        const char = source[cursor];
        const nextChar = source[cursor + 1];

        if (char === '/' && nextChar === '/') {
            let index = cursor;
            while (index < length && source[index] !== '\n') index += 1;
            blank(cursor, index);
            cursor = index;
            continue;
        }

        if (char === '/' && nextChar === '*') {
            let index = cursor + 2;
            while (index < length && !(source[index] === '*' && source[index + 1] === '/')) index += 1;
            index = Math.min(index + 2, length);
            blank(cursor, index);
            cursor = index;
            continue;
        }

        if (char === '"' || char === "'") {
            let index = cursor + 1;
            while (index < length) {
                if (source[index] === '\\') { index += 2; continue; }
                if (source[index] === char || source[index] === '\n') break;
                index += 1;
            }
            blank(cursor + 1, index);
            cursor = Math.min(index + 1, length);
            previousChar = char;
            previousWord = '';
            continue;
        }

        if (char === '`') {
            const chunk = readTemplateChunk(cursor + 1);
            blank(cursor + 1, chunk.end);
            if (chunk.interpolated) {
                templateBraceDepth.push(0);
                cursor = chunk.end + 2;
                previousChar = '{';
                previousWord = '';
                continue;
            }
            cursor = Math.min(chunk.end + 1, length);
            previousChar = '`';
            previousWord = '';
            continue;
        }

        if (templateBraceDepth.length && char === '{') {
            templateBraceDepth[templateBraceDepth.length - 1] += 1;
        } else if (templateBraceDepth.length && char === '}') {
            if (templateBraceDepth[templateBraceDepth.length - 1] > 0) {
                templateBraceDepth[templateBraceDepth.length - 1] -= 1;
            } else {
                // Interpolation ended; resume masking template text.
                templateBraceDepth.pop();
                const chunk = readTemplateChunk(cursor + 1);
                blank(cursor + 1, chunk.end);
                if (chunk.interpolated) {
                    templateBraceDepth.push(0);
                    cursor = chunk.end + 2;
                    previousChar = '{';
                    previousWord = '';
                    continue;
                }
                cursor = Math.min(chunk.end + 1, length);
                previousChar = '`';
                previousWord = '';
                continue;
            }
        }

        if (char === '/' && regexAllowedHere()) {
            let index = cursor + 1;
            let inCharacterClass = false;
            let closed = false;
            while (index < length) {
                const current = source[index];
                if (current === '\\') { index += 2; continue; }
                if (current === '\n') break;
                if (current === '[') inCharacterClass = true;
                else if (current === ']') inCharacterClass = false;
                else if (current === '/' && !inCharacterClass) { closed = true; break; }
                index += 1;
            }
            if (closed) {
                blank(cursor + 1, index);
                cursor = index + 1;
                previousChar = '/';
                previousWord = '';
                continue;
            }
        }

        if (/[\w$]/.test(char)) {
            let index = cursor;
            while (index < length && /[\w$]/.test(source[index])) index += 1;
            previousWord = source.slice(cursor, index);
            previousChar = source[index - 1];
            cursor = index;
            continue;
        }

        if (!/\s/.test(char)) {
            previousChar = char;
            previousWord = '';
        }
        cursor += 1;
    }

    return out.join('');
}

// Path 1: direct assignment to global/window properties at any indentation.
const GLOBAL_PROPERTY_WRITE = /(?:^|[^\w$.])(?:global|window)\s*\.\s*([A-Za-z_$][\w$]*)\s*=(?!=)/g;
// Path 1 supplement: Object.defineProperty(global|window, 'X', ...).
const GLOBAL_DEFINE_PROPERTY = /Object\s*\.\s*defineProperty\s*\(\s*(?:global|window)\s*,\s*['"]([A-Za-z_$][\w$]*)['"]/g;
// Path 2: top-level declarations at column 0 in non-IIFE files.
const TOP_LEVEL_DECLARATION = /^(?:async[ \t]+)?(?:function\b[ \t*]*|var[ \t]+|let[ \t]+|const[ \t]+|class[ \t]+)([A-Za-z_$][\w$]*)/;

/** Check whether a file is wrapped in an IIFE. */
function isIifeWrapped(maskedSource) {
    const head = maskedSource.replace(/\s+/g, ' ').trim();
    return /^[!+~;]*\s*\(\s*(?:async\s+)?function\b/.test(head) || /^[!+~;]*\s*\(\s*\(/.test(head);
}

const globalSymbolCache = new Map();

/** Collect global symbol names written by a single source file (cached). */
function collectGlobalSymbols(relativePath) {
    if (globalSymbolCache.has(relativePath)) return globalSymbolCache.get(relativePath);

    const masked = maskSource(readSource(relativePath));
    const symbols = new Set();

    let match;
    GLOBAL_PROPERTY_WRITE.lastIndex = 0;
    while ((match = GLOBAL_PROPERTY_WRITE.exec(masked)) !== null) {
        symbols.add(match[1]);
        // Step back one char in case the leading delimiter overlaps the next match.
        GLOBAL_PROPERTY_WRITE.lastIndex = match.index + match[0].length - 1;
    }

    GLOBAL_DEFINE_PROPERTY.lastIndex = 0;
    while ((match = GLOBAL_DEFINE_PROPERTY.exec(masked)) !== null) {
        symbols.add(match[1]);
    }

    if (!isIifeWrapped(masked)) {
        for (const line of masked.split('\n')) {
            const declaration = TOP_LEVEL_DECLARATION.exec(line);
            if (declaration) symbols.add(declaration[1]);
        }
    }

    globalSymbolCache.set(relativePath, symbols);
    return symbols;
}

/** Scan all bundles and classify known vs newly introduced conflicts. */
function findSymbolConflicts(bundleMap) {
    const known = [];
    const introduced = [];
    const staleWhitelistEntries = [];

    for (const [outputPath, inputs] of Object.entries(bundleMap)) {
        const writers = new Map();
        for (const inputPath of inputs) {
            for (const symbol of collectGlobalSymbols(inputPath)) {
                if (!writers.has(symbol)) writers.set(symbol, []);
                const owners = writers.get(symbol);
                if (!owners.includes(inputPath)) owners.push(inputPath);
            }
        }

        const whitelist = KNOWN_SYMBOL_CONFLICTS[outputPath] || {};
        const conflictingSymbols = new Set();

        for (const [symbol, owners] of writers) {
            if (owners.length < 2) continue;
            conflictingSymbols.add(symbol);
            const allowedOwners = whitelist[symbol];
            const isKnown = Array.isArray(allowedOwners)
                && owners.every((owner) => allowedOwners.includes(owner));
            (isKnown ? known : introduced).push({ outputPath, symbol, owners });
        }

        for (const symbol of Object.keys(whitelist)) {
            if (!conflictingSymbols.has(symbol)) staleWhitelistEntries.push({ outputPath, symbol });
        }
    }

    return { known, introduced, staleWhitelistEntries };
}

function formatConflict({ outputPath, symbol, owners }) {
    return [
        `Symbol conflict: ${outputPath}`,
        `  "${symbol}" written in:`,
        ...owners.map((owner) => `    - ${owner}`)
    ].join('\n');
}

/** Runs in both build and --check modes; exits with code 1 on new conflicts. */
function assertNoNewSymbolConflicts(bundleMap) {
    const { known, introduced, staleWhitelistEntries } = findSymbolConflicts(bundleMap);

    if (known.length) {
        console.warn(`Known legacy symbol conflicts (${known.length}, non-blocking):`);
        for (const conflict of known) console.warn(formatConflict(conflict));
    }

    if (staleWhitelistEntries.length) {
        console.warn('Stale whitelist entries can be removed from KNOWN_SYMBOL_CONFLICTS:');
        for (const entry of staleWhitelistEntries) console.warn(`  - ${entry.outputPath} :: ${entry.symbol}`);
    }

    if (introduced.length) {
        console.error(`Detected ${introduced.length} new symbol conflict(s) outside the whitelist:`);
        for (const conflict of introduced) console.error(formatConflict(conflict));
        console.error('Multiple files writing the same global symbol in one bundle will overwrite each other.');
        process.exit(1);
    }

    if (!known.length) console.log('Symbol conflict check passed: no duplicate global writes found.');
}

function renderBundle(outputPath, inputs) {
    const sections = inputs.map((inputPath) => {
        const source = readSource(inputPath);
        return [
            `\n/* ===== ${inputPath} ===== */`,
            source
        ].join('\n');
    });

    const provided = JSON.stringify(inputs, null, 4);
    return [
        '/* Generated by scripts/build-bundles.mjs. Do not edit by hand. */',
        ...sections,
        '\n/* ===== bundle provided script markers ===== */',
        '(function markBundleProvided(global) {',
        '    if (global.AppLazyLoader && typeof global.AppLazyLoader.markProvided === "function") {',
        `        global.AppLazyLoader.markProvided(${provided});`,
        '    }',
        '})(typeof window !== "undefined" ? window : this);',
        ''
    ].join('\n');
}

assertNoNewSymbolConflicts(bundles);

const staleOutputs = [];
for (const [outputPath, inputs] of Object.entries(bundles)) {
    const absoluteOutput = path.join(root, outputPath);
    const expected = renderBundle(outputPath, inputs);
    if (checkOnly) {
        const actual = fs.existsSync(absoluteOutput) ? fs.readFileSync(absoluteOutput, 'utf8') : null;
        if (actual !== expected) staleOutputs.push(outputPath);
        continue;
    }
    fs.mkdirSync(path.dirname(absoluteOutput), { recursive: true });
    fs.writeFileSync(absoluteOutput, expected, 'utf8');
    console.log(`${outputPath}: ${inputs.length} files`);
}

const expectedOutputs = new Set(Object.keys(bundles).map((outputPath) => outputPath.replace(/\\/g, '/')));
const bundleDirectory = path.join(root, 'js', 'bundles');
const orphanOutputs = fs.existsSync(bundleDirectory)
    ? fs.readdirSync(bundleDirectory)
        .filter((name) => name.endsWith('.bundle.js'))
        .map((name) => `js/bundles/${name}`)
        .filter((outputPath) => !expectedOutputs.has(outputPath))
        .sort()
    : [];

if (checkOnly) {
    if (staleOutputs.length || orphanOutputs.length) {
        if (staleOutputs.length) console.error(`Stale or missing bundles:\n${staleOutputs.map((item) => `  - ${item}`).join('\n')}`);
        if (orphanOutputs.length) console.error(`Orphan bundles:\n${orphanOutputs.map((item) => `  - ${item}`).join('\n')}`);
        process.exitCode = 1;
    } else {
        console.log(`Bundle check passed: ${expectedOutputs.size} outputs are current.`);
    }
} else if (orphanOutputs.length) {
    console.warn(`Orphan bundles are not part of the manifest:\n${orphanOutputs.map((item) => `  - ${item}`).join('\n')}`);
}
