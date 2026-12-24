(function initAppActions(global) {
    'use strict';

    var prefetchTriggered = false;
    var attachedPrefetchHandlers = false;
    var browsePrefetchPromise = null;
    var morePrefetchTriggered = false;

    function ensurePracticeSuite() {
        if (!global.AppLazyLoader || typeof global.AppLazyLoader.ensureGroup !== 'function') {
            return Promise.resolve();
        }
        return global.AppLazyLoader.ensureGroup('practice-suite');
    }

    function exportPracticeMarkdown() {
        ensurePracticeSuite().then(function handleExportReady() {
            if (!global.markdownExporter || typeof global.markdownExporter.exportToMarkdown !== 'function') {
                if (typeof global.MarkdownExporter === 'function') {
                    try {
                        global.markdownExporter = new global.MarkdownExporter();
                    } catch (error) {
                        console.error('[AppActions] Failed to initialize MarkdownExporter:', error);
                    }
                }
            }

            if (global.markdownExporter && typeof global.markdownExporter.exportToMarkdown === 'function') {
                global.markdownExporter.exportToMarkdown();
                return;
            }

            if (typeof global.showMessage === 'function') {
                global.showMessage('Markdown export module is not ready', 'warning');
            }
        }).catch(function handleExportError(error) {
            console.error('[AppActions] Export failed:', error);
            if (typeof global.showMessage === 'function') {
                global.showMessage('Export failed. Please try again later.', 'error');
            }
        });
    }

    function triggerPrefetch() {
        if (prefetchTriggered) {
            return;
        }
        prefetchTriggered = true;
        ensurePracticeSuite().catch(function swallow(error) {
            console.warn('[AppActions] Failed to prefetch practice module:', error);
        });
    }

    function triggerBrowsePrefetch() {
        if (browsePrefetchPromise) {
            return browsePrefetchPromise;
        }
        if (typeof global.ensureBrowseGroup === 'function') {
            browsePrefetchPromise = Promise.resolve(global.ensureBrowseGroup());
        } else if (global.AppLazyLoader && typeof global.AppLazyLoader.ensureGroup === 'function') {
            browsePrefetchPromise = Promise.resolve(global.AppLazyLoader.ensureGroup('browse-runtime'));
        } else {
            browsePrefetchPromise = Promise.resolve();
        }
        browsePrefetchPromise = browsePrefetchPromise.catch(function swallow(error) {
            console.warn('[AppActions] Failed to prefetch browse module:', error);
        });
        return browsePrefetchPromise;
    }

    function triggerMorePrefetch() {
        if (morePrefetchTriggered) {
            return;
        }
        morePrefetchTriggered = true;
        if (global.AppLazyLoader && typeof global.AppLazyLoader.ensureGroup === 'function') {
            global.AppLazyLoader.ensureGroup('more-tools').catch(function swallow(error) {
                console.warn('[AppActions] Failed to prefetch more-tools:', error);
            });
        }
    }

    function attachPrefetchTriggers() {
        if (attachedPrefetchHandlers) {
            return;
        }
        attachedPrefetchHandlers = true;

        var practiceButton = document.querySelector('.main-nav [data-view="practice"]');
        if (practiceButton) {
            ['pointerenter', 'focus'].forEach(function bind(eventName) {
                practiceButton.addEventListener(eventName, triggerPrefetch, { once: true });
            });
        }

        var browseButton = document.querySelector('.main-nav [data-view="browse"]');
        if (browseButton) {
            ['pointerenter', 'focus'].forEach(function bind(eventName) {
                browseButton.addEventListener(eventName, triggerBrowsePrefetch, { once: true });
            });
        }

        var moreButton = document.querySelector('.main-nav [data-view="more"]');
        if (moreButton) {
            ['pointerenter', 'focus'].forEach(function bind(eventName) {
                moreButton.addEventListener(eventName, triggerMorePrefetch, { once: true });
            });
        }

    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        attachPrefetchTriggers();
        setupReadingMemorizeExitButton();
    } else {
        document.addEventListener('DOMContentLoaded', attachPrefetchTriggers);
        document.addEventListener('DOMContentLoaded', setupReadingMemorizeExitButton);
    }

    // ============================================================================
    // Phase 3: Suite / Random Practice / Export Actions
    // ============================================================================

    var suitePracticeLaunchPromise = null;

    function startSuitePractice(options) {
        var suiteType = options && options.type === 'listening' ? 'listening' : 'reading';
        if (suitePracticeLaunchPromise) return suitePracticeLaunchPromise;
        function getSuitePreferenceUtils() {
            return global.SuitePreferenceUtils || null;
        }

        function resolveSuitePreference(overrides) {
            var suitePreferenceUtils = getSuitePreferenceUtils();
            if (suitePreferenceUtils && typeof suitePreferenceUtils.resolveSuitePreference === 'function') {
                return suitePreferenceUtils.resolveSuitePreference(overrides || {});
            }
            var flowMode = String(overrides && overrides.flowMode || '').trim().toLowerCase();
            if (flowMode !== 'classic' && flowMode !== 'simulation' && flowMode !== 'stationary') {
                flowMode = 'classic';
            }
            var frequencyScope = String(overrides && overrides.frequencyScope || '').trim().toLowerCase();
            if (frequencyScope !== 'high' && frequencyScope !== 'high_medium' && frequencyScope !== 'all' && frequencyScope !== 'custom') {
                frequencyScope = 'all';
            }
            return Promise.resolve({
                flowMode: flowMode,
                frequencyScope: frequencyScope,
                autoAdvanceAfterSubmit: flowMode !== 'stationary'
            });
        }

        function persistSuitePreference(partial) {
            var suitePreferenceUtils = getSuitePreferenceUtils();
            if (suitePreferenceUtils && typeof suitePreferenceUtils.persistSuitePreference === 'function') {
                return suitePreferenceUtils.persistSuitePreference(partial || {});
            }
            // Fallback persists locally; resolveSuitePreference() above is async,
            // but persistSuitePreference itself must remain synchronous so callers
            // can read .flowMode/.frequencyScope immediately. Compute inline.
            var flowMode = String(partial && partial.flowMode || '').trim().toLowerCase();
            if (flowMode !== 'classic' && flowMode !== 'simulation' && flowMode !== 'stationary') {
                flowMode = 'classic';
            }
            var frequencyScope = String(partial && partial.frequencyScope || '').trim().toLowerCase();
            if (frequencyScope !== 'high' && frequencyScope !== 'high_medium' && frequencyScope !== 'all' && frequencyScope !== 'custom') {
                frequencyScope = 'all';
            }
            return {
                flowMode: flowMode,
                frequencyScope: frequencyScope,
                autoAdvanceAfterSubmit: flowMode !== 'stationary'
            };
        }

        function persistSuiteFlowMode(mode) {
            var persisted = persistSuitePreference({ flowMode: mode });
            return persisted.flowMode || 'classic';
        }

        function persistSuiteFrequencyScope(scope) {
            var persisted = persistSuitePreference({ frequencyScope: scope });
            return persisted.frequencyScope || 'all';
        }

        function promptSuiteModeSelection() {
            return new Promise(function resolveSelection(resolve) {
                resolveSuitePreference().then(function applyPreselection(preselectedPreference) {
                    var preselected = (preselectedPreference && preselectedPreference.flowMode) || 'classic';
                    var preselectedScope = (preselectedPreference && preselectedPreference.frequencyScope) || 'all';
                var search = '';
                try {
                    search = String(global.location && global.location.search || '').toLowerCase();
                } catch (_) {
                    search = '';
                }
                var isTestEnv = search.indexOf('test_env=1') !== -1
                    || search.indexOf('suite_test=1') !== -1
                    || search.indexOf('ci=1') !== -1;
                if (isTestEnv) {
                    resolve({
                        flowMode: preselected,
                        frequencyScope: preselectedScope
                    });
                    return;
                }
                if (!global.document || !global.document.body) {
                    resolve({
                        flowMode: preselected,
                        frequencyScope: preselectedScope
                    });
                    return;
                }
                var host = global.document.getElementById('suite-mode-selector-modal');
                if (host && host.parentNode) {
                    host.parentNode.removeChild(host);
                }
                host = global.document.createElement('div');
                host.id = 'suite-mode-selector-modal';
                host.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.55);display:flex;align-items:center;justify-content:center;z-index:9999;';
                host.innerHTML = [
                    '<div role="dialog" aria-modal="true" style="width:min(420px,92vw);background:var(--color-white, #fff);border:1px solid var(--color-gray-200, #e2e8f0);border-radius:16px;padding:24px;box-shadow:var(--shadow-xl, 0 20px 25px -5px rgba(0,0,0,0.1));font-family:var(--font-family-primary, sans-serif);">',
                    '<h3 style="margin:0 0 8px;font-size:20px;font-weight:700;color:var(--color-gray-900, #0f172a);letter-spacing:-0.02em;">Select ' + (suiteType === 'listening' ? 'Listening' : 'Reading') + ' Suite Flow</h3>',
                    '<p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:var(--color-gray-600, #475569);">The selected flow is locked for this session and cannot be switched mid-test.</p>',
                    '<div style="display:flex;flex-direction:column;gap:10px;">',
                    '<button type="button" data-suite-flow-mode="simulation" style="padding:14px 16px;border:2px solid transparent;border-radius:12px;background:var(--color-gray-50, #f8fafc);color:var(--color-gray-800, #1e293b);font-weight:600;cursor:pointer;text-align:left;transition:all 0.2s ease;display:flex;flex-direction:column;gap:4px;">',
                    '<span style="font-size:15px;">Simulation Mode</span>',
                    '<span style="font-size:12px;font-weight:400;color:var(--color-gray-500, #64748b);">Closest to the official computer-delivered exam</span>',
                    '</button>',
                    '<button type="button" data-suite-flow-mode="classic" style="padding:14px 16px;border:2px solid transparent;border-radius:12px;background:var(--color-gray-50, #f8fafc);color:var(--color-gray-800, #1e293b);font-weight:600;cursor:pointer;text-align:left;transition:all 0.2s ease;display:flex;flex-direction:column;gap:4px;">',
                    '<span style="font-size:15px;">Classic Mode</span>',
                    '<span style="font-size:12px;font-weight:400;color:var(--color-gray-500, #64748b);">Auto-advance to the next section</span>',
                    '</button>',
                    '<button type="button" data-suite-flow-mode="stationary" style="padding:14px 16px;border:2px solid transparent;border-radius:12px;background:var(--color-gray-50, #f8fafc);color:var(--color-gray-800, #1e293b);font-weight:600;cursor:pointer;text-align:left;transition:all 0.2s ease;display:flex;flex-direction:column;gap:4px;">',
                    '<span style="font-size:15px;">Stationary Mode</span>',
                    '<span style="font-size:12px;font-weight:400;color:var(--color-gray-500, #64748b);">Stay on page after submission to review</span>',
                    '</button>',
                    '</div>',
                    '<div style="margin-top:20px;">',
                    '<label for="suite-frequency-scope" style="display:block;margin-bottom:8px;font-size:13px;font-weight:600;color:var(--color-gray-700, #334155);">Question Pool</label>',
                    '<div style="position:relative;">',
                    '<select id="suite-frequency-scope" style="width:100%;appearance:none;background:var(--color-white, #fff);padding:12px 36px 12px 14px;border:1px solid var(--color-gray-300, #cbd5e1);border-radius:10px;font-size:14px;color:var(--color-gray-900, #0f172a);cursor:pointer;outline:none;transition:border-color 0.2s ease;box-shadow:0 1px 2px rgba(0,0,0,0.05);">',
                    '<option value="high_medium">High + Secondary High Frequency</option>',
                    '<option value="high">High Frequency Only</option>',
                    '<option value="all">All Frequencies (Default)</option>',
                    '<option value="custom">Custom Suite (' + (suiteType === 'listening' ? 'P1/P2/P3/P4' : 'P1/P2/P3') + ')</option>',
                    '</select>',
                    '<div style="position:absolute;right:14px;top:50%;transform:translateY(-50%);pointer-events:none;color:var(--color-gray-500, #64748b);">',
                    '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                    '</div>',
                    '</div>',
                    '</div>',
                    '<div style="margin-top:24px;display:flex;justify-content:flex-end;gap:12px;">',
                    '<button type="button" data-suite-flow-cancel="1" style="padding:10px 16px;border:1px solid var(--color-gray-200, #e2e8f0);border-radius:8px;background:var(--color-white, #fff);color:var(--color-gray-600, #475569);font-weight:500;font-size:14px;cursor:pointer;transition:all 0.2s ease;">Cancel</button>',
                    '</div>',
                    '</div>'
                ].join('');
                var markSelected = function markSelected(mode) {
                    Array.prototype.slice.call(host.querySelectorAll('button[data-suite-flow-mode]')).forEach(function each(btn) {
                        var isSelected = btn.getAttribute('data-suite-flow-mode') === mode;
                        if (isSelected) {
                            btn.style.borderColor = 'var(--color-brand-primary, #667eea)';
                            btn.style.background = 'rgba(102, 126, 234, 0.08)';
                            btn.style.boxShadow = '0 0 0 1px var(--color-brand-primary, #667eea)';
                            btn.style.outline = 'none';
                        } else {
                            btn.style.borderColor = 'transparent';
                            btn.style.background = 'var(--color-gray-50, #f8fafc)';
                            btn.style.boxShadow = 'none';
                            btn.style.outline = 'none';
                        }
                    });
                };
                markSelected(preselected);
                var scopeSelect = host.querySelector('#suite-frequency-scope');
                if (scopeSelect) {
                    scopeSelect.value = preselectedScope;
                }
                host.addEventListener('click', function onClick(event) {
                    var target = event.target && event.target.closest ? event.target.closest('button') : null;
                    if (!target) return;
                    var mode = target.getAttribute('data-suite-flow-mode');
                    if (mode) {
                        var normalized = persistSuiteFlowMode(mode);
                        var selectedScope = scopeSelect && scopeSelect.value
                            ? persistSuiteFrequencyScope(scopeSelect.value)
                            : persistSuiteFrequencyScope(preselectedScope);
                        if (host.parentNode) host.parentNode.removeChild(host);
                        resolve({
                            flowMode: normalized,
                            frequencyScope: selectedScope
                        });
                        return;
                    }
                    if (target.hasAttribute('data-suite-flow-cancel')) {
                        if (host.parentNode) host.parentNode.removeChild(host);
                        resolve(null);
                    }
                });
                global.document.body.appendChild(host);
                });
            });
        }

        function promptSuiteRecoveryChoice(candidate) {
            return new Promise(function resolveRecoveryChoice(resolve) {
                if (!global.document || !global.document.body) {
                    resolve(null);
                    return;
                }
                var existing = global.document.getElementById('suite-recovery-choice-modal');
                if (existing && existing.parentNode) {
                    existing.parentNode.removeChild(existing);
                }
                var completedCount = Math.max(0, Number(candidate && candidate.completedCount) || 0);
                var total = Math.max(0, Number(candidate && candidate.total) || 0);
                var escapedTitle = String(candidate && candidate.title || 'Current Passage')
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#39;');
                var host = global.document.createElement('div');
                host.id = 'suite-recovery-choice-modal';
                host.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.55);display:flex;align-items:center;justify-content:center;z-index:10000;padding:16px;';
                host.innerHTML = [
                    '<div role="dialog" aria-modal="true" aria-labelledby="suite-recovery-title" style="width:min(440px,100%);background:var(--color-white, #fff);border:1px solid var(--color-gray-200, #e2e8f0);border-radius:8px;padding:24px;box-shadow:var(--shadow-xl, 0 20px 25px -5px rgba(0,0,0,0.1));font-family:var(--font-family-primary, sans-serif);">',
                    '<h3 id="suite-recovery-title" style="margin:0 0 8px;font-size:20px;font-weight:700;color:var(--color-gray-900, #0f172a);letter-spacing:0;">Unfinished Suite Found</h3>',
                    '<p style="margin:0 0 6px;font-size:14px;line-height:1.6;color:var(--color-gray-700, #334155);">' + escapedTitle + '</p>',
                    '<p style="margin:0 0 20px;font-size:13px;line-height:1.6;color:var(--color-gray-500, #64748b);">Completed ' + completedCount + ' / ' + total + '. Discarding deletes this unfinished progress without creating individual passage records.</p>',
                    '<div style="display:flex;flex-wrap:wrap;justify-content:flex-end;gap:10px;">',
                    '<button type="button" data-suite-recovery-choice="cancel" style="padding:10px 14px;border:1px solid var(--color-gray-300, #cbd5e1);border-radius:8px;background:var(--color-white, #fff);color:var(--color-gray-700, #334155);font-weight:600;cursor:pointer;">Cancel</button>',
                    '<button type="button" data-suite-recovery-choice="discard" style="padding:10px 14px;border:1px solid #dc2626;border-radius:8px;background:var(--color-white, #fff);color:#b91c1c;font-weight:600;cursor:pointer;">Discard & Start New</button>',
                    '<button type="button" data-suite-recovery-choice="continue" style="padding:10px 14px;border:1px solid var(--color-brand-primary, #4f46e5);border-radius:8px;background:var(--color-brand-primary, #4f46e5);color:#fff;font-weight:600;cursor:pointer;">Resume Suite</button>',
                    '</div>',
                    '</div>'
                ].join('');
                host.addEventListener('click', function onRecoveryChoice(event) {
                    var target = event.target && event.target.closest
                        ? event.target.closest('button[data-suite-recovery-choice]')
                        : null;
                    if (!target) return;
                    var choice = target.getAttribute('data-suite-recovery-choice');
                    if (host.parentNode) host.parentNode.removeChild(host);
                    resolve(choice === 'continue' || choice === 'discard' ? choice : null);
                });
                global.document.body.appendChild(host);
            });
        }

        var ensureSuiteReady = (global.AppEntry && typeof global.AppEntry.ensureSessionSuiteReady === 'function')
            ? global.AppEntry.ensureSessionSuiteReady()
            : ensurePracticeSuite();

        var launchPromise = Promise.resolve(ensureSuiteReady).then(function afterReady() {
            var appInstance = global.app;
            var launchNewSuite = function launchNewSuite() {
                return promptSuiteModeSelection().then(function handleMode(selection) {
                    if (!selection || !selection.flowMode) {
                        return undefined;
                    }
                    if (appInstance && typeof appInstance.startSuitePractice === 'function') {
                        try {
                            return appInstance.startSuitePractice({
                                type: suiteType,
                                flowMode: selection.flowMode,
                                frequencyScope: selection.frequencyScope
                            });
                        } catch (error) {
                            console.error('[AppActions] Failed to start suite mode', error);
                            if (typeof global.showMessage === 'function') {
                                global.showMessage('Failed to start suite mode. Please try again later.', 'error');
                            }
                            return undefined;
                        }
                    }

                    var fallbackNotice = 'Suite mode is not initialized yet. Please wait for loading to finish and try again.';
                    if (typeof global.showMessage === 'function') {
                        global.showMessage(fallbackNotice, 'warning');
                    } else if (typeof alert === 'function') {
                        alert(fallbackNotice);
                    }
                    return undefined;
                });
            };

            if (!appInstance || typeof appInstance.getSuiteRecoveryCandidate !== 'function') {
                return launchNewSuite();
            }
            return Promise.resolve(appInstance.getSuiteRecoveryCandidate()).then(function handleRecoveryCandidate(candidate) {
                if (!candidate) return launchNewSuite();
                return promptSuiteRecoveryChoice(candidate).then(function handleRecoveryChoice(choice) {
                    if (choice === 'continue') {
                        return appInstance.startSuitePractice({
                            recoveryAction: 'continue',
                            recoverySessionId: candidate.id
                        });
                    }
                    if (choice === 'discard') {
                        if (typeof appInstance.abandonSuiteRecovery !== 'function') return undefined;
                        return Promise.resolve(appInstance.abandonSuiteRecovery(candidate.id)).then(function afterAbandon(abandoned) {
                            if (!abandoned) return undefined;
                            return launchNewSuite();
                        });
                    }
                    return undefined;
                });
            });
        }).catch(function handleSuiteError(error) {
            console.error('[AppActions] Failed to load suite module:', error);
            if (typeof global.showMessage === 'function') {
                global.showMessage('Failed to load suite module. Please try again later.', 'error');
            }
            return undefined;
        });
        suitePracticeLaunchPromise = launchPromise;
        return launchPromise.finally(function clearSuitePracticeLaunchPromise() {
            if (suitePracticeLaunchPromise === launchPromise) {
                suitePracticeLaunchPromise = null;
            }
        });
    }

    function continueSuitePractice() {
        var ensureSuiteReady = (global.AppEntry && typeof global.AppEntry.ensureSessionSuiteReady === 'function')
            ? global.AppEntry.ensureSessionSuiteReady()
            : ensurePracticeSuite();

        return Promise.resolve(ensureSuiteReady).then(function afterReady() {
            var appInstance = global.app;
            if (appInstance && typeof appInstance.continueSuitePractice === 'function') {
                return appInstance.continueSuitePractice();
            }
            if (typeof global.showMessage === 'function') {
                global.showMessage('No unfinished suite session available to resume.', 'warning');
            }
            return false;
        }).catch(function handleSuiteError(error) {
            console.error('[AppActions] Failed to resume suite:', error);
            if (typeof global.showMessage === 'function') {
                global.showMessage('Failed to resume suite. Please try again later.', 'error');
            }
            return false;
        });
    }

    function openExamWithFallback(exam, delay, options) {
        var actualDelay = typeof delay === 'number' ? delay : 600;
        var launchOptions = options && typeof options === 'object' ? options : {};

        if (!exam) {
            if (typeof global.showMessage === 'function') {
                global.showMessage('No available exams found', 'error');
            }
            return;
        }

        var launch = function () {
            try {
                if (exam.hasHtml && global.app && typeof global.app.openExam === 'function') {
                    global.app.openExam(exam.id, launchOptions);
                } else if (exam.hasHtml && typeof global.openExam === 'function') {
                    global.openExam(exam.id, launchOptions);
                } else if (typeof global.viewPDF === 'function') {
                    global.viewPDF(exam.id);
                } else {
                    console.warn('[AppActions] openExam/viewPDF is not defined');
                }
            } catch (error) {
                console.error('[AppActions] Failed to launch exam:', error);
                if (typeof global.showMessage === 'function') {
                    global.showMessage('Unable to open exam. Please check the library path.', 'error');
                }
            }
        };

        if (actualDelay > 0) {
            setTimeout(launch, actualDelay);
        } else {
            launch();
        }
    }

    function isReadingMemorizeCandidate(exam) {
        if (!exam || !exam.id) {
            return false;
        }
        if (exam.type && String(exam.type).toLowerCase() === 'listening') {
            return false;
        }
        if (String(exam.id).toLowerCase().indexOf('listening-') === 0) {
            return false;
        }
        if (exam.hasHtml === false) {
            return false;
        }
        var manifest = global.__READING_EXAM_MANIFEST__;
        var entry = manifest && manifest[exam.id];
        return !!(entry && entry.script);
    }

    function ensureReadingMemorizeDataReady() {
        var loader = global.AppLazyLoader && typeof global.AppLazyLoader.ensureGroup === 'function'
            ? global.AppLazyLoader
            : null;
        var tasks = [];
        if (loader) {
            tasks.push(loader.ensureGroup('exam-data'));
        }
        if (typeof global.ensureBrowseGroup === 'function') {
            tasks.push(global.ensureBrowseGroup().catch(function () { return undefined; }));
        } else if (loader) {
            tasks.push(loader.ensureGroup('browse-runtime').catch(function () { return undefined; }));
        }
        return Promise.all(tasks).then(function () {
            return undefined;
        });
    }

    function isReadingMemorizeBrowseMode() {
        return global.__readingMemorizeBrowseMode === true
            || String(global.__browseMemorizeFilterMode || '') === 'reading-memorize';
    }

    function syncReadingMemorizeBrowseModeUI() {
        if (!global.document) {
            return;
        }
        var isActive = isReadingMemorizeBrowseMode();
        var button = global.document.getElementById('reading-memorize-exit-btn');
        if (button) {
            button.hidden = !isActive;
            button.setAttribute('aria-hidden', isActive ? 'false' : 'true');
            button.classList.toggle('is-active', isActive);
        }
        if (global.document.body) {
            global.document.body.classList.toggle('reading-memorize-browse-active', isActive);
        }
    }

    function setupReadingMemorizeExitButton() {
        if (!global.document) {
            return;
        }
        var button = global.document.getElementById('reading-memorize-exit-btn');
        if (!button) {
            return;
        }
        if (button.dataset.bound === 'true') {
            syncReadingMemorizeBrowseModeUI();
            return;
        }
        button.addEventListener('click', function handleExitClick(event) {
            if (event && typeof event.preventDefault === 'function') {
                event.preventDefault();
            }
            exitReadingMemorizeBrowseMode();
        });
        button.dataset.bound = 'true';
        syncReadingMemorizeBrowseModeUI();
    }

    function setReadingMemorizeBrowseMode(enabled) {
        global.__readingMemorizeBrowseMode = enabled === true;
        if (!global.__readingMemorizeBrowseMode && typeof global.__browseMemorizeFilterMode !== 'undefined') {
            global.__browseMemorizeFilterMode = null;
        }
        syncReadingMemorizeBrowseModeUI();
    }

    function exitReadingMemorizeBrowseMode() {
        setReadingMemorizeBrowseMode(false);
        global.__browseMemorizeFilterMode = null;
        global.__browseFilterMode = 'default';
        global.__browsePath = null;

        if (typeof global.resetBrowseViewToAll === 'function') {
            try {
                global.resetBrowseViewToAll();
            } catch (error) {
                console.warn('[AppActions] Failed to reset browse view when exiting reading review mode:', error);
            }
        } else {
            if (typeof global.setBrowseFilterState === 'function') {
                try { global.setBrowseFilterState('all', 'all'); } catch (_) { }
            }
            if (typeof global.setBrowseTitle === 'function') {
                try { global.setBrowseTitle('Exam Library'); } catch (_) { }
            }
            if (typeof global.loadExamList === 'function') {
                try { global.loadExamList(); } catch (_) { }
            }
        }

        if (typeof global.showMessage === 'function') {
            global.showMessage('Exited reading review mode.', 'info');
        }
    }

    function navigateToReadingMemorizeBrowse() {
        setupReadingMemorizeExitButton();
        setReadingMemorizeBrowseMode(true);
        global.__browseMemorizeFilterMode = 'reading-memorize';
        global.__browseFilterMode = 'default';
        global.__browsePath = null;
        global.__pendingBrowseFilter = {
            category: 'all',
            type: 'reading',
            filterMode: null,
            path: null
        };

        if (global.browseController) {
            try {
                if (!global.browseController.buttonContainer
                    && typeof global.browseController.initialize === 'function') {
                    global.browseController.initialize('type-filter-buttons');
                }
                global.browseController.currentMode = 'default';
                global.browseController.activeFilter = 'reading';
                if (typeof global.browseController.setBrowseFilterState === 'function') {
                    global.browseController.setBrowseFilterState('all', 'reading');
                } else if (typeof global.setBrowseFilterState === 'function') {
                    global.setBrowseFilterState('all', 'reading');
                }
                if (typeof global.browseController.renderFilterButtons === 'function') {
                    global.browseController.renderFilterButtons();
                }
            } catch (_) { }
        } else if (typeof global.setBrowseFilterState === 'function') {
            global.setBrowseFilterState('all', 'reading');
        }

        if (global.app && typeof global.app.navigateToView === 'function') {
            global.app.navigateToView('browse');
        } else if (typeof global.showView === 'function') {
            global.showView('browse', false);
        } else {
            try {
                document.querySelectorAll('.view').forEach(function (view) {
                    view.classList.remove('active');
                });
                var browseView = document.getElementById('browse-view');
                if (browseView) {
                    browseView.classList.add('active');
                }
            } catch (_) { }
        }

        if (typeof global.applyBrowseFilter === 'function') {
            global.applyBrowseFilter('all', 'reading', null, null);
        } else if (typeof global.loadExamList === 'function') {
            global.loadExamList();
        }

        if (typeof global.setBrowseTitle === 'function') {
            global.setBrowseTitle('Select Reading Passage for Review');
        }
        if (typeof global.showMessage === 'function') {
            global.showMessage('Select a reading passage to start review mode.', 'info');
        }
    }

    function startReadingMemorize() {
        return ensureReadingMemorizeDataReady().then(function openMemorizeBrowser() {
            navigateToReadingMemorizeBrowse();
            return null;
        }).catch(function handleMemorizeError(error) {
            console.error('[AppActions] Failed to launch reading review mode:', error);
            if (typeof global.showMessage === 'function') {
                global.showMessage('Failed to start reading review mode. Please try again later.', 'error');
            }
            return null;
        });
    }

    async function startRandomPractice(category, type, filterMode, path) {
        var list = await global.resolveActiveLibraryIndex();
        var normalizedType = (!type || type === 'all') ? null : type;
        var normalizedPath = (typeof path === 'string' && path.trim()) ? path.trim() : null;

        var pool = Array.from(list);

        if (normalizedType) {
            pool = pool.filter(function (exam) { return exam.type === normalizedType; });
        }

        if (category && category !== 'all') {
            var filteredByCategory = pool.filter(function (exam) { return exam.category === category; });
            if (filteredByCategory.length > 0 || !normalizedPath) {
                pool = filteredByCategory;
            }
        }

        if (normalizedPath) {
            pool = pool.filter(function (exam) {
                return typeof exam?.path === 'string' && exam.path.includes(normalizedPath);
            });
        } else if (filterMode && global.BROWSE_MODES && global.BROWSE_MODES[filterMode]) {
            var modeConfig = global.BROWSE_MODES[filterMode];
            if (modeConfig?.basePath) {
                pool = pool.filter(function (exam) {
                    return typeof exam?.path === 'string' && exam.path.includes(modeConfig.basePath);
                });
            }
        }

        if (pool.length === 0) {
            if (typeof global.showMessage === 'function') {
                var typeLabel = normalizedType === 'listening'
                    ? 'Listening'
                    : (normalizedType === 'reading' ? 'Reading' : 'Library');
                global.showMessage('No available exams in ' + category + ' ' + typeLabel, 'error');
            }
            return;
        }

        var randomExam = pool[Math.floor(Math.random() * pool.length)];
        if (typeof global.showMessage === 'function') {
            global.showMessage('Randomly selected: ' + randomExam.title, 'info');
        }

        openExamWithFallback(randomExam);
    }

    // ============================================================================
    // Phase 4: Endless Mode
    // ============================================================================

    var endlessState = null;
    var ENDLESS_WINDOW_NAME = 'ielts-endless-mode-tab';
    var ENDLESS_COUNTDOWN_SEC = 5;

    function stopEndlessPractice(opts) {
        if (!endlessState) return;
        var silent = opts && opts.silent;
        endlessState.active = false;
        if (endlessState.countdownTimer) {
            clearInterval(endlessState.countdownTimer);
            endlessState.countdownTimer = null;
        }
        if (endlessState.windowMonitor) {
            clearInterval(endlessState.windowMonitor);
            endlessState.windowMonitor = null;
        }
        if (endlessState.messageHandler) {
            window.removeEventListener('message', endlessState.messageHandler);
            endlessState.messageHandler = null;
        }
        endlessState = null;
        if (!silent && typeof global.showMessage === 'function') {
            global.showMessage('Endless mode exited', 'info');
        }
    }

    function startEndlessWindowMonitor() {
        if (!endlessState) return;
        if (endlessState.windowMonitor) {
            clearInterval(endlessState.windowMonitor);
        }
        endlessState.windowMonitor = setInterval(function () {
            if (!endlessState || !endlessState.active) {
                if (endlessState && endlessState.windowMonitor) {
                    clearInterval(endlessState.windowMonitor);
                    endlessState.windowMonitor = null;
                }
                return;
            }
            var win = endlessState.currentWindow;
            if (win && win.closed) {
                if (typeof global.showMessage === 'function') {
                    global.showMessage('Endless mode: practice window closed, exiting', 'warning');
                }
                stopEndlessPractice({ silent: true });
            }
        }, 1000);
    }

    function pickRandomExam(examIndex) {
        var list = (Array.isArray(examIndex) ? examIndex : []).filter(function (e) {
            return e && e.hasHtml && e.type === 'reading';
        });
        if (!list.length) return null;
        return list[Math.floor(Math.random() * list.length)];
    }

    function openEndlessExam(exam, reuseWindow) {
        if (!exam) return null;
        var url = null;
        try {
            if (global.app && typeof global.app.buildExamUrl === 'function') {
                url = global.app.buildExamUrl(exam);
            } else if (typeof global.buildResourcePath === 'function') {
                url = global.buildResourcePath(exam, 'html');
            } else {
                var p = exam.path || '';
                if (!p.endsWith('/')) p += '/';
                url = p + exam.filename;
            }
            // resolve to absolute
            url = new URL(url, window.location.href).href;
            var parsedUrl = new URL(url);
            parsedUrl.searchParams.set('endless', '1');
            url = parsedUrl.href;
        } catch (_) { }
        if (!url) return null;

        var win = null;
        if (reuseWindow && !reuseWindow.closed) {
            try {
                reuseWindow.location.href = url;
                reuseWindow.focus();
                win = reuseWindow;
            } catch (_) { }
        }
        if (!win) {
            try {
                win = window.open(url, ENDLESS_WINDOW_NAME);
                if (win) win.focus();
            } catch (_) { }
        }
        return win;
    }

    function scheduleEndlessNext(sourceWindow) {
        if (!endlessState || !endlessState.active) return;

        var countdown = ENDLESS_COUNTDOWN_SEC;
        var postEndlessControl = function (type, data) {
            if (!endlessState || !endlessState.currentExamId || !global.app
                || typeof global.app._postExamMessage !== 'function') return false;
            return global.app._postExamMessage(
                endlessState.currentExamId,
                sourceWindow,
                type,
                data || {}
            );
        };

        // Notify the practice page to start the countdown
        try {
            if (sourceWindow && !sourceWindow.closed) {
                postEndlessControl('ENDLESS_COUNTDOWN', { seconds: countdown });
            }
        } catch (_) { }

        if (endlessState.countdownTimer) {
            clearInterval(endlessState.countdownTimer);
        }

        endlessState.countdownTimer = setInterval(function () {
            if (!endlessState || !endlessState.active) {
                clearInterval(endlessState && endlessState.countdownTimer);
                return;
            }
            if (sourceWindow && sourceWindow.closed) {
                stopEndlessPractice({ silent: true });
                return;
            }
            countdown -= 1;
            // Keep updating the countdown
            try {
                if (sourceWindow && !sourceWindow.closed) {
                    postEndlessControl('ENDLESS_COUNTDOWN_TICK', { seconds: countdown });
                }
            } catch (_) { }

            if (countdown <= 0) {
                clearInterval(endlessState.countdownTimer);
                endlessState.countdownTimer = null;

                try {
                    if (sourceWindow && !sourceWindow.closed) {
                        postEndlessControl('ENDLESS_COUNTDOWN_END', {});
                    }
                } catch (_) { }

                if (!endlessState || !endlessState.active) return;

                var nextExam = pickRandomExam(endlessState.examIndex);
                if (!nextExam) {
                    if (typeof global.showMessage === 'function') {
                        global.showMessage('Endless mode: exam library is empty', 'warning');
                    }
                    stopEndlessPractice({ silent: true });
                    return;
                }

                if (typeof global.showMessage === 'function') {
                    global.showMessage('Endless mode: opening next exam ' + nextExam.title, 'info');
                }

                var reuseWin = (sourceWindow && !sourceWindow.closed) ? sourceWindow : null;
                var openNext = global.app && typeof global.app.openExam === 'function'
                    ? global.app.openExam(nextExam.id, {
                        target: 'tab',
                        windowName: ENDLESS_WINDOW_NAME,
                        reuseWindow: reuseWin,
                        endlessMode: true
                    })
                    : openEndlessExam(nextExam, reuseWin);
                Promise.resolve(openNext).then(function (newWin) {
                    if (!newWin || !endlessState || !endlessState.active) {
                        throw new Error('Unable to open next exam');
                    }
                    endlessState.currentWindow = newWin;
                    endlessState.currentExamId = nextExam.id;
                }).catch(function (error) {
                    if (global.console && console.error) console.error('[EndlessMode] Failed to open next exam:', error);
                    if (typeof global.showMessage === 'function') {
                        global.showMessage('Endless mode: unable to open next exam', 'error');
                    }
                    stopEndlessPractice({ silent: true });
                });
            }
        }, 1000);
    }

    async function startEndlessPractice() {
        // If already active, do not exit via a second parent-button click
        if (endlessState && endlessState.active) {
            if (typeof global.showMessage === 'function') {
                global.showMessage('Endless mode is already active; click Exit on the practice page', 'info');
            }
            return;
        }

        var examIndex = await global.resolveActiveLibraryIndex();
        var firstExam = pickRandomExam(examIndex);
        if (!firstExam) {
            if (typeof global.showMessage === 'function') {
                global.showMessage('Endless mode: exam library is empty, please load it first', 'error');
            }
            return;
        }

        // Mark state as active
        endlessState = {
            active: true,
            examIndex: examIndex,
            countdownTimer: null,
            currentWindow: null,
            currentExamId: firstExam.id,
            messageHandler: null,
            windowMonitor: null
        };

        // Listen for PRACTICE_COMPLETE / REQUEST_INIT messages (endless-mode interceptor)
        var handler = function (event) {
            if (!endlessState || !endlessState.active) return;
            var msg = event && event.data;
            if (!msg || typeof msg.type !== 'string') return;
            var currentWindow = endlessState.currentWindow;
            if (!currentWindow || event.source !== currentWindow) return;
            var info = global.app && global.app.examWindows && endlessState.currentExamId
                ? global.app.examWindows.get(endlessState.currentExamId)
                : null;
            if (info && info.expectedOrigin && info.expectedOrigin !== 'null') {
                if (event.origin !== info.expectedOrigin) return;
            } else if (info && info.allowOpaqueOrigin) {
                if (event.origin !== 'null') return;
            } else {
                return;
            }
            var messageData = msg.data || {};
            var permitsPreInit = msg.type === 'REQUEST_INIT';
            if (!permitsPreInit && (
                msg.source !== 'practice_page'
                || !info.windowSessionToken
                || messageData.windowSessionToken !== info.windowSessionToken
            )) return;
            if (msg.type === 'ENDLESS_USER_EXIT') {
                stopEndlessPractice();
                return;
            }
            if (msg.type === 'REQUEST_INIT') {
                var initSrcWin = event.source || (endlessState.currentWindow && !endlessState.currentWindow.closed ? endlessState.currentWindow : null);
                if (initSrcWin && !initSrcWin.closed && global.app && typeof global.app.setupExamWindowCommunication === 'function') {
                    var data = msg.data || msg;
                    var examId = (data && data.derivedExamId) || '';
                    if (examId && global.app.examWindows && global.app.examWindows.has(examId)) return;
                    global.app.setupExamWindowCommunication(initSrcWin, examId, null, {});
                }
                return;
            }
            if (msg.type !== 'PRACTICE_COMPLETE') return;

            // Locate the active practice window
            var srcWin = event.source || (endlessState.currentWindow && !endlessState.currentWindow.closed ? endlessState.currentWindow : null);
            scheduleEndlessNext(srcWin);
        };

        endlessState.messageHandler = handler;
        window.addEventListener('message', handler);

        // Open the first exam
        if (typeof global.showMessage === 'function') {
            global.showMessage('Endless mode started, opening: ' + firstExam.title, 'info');
        }

        var win = null;
        // Prefer app.openExam to ensure bridge injection
        if (global.app && typeof global.app.openExam === 'function') {
            try {
                win = await global.app.openExam(firstExam.id, {
                    target: 'tab',
                    windowName: ENDLESS_WINDOW_NAME,
                    endlessMode: true
                });
            } catch (error) {
                if (global.console && console.error) console.error('[EndlessMode] Failed to open first exam:', error);
            }
        } else {
            win = openEndlessExam(firstExam, null);
        }
        if (!win || !endlessState) {
            stopEndlessPractice({ silent: true });
            if (typeof global.showMessage === 'function') {
                global.showMessage('Endless mode: unable to open practice window', 'error');
            }
            return;
        }
        endlessState.currentWindow = win;
        endlessState.currentExamId = firstExam.id;
        startEndlessWindowMonitor();
    }

    global.AppActions = Object.assign({}, global.AppActions, {
        exportPracticeMarkdown: exportPracticeMarkdown,
        ensurePracticeSuite: ensurePracticeSuite,
        preloadPracticeSuite: triggerPrefetch,
        preloadBrowseView: triggerBrowsePrefetch,
        preloadMoreTools: triggerMorePrefetch,
        // Phase 3
        startSuitePractice: startSuitePractice,
        continueSuitePractice: continueSuitePractice,
        openExamWithFallback: openExamWithFallback,
        startReadingMemorize: startReadingMemorize,
        exitReadingMemorizeBrowseMode: exitReadingMemorizeBrowseMode,
        syncReadingMemorizeBrowseModeUI: syncReadingMemorizeBrowseModeUI,
        startRandomPractice: startRandomPractice,
        // Phase 4
        startEndlessPractice: startEndlessPractice,
        stopEndlessPractice: stopEndlessPractice
    });

    // Expose globals for backward compatibility
    global.startSuitePractice = startSuitePractice;
    global.continueSuitePractice = continueSuitePractice;
    global.openExamWithFallback = openExamWithFallback;
    global.isReadingMemorizeCandidate = isReadingMemorizeCandidate;
    global.isReadingMemorizeBrowseMode = isReadingMemorizeBrowseMode;
    global.setReadingMemorizeBrowseMode = setReadingMemorizeBrowseMode;
    global.exitReadingMemorizeBrowseMode = exitReadingMemorizeBrowseMode;
    global.syncReadingMemorizeBrowseModeUI = syncReadingMemorizeBrowseModeUI;
    global.startReadingMemorize = startReadingMemorize;
    global.startRandomPractice = startRandomPractice;
    global.startEndlessPractice = startEndlessPractice;
    global.stopEndlessPractice = stopEndlessPractice;

})(typeof window !== 'undefined' ? window : this);
