document.addEventListener('DOMContentLoaded', () => {
            // --- STATE MANAGEMENT ---
            let vocabData = {};
            let quizHistory = [];
            let appState = {
                currentDate: '',
                currentCardIndex: 0,
                activeSection: 'home',
                isDarkMode: false,
                currentArchiveKey: null,
            };

            // --- DOM ELEMENTS ---
            const $ = (selector) => document.querySelector(selector);
            const $$ = (selector) => document.querySelectorAll(selector);

            const elements = {
                html: $('html'),
                body: $('body'),
                // Header & Nav
                menuBtn: $('#menu-btn'),
                sidebar: $('#sidebar'),
                sidebarOverlay: $('#sidebar-overlay'),
                navLinks: $$('.nav-link'),
                darkModeToggle: $('#dark-mode-toggle'),
                sunIcon: $('#sun-icon'),
                moonIcon: $('#moon-icon'),
                // Sections
                appSections: $$('.app-section'),
                // Home
                currentDateEl: $('#current-date'),
                flashcardContainer: $('#flashcard-container'),
                flashcard: $('#flashcard'),
                flashcardPlaceholder: $('#flashcard-placeholder'),
                flashcardFront: $('#flashcard-front h3'),
                flashcardBack: $('#flashcard-back p'),
                prevCardBtn: $('#prev-card'),
                nextCardBtn: $('#next-card'),
                // Archive
                archiveGrid: $('#archive-grid'),
                archivePlaceholder: $('#archive-placeholder'),
                // Modals & Forms
                vocabModal: $('#vocab-modal'),
                addWordFab: $('#add-word-fab'),
                addWordShortcut: $('#add-word-shortcut'),
                closeModalBtn: $('#close-modal-btn'),
                modalTitle: $('#modal-title'),
                vocabForm: $('#vocab-form'),
                wordInput: $('#word-input'),
                definitionInput: $('#definition-input'),
                editWordDate: $('#edit-word-date'),
                editWordIndex: $('#edit-word-index'),
                // Quiz
                quizSetup: $('#quiz-setup'),
                quizActive: $('#quiz-active'),
                quizResults: $('#quiz-results'),
                startQuizBtn: $('#start-quiz-btn'),
                quizSourceRadios: $$('input[name="quiz-source"]'),
                archiveSelect: $('#archive-select'),
                quizProgressBar: $('#quiz-progress-bar'),
                quizProgressText: $('#quiz-progress-text'),
                quizWord: $('#quiz-word'),
                quizOptions: $('#quiz-options'),
                quizScore: $('#quiz-score'),
                quizReviewList: $('#quiz-review-list'),
                backToQuizSetupBtn: $('#back-to-quiz-setup'),
                // Progress
                statsTotalQuizzes: $('#stats-total-quizzes'),
                statsAvgScore: $('#stats-avg-score'),
                statsWordsMastered: $('#stats-words-mastered'),
                recentQuizzesContainer: $('#recent-quizzes-container'),
                noQuizHistory: $('#no-quiz-history'),
            };
            
            // --- INITIALIZATION ---
            function init() {
                loadState();
                setupEventListeners();
                handleDate();
                updateTheme();
                navigateTo(window.location.hash.slice(1) || 'home', true);
            }

            // --- DATA PERSISTENCE ---
            function loadState() {
                const savedVocab = localStorage.getItem('lexiFlipVocab');
                const savedHistory = localStorage.getItem('lexiFlipQuizHistory');
                const savedTheme = localStorage.getItem('lexiFlipDarkMode');

                vocabData = savedVocab ? JSON.parse(savedVocab) : {};
                quizHistory = savedHistory ? JSON.parse(savedHistory) : [];
                appState.isDarkMode = savedTheme === 'true';
            }

            function saveData() {
                localStorage.setItem('lexiFlipVocab', JSON.stringify(vocabData));
                localStorage.setItem('lexiFlipQuizHistory', JSON.stringify(quizHistory));
            }

            // --- DATE & ARCHIVING ---
            function getFormattedDate() {
                const today = new Date();
                return today.toISOString().split('T')[0];
            }

            function handleDate() {
                appState.currentDate = getFormattedDate();
                elements.currentDateEl.textContent = new Date(appState.currentDate).toLocaleDateString(undefined, {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                });
                
                // This is a simple form of archiving. Any key not today is considered archived.
                // A more robust system might move old data, but this is efficient for this app's scale.
                if (!vocabData[appState.currentDate]) {
                    vocabData[appState.currentDate] = [];
                }
            }

            // --- UI & THEME ---
            function updateTheme() {
                if (appState.isDarkMode) {
                    elements.html.classList.add('dark');
                    elements.moonIcon.classList.remove('hidden');
                    elements.sunIcon.classList.add('hidden');
                } else {
                    elements.html.classList.remove('dark');
                    elements.moonIcon.classList.add('hidden');
                    elements.sunIcon.classList.remove('hidden');
                }
                localStorage.setItem('lexiFlipDarkMode', appState.isDarkMode);
            }

            function toggleSidebar() {
                elements.sidebar.classList.toggle('-translate-x-full');
                elements.sidebarOverlay.classList.toggle('hidden');
            }
            
            function navigateTo(sectionId, isInitialLoad = false) {
                appState.activeSection = sectionId;
                elements.appSections.forEach(section => {
                    section.classList.toggle('hidden', section.id !== sectionId);
                });

                if (elements.sidebar.classList.contains('-translate-x-full') === false) {
                    toggleSidebar();
                }
                
                if(!isInitialLoad) {
                    window.location.hash = sectionId;
                }
                
                // Call render functions for the specific section
                switch (sectionId) {
                    case 'home':
                        renderFlashcard();
                        break;
                    case 'archive':
                        renderArchive();
                        break;
                    case 'quiz':
                        renderQuizSetup();
                        break;
                    case 'progress':
                        renderProgress();
                        break;
                }
            }

            // --- FLASHCARD LOGIC ---
            function renderFlashcard(archiveKey = null) {
                const dateKey = archiveKey || appState.currentDate;
                const words = vocabData[dateKey] || [];
                
                if(dateKey !== appState.currentDate) {
                    appState.currentArchiveKey = dateKey;
                } else {
                    appState.currentArchiveKey = null;
                }

                if (words.length > 0) {
                    elements.flashcard.style.display = 'block';
                    elements.flashcardPlaceholder.style.display = 'none';
                    
                    if (appState.currentCardIndex >= words.length) {
                        appState.currentCardIndex = 0;
                    }
                    
                    const card = words[appState.currentCardIndex];
                    elements.flashcardFront.textContent = card.word;
                    elements.flashcardBack.textContent = card.definition;
                    elements.flashcard.classList.remove('flipped');
                    updateCardNavButtons();
                } else {
                    elements.flashcard.style.display = 'none';
                    elements.flashcardPlaceholder.style.display = 'flex';
                }
            }
            
            function updateCardNavButtons() {
                const words = vocabData[appState.currentArchiveKey || appState.currentDate] || [];
                elements.prevCardBtn.disabled = appState.currentCardIndex === 0;
                elements.nextCardBtn.disabled = appState.currentCardIndex === words.length - 1;
            }
            
            function showNextCard() {
                const words = vocabData[appState.currentArchiveKey || appState.currentDate] || [];
                if(appState.currentCardIndex < words.length - 1) {
                    appState.currentCardIndex++;
                    renderFlashcard(appState.currentArchiveKey);
                }
            }

            function showPrevCard() {
                if (appState.currentCardIndex > 0) {
                    appState.currentCardIndex--;
                    renderFlashcard(appState.currentArchiveKey);
                }
            }

            // --- VOCABULARY MANAGEMENT ---
            function showVocabModal(editData = null) {
                elements.vocabForm.reset();
                if (editData) {
                    // This part would be for editing existing words, not implemented for brevity
                    // but the structure is here.
                }
                elements.vocabModal.classList.remove('hidden');
            }

            function hideVocabModal() {
                elements.vocabModal.classList.add('hidden');
            }
            
            function handleVocabFormSubmit(e) {
                e.preventDefault();
                const word = elements.wordInput.value.trim();
                const definition = elements.definitionInput.value.trim();
                
                if(word && definition) {
                    vocabData[appState.currentDate].push({ word, definition });
                    saveData();
                    hideVocabModal();
                    appState.currentCardIndex = vocabData[appState.currentDate].length - 1;
                    renderFlashcard();
                }
            }

            // --- ARCHIVE LOGIC ---
            function renderArchive() {
                elements.archiveGrid.innerHTML = '';
                const archiveKeys = Object.keys(vocabData).filter(key => key !== appState.currentDate && vocabData[key].length > 0).sort((a,b) => new Date(b) - new Date(a));
                
                if (archiveKeys.length > 0) {
                    elements.archivePlaceholder.classList.add('hidden');
                    archiveKeys.forEach(dateKey => {
                        const folder = document.createElement('button');
                        folder.className = 'archive-folder-btn bg-card p-4 rounded-lg shadow-custom text-center cursor-pointer hover:shadow-lg hover:-translate-y-1 transition-all';
                        folder.dataset.date = dateKey;
                        
                        const folderIcon = `<svg class="w-12 h-12 mx-auto text-primary mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path></svg>`;
                        const dateText = `<p class="font-semibold">${new Date(dateKey).toLocaleDateString()}</p>`;
                        const countText = `<p class="text-sm opacity-60">${vocabData[dateKey].length} words</p>`;

                        folder.innerHTML = folderIcon + dateText + countText;
                        elements.archiveGrid.appendChild(folder);
                    });
                } else {
                    elements.archivePlaceholder.classList.remove('hidden');
                }
            }

            // --- QUIZ LOGIC ---
            let currentQuiz = {};

            function renderQuizSetup() {
                elements.quizSetup.classList.remove('hidden');
                elements.quizActive.classList.add('hidden');
                elements.quizResults.classList.add('hidden');

                const archiveKeys = Object.keys(vocabData).filter(key => key !== appState.currentDate && vocabData[key].length > 0);
                elements.archiveSelect.innerHTML = '';
                if(archiveKeys.length > 0) {
                     archiveKeys.forEach(key => {
                        const option = document.createElement('option');
                        option.value = key;
                        option.textContent = new Date(key).toLocaleDateString();
                        elements.archiveSelect.appendChild(option);
                    });
                    elements.archiveSelect.disabled = !$('#quiz-source-archive').checked;
                } else {
                    $('#quiz-source-archive').disabled = true;
                    elements.archiveSelect.disabled = true;
                }
                
                checkQuizStartability();
            }

            function checkQuizStartability() {
                const source = $('input[name="quiz-source"]:checked').value;
                let wordCount = 0;
                if (source === 'today') {
                    wordCount = (vocabData[appState.currentDate] || []).length;
                } else if (source === 'archive') {
                    const selectedArchive = elements.archiveSelect.value;
                    wordCount = selectedArchive ? (vocabData[selectedArchive] || []).length : 0;
                } else { // all
                    wordCount = Object.values(vocabData).flat().length;
                }
                elements.startQuizBtn.disabled = wordCount < 4;
                if(wordCount < 4) {
                    elements.startQuizBtn.title = "You need at least 4 words to start a quiz.";
                } else {
                    elements.startQuizBtn.title = "";
                }
            }
            
            function startQuiz() {
                const source = $('input[name="quiz-source"]:checked').value;
                let wordsToQuiz = [];

                if (source === 'today') {
                    wordsToQuiz = [...vocabData[appState.currentDate]];
                } else if (source === 'archive') {
                    const selectedKey = elements.archiveSelect.value;
                    wordsToQuiz = [...vocabData[selectedKey]];
                } else { // 'all'
                    wordsToQuiz = Object.values(vocabData).flat();
                }

                if (wordsToQuiz.length < 4) {
                    // This should be prevented by disabled button, but as a fallback
                    alert("You need at least 4 words in the selected source to start a quiz.");
                    return;
                }
                
                currentQuiz = {
                    questions: shuffleArray(wordsToQuiz),
                    currentIndex: 0,
                    score: 0,
                    incorrectAnswers: [],
                    source: source
                };
                
                elements.quizSetup.classList.add('hidden');
                elements.quizActive.classList.remove('hidden');
                renderQuizQuestion();
            }

            function renderQuizQuestion() {
                if (currentQuiz.currentIndex >= currentQuiz.questions.length) {
                    finishQuiz();
                    return;
                }

                const question = currentQuiz.questions[currentQuiz.currentIndex];
                elements.quizWord.textContent = question.word;

                // Generate options
                const allWords = Object.values(vocabData).flat();
                let options = [question];
                while (options.length < 4) {
                    const randomWord = allWords[Math.floor(Math.random() * allWords.length)];
                    if (!options.some(opt => opt.word === randomWord.word)) {
                        options.push(randomWord);
                    }
                }

                options = shuffleArray(options);
                elements.quizOptions.innerHTML = '';
                options.forEach(opt => {
                    const button = document.createElement('button');
                    button.className = "quiz-option-btn w-full p-4 bg-accent rounded-lg text-left hover:bg-primary hover:text-white transition-colors";
                    button.textContent = opt.definition;
                    button.dataset.correct = (opt.word === question.word);
                    elements.quizOptions.appendChild(button);
                });
                
                updateQuizProgress();
            }
            
            function handleQuizAnswer(e) {
                if(!e.target.classList.contains('quiz-option-btn')) return;

                const isCorrect = e.target.dataset.correct === 'true';
                if (isCorrect) {
                    currentQuiz.score++;
                    e.target.classList.add('!bg-green-500', 'text-white');
                } else {
                    const currentQuestion = currentQuiz.questions[currentQuiz.currentIndex];
                    currentQuiz.incorrectAnswers.push(currentQuestion);
                    e.target.classList.add('!bg-red-500', 'text-white');
                    // Highlight the correct answer
                     const correctBtn = $(`[data-correct="true"]`);
                     if(correctBtn) correctBtn.classList.add('!bg-green-500', 'text-white');
                }

                // Disable all buttons and move to next question after a short delay
                $$('.quiz-option-btn').forEach(btn => btn.disabled = true);
                setTimeout(() => {
                    currentQuiz.currentIndex++;
                    renderQuizQuestion();
                }, 1200);
            }
            
            function updateQuizProgress() {
                const progress = (currentQuiz.currentIndex / currentQuiz.questions.length) * 100;
                elements.quizProgressBar.style.width = `${progress}%`;
                elements.quizProgressText.textContent = `Question ${currentQuiz.currentIndex + 1} of ${currentQuiz.questions.length}`;
            }

            function finishQuiz() {
                elements.quizActive.classList.add('hidden');
                elements.quizResults.classList.remove('hidden');

                const percentage = Math.round((currentQuiz.score / currentQuiz.questions.length) * 100);
                elements.quizScore.textContent = `${percentage}%`;

                elements.quizReviewList.innerHTML = '';
                if(currentQuiz.incorrectAnswers.length > 0) {
                    currentQuiz.incorrectAnswers.forEach(item => {
                        const li = document.createElement('li');
                        li.innerHTML = `<span class="font-semibold">${item.word}:</span> ${item.definition}`;
                        elements.quizReviewList.appendChild(li);
                    });
                } else {
                    elements.quizReviewList.innerHTML = '<li>Perfect score! No incorrect answers.</li>';
                }
                
                // Save quiz result
                quizHistory.push({
                    date: getFormattedDate(),
                    score: percentage,
                    totalQuestions: currentQuiz.questions.length,
                    source: currentQuiz.source
                });
                saveData();
            }
            
            // --- PROGRESS LOGIC ---
            function renderProgress() {
                if (quizHistory.length === 0) {
                    elements.noQuizHistory.classList.remove('hidden');
                    elements.statsTotalQuizzes.textContent = 0;
                    elements.statsAvgScore.textContent = 'N/A';
                    elements.statsWordsMastered.textContent = Object.values(vocabData).flat().length;
                    return;
                }

                elements.noQuizHistory.classList.add('hidden');
                
                // Stats
                elements.statsTotalQuizzes.textContent = quizHistory.length;
                const totalScore = quizHistory.reduce((sum, q) => sum + q.score, 0);
                const avgScore = Math.round(totalScore / quizHistory.length);
                elements.statsAvgScore.textContent = `${avgScore}%`;
                elements.statsWordsMastered.textContent = Object.values(vocabData).flat().length;
                
                // Recent quizzes list
                elements.recentQuizzesContainer.innerHTML = '';
                const recentQuizzes = quizHistory.slice(-5).reverse();
                recentQuizzes.forEach(quiz => {
                    const div = document.createElement('div');
                    div.className = "flex justify-between items-center p-3 bg-accent rounded-lg";
                    div.innerHTML = `
                        <div>
                            <p class="font-semibold">${new Date(quiz.date).toLocaleDateString()}</p>
                            <p class="text-sm opacity-70">Source: ${quiz.source}, ${quiz.totalQuestions} questions</p>
                        </div>
                        <p class="font-bold text-lg ${quiz.score >= 80 ? 'text-green-500' : quiz.score >= 50 ? 'text-yellow-500' : 'text-red-500'}">${quiz.score}%</p>
                    `;
                    elements.recentQuizzesContainer.appendChild(div);
                });
            }

            // --- UTILITY FUNCTIONS ---
            function shuffleArray(array) {
                for (let i = array.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [array[i], array[j]] = [array[j], array[i]];
                }
                return array;
            }

            // --- EVENT LISTENERS ---
            function setupEventListeners() {
                // Navigation
                elements.menuBtn.addEventListener('click', toggleSidebar);
                elements.sidebarOverlay.addEventListener('click', toggleSidebar);
                elements.navLinks.forEach(link => {
                    link.addEventListener('click', (e) => {
                        e.preventDefault();
                        navigateTo(link.hash.slice(1));
                    });
                });

                // Theme
                elements.darkModeToggle.addEventListener('click', () => {
                    appState.isDarkMode = !appState.isDarkMode;
                    updateTheme();
                });

                // Flashcard
                elements.flashcard.addEventListener('click', () => elements.flashcard.classList.toggle('flipped'));
                elements.prevCardBtn.addEventListener('click', showPrevCard);
                elements.nextCardBtn.addEventListener('click', showNextCard);

                // Vocab Modal
                elements.addWordFab.addEventListener('click', () => showVocabModal());
                elements.addWordShortcut.addEventListener('click', () => showVocabModal());
                elements.closeModalBtn.addEventListener('click', hideVocabModal);
                elements.vocabModal.addEventListener('click', (e) => {
                    if (e.target === elements.vocabModal) hideVocabModal();
                });
                elements.vocabForm.addEventListener('submit', handleVocabFormSubmit);
                
                // Archive
                elements.archiveGrid.addEventListener('click', (e) => {
                    const folder = e.target.closest('.archive-folder-btn');
                    if(folder) {
                        appState.currentCardIndex = 0;
                        navigateTo('home');
                        renderFlashcard(folder.dataset.date);
                    }
                });

                // Quiz
                elements.quizSourceRadios.forEach(radio => radio.addEventListener('change', () => {
                    elements.archiveSelect.disabled = !$('#quiz-source-archive').checked;
                    checkQuizStartability();
                }));
                elements.archiveSelect.addEventListener('change', checkQuizStartability);
                elements.startQuizBtn.addEventListener('click', startQuiz);
                elements.quizOptions.addEventListener('click', handleQuizAnswer);
                elements.backToQuizSetupBtn.addEventListener('click', renderQuizSetup);
            }
            
            init();
        });