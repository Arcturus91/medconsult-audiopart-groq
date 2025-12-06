'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { TranscriptionSegment, SegmentGroup } from '@/types/transcription';

export default function AudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [segmentGroups, setSegmentGroups] = useState<SegmentGroup[]>([]);
  const [fullTranscription, setFullTranscription] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingStartTimeRef = useRef<number>(0);
  const intervalIdRef = useRef<NodeJS.Timeout | null>(null);

  // Group segments by 10-second intervals
  const groupSegmentsByTime = useCallback(
    (segments: TranscriptionSegment[]): SegmentGroup[] => {
      const groups: SegmentGroup[] = [];
      const INTERVAL = 10; // 10 seconds

      segments.forEach((segment) => {
        const groupIndex = Math.floor(segment.start / INTERVAL);
        const startTime = groupIndex * INTERVAL;
        const endTime = (groupIndex + 1) * INTERVAL;

        let group = groups.find((g) => g.startTime === startTime);

        if (!group) {
          group = {
            startTime,
            endTime,
            text: '',
            segments: [],
          };
          groups.push(group);
        }

        group.segments.push(segment);
        group.text += segment.text;
      });

      return groups.sort((a, b) => a.startTime - b.startTime);
    },
    []
  );

  // Send audio chunk to API for transcription
  const transcribeAudioChunk = useCallback(
    async (audioBlob: Blob) => {
      setIsProcessing(true);
      setError(null);

      try {
        const formData = new FormData();
        const audioFile = new File([audioBlob], 'audio.webm', {
          type: 'audio/webm',
        });
        formData.append('audio', audioFile);

        const response = await fetch('/api/transcribe', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          throw new Error('Transcription failed');
        }

        const data = await response.json();

        if (data.segments && data.segments.length > 0) {
          // Group new segments by 10-second intervals
          const newGroups = groupSegmentsByTime(data.segments);

          // Merge with existing groups
          setSegmentGroups((prev) => {
            const merged = [...prev];
            newGroups.forEach((newGroup) => {
              const existingIndex = merged.findIndex(
                (g) => g.startTime === newGroup.startTime
              );
              if (existingIndex >= 0) {
                // Merge texts if group already exists
                merged[existingIndex].text += ' ' + newGroup.text;
                merged[existingIndex].segments.push(...newGroup.segments);
              } else {
                merged.push(newGroup);
              }
            });
            return merged.sort((a, b) => a.startTime - b.startTime);
          });

          // Update full transcription
          setFullTranscription((prev) => {
            const newText = prev ? prev + ' ' + data.fullText : data.fullText;
            return newText.trim();
          });
        }
      } catch (err: any) {
        console.error('Transcription error:', err);
        setError(err.message || 'Failed to transcribe audio');
      } finally {
        setIsProcessing(false);
      }
    },
    [groupSegmentsByTime]
  );

  // Process accumulated audio chunks
  const processAudioChunks = useCallback(() => {
    if (audioChunksRef.current.length > 0) {
      const audioBlob = new Blob(audioChunksRef.current, {
        type: 'audio/webm',
      });

      // Validate blob size before sending
      if (audioBlob.size > 0) {
        console.log('Processing audio chunk:', audioBlob.size, 'bytes');
        transcribeAudioChunk(audioBlob);
      } else {
        console.warn('Skipping empty audio chunk');
      }
    }
  }, [transcribeAudioChunk]);

  // Start recording
  const startRecording = async () => {
    try {
      setError(null);
      setSegmentGroups([]);
      setFullTranscription('');

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);

      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      recordingStartTimeRef.current = Date.now();

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          console.log('Data available:', event.data.size, 'bytes');
          audioChunksRef.current.push(event.data);
        }
      };

      // Process audio every 10 seconds (Groq's minimum billed length)
      intervalIdRef.current = setInterval(() => {
        if (mediaRecorder.state === 'recording') {
          // Request current data from the recorder
          mediaRecorder.requestData();

          // Process after a short delay to ensure data is available
          setTimeout(() => {
            if (audioChunksRef.current.length > 0) {
              processAudioChunks();
              // Clear chunks for next interval
              audioChunksRef.current = [];
            }
          }, 200);
        }
      }, 10000); // 10 seconds (optimal for Groq's billing)

      // Start recording with 1-second timeslice to ensure data capture
      mediaRecorder.start(1000);
      setIsRecording(true);
    } catch (err: any) {
      console.error('Error starting recording:', err);
      setError('Failed to access microphone. Please grant permission.');
    }
  };

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();

      // Process any remaining audio chunks
      setTimeout(() => {
        processAudioChunks();
      }, 500);

      // Stop all tracks
      const stream = mediaRecorderRef.current.stream;
      stream.getTracks().forEach((track) => track.stop());
    }

    if (intervalIdRef.current) {
      clearInterval(intervalIdRef.current);
      intervalIdRef.current = null;
    }

    setIsRecording(false);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalIdRef.current) {
        clearInterval(intervalIdRef.current);
      }
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.stream
          .getTracks()
          .forEach((track) => track.stop());
      }
    };
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-3xl font-bold mb-6 text-gray-800">
          Groq Audio Transcription
        </h1>

        <div className="flex gap-4 mb-6">
          <button
            onClick={startRecording}
            disabled={isRecording || isProcessing}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {isRecording ? 'Recording...' : 'Start Recording'}
          </button>

          <button
            onClick={stopRecording}
            disabled={!isRecording}
            className="px-6 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            Stop Recording
          </button>
        </div>

        {isProcessing && (
          <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-blue-800">Processing transcription...</p>
          </div>
        )}

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">{error}</p>
          </div>
        )}
      </div>

      {/* 10-Second Segment Groups */}
      {segmentGroups.length > 0 && (
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4 text-gray-800">
            10-Second Segments Analysis
          </h2>
          <div className="space-y-4">
            {segmentGroups.map((group, index) => (
              <div
                key={index}
                className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-blue-600">
                    {formatTime(group.startTime)} - {formatTime(group.endTime)}
                  </span>
                  <span className="text-xs text-gray-500">
                    {group.segments.length} segment(s)
                  </span>
                </div>
                <p className="text-gray-800">{group.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full Transcription */}
      {fullTranscription && (
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4 text-gray-800">
            Full Transcription
          </h2>
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <p className="text-gray-800 whitespace-pre-wrap leading-relaxed">
              {fullTranscription}
            </p>
          </div>
          <button
            onClick={() => {
              navigator.clipboard.writeText(fullTranscription);
              alert('Transcription copied to clipboard!');
            }}
            className="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors"
          >
            Copy to Clipboard
          </button>
        </div>
      )}
    </div>
  );
}
