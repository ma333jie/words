document.addEventListener('DOMContentLoaded', () => {
    // 获取 DOM 元素
    const loginSection = document.getElementById('login-section');
    const appSection = document.getElementById('app-section');
    const usernameInput = document.getElementById('username');
    const loginBtn = document.getElementById('login-btn');
    const logoutBtn = document.getElementById('logout-btn');
    const displayName = document.getElementById('display-name');

    // 查词相关 DOM 元素
    const wordInput = document.getElementById('word-input');
    const searchBtn = document.getElementById('search-btn');
    const resultContainer = document.getElementById('result-container');
    const wordTitle = document.getElementById('word-title');
    const phonetic = document.getElementById('phonetic');
    const meaningsList = document.getElementById('meanings-list');
    const playAudioBtn = document.getElementById('play-audio-btn');
    const statusContainer = document.getElementById('status-container');
    const loadingSpinner = document.getElementById('loading-spinner');
    const errorMessage = document.getElementById('error-message');
    const placeholder = document.getElementById('placeholder');

    // 单词本相关 DOM 元素
    const notebookBtn = document.getElementById('notebook-btn');
    const notebookModal = document.getElementById('notebook-modal');
    const notebookContent = document.getElementById('notebook-content');
    const closeNotebookBtn = document.getElementById('close-notebook-btn');
    const notebookList = document.getElementById('notebook-list');
    const notebookCount = document.getElementById('notebook-count');
    const saveWordBtn = document.getElementById('save-word-btn');

    let currentAudio = null;
    let currentWordData = null; // 存储当前查询到的单词数据，用于保存

    // 状态切换函数
    function showApp(username) {
        loginSection.classList.add('hidden');
        appSection.classList.remove('hidden');
        displayName.textContent = username;
        updateSaveButtonState(); // 初始化保存按钮状态
    }

    // 查词逻辑
    async function searchWord(word) {
        if (!word) return;

        // 重置 UI
        placeholder.classList.add('hidden');
        resultContainer.classList.add('hidden');
        statusContainer.classList.remove('hidden');
        loadingSpinner.classList.remove('hidden');
        errorMessage.classList.add('hidden');

        try {
            const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`);
            if (!response.ok) throw new Error('Word not found');
            
            const data = await response.json();
            currentWordData = data[0]; // 保存当前查到的数据
            displayResult(currentWordData);
            updateSaveButtonState(); // 更新保存按钮状态
        } catch (error) {
            console.error('Fetch error:', error);
            loadingSpinner.classList.add('hidden');
            errorMessage.classList.remove('hidden');
            currentWordData = null;
        }
    }

    function displayResult(data) {
        loadingSpinner.classList.add('hidden');
        statusContainer.classList.add('hidden');
        resultContainer.classList.remove('hidden');

        // 设置基本信息
        wordTitle.textContent = data.word;
        phonetic.textContent = data.phonetic || (data.phonetics && data.phonetics.find(p => p.text)?.text) || '';

        // 处理音频
        const audioSrc = data.phonetics?.find(p => p.audio)?.audio;
        if (audioSrc) {
            playAudioBtn.classList.remove('hidden');
            currentAudio = new Audio(audioSrc);
        } else {
            playAudioBtn.classList.add('hidden');
            currentAudio = null;
        }

        // 渲染释义
        meaningsList.innerHTML = '';
        data.meanings.forEach(meaning => {
            const partOfSpeech = meaning.partOfSpeech;
            const definitions = meaning.definitions;

            const meaningCard = document.createElement('div');
            meaningCard.className = 'bg-white/60 backdrop-blur-sm p-6 rounded-2xl border border-white shadow-sm';
            
            let html = `
                <div class="inline-block px-3 py-1 rounded-lg bg-blue-100 text-blue-700 text-sm font-bold italic mb-4">
                    ${partOfSpeech}
                </div>
                <ul class="space-y-4">
            `;

            definitions.slice(0, 3).forEach(def => {
                html += `
                    <li class="border-l-4 border-blue-200 pl-4">
                        <p class="text-slate-800 font-medium">${def.definition}</p>
                        ${def.example ? `<p class="text-slate-500 text-sm mt-2 italic">"${def.example}"</p>` : ''}
                    </li>
                `;
            });

            html += `</ul>`;
            meaningCard.innerHTML = html;
            meaningsList.appendChild(meaningCard);
        });
    }

    // 单词本逻辑 (localStorage)
    function getNotebook() {
        const notebook = localStorage.getItem('my_notebook');
        return notebook ? JSON.parse(notebook) : [];
    }

    function saveToNotebook(wordData) {
        let notebook = getNotebook();
        // 避免重复添加
        if (!notebook.some(item => item.word.toLowerCase() === wordData.word.toLowerCase())) {
            notebook.unshift({
                word: wordData.word,
                phonetic: wordTitle.textContent,
                definition: wordData.meanings[0].definitions[0].definition,
                addedAt: new Date().getTime()
            });
            localStorage.setItem('my_notebook', JSON.stringify(notebook));
            updateSaveButtonState();
            renderNotebook();
        }
    }

    function removeFromNotebook(word) {
        let notebook = getNotebook();
        notebook = notebook.filter(item => item.word.toLowerCase() !== word.toLowerCase());
        localStorage.setItem('my_notebook', JSON.stringify(notebook));
        updateSaveButtonState();
        renderNotebook();
    }

    function updateSaveButtonState() {
        if (!currentWordData) return;
        const notebook = getNotebook();
        const isSaved = notebook.some(item => item.word.toLowerCase() === currentWordData.word.toLowerCase());
        
        if (isSaved) {
            saveWordBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                </svg>
                <span>已存入</span>
            `;
            saveWordBtn.classList.replace('bg-blue-600', 'bg-green-500');
            saveWordBtn.classList.replace('hover:bg-blue-700', 'hover:bg-green-600');
        } else {
            saveWordBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                <span>存入单词本</span>
            `;
            saveWordBtn.classList.replace('bg-green-500', 'bg-blue-600');
            saveWordBtn.classList.replace('hover:bg-green-600', 'hover:bg-blue-700');
        }
    }

    function renderNotebook() {
        const notebook = getNotebook();
        notebookCount.textContent = `共收藏了 ${notebook.length} 个单词`;
        
        if (notebook.length === 0) {
            notebookList.innerHTML = `
                <div class="py-12 text-center">
                    <p class="text-slate-400">单词本还是空的哦</p>
                </div>
            `;
            return;
        }

        notebookList.innerHTML = '';
        notebook.forEach(item => {
            const card = document.createElement('div');
            card.className = 'bg-slate-50 p-5 rounded-2xl border border-slate-100 hover:border-blue-200 transition-all group';
            card.innerHTML = `
                <div class="flex justify-between items-start mb-2">
                    <div>
                        <h4 class="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors cursor-pointer" onclick="window.searchFromNotebook('${item.word}')">${item.word}</h4>
                        <p class="text-sm text-blue-500 font-medium">${item.phonetic}</p>
                    </div>
                    <button class="text-slate-300 hover:text-red-500 transition-colors" onclick="window.deleteFromNotebook('${item.word}')">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                    </button>
                </div>
                <p class="text-slate-600 text-sm line-clamp-2">${item.definition}</p>
            `;
            notebookList.appendChild(card);
        });
    }

    // 暴露全局方法给 HTML onclick
    window.searchFromNotebook = (word) => {
        wordInput.value = word;
        searchWord(word);
        closeNotebook();
    };

    window.deleteFromNotebook = (word) => {
        if (confirm(`确定要从单词本中删除 "${word}" 吗？`)) {
            removeFromNotebook(word);
        }
    };

    function openNotebook() {
        notebookModal.classList.remove('hidden');
        setTimeout(() => {
            notebookContent.classList.remove('translate-x-full');
        }, 10);
        renderNotebook();
    }

    function closeNotebook() {
        notebookContent.classList.add('translate-x-full');
        setTimeout(() => {
            notebookModal.classList.add('hidden');
        }, 300);
    }

    // 事件监听
    searchBtn.addEventListener('click', () => searchWord(wordInput.value.trim()));
    wordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchWord(wordInput.value.trim());
    });

    playAudioBtn.addEventListener('click', () => {
        if (currentAudio) currentAudio.play();
    });

    notebookBtn.addEventListener('click', openNotebook);
    closeNotebookBtn.addEventListener('click', closeNotebook);
    notebookModal.addEventListener('click', (e) => {
        if (e.target === notebookModal) closeNotebook();
    });

    saveWordBtn.addEventListener('click', () => {
        if (currentWordData) {
            saveToNotebook(currentWordData);
        }
    });

    // 登录逻辑
    loginBtn.addEventListener('click', () => {
        const username = usernameInput.value.trim();
        if (username) {
            localStorage.setItem('dictionary_username', username);
            showApp(username);
        } else {
            alert('请输入用户名');
        }
    });

    // 退出登录逻辑
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('dictionary_username');
        location.reload(); // 刷新页面以重置状态
    });

    // 支持回车登录
    usernameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            loginBtn.click();
        }
    });

    // 检查是否已登录
    const savedUser = localStorage.getItem('dictionary_username');
    if (savedUser) {
        showApp(savedUser);
    }
});
