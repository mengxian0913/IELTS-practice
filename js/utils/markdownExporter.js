/**
 * Markdown Exporter
 * Exports practice records into Markdown format
 */
class MarkdownExporter {
    normalizeTitle(rawTitle) {
        if (!rawTitle) return 'Unknown Exam';
        const title = String(rawTitle).trim();
        if (!title) return 'Unknown Exam';

        // Support titles like "IELTS Listening Practice - Part 4 Leatherback Turtles"
        const practiceMatch = title.match(/ielts\s+listening\s+practice\s*-\s*part\s*\d+\s*[:\-]?\s*(.+)$/i);
        if (practiceMatch && practiceMatch[1]) {
            return practiceMatch[1].trim();
        }

        // For generic "A - B" titles, prefer the trailing segment
        if (title.includes(' - ')) {
            const segments = title.split(' - ').map(s => s.trim()).filter(Boolean);
            if (segments.length > 1) {
                return segments[segments.length - 1];
            }
        }

        return title;
    }

    hasAnswerDetails(record) {
        if (!record) return false;
        const comparison = record.answerComparison || record.realData?.answerComparison;
        const answers = record.answers || record.realData?.answers;
        const details = record.scoreInfo?.details || record.realData?.scoreInfo?.details || record.answerDetails;
        return (comparison && Object.keys(comparison).length > 0)
            || (answers && Object.keys(answers).length > 0)
            || (details && Object.keys(details).length > 0);
    }

    isAnswerMap(value) {
        return Object.prototype.toString.call(value) === '[object Object]';
    }

    // Merge comparison entries with other sources to fill missing correctAnswer values
    mergeComparisonWithCorrections(record) {
        const comparison = JSON.parse(JSON.stringify(record.answerComparison || {}));
        const sources = [this.getCorrectAnswers(record)].filter(source => this.isAnswerMap(source));
        const getFromSources = (key) => {
            for (const src of sources) {
                if (src && src[key] != null && String(src[key]).trim() !== '') return src[key];
            }
            return null;
        };
        Object.keys(comparison).forEach(key => {
            const item = comparison[key] || {};
            if (item.correctAnswer == null || String(item.correctAnswer).trim() === '') {
                const fixed = getFromSources(key);
                if (fixed != null) item.correctAnswer = fixed;
            }
            if (item.userAnswer == null) item.userAnswer = '';
            if (item.correctAnswer == null) item.correctAnswer = '';
            comparison[key] = item;
        });
        // Map letter keys (qa..) to corresponding numeric ranges (e.g. q14..q20)
        const letterKeys = Object.keys(comparison).filter(k => /^q[a-z]$/i.test(k));
        if (letterKeys.length > 0) {
            let numericKeys = Object.keys(comparison).filter(k => /q\d+$/i.test(k));
            if (numericKeys.length === 0) {
                for (const src of sources) {
                    if (!src) continue;
                    numericKeys.push(...Object.keys(src).filter(k => /q\d+$/i.test(k)));
                }
                numericKeys = Array.from(new Set(numericKeys));
            }
            letterKeys.sort();
            numericKeys.sort((a,b) => (parseInt(a.replace(/\D/g,''))||0) - (parseInt(b.replace(/\D/g,''))||0));
            if (numericKeys.length >= letterKeys.length) {
                let bestStart = 0, found = false;
                for (let i=0; i+letterKeys.length-1 < numericKeys.length; i++) {
                    const first = parseInt(numericKeys[i].replace(/\D/g,''));
                    const last = parseInt(numericKeys[i+letterKeys.length-1].replace(/\D/g,''));
                    if (!isNaN(first) && !isNaN(last) && (last - first + 1) === letterKeys.length) { bestStart = i; found = true; break; }
                }
                const slice = numericKeys.slice(found ? bestStart : 0, (found ? bestStart : 0) + letterKeys.length);
                for (let i=0; i<letterKeys.length; i++) {
                    const lk = letterKeys[i], nk = slice[i];
                    if (!nk) continue;
                    const item = comparison[lk] || {};
                    if (!item.correctAnswer || String(item.correctAnswer).trim() === '') {
                        const nkItem = comparison[nk];
                        let val = nkItem && nkItem.correctAnswer;
                        if (!val) val = getFromSources(nk);
                        if (val != null) item.correctAnswer = val;
                    }
                    if (item.userAnswer == null) item.userAnswer = '';
                    if (item.correctAnswer == null) item.correctAnswer = '';
                    comparison[lk] = item;
                }
            }
        }
        return comparison;
    }
    async getPracticeRecordsUnified() {
        if (!window.AppData || !window.AppData.practice) throw new Error('AppData.practice is unavailable');
        await window.AppData.ready;
        const records = await window.AppData.practice.list({ projection: 'full' });
        return Array.isArray(records) ? records : [];
    }

    /**
     * Export all practice records as Markdown
     */
    exportToMarkdown() {
        return new Promise((resolve, reject) => {
            try {
                console.log('[MarkdownExporter] Starting export');
                
                // Show progress indicator
                this.showProgressIndicator();
                
                // Set timeout safeguard
                const timeout = setTimeout(() => {
                    this.hideProgressIndicator();
                    reject(new Error('Export timed out. Please try exporting fewer records.'));
                }, 30000); // 30s timeout
                
                // Defer slightly with setTimeout to avoid blocking the UI
                setTimeout(() => {
                    try {
                        this.performExport()
                            .then(result => {
                                clearTimeout(timeout);
                                resolve(result);
                            })
                            .catch(error => {
                                clearTimeout(timeout);
                                this.hideProgressIndicator();
                                reject(error);
                            });
                    } catch (error) {
                        clearTimeout(timeout);
                        this.hideProgressIndicator();
                        reject(error);
                    }
                }, 100);
                
            } catch (error) {
                console.error('Markdown export failed:', error);
                this.hideProgressIndicator();
                reject(error);
            }
        });
    }

    /**
     * Perform the export workflow
     */
    async performExport() {
        try {
            let practiceRecords = [];
            
            this.updateProgress('Loading data...');
            
            // Yield control back to the event loop
            await new Promise(resolve => setTimeout(resolve, 10));
            
            // Read exclusively from the unified practice domain
            practiceRecords = await this.getPracticeRecordsUnified();
            
            if (practiceRecords.length === 0) {
                throw new Error('No practice records to export');
            }

            console.log(`[MarkdownExporter] Found ${practiceRecords.length} records`);
            
            // Keep all records without forced truncation

            this.updateProgress('Processing data...');
            await new Promise(resolve => setTimeout(resolve, 10));
            
            // Ensure data quality using DataConsistencyManager
            if (window.DataConsistencyManager) {
                const manager = new DataConsistencyManager();
                
                // Generate data quality report
                const qualityReport = manager.getDataQualityReport(practiceRecords);
                console.log('[MarkdownExporter] Data quality report:', qualityReport);
                
                // Fix data inconsistencies
                practiceRecords = await this.processRecordsInBatches(practiceRecords, manager);
                console.log('[MarkdownExporter] Data consistency repair completed');
                
                // Verify repaired results
                const postFixReport = manager.getDataQualityReport(practiceRecords);
                console.log('[MarkdownExporter] Post-repair quality report:', postFixReport);
            }

            this.updateProgress('Generating content...');
            await new Promise(resolve => setTimeout(resolve, 10));
            
            // Group records by date
            const recordsByDate = await this.groupRecordsByDateAsync(practiceRecords);
            
            // Generate Markdown content
            const markdownContent = await this.generateMarkdownContentAsync(recordsByDate);
            
            this.updateProgress('Downloading file...');
            await new Promise(resolve => setTimeout(resolve, 10));
            
            // Download file
            this.downloadMarkdownFile(markdownContent);
            
            this.hideProgressIndicator();
            
            return markdownContent;
            
        } catch (error) {
            console.error('Markdown export failed:', error);
            this.hideProgressIndicator();
            throw error;
        }
    }

    /**
     * Process records in batches to avoid blocking the main thread
     */
    async processRecordsInBatches(practiceRecords, manager) {
        const batchSize = 10;
        const processedRecords = [];
        
        for (let i = 0; i < practiceRecords.length; i += batchSize) {
            const batch = practiceRecords.slice(i, i + batchSize);
            
            for (let j = 0; j < batch.length; j++) {
                const record = batch[j];
                try {
                    const processed = manager.ensureConsistency ? manager.ensureConsistency(record) : record;
                    processedRecords.push(processed);
                } catch (error) {
                    console.warn('[MarkdownExporter] Failed to process record:', error);
                    processedRecords.push(record); // Fall back to original record
                }
            }
            
            // Yield between batches
            if (i + batchSize < practiceRecords.length) {
                await new Promise(resolve => setTimeout(resolve, 10));
                this.updateProgress(`Processing data... (${Math.min(i + batchSize, practiceRecords.length)}/${practiceRecords.length})`);
            }
        }
        
        return processedRecords;
    }

    /**
     * Resolve exam metadata for a practice record
     */
    async resolveExamForRecord(record) {
        if (typeof window.resolveExamForPracticeRecord !== 'function') {
            return null;
        }
        return window.resolveExamForPracticeRecord(record);
    }

    enhanceRecordForExport(record, exam = null) {
        const metadata = record && record.metadata && typeof record.metadata === 'object'
            ? record.metadata
            : {};
        return {
            ...record,
            examInfo: exam || {},
            title: record.title || metadata.examTitle || exam?.title || 'Unknown Exam',
            category: record.category || metadata.category || exam?.category || 'Unknown',
            frequency: record.frequency || metadata.frequency || exam?.frequency || 'unknown'
        };
    }

    async groupRecordsByDateAsync(practiceRecords) {
        const grouped = {};
        
        for (let i = 0; i < practiceRecords.length; i++) {
            const record = practiceRecords[i];
            
            // Extract date string (YYYY-MM-DD)
            const date = new Date(record.startTime || record.date).toISOString().split('T')[0];
            
            if (!grouped[date]) {
                grouped[date] = [];
            }
            
            const exam = await this.resolveExamForRecord(record);
            const enhancedRecord = this.enhanceRecordForExport(record, exam);
            
            grouped[date].push(enhancedRecord);
            
            // Yield every 20 records
            if (i % 20 === 19) {
                await new Promise(resolve => setTimeout(resolve, 5));
            }
        }
        
        return grouped;
    }

    /**
     * Group records by date (synchronous version for compatibility)
     */
    groupRecordsByDate(practiceRecords) {
        const grouped = {};
        
        practiceRecords.forEach(record => {
            // Extract date string (YYYY-MM-DD)
            const date = new Date(record.startTime || record.date).toISOString().split('T')[0];
            
            if (!grouped[date]) {
                grouped[date] = [];
            }
            
            const enhancedRecord = this.enhanceRecordForExport(record);
            
            grouped[date].push(enhancedRecord);
        });
        
        return grouped;
    }

    /**
     * Asynchronously generate Markdown content
     */
    async generateMarkdownContentAsync(recordsByDate) {
        let markdown = '# Practice Records Export\n\n';
        markdown += `Exported at: ${new Date().toLocaleString()}\n\n`;
        
        // Sort dates descending (newest first)
        const sortedDates = Object.keys(recordsByDate).sort((a, b) => b.localeCompare(a));
        
        // Process all dates
        const datesToProcess = sortedDates;
        
        for (let i = 0; i < datesToProcess.length; i++) {
            const date = datesToProcess[i];
            const records = recordsByDate[date];
            
            // Update progress
            this.updateProgress(`Processing records for ${date}... (${i + 1}/${datesToProcess.length})`);
            
            // Add date heading
            markdown += `## ${date}\n\n`;
            
            // Process all records for this date
            const recordsToProcess = records;
            
            for (let j = 0; j < recordsToProcess.length; j++) {
                const record = recordsToProcess[j];
                try {
                    const recordMarkdown = this.generateRecordMarkdown(record);
                    markdown += recordMarkdown;
                    markdown += '\n\n'; // Separate records with two blank lines
                } catch (error) {
                    console.warn('[MarkdownExporter] Failed to generate Markdown for record:', error);
                    markdown += `### Failed to process record: ${record.id || 'unknown'}\n\n`;
                }
                
                // Yield every 5 records
                if (j % 5 === 4) {
                    await new Promise(resolve => setTimeout(resolve, 5));
                }
            }
            
            // Yield after each date group
            await new Promise(resolve => setTimeout(resolve, 10));
        }
        
        return markdown;
    }

