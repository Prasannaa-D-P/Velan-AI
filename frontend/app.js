/**
 * Velan AI - Voice Assistant Frontend Application
 * Real-time voice interaction with WebSocket support
 */

class VelanAI {
    constructor() {
        this.sessionId = this.generateSessionId();
        this.serverUrl = localStorage.getItem('serverUrl') || 'http://localhost:8000';
        this.wsUrl = this.serverUrl.replace('http', 'ws') + '/ws/' + this.sessionId;
        this.ws = null;
        this.isRecording = false;
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.currentLanguage = 'en';
        this.voiceResponseEnabled = localStorage.getItem('voiceResponse') !== 'false';
        this.autoPlayEnabled = localStorage.getItem('autoPlay') !== 'false';
        this.audioPlayer = null;
        this.audioQueue = [];
        this.isPlaying = false;

        this.languageNames = {
            'en': 'English',
            'ta': 'தமிழ்',
            'ml': 'മലയാളം',
            'te': 'తెలుగు',
            'kn': 'ಕನ್ನಡ',
            'hi': 'हिन्दी'
        };

        this.init();
    }

    generateSessionId() {
        return 'session-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    }

    init() {
        this.cacheElements();
        this.bindEvents();
        this.loadSettings();
        this.connectWebSocket();
        this.checkMicrophonePermission();
    }

    cacheElements() {
        this.elements = {
            welcomeScreen: document.getElementById('welcomeScreen'),
            messagesContainer: document.getElementById('messagesContainer'),
            messagesWrapper: document.getElementById('messagesWrapper'),
            textInput: document.getElementById('textInput'),
            sendBtn: document.getElementById('sendBtn'),
            micBtn: document.getElementById('micBtn'),
            voiceVisualizer: document.getElementById('voiceVisualizer'),
            languageIndicator: document.getElementById('languageIndicator'),
            connectionStatus: document.getElementById('connectionStatus'),
            settingsBtn: document.getElementById('settingsBtn'),
            settingsModal: document.getElementById('settingsModal'),
            closeSettings: document.getElementById('closeSettings'),
            voiceResponseToggle: document.getElementById('voiceResponseToggle'),
            autoPlayToggle: document.getElementById('autoPlayToggle'),
            serverUrlInput: document.getElementById('serverUrl'),
            saveSettings: document.getElementById('saveSettings'),
            clearChat: document.getElementById('clearChat'),
            audioPlayer: document.getElementById('audioPlayer')
        };
    }

    bindEvents() {
        // Text input events
        this.elements.textInput.addEventListener('input', () => this.handleInputChange());
        this.elements.textInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendTextMessage();
            }
        });

        // Send button
        this.elements.sendBtn.addEventListener('click', () => this.sendTextMessage());

        // Microphone button - hold to record
        this.elements.micBtn.addEventListener('mousedown', () => this.startRecording());
        this.elements.micBtn.addEventListener('mouseup', () => this.stopRecording());
        this.elements.micBtn.addEventListener('mouseleave', () => {
            if (this.isRecording) this.stopRecording();
        });

        // Touch events for mobile
        this.elements.micBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.startRecording();
        });
        this.elements.micBtn.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.stopRecording();
        });

        // Quick actions
        document.querySelectorAll('.quick-action').forEach(btn => {
            btn.addEventListener('click', () => {
                const message = btn.dataset.message;
                if (message) {
                    this.elements.textInput.value = message;
                    this.sendTextMessage();
                }
            });
        });

        // Settings modal
        this.elements.settingsBtn.addEventListener('click', () => this.openSettings());
        this.elements.closeSettings.addEventListener('click', () => this.closeSettingsModal());
        this.elements.settingsModal.addEventListener('click', (e) => {
            if (e.target === this.elements.settingsModal) this.closeSettingsModal();
        });
        this.elements.saveSettings.addEventListener('click', () => this.saveSettingsHandler());
        this.elements.clearChat.addEventListener('click', () => this.clearChatHistory());

        // Audio player events
        this.elements.audioPlayer.addEventListener('ended', () => this.onAudioEnded());
    }

    loadSettings() {
        this.elements.voiceResponseToggle.checked = this.voiceResponseEnabled;
        this.elements.autoPlayToggle.checked = this.autoPlayEnabled;
        this.elements.serverUrlInput.value = this.serverUrl;
    }

    // ============== WebSocket Connection ==============

    connectWebSocket() {
        this.updateConnectionStatus('connecting');

        try {
            this.ws = new WebSocket(this.wsUrl);

            this.ws.onopen = () => {
                console.log('WebSocket connected');
                this.updateConnectionStatus('connected');
            };

            this.ws.onmessage = (event) => {
                const data = JSON.parse(event.data);
                this.handleWebSocketMessage(data);
            };

            this.ws.onerror = (error) => {
                console.error('WebSocket error:', error);
                this.updateConnectionStatus('disconnected');
            };

            this.ws.onclose = () => {
                console.log('WebSocket closed');
                this.updateConnectionStatus('disconnected');
                // Auto reconnect after 3 seconds
                setTimeout(() => this.connectWebSocket(), 3000);
            };
        } catch (error) {
            console.error('Failed to connect WebSocket:', error);
            this.updateConnectionStatus('disconnected');
        }
    }

    handleWebSocketMessage(data) {
        switch (data.type) {
            case 'transcription':
                // User's speech was transcribed
                this.addMessage(data.text, 'user', data.language);
                this.updateLanguage(data.language);
                this.showTypingIndicator();
                break;

            case 'response':
                // AI response received
                this.hideTypingIndicator();
                this.addMessage(data.text, 'assistant', data.language, data.audio);
                this.updateLanguage(data.language);

                if (this.autoPlayEnabled && data.audio) {
                    this.playAudio(data.audio);
                }
                break;

            case 'error':
                this.hideTypingIndicator();
                this.showError(data.message);
                break;

            case 'pong':
                // Keepalive response
                break;
        }
    }

    updateConnectionStatus(status) {
        const statusEl = this.elements.connectionStatus;
        statusEl.classList.remove('connected', 'connecting', 'disconnected');
        statusEl.classList.add(status, 'visible');

        const textEl = statusEl.querySelector('.status-text');
        const texts = {
            'connected': 'Connected',
            'connecting': 'Connecting...',
            'disconnected': 'Disconnected'
        };
        textEl.textContent = texts[status];

        // Hide after 3 seconds if connected
        if (status === 'connected') {
            setTimeout(() => statusEl.classList.remove('visible'), 3000);
        }
    }

    // ============== Voice Recording ==============

    async checkMicrophonePermission() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach(track => track.stop());
            console.log('Microphone permission granted');
        } catch (error) {
            console.error('Microphone permission denied:', error);
            this.elements.micBtn.disabled = true;
            this.elements.micBtn.title = 'Microphone access denied';
        }
    }

    async startRecording() {
        if (this.isRecording) return;

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    channelCount: 1,
                    sampleRate: 16000,
                    echoCancellation: true,
                    noiseSuppression: true
                }
            });

            // Use AudioContext to record in a format Whisper can process
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)({
                sampleRate: 16000
            });

            this.audioSource = this.audioContext.createMediaStreamSource(stream);
            this.audioProcessor = this.audioContext.createScriptProcessor(4096, 1, 1);
            this.audioChunks = [];

            this.audioProcessor.onaudioprocess = (e) => {
                const channelData = e.inputBuffer.getChannelData(0);
                // Copy the data since it's reused
                this.audioChunks.push(new Float32Array(channelData));
            };

            this.audioSource.connect(this.audioProcessor);
            this.audioProcessor.connect(this.audioContext.destination);

            this.currentStream = stream;
            this.isRecording = true;

            // Update UI
            this.elements.micBtn.classList.add('recording');
            this.elements.voiceVisualizer.classList.add('active');

        } catch (error) {
            console.error('Failed to start recording:', error);
            this.showError('Could not access microphone');
        }
    }

    stopRecording() {
        if (!this.isRecording) return;

        // Stop audio processing
        if (this.audioProcessor) {
            this.audioProcessor.disconnect();
            this.audioSource.disconnect();
        }

        if (this.currentStream) {
            this.currentStream.getTracks().forEach(track => track.stop());
        }

        // Convert float32 chunks to WAV
        const wavBlob = this.createWavBlob(this.audioChunks, 16000);
        this.sendAudioToServer(wavBlob);

        this.isRecording = false;

        // Update UI
        this.elements.micBtn.classList.remove('recording');
        this.elements.voiceVisualizer.classList.remove('active');
    }

    createWavBlob(chunks, sampleRate) {
        // Flatten all audio chunks
        const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
        const audioData = new Float32Array(totalLength);
        let offset = 0;
        for (const chunk of chunks) {
            audioData.set(chunk, offset);
            offset += chunk.length;
        }

        // Convert to 16-bit PCM
        const pcmData = new Int16Array(audioData.length);
        for (let i = 0; i < audioData.length; i++) {
            const s = Math.max(-1, Math.min(1, audioData[i]));
            pcmData[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }

        // Create WAV file
        const wavHeader = this.createWavHeader(pcmData.length * 2, sampleRate, 1, 16);
        const wavBlob = new Blob([wavHeader, pcmData], { type: 'audio/wav' });
        return wavBlob;
    }

    createWavHeader(dataLength, sampleRate, numChannels, bitsPerSample) {
        const buffer = new ArrayBuffer(44);
        const view = new DataView(buffer);

        // RIFF header
        this.writeString(view, 0, 'RIFF');
        view.setUint32(4, 36 + dataLength, true);
        this.writeString(view, 8, 'WAVE');

        // fmt chunk
        this.writeString(view, 12, 'fmt ');
        view.setUint32(16, 16, true); // chunk size
        view.setUint16(20, 1, true); // PCM format
        view.setUint16(22, numChannels, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * numChannels * bitsPerSample / 8, true);
        view.setUint16(32, numChannels * bitsPerSample / 8, true);
        view.setUint16(34, bitsPerSample, true);

        // data chunk
        this.writeString(view, 36, 'data');
        view.setUint32(40, dataLength, true);

        return buffer;
    }

    writeString(view, offset, string) {
        for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
        }
    }

    async sendAudioToServer(audioBlob) {
        // Convert to base64 and send via WebSocket
        const reader = new FileReader();
        reader.onload = () => {
            const base64Audio = reader.result.split(',')[1];

            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                this.ws.send(JSON.stringify({
                    type: 'audio',
                    data: base64Audio
                }));
            } else {
                // Fallback to REST API
                this.sendAudioViaREST(audioBlob);
            }
        };
        reader.readAsDataURL(audioBlob);
    }

    async sendAudioViaREST(audioBlob) {
        try {
            const formData = new FormData();
            formData.append('audio', audioBlob, 'recording.webm');
            formData.append('session_id', this.sessionId);
            formData.append('return_audio', this.voiceResponseEnabled.toString());

            const response = await fetch(`${this.serverUrl}/api/voice`, {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                this.addMessage(data.user_text, 'user', data.language);
                this.addMessage(data.response_text, 'assistant', data.language, data.audio_base64);
                this.updateLanguage(data.language);

                if (this.autoPlayEnabled && data.audio_base64) {
                    this.playAudio(data.audio_base64);
                }
            } else {
                this.showError(data.error || 'Failed to process audio');
            }
        } catch (error) {
            console.error('REST API error:', error);
            this.showError('Connection error. Please try again.');
        }
    }

    // ============== Text Messages ==============

    handleInputChange() {
        const hasText = this.elements.textInput.value.trim().length > 0;
        this.elements.sendBtn.disabled = !hasText;
    }

    async sendTextMessage() {
        const text = this.elements.textInput.value.trim();
        if (!text) return;

        // Clear input
        this.elements.textInput.value = '';
        this.elements.sendBtn.disabled = true;

        // Show welcome screen or messages
        this.showMessages();

        // Add user message
        this.addMessage(text, 'user');

        // Show typing indicator
        this.showTypingIndicator();

        // Send via WebSocket or REST
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({
                type: 'text',
                data: text
            }));
        } else {
            // Fallback to REST API
            this.sendTextViaREST(text);
        }
    }

    async sendTextViaREST(text) {
        try {
            const formData = new FormData();
            formData.append('message', text);
            formData.append('session_id', this.sessionId);

            const response = await fetch(`${this.serverUrl}/api/chat`, {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            this.hideTypingIndicator();

            if (data.success) {
                // Generate TTS for the response
                let audioBase64 = null;
                if (this.voiceResponseEnabled) {
                    audioBase64 = await this.generateTTS(data.response, data.language);
                }

                this.addMessage(data.response, 'assistant', data.language, audioBase64);
                this.updateLanguage(data.language);

                if (this.autoPlayEnabled && audioBase64) {
                    this.playAudio(audioBase64);
                }
            } else {
                this.showError('Failed to get response');
            }
        } catch (error) {
            console.error('REST API error:', error);
            this.hideTypingIndicator();
            this.showError('Connection error. Please try again.');
        }
    }

    async generateTTS(text, language) {
        try {
            const formData = new FormData();
            formData.append('text', text);
            formData.append('language', language || 'en');

            const response = await fetch(`${this.serverUrl}/api/tts`, {
                method: 'POST',
                body: formData
            });

            if (response.ok) {
                const audioBlob = await response.blob();
                return await this.blobToBase64(audioBlob);
            }
        } catch (error) {
            console.error('TTS error:', error);
        }
        return null;
    }

    blobToBase64(blob) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.readAsDataURL(blob);
        });
    }

    // ============== UI Updates ==============

    showMessages() {
        this.elements.welcomeScreen.classList.add('hidden');
        this.elements.messagesContainer.classList.add('active');
    }

    addMessage(text, role, language = null, audioBase64 = null) {
        this.showMessages();

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;

        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const langName = language ? this.languageNames[language] : null;

        const avatarContent = role === 'user'
            ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>'
            : '<img src="https://pub-141831e61e69445289222976a15b6fb3.r2.dev/Image_to_url_V2/IMG_20251207_114151-removebg-preview-imagetourl.cloud-1769810921026-pzpnpt.png" alt="Velan">';

        let audioButton = '';
        if (role === 'assistant' && audioBase64) {
            audioButton = `
                <button class="audio-btn" data-audio="${audioBase64}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polygon points="5 3 19 12 5 21 5 3"/>
                    </svg>
                    <span>Play</span>
                </button>
            `;
        }

        messageDiv.innerHTML = `
            <div class="message-avatar">${avatarContent}</div>
            <div class="message-content">
                <div class="message-bubble">${this.escapeHtml(text)}</div>
                ${audioButton}
                <div class="message-meta">
                    ${langName ? `<span class="message-lang">${langName}</span>` : ''}
                    <span class="message-time">${time}</span>
                </div>
            </div>
        `;

        // Add audio button click handler
        const audioBtnEl = messageDiv.querySelector('.audio-btn');
        if (audioBtnEl) {
            audioBtnEl.addEventListener('click', () => {
                this.playAudio(audioBtnEl.dataset.audio);
            });
        }

        this.elements.messagesWrapper.appendChild(messageDiv);
        this.scrollToBottom();
    }

    showTypingIndicator() {
        const existingIndicator = document.querySelector('.typing-message');
        if (existingIndicator) return;

        const messageDiv = document.createElement('div');
        messageDiv.className = 'message assistant typing-message';
        messageDiv.innerHTML = `
            <div class="message-avatar">
                <img src="https://pub-141831e61e69445289222976a15b6fb3.r2.dev/Image_to_url_V2/IMG_20251207_114151-removebg-preview-imagetourl.cloud-1769810921026-pzpnpt.png" alt="Velan">
            </div>
            <div class="message-content">
                <div class="message-bubble">
                    <div class="typing-indicator">
                        <div class="typing-dot"></div>
                        <div class="typing-dot"></div>
                        <div class="typing-dot"></div>
                    </div>
                </div>
            </div>
        `;

        this.elements.messagesWrapper.appendChild(messageDiv);
        this.scrollToBottom();
    }

    hideTypingIndicator() {
        const indicator = document.querySelector('.typing-message');
        if (indicator) indicator.remove();
    }

    showError(message) {
        this.addMessage(message, 'assistant');
    }

    updateLanguage(langCode) {
        if (!langCode) return;

        this.currentLanguage = langCode;
        const langText = this.elements.languageIndicator.querySelector('.lang-text');
        langText.textContent = this.languageNames[langCode] || 'English';
    }

    scrollToBottom() {
        this.elements.messagesContainer.scrollTop = this.elements.messagesContainer.scrollHeight;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // ============== Audio Playback ==============

    playAudio(base64Audio) {
        if (!base64Audio) return;

        const audioUrl = `data:audio/mp3;base64,${base64Audio}`;
        this.elements.audioPlayer.src = audioUrl;
        this.elements.audioPlayer.play().catch(err => {
            console.error('Audio playback error:', err);
        });

        // Update button states
        document.querySelectorAll('.audio-btn').forEach(btn => {
            btn.classList.remove('playing');
        });

        const currentBtn = document.querySelector(`.audio-btn[data-audio="${base64Audio}"]`);
        if (currentBtn) {
            currentBtn.classList.add('playing');
            currentBtn.querySelector('span').textContent = 'Playing...';
        }
    }

    onAudioEnded() {
        document.querySelectorAll('.audio-btn').forEach(btn => {
            btn.classList.remove('playing');
            btn.querySelector('span').textContent = 'Play';
        });
    }

    // ============== Settings ==============

    openSettings() {
        this.elements.settingsModal.classList.add('active');
    }

    closeSettingsModal() {
        this.elements.settingsModal.classList.remove('active');
    }

    saveSettingsHandler() {
        this.voiceResponseEnabled = this.elements.voiceResponseToggle.checked;
        this.autoPlayEnabled = this.elements.autoPlayToggle.checked;
        const newServerUrl = this.elements.serverUrlInput.value.trim();

        localStorage.setItem('voiceResponse', this.voiceResponseEnabled);
        localStorage.setItem('autoPlay', this.autoPlayEnabled);

        if (newServerUrl !== this.serverUrl) {
            this.serverUrl = newServerUrl;
            localStorage.setItem('serverUrl', this.serverUrl);
            this.wsUrl = this.serverUrl.replace('http', 'ws') + '/ws/' + this.sessionId;

            // Reconnect WebSocket
            if (this.ws) {
                this.ws.close();
            }
            this.connectWebSocket();
        }

        this.closeSettingsModal();
    }

    clearChatHistory() {
        this.elements.messagesWrapper.innerHTML = '';
        this.elements.welcomeScreen.classList.remove('hidden');
        this.elements.messagesContainer.classList.remove('active');
        this.sessionId = this.generateSessionId();
        this.closeSettingsModal();
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.velanAI = new VelanAI();
});
