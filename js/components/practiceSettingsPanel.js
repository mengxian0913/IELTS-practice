/**
 * Practice settings panel component.
 *
 * Stacks the practice header-code card and the reading/listening timer cards
 * as expanded siblings (no nested sub-card grouping). Opened from an entry
 * button on the settings page.
 *
 * All element ids / classes / data-attributes on the form controls are preserved
 * so setup logic in js/app/main-entry.js keeps working once the modal is in the DOM.
 */
(function (global) {
    'use strict';

    var MODAL_ID = 'practice-settings-modal';
    var ENTRY_ID = 'practice-settings-entry-btn';
    var modal = null;

    function buildTimerCard(scope, title, statusId, saveLabel) {
        return [
            '                <section class="practice-timer-card" data-timer-scope="' + scope + '">',
            '                    <div class="practice-timer-card__header">',
            '                        <h4>' + title + '</h4>',
            '                        <span id="' + statusId + '" class="practice-timer-status" role="status" aria-live="polite"></span>',
            '                    </div>',
            '                    <div class="practice-timer-grid">',
            '                        <label class="practice-timer-field"><span>Timer Mode</span><select data-timer-field="mode"><option value="elapsed">Count Up</option><option value="countdown">Countdown</option></select></label>',
            '                        <label class="practice-timer-field"><span>Countdown Minutes</span><input type="number" min="1" max="240" step="1" data-timer-field="countdownMinutes" /></label>',
            '                        <label class="practice-timer-field practice-timer-check"><input type="checkbox" data-timer-field="limitEnabled" /><span>Max Time Limit</span></label>',
            '                        <label class="practice-timer-field"><span>Max Time Minutes</span><input type="number" min="1" max="240" step="1" data-timer-field="limitMinutes" /></label>',
            '                        <label class="practice-timer-field"><span>On Time Expiry</span><select data-timer-field="expiryAction"><option value="warn">Warn Only</option><option value="auto-submit">Auto Submit</option><option value="lock">Lock Answers</option></select></label>',
            '                    </div>',
            '                    <button class="btn data-mgmt-btn practice-timer-save" type="button" data-timer-save>' + saveLabel + '</button>',
            '                </section>'
        ].join('\n');
    }

    function buildModalMarkup() {
        return [
            '<div id="' + MODAL_ID + '" class="theme-modal shui-secondary-modal shui-secondary-modal--lg" role="dialog" aria-modal="true" aria-labelledby="practice-settings-title">',
            '    <div class="theme-modal-content shui-secondary-modal__content">',
            '        <div class="theme-modal-header shui-secondary-modal__header">',
            '            <div class="shui-secondary-modal__title-group">',
            '                <div class="shui-secondary-modal__eyebrow">PRACTICE</div>',
            '                <h3 id="practice-settings-title">Practice Settings</h3>',
            '            </div>',
            '            <button class="theme-modal-close" type="button" aria-label="Close">&times;</button>',
            '        </div>',
            '        <div class="theme-modal-body shui-secondary-modal__body">',
            '            <div class="practice-settings-cards">',

            '                <section class="practice-settings-block practice-settings-block--code">',
            '                    <div class="practice-settings-block__head">',
            '                        <h4>Practice Header Code</h4>',
            '                        <p class="hero-panel__muted">Controls the 6-digit code shown in the practice page top bar.</p>',
            '                    </div>',
            '                    <div class="reading-candidate-code-settings">',
            '                        <label class="reading-candidate-code-option">',
            '                            <input type="radio" name="reading-candidate-code-mode" value="auto" checked />',
            '                            <span><strong>Auto</strong><small>Automatically generated from the current practice session.</small></span>',
            '                        </label>',
            '                        <label class="reading-candidate-code-option">',
            '                            <input type="radio" name="reading-candidate-code-mode" value="custom" />',
            '                            <span><strong>Custom</strong><small>Always display your specified code.</small></span>',
            '                        </label>',
            '                        <div class="reading-candidate-code-controls">',
            '                            <input id="reading-candidate-code-input" class="reading-candidate-code-input" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="797618" aria-label="6-digit practice header code" disabled />',
            '                            <button class="btn data-mgmt-btn" id="reading-candidate-code-random-btn" type="button">Random</button>',
            '                            <button class="btn data-mgmt-btn" id="reading-candidate-code-save-btn" type="button">Save</button>',
            '                        </div>',
            '                        <div class="reading-candidate-code-status" id="reading-candidate-code-status" role="status" aria-live="polite"></div>',
            '                    </div>',
            '                </section>',

            buildTimerCard('reading', 'Reading Timer', 'reading-timer-status', 'Save Reading Settings'),
            buildTimerCard('listening', 'Listening Timer', 'listening-timer-status', 'Save Listening Settings'),

            '            </div>',
            '        </div>',
            '    </div>',
            '</div>'
        ].join('\n');
    }

    function openModal() {
        if (modal) {
            modal.classList.add('show');
        }
    }

    function closeModal() {
        if (modal) {
            modal.classList.remove('show');
        }
    }

    function bindEvents() {
        var entry = document.getElementById(ENTRY_ID);
        if (entry) {
            entry.addEventListener('click', openModal);
        }
        if (!modal) {
            return;
        }
        var closeBtn = modal.querySelector('.theme-modal-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', closeModal);
        }
        modal.addEventListener('click', function (event) {
            if (event.target === modal) {
                closeModal();
            }
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && modal.classList.contains('show')) {
                closeModal();
            }
        });
    }

    function init() {
        if (global.__practiceSettingsPanelInitialized) {
            return;
        }
        global.__practiceSettingsPanelInitialized = true;

        var wrapper = document.createElement('div');
        wrapper.innerHTML = buildModalMarkup();
        modal = wrapper.firstElementChild;
        if (modal && document.body) {
            document.body.appendChild(modal);
        }
        bindEvents();
    }

    // Render synchronously at module load so the cards exist in the DOM before
    // main-entry.js runs its setup logic (which queries them by id / class).
    init();

    global.PracticeSettingsPanel = {
        open: openModal,
        close: closeModal
    };
})(window);