    /**
     * Generate Markdown content (synchronous version for compatibility)
     */
    generateMarkdownContent(recordsByDate) {
        let markdown = '# Practice Records Export\n\n';
        markdown += `Exported at: ${new Date().toLocaleString()}\n\n`;
        
        // Sort dates descending (newest first)
        const sortedDates = Object.keys(recordsByDate).sort((a, b) => b.localeCompare(a));
        
        for (let i = 0; i < sortedDates.length; i++) {
            const date = sortedDates[i];
            const records = recordsByDate[date];
            
            // Add date heading
            markdown += `## ${date}\n\n`;
            
            for (let j = 0; j < records.length; j++) {
                const record = records[j];
                markdown += this.generateRecordMarkdown(record);
                markdown += '\n\n'; // Separate records with two blank lines
            }
        }
        
        return markdown;
    }

    /**
     * Generate Markdown for a single record
     */
    generateRecordMarkdown(record) {
        const { title, category, frequency } = record;
        const metadata = record.metadata || {};
        const displayTitle = this.normalizeTitle(
            metadata.examTitle
            || metadata.title
            || title
            || record.examId
            || 'Unknown Exam'
        );
        const categoryLabel = metadata.category || category || 'Unknown';
        const frequencyLabel = metadata.frequency || frequency || 'unknown';
        const metrics = this.resolveScoreMetrics(record);
        
        // Heading line
        let markdown = `### ${categoryLabel}-${frequencyLabel}-${displayTitle} ${metrics.correct}/${metrics.total} (${metrics.percentage}%)\n\n`;
        
        // Generate answer table if detailed answer data is available
        if (this.hasAnswerDetails(record)) {
            markdown += this.generateAnswerTable(record.realData || {}, record);
        } else {
            // Otherwise display summary metrics
            markdown += `**Score:** ${metrics.correct}/${metrics.total}\n`;
            markdown += `**Accuracy:** ${metrics.percentage}%\n`;
            markdown += `**Duration:** ${record.duration || 0}s\n`;
        }
        
        return markdown;
    }

    resolveScoreMetrics(record) {
        const rd = record.realData || {};
        const scoreInfo = record.scoreInfo || rd.scoreInfo || {};

        const totalFromRecord = typeof record.totalQuestions === 'number' ? record.totalQuestions : null;
        const totalFromScoreInfo = typeof scoreInfo.total === 'number' ? scoreInfo.total : null;
        const totalFromAnswers = record.answers ? Object.keys(record.answers).length
            : (rd.answers ? Object.keys(rd.answers).length : null);
        const totalFromComparison = record.answerComparison ? Object.keys(record.answerComparison).length : null;
        let total = totalFromRecord ?? totalFromScoreInfo ?? totalFromAnswers ?? totalFromComparison ?? 0;

        let correct = null;
        if (typeof record.correctAnswers === 'number') correct = record.correctAnswers;
        if (correct == null && typeof scoreInfo.correct === 'number') correct = scoreInfo.correct;
        if (correct == null && typeof record.score === 'number') {
            if (total && record.score <= total) {
                correct = record.score;
            }
        }
        if (correct == null && record.answerComparison) {
            try {
                correct = Object.values(record.answerComparison).filter(item => item && item.isCorrect).length;
            } catch (_) {}
        }
        if (correct == null) correct = 0;

        let percentage = null;
        if (typeof record.percentage === 'number') percentage = record.percentage;
        else if (typeof scoreInfo.percentage === 'number') percentage = scoreInfo.percentage;
        else if (typeof record.accuracy === 'number') percentage = Math.round(record.accuracy * 100);

        if ((!total || total <= 0) && percentage == null) {
            total = totalFromAnswers ?? totalFromComparison ?? 0;
        }
        if ((!total || total <= 0) && correct > 0) {
            total = correct;
        }
        if (!total || total <= 0) total = 0;

        if ((percentage == null || percentage > 100 || percentage < 0) && total > 0) {
            percentage = Math.round((correct / total) * 100);
        }
        if (percentage == null) percentage = 0;

        if (total > 0 && correct > total) {
            // The score field may actually be a percentage
            correct = Math.round((percentage / 100) * total);
        }

        return {
            correct,
            total,
            percentage: Math.max(0, Math.min(100, Math.round(percentage)))
        };
    }

    /**
     * Generate answer table
     */
    generateAnswerTable(realData, record) {
        try {
            // Prefer answerComparison for consistency (merging missing correct answers when available)
            const comparison = record.answerComparison || realData?.answerComparison || null;
            const hasComparison = comparison && Object.keys(comparison).length > 0;
            if (hasComparison) {
                const merged = this.mergeComparisonWithCorrections({ ...record, answerComparison: comparison });
                return this.generateTableFromComparison(merged, record);
            }
            
            // Fall back to legacy logic (including detailSources)
            const answers = record.answers || realData?.answers || {};
            const correctAnswers = this.getCorrectAnswers(record);
            const detailSources = record.answerDetails
                || record.scoreInfo?.details
                || record.realData?.scoreInfo?.details
                || {};
            
            let table = '| Question | Your Answer | Correct Answer | Result |\n';
            table += '| -------- | ----------- | -------------- | ------ |\n';
            
            // Collect and sort all question numbers
            const questionNumbers = this.extractQuestionNumbers(
                answers && Object.keys(answers).length ? answers : {},
                correctAnswers,
                comparison || {}
            );
            
            // Limit question count to avoid oversized tables
            const maxQuestions = 50;
            const questionsToProcess = questionNumbers.slice(0, maxQuestions);
            
            if (questionNumbers.length > maxQuestions) {
                console.warn(`[MarkdownExporter] Too many questions; showing only the first ${maxQuestions}`);
            }
            
            for (let i = 0; i < questionsToProcess.length; i++) {
                const qNum = questionsToProcess[i];
                try {
                    const detailKeyCandidates = [`q${qNum}`, qNum.toString()];
                    let userAnswer = this.getUserAnswer(answers, qNum);
                    if (!userAnswer && comparison && comparison[`q${qNum}`]) {
                        userAnswer = comparison[`q${qNum}`].userAnswer || comparison[`q${qNum}`].user || userAnswer;
                    }
                    if (!userAnswer && detailSources && typeof detailSources === 'object') {
                        for (const k of detailKeyCandidates) {
                            if (detailSources[k]) {
                                const detail = detailSources[k];
                                userAnswer = detail.userAnswer ?? detail.answer ?? userAnswer;
                                break;
                            }
                        }
                    }
                    const correctAnswer = this.getCorrectAnswer(correctAnswers, qNum);
                    const result = this.compareAnswers(userAnswer, correctAnswer) ? '✓' : '✗';
                    
                    // Sanitize answer text for Markdown compatibility
                    const cleanUserAnswer = this.cleanAnswerText(userAnswer || 'No Answer');
                    const cleanCorrectAnswer = this.cleanAnswerText(correctAnswer || 'N/A');
                    
                    table += `| ${qNum} | ${cleanUserAnswer} | ${cleanCorrectAnswer} | ${result} |\n`;
                } catch (error) {
                    console.warn('[MarkdownExporter] Failed to process question:', qNum, error);
                    table += `| ${qNum} | Error | Error | ✗ |\n`;
                }
            }
            
            return table;
        } catch (error) {
            console.error('[MarkdownExporter] Failed to generate answer table:', error);
            return 'Failed to generate answer details\n';
        }
    }

    /**
     * Generate table from answerComparison
     */
    generateTableFromComparison(answerComparison, record = null) {
        // Preserve non-numeric suffixes/prefixes in keys (e.g. qa/qb displayed as a/b)

        try {
            let table = '| Question | Your Answer | Correct Answer | Result |\n';
            table += '| -------- | ----------- | -------------- | ------ |\n';
            const noiseKeys = new Set(['volume-slider', 'playback-speed', 'playbackspeed', 'volume']);
            const correctMap = record ? this.getCorrectAnswers(record) : {};
            
            // Sort by question number
            const sortedKeys = Object.keys(answerComparison)
                .filter(k => !noiseKeys.has(k))
                .filter(k => {
                    const entry = answerComparison[k];
                    return entry && (entry.userAnswer || entry.correctAnswer);
                })
                .sort((a, b) => {
                    const numA = parseInt(a.replace(/\D/g, '')) || 0;
                    const numB = parseInt(b.replace(/\D/g, '')) || 0;
                    return numA - numB;
                });
            
            // Limit number of questions processed
            const maxQuestions = 50;
            const keysToProcess = sortedKeys.slice(0, maxQuestions);
            
            for (let i = 0; i < keysToProcess.length; i++) {
                const key = keysToProcess[i];
                try {
                    const comparison = answerComparison[key];
                    // Fall back to letter identifier without leading 'q' when no digits exist
                    let questionNum = key.replace(/\D/g, '');
                    if (!questionNum) {
                        questionNum = key.replace(/^q/i, '');
                    }
                    let userAnswer = comparison.userAnswer || comparison.user || 'No Answer';
                    const canonicalCorrect = correctMap[key]
                        ?? (questionNum ? this.getCorrectAnswer(correctMap, questionNum) : null);
                    let correctAnswer = canonicalCorrect || comparison.correctAnswer || comparison.correct || 'N/A';
                    const result = canonicalCorrect
                        ? (this.compareAnswers(userAnswer, canonicalCorrect) ? '✓' : '✗')
                        : (comparison.isCorrect ? '✓' : '✗');

                    // Sanitize answer text
                    const cleanUserAnswer = this.cleanAnswerText(userAnswer);
                    const cleanCorrectAnswer = this.cleanAnswerText(correctAnswer);
                    
                    table += `| ${questionNum} | ${cleanUserAnswer} | ${cleanCorrectAnswer} | ${result} |\n`;
                } catch (error) {
                    console.warn('[MarkdownExporter] Failed to process comparison entry:', key, error);
                }
            }
            
            return table;
        } catch (error) {
            console.error('[MarkdownExporter] Failed to generate table from comparison:', error);
            return 'Failed to generate answer details\n';
        }
    }

    /**
     * Sanitize answer text for Markdown table safety
     */
    cleanAnswerText(text) {
        if (!text) return '';
        
        return String(text)
            .replace(/\|/g, '\\|')  // Escape pipe characters
            .replace(/\n/g, ' ')    // Replace newlines
            .replace(/\r/g, '')     // Strip carriage returns
            .trim()
            .substring(0, 100);     // Limit length
    }

    /**
     * Resolve correct answers map
     */
    getCorrectAnswers(record) {
        const coreContracts = window.PracticeCore && window.PracticeCore.contracts;
        if (!coreContracts || typeof coreContracts.resolveRecordCorrectAnswerMap !== 'function') {
            throw new Error('MarkdownExporter requires PracticeCore.contracts.resolveRecordCorrectAnswerMap');
        }
        const correctAnswers = coreContracts.resolveRecordCorrectAnswerMap(record);
        if (Object.keys(correctAnswers).length > 0) {
            return correctAnswers;
        }
        
        // Fallback: if answers exist without a key, return stub keys so a table can still render
        if (record.answers && Object.keys(record.answers).length > 0) {
            const stub = {};
            Object.keys(record.answers).forEach(key => { stub[key] = ''; });
            return stub;
        }
        
        console.warn('[MarkdownExporter] No correct answer data found for record ID:', record.id);
        return {};
    }

