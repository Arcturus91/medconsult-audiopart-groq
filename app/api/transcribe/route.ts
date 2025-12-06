import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import { TranscriptionSegment } from '@/types/transcription';

// Initialize Groq client only when needed (not at build time)
function getGroqClient() {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY environment variable is not set');
  }
  return new Groq({
    apiKey: process.env.GROQ_API_KEY,
  });
}

export async function POST(request: NextRequest) {
  try {
    // Get Groq client instance at runtime
    const groq = getGroqClient();

    const formData = await request.formData();
    const audioFile = formData.get('audio') as File;

    if (!audioFile) {
      return NextResponse.json(
        { error: 'No audio file provided' },
        { status: 400 }
      );
    }

    // Convert File to Buffer for Groq SDK
    const arrayBuffer = await audioFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Create a new File object with the buffer
    const file = new File([buffer], audioFile.name, {
      type: audioFile.type,
    });

    // Transcribe using Groq's Whisper model
    const transcription = await groq.audio.transcriptions.create({
      file: file,
      model: 'whisper-large-v3-turbo',
      response_format: 'verbose_json',
      temperature: 0,
      language: 'en', // Improves accuracy and latency
    });

    // Type assertion for the response
    const segments = (transcription as any).segments as TranscriptionSegment[];

    return NextResponse.json({
      segments: segments || [],
      fullText: transcription.text,
    });
  } catch (error: any) {
    console.error('Transcription error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to transcribe audio' },
      { status: 500 }
    );
  }
}
