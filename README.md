# Groq Audio Transcription with Next.js

A Next.js application that provides real-time audio transcription using Groq's Whisper API. This application records audio in 10-second intervals, transcribes it using Groq's ultra-fast Whisper model, and displays the transcription organized by 10-second segments.

## Features

- 🎤 **Real-time Audio Recording**: Capture audio directly from your browser
- ⚡ **Fast Transcription**: Powered by Groq's whisper-large-v3-turbo model
- 📊 **10-Second Segment Analysis**: Automatically groups transcriptions into 10-second intervals
- 📝 **Full Transcription Storage**: Maintains complete transcription history
- 🎯 **Quality Monitoring**: Leverages Groq's metadata for transcription quality assessment
- 💾 **Export Capability**: Copy full transcription to clipboard

## How It Works

1. **Audio Capture**: Records audio from your microphone in the browser
2. **10-Second Processing**: Sends audio chunks to Groq API every 10 seconds
3. **Transcription**: Groq's Whisper model transcribes the audio with timestamps
4. **Segment Grouping**: Groups transcription segments by 10-second intervals for easy analysis
5. **Display**: Shows both segmented and full transcription in real-time

### Transcription Response Format

The application uses Groq's `verbose_json` format, which provides detailed segments:

```json
{
  "id": 0,
  "seek": 0,
  "start": 0,
  "end": 3.36,
  "text": " Hola, hola, hola, hola, hola, hola",
  "tokens": [50365, 22637, 11, 4091, 64, ...],
  "temperature": 0,
  "avg_logprob": -0.21889465,
  "compression_ratio": 1.425,
  "no_speech_prob": 1.4885575e-10
}
```

The application uses the `start` and `end` timestamps to concatenate text into 10-second groupings while maintaining the full transcription.

## Prerequisites

- Node.js 18+ installed
- A Groq API key (get one at [https://console.groq.com](https://console.groq.com))
- Modern browser with microphone access

## Installation

1. **Clone the repository**:
   ```bash
   git clone <your-repo-url>
   cd medconsult-audiopart-groq
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:

   Create a `.env.local` file in the root directory:
   ```bash
   cp .env.local.example .env.local
   ```

   Edit `.env.local` and add your Groq API key:
   ```env
   GROQ_API_KEY=your_groq_api_key_here
   ```

   To get a Groq API key:
   - Visit [https://console.groq.com](https://console.groq.com)
   - Sign up or log in
   - Navigate to API Keys section
   - Create a new API key

## Usage

1. **Start the development server**:
   ```bash
   npm run dev
   ```

2. **Open your browser**:
   Navigate to [http://localhost:3000](http://localhost:3000)

3. **Grant microphone permission**:
   Your browser will ask for microphone access - click "Allow"

4. **Start recording**:
   - Click "Start Recording" button
   - Speak into your microphone
   - The app will transcribe audio every 10 seconds

5. **View transcriptions**:
   - **10-Second Segments**: See transcriptions grouped by time intervals
   - **Full Transcription**: View the complete transcription below
   - **Copy**: Use the "Copy to Clipboard" button to export your transcription

6. **Stop recording**:
   Click "Stop Recording" when finished

## Project Structure

```
medconsult-audiopart-groq/
├── app/
│   ├── api/
│   │   └── transcribe/
│   │       └── route.ts          # Server-side API endpoint for Groq
│   ├── components/
│   │   └── AudioRecorder.tsx     # Client-side audio recording component
│   ├── globals.css               # Global styles
│   ├── layout.tsx                # Root layout
│   └── page.tsx                  # Main page
├── types/
│   └── transcription.ts          # TypeScript type definitions
├── .env.local.example            # Environment variables template
├── next.config.mjs               # Next.js configuration
├── tailwind.config.ts            # Tailwind CSS configuration
├── tsconfig.json                 # TypeScript configuration
└── package.json                  # Project dependencies
```

## Technical Details

### Client-Side (`AudioRecorder.tsx`)

- Uses Web Audio API's `MediaRecorder` to capture audio
- Records in 10-second intervals (optimized for Groq's billing)
- Sends audio as WebM format to the API
- Groups transcription segments by 10-second intervals
- Maintains full transcription state across all recordings

### Server-Side (`app/api/transcribe/route.ts`)

- Next.js API route handler
- Receives audio file uploads
- Integrates with Groq SDK
- Uses `whisper-large-v3-turbo` model for fastest transcription
- Returns detailed segment information with timestamps

### Groq API Configuration

```typescript
{
  model: 'whisper-large-v3-turbo',  // Fast, multilingual model
  response_format: 'verbose_json',   // Get detailed segments
  temperature: 0,                    // Deterministic output
  language: 'en'                     // Improves accuracy and latency
}
```

## Supported Audio Formats

- WebM (default for browser recording)
- WAV, MP3, MP4, MPEG, MPGA, M4A, OGG, FLAC

## Limitations

- **File Size**: 25 MB (free tier), 100 MB (dev tier)
- **Minimum Billed Length**: 10 seconds per request
- **Browser Support**: Requires modern browser with MediaRecorder API

## Performance

- Groq's whisper-large-v3-turbo provides **216x real-time speed**
- Near-instant transcription results
- Optimized 10-second chunking for continuous recording

## Troubleshooting

### Microphone not working
- Ensure you've granted microphone permissions in your browser
- Check browser console for errors
- Try a different browser (Chrome/Edge recommended)

### Transcription errors
- Verify your Groq API key is correct in `.env.local`
- Check that you have sufficient API credits
- Ensure audio is clear and at least 10 seconds long

### No segments appearing
- Check browser console for API errors
- Verify network connection
- Ensure the API route is accessible

## Build for Production

```bash
npm run build
npm start
```

## Technologies Used

- **Next.js 15**: React framework with App Router
- **TypeScript**: Type-safe development
- **Groq SDK**: AI inference platform
- **Tailwind CSS**: Utility-first styling
- **Web Audio API**: Browser audio recording

## API Documentation

For more details on Groq's Speech-to-Text API:
- [Groq Speech-to-Text Docs](https://console.groq.com/docs/speech-to-text)
- [Whisper Model Guide](https://console.groq.com/docs/model/whisper-large-v3-turbo)

## License

ISC

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