    /**
     * Extract question numbers
     */
    extractQuestionNumbers(userAnswers, correctAnswers, comparison = {}) {
        const allQuestions = new Set();
        
        const addFrom = (obj) => {
            Object.keys(obj || {}).forEach(key => {
                const num = this.extractNumber(key);
                if (num) allQuestions.add(num);
            });
        };
        
        // Extract from user answers, correct answers, and comparisons
        addFrom(userAnswers || {});
        addFrom(correctAnswers || {});
        addFrom(comparison || {});
        
        // Generate default question numbers if none were found
        if (allQuestions.size === 0) {
            const maxQuestions = Math.max(
                Object.keys(userAnswers).length,
                Object.keys(correctAnswers).length,
                13 // Default max question count
            );
            for (let i = 1; i <= maxQuestions; i++) {
                allQuestions.add(i);
            }
        }
        
        return Array.from(allQuestions).sort((a, b) => a - b);
    }

    /**
     * Extract numeric question ID from key
     */
    extractNumber(key) {
        const match = key.match(/(\d+)/);
        return match ? parseInt(match[1]) : null;
    }

    /**
     * Get user answer for a question number
     */
    getUserAnswer(answers, questionNum) {
        // Try multiple key formats
        const possibleKeys = [`q${questionNum}`, `question${questionNum}`, questionNum.toString()];
        
        for (const key of possibleKeys) {
            if (answers[key] !== undefined) {
                const answer = answers[key];
                // If an array (history), use the latest entry
                if (Array.isArray(answer)) {
                    return answer[answer.length - 1]?.value || answer[answer.length - 1];
                }
                return answer;
            }
        }
        
        return null;
    }

    /**
     * Get correct answer for a question number
     */
    getCorrectAnswer(correctAnswers, questionNum) {
        const possibleKeys = [`q${questionNum}`, `question${questionNum}`, questionNum.toString()];
        
        for (const key of possibleKeys) {
            if (correctAnswers[key] !== undefined) {
                return correctAnswers[key];
            }
        }
        
        return null;
    }

    /**
     * Compare user and correct answers
     */
    compareAnswers(userAnswer, correctAnswer) {
        if (!userAnswer || !correctAnswer) {
            return false;
        }
        
        // Normalize before comparing
        const normalize = (str) => String(str).trim().toLowerCase();
        return normalize(userAnswer) === normalize(correctAnswer);
    }

    /**
     * Show progress indicator overlay
     */
    showProgressIndicator() {
        // Remove any existing progress indicator
        this.hideProgressIndicator();
        
        const progressHtml = `
            <div id="export-progress-overlay" style="
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 10000;
            ">
                <div style="
                    background: white;
                    padding: 20px;
                    border-radius: 8px;
                    text-align: center;
                    min-width: 300px;
                ">
                    <div style="margin-bottom: 15px;">
                        <div style="
                            width: 40px;
                            height: 40px;
                            border: 4px solid #f3f3f3;
                            border-top: 4px solid #3498db;
                            border-radius: 50%;
                            animation: spin 1s linear infinite;
                            margin: 0 auto;
                        "></div>
                    </div>
                    <div id="export-progress-text">Preparing export...</div>
                </div>
            </div>
            <style>
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            </style>
        `;
        
        document.body.insertAdjacentHTML('beforeend', progressHtml);
    }

    /**
     * Update progress text
     */
    updateProgress(text) {
        const progressText = document.getElementById('export-progress-text');
        if (progressText) {
            progressText.textContent = text;
        }
    }

    /**
     * Hide progress indicator
     */
    hideProgressIndicator() {
        const overlay = document.getElementById('export-progress-overlay');
        if (overlay) {
            overlay.remove();
        }
    }

    /**
     * Download Markdown file
     */
    downloadMarkdownFile(content) {
        try {
            const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            
            a.href = url;
            a.download = `ielts-practice-records-${new Date().toISOString().split('T')[0]}.md`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            console.log('[MarkdownExporter] File download completed');
        } catch (error) {
            console.error('[MarkdownExporter] File download failed:', error);
            throw error;
        }
    }
}

// Export class
window.MarkdownExporter = MarkdownExporter;
