# Velan AI - Voice Assistant for Farmers 🌾🤖

<p align="center">
  <img src="https://pub-141831e61e69445289222976a15b6fb3.r2.dev/Image_to_url_V2/IMG_20251207_114151-removebg-preview-imagetourl.cloud-1769810921026-pzpnpt.png" alt="Velan AI Logo" width="150">
</p>

<p align="center">
  <strong>Your trusted farming companion that speaks your language</strong>
</p>

<p align="center">
  A production-grade, multilingual voice assistant designed for farmers and dairy farm owners. Built with state-of-the-art AI models from Google and OpenAI.
</p>

---

## ✨ Features

- 🎤 **Voice Interaction**: Speak naturally and get voice responses
- 🌐 **6 Indian Languages**: English, Tamil, Hindi, Telugu, Malayalam, Kannada
- 🔍 **Automatic Language Detection**: Responds in your language
- ⚡ **Real-time WebSocket**: Instant communication
- ❤️ **Emotion-Aware**: Understands and responds to farmer concerns
- 📴 **Offline-Capable STT**: Whisper runs locally
- 💬 **Local Slang Support**: Uses friendly village expressions

## 🛠️ Tech Stack

| Component | Technology |
|-----------|------------|
| Speech-to-Text | OpenAI Whisper (local) |
| LLM | Google Gemini 2.0 Flash |
| Text-to-Speech | Microsoft Edge TTS (free) |
| Backend | FastAPI + WebSockets |
| Frontend | Vanilla JS + CSS |

## 🚀 Quick Start

### Prerequisites

- Python 3.10 or higher
- Windows OS (for .bat scripts) or adapt commands for Linux/Mac
- A Google Gemini API key (free tier available)

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/velan-ai.git
cd velan-ai
```

### 2. Install Dependencies

**Windows:**
```bash
install.bat
```

**Manual Installation:**
```bash
cd backend
python -m venv venv
venv\Scripts\activate  # On Windows
# source venv/bin/activate  # On Linux/Mac
pip install -r requirements.txt
```

### 3. Configure API Key

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Create a free API key
3. Copy `backend/.env.example` to `backend/.env`
4. Add your API key:
   ```env
   GEMINI_API_KEY=your_api_key_here
   ```

### 4. Start the Server

**Windows:**
```bash
start_server.bat
```

**Manual:**
```bash
cd backend
venv\Scripts\activate
python main.py
```

The server will start at `http://localhost:8000`

### 5. Open the App

Open `http://localhost:8000` in your browser, or open `frontend/index.html` directly.

## 📡 API Endpoints

### REST API

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Serves the frontend |
| `/api/health` | GET | Detailed status |
| `/api/chat` | POST | Text chat |
| `/api/voice` | POST | Voice chat (audio in/out) |
| `/api/tts` | POST | Text to speech |
| `/api/stt` | POST | Speech to text |

### WebSocket

Connect to `/ws/{session_id}` for real-time communication.

**Send:**
```json
{"type": "audio", "data": "<base64_audio>"}
{"type": "text", "data": "Hello"}
```

**Receive:**
```json
{"type": "transcription", "text": "...", "language": "en"}
{"type": "response", "text": "...", "audio": "<base64>", "language": "en"}
```

## 🌱 Supported Domains

- 🌾 Crop farming and plant care
- 🐄 Dairy farming and cattle care
- 🍄 Mushroom cultivation
- 💰 Agricultural market prices

## 📁 Project Structure

```
velan-ai/
├── backend/
│   ├── main.py              # FastAPI server
│   ├── config.py            # Configuration
│   ├── persona.py           # AI persona/system prompt
│   ├── requirements.txt     # Python dependencies
│   ├── .env.example         # Environment template
│   └── services/
│       ├── speech_to_text.py    # Whisper STT
│       ├── text_to_speech.py    # Edge TTS
│       ├── llm_service.py       # Gemini LLM
│       └── language_detector.py # Language detection
├── frontend/
│   ├── index.html           # Main page
│   ├── styles.css           # Premium styling
│   └── app.js               # Application logic
├── install.bat              # Installation script (Windows)
├── start_server.bat         # Startup script (Windows)
├── LICENSE                  # MIT License
└── README.md                # This file
```

## ⚙️ Configuration Options

Edit `backend/.env`:

```env
# Required: Your Gemini API key
GEMINI_API_KEY=your_key_here

# Whisper model size (tiny, base, small, medium, large)
# Larger = more accurate but slower
WHISPER_MODEL=base

# Server settings
HOST=0.0.0.0
PORT=8000
DEBUG=false
```

## 🗣️ Language Support

| Code | Language | TTS Voice |
|------|----------|-----------|
| en | English | en-IN-NeerjaNeural |
| ta | Tamil | ta-IN-PallaviNeural |
| hi | Hindi | hi-IN-SwaraNeural |
| te | Telugu | te-IN-ShrutiNeural |
| ml | Malayalam | ml-IN-SobhanaNeural |
| kn | Kannada | kn-IN-SapnaNeural |

## 🛡️ Safety Guidelines

The assistant follows strict safety rules:
- ❌ No pesticide/chemical dosages
- ❌ No veterinary medical advice
- ❌ No guaranteed profit promises
- ✅ Recommends professionals when needed
- ✅ Honest about uncertainty

## 🔧 Troubleshooting

### Microphone not working
- Check browser permissions
- Use HTTPS or localhost
- Try a different browser (Chrome recommended)

### WebSocket connection fails
- Ensure server is running
- Check firewall settings
- Verify server URL in settings

### Slow first response
- Whisper model is loading (first time)
- Subsequent responses are faster

### "Quota Exceeded" error
- Wait 60 seconds (free tier limit)
- Consider upgrading your API key tier

## 📄 License

MIT License - Free for personal and commercial use.

## 🙏 Credits

- [OpenAI Whisper](https://github.com/openai/whisper) for speech recognition
- [Google Gemini](https://ai.google.dev/) for conversational AI
- [Microsoft Edge TTS](https://github.com/rany2/edge-tts) for voice synthesis

---

<p align="center">
  Made with ❤️ for Indian Farmers
</p>
