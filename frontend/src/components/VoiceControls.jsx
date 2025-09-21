import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Volume2,
  VolumeX,
  Loader,
  Play,
  Pause,
  RotateCcw,
  Headphones
} from 'lucide-react';
import axios from 'axios';
import io from 'socket.io-client';

const VoiceControls = ({ onVoiceMessage, isActive, language = 'en', sessionId }) => {
  const { t } = useTranslation();
  const [isRecording, setIsRecording] = useState(false);
  const [isInCall, setIsInCall] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [recordingTime, setRecordingTime] = useState(0);
  const [currentCall, setCurrentCall] = useState(null);
  const [transcription, setTranscription] = useState('');
  const [error, setError] = useState(null);
  const [permissionGranted, setPermissionGranted] = useState(false);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const socketRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const microphoneRef = useRef(null);

  const API_BASE_URL = 'http://localhost:5000/api/chatbot';

  useEffect(() => {
    checkMicrophonePermission();
    return () => {
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (isRecording) {
      startTimer();
    } else {
      stopTimer();
    }
  }, [isRecording]);

  const checkMicrophonePermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setPermissionGranted(true);
      stream.getTracks().forEach(track => track.stop());
    } catch (error) {
      console.error('Microphone permission denied:', error);
      setError('Microphone access is required for voice features');
      setPermissionGranted(false);
    }
  };

  const startTimer = () => {
    timerRef.current = setInterval(() => {
      setRecordingTime(prev => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecordingTime(0);
  };

  const setupAudioVisualization = (stream) => {
    try {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      analyserRef.current = audioContextRef.current.createAnalyser();
      microphoneRef.current = audioContextRef.current.createMediaStreamSource(stream);

      analyserRef.current.fftSize = 256;
      microphoneRef.current.connect(analyserRef.current);

      const bufferLength = analyserRef.current.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateAudioLevel = () => {
        if (analyserRef.current && isRecording) {
          analyserRef.current.getByteFrequencyData(dataArray);
          const average = dataArray.reduce((sum, value) => sum + value, 0) / bufferLength;
          setAudioLevel(average);
          requestAnimationFrame(updateAudioLevel);
        }
      };

      updateAudioLevel();
    } catch (error) {
      console.error('Failed to setup audio visualization:', error);
    }
  };

  const startRecording = async () => {
    if (!permissionGranted) {
      await checkMicrophonePermission();
      if (!permissionGranted) return;
    }

    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      setupAudioVisualization(stream);

      mediaRecorderRef.current = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await processRecording(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Failed to start recording:', error);
      setError('Failed to start recording. Please check microphone permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setAudioLevel(0);

      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
    }
  };

  const processRecording = async (audioBlob) => {
    try {
      setError(null);

      // Convert audio to text using Web Speech API or send to backend
      const transcript = await transcribeAudio(audioBlob);

      if (transcript && transcript.trim()) {
        setTranscription(transcript);

        // Create voice data object
        const voiceData = {
          audioUrl: URL.createObjectURL(audioBlob),
          duration: recordingTime,
          transcript: transcript
        };

        // Send voice message through callback
        await onVoiceMessage(transcript, 'voice', voiceData);

        // Clear transcription after a delay
        setTimeout(() => setTranscription(''), 5000);
      } else {
        setError('No speech detected. Please try again.');
      }
    } catch (error) {
      console.error('Failed to process recording:', error);
      setError('Failed to process voice message. Please try again.');
    }
  };

  const transcribeAudio = async (audioBlob) => {
    return new Promise((resolve) => {
      // Using Web Speech API for offline transcription
      if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();

        recognition.lang = getLanguageCode(language);
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onresult = (event) => {
          const transcript = event.results[0][0].transcript;
          resolve(transcript);
        };

        recognition.onerror = () => {
          resolve('');
        };

        recognition.onend = () => {
          if (!recognition.transcript) {
            resolve('');
          }
        };

        // Convert blob to audio for recognition
        const audio = new Audio(URL.createObjectURL(audioBlob));
        audio.play().then(() => {
          recognition.start();
        });
      } else {
        // Fallback: return placeholder text
        resolve('Voice message received');
      }
    });
  };

  const startWebRTCCall = async () => {
    try {
      setIsConnecting(true);
      setError(null);

      const response = await axios.post(`${API_BASE_URL}/voice/webrtc`, {
        sessionId
      });

      if (response.data.success) {
        const { callId, webRTCUrl } = response.data.data;
        setCurrentCall({ callId, webRTCUrl });
        setIsInCall(true);

        // Initialize WebRTC connection
        await initializeWebRTC(webRTCUrl);
      }
    } catch (error) {
      console.error('Failed to start WebRTC call:', error);
      setError('Failed to start voice call. Please try again.');
    } finally {
      setIsConnecting(false);
    }
  };

  const endCall = async () => {
    try {
      if (currentCall?.callId) {
        await axios.delete(`${API_BASE_URL}/voice/call/${currentCall.callId}`);
      }

      setIsInCall(false);
      setCurrentCall(null);

      // Cleanup WebRTC connection
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    } catch (error) {
      console.error('Failed to end call:', error);
      setError('Failed to end call properly.');
    }
  };

  const initializeWebRTC = async (webRTCUrl) => {
    try {
      // Initialize Socket.io connection for WebRTC
      socketRef.current = io(webRTCUrl);

      socketRef.current.on('connect', () => {
        console.log('Connected to voice assistant');
      });

      socketRef.current.on('assistant-speaking', (data) => {
        // Handle assistant audio playback
        console.log('Assistant is speaking:', data);
      });

      socketRef.current.on('call-ended', () => {
        setIsInCall(false);
        setCurrentCall(null);
      });

      socketRef.current.on('error', (error) => {
        console.error('WebRTC error:', error);
        setError('Voice connection error occurred.');
      });

    } catch (error) {
      console.error('Failed to initialize WebRTC:', error);
      setError('Failed to establish voice connection.');
    }
  };

  const getLanguageCode = (lang) => {
    const languageCodes = {
      'en': 'en-US',
      'hi': 'hi-IN',
      'mr': 'mr-IN',
      'bn': 'bn-IN',
      'te': 'te-IN',
      'ta': 'ta-IN',
      'gu': 'gu-IN',
      'kn': 'kn-IN',
      'ml': 'ml-IN',
      'pa': 'pa-IN',
      'or': 'or-IN',
      'as': 'as-IN',
      'ur': 'ur-IN'
    };
    return languageCodes[lang] || 'en-US';
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const cleanup = () => {
    if (isRecording) {
      stopRecording();
    }
    if (isInCall) {
      endCall();
    }
    stopTimer();
  };

  if (!permissionGranted) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 m-4">
        <div className="flex items-center space-x-2 text-yellow-800">
          <MicOff size={20} />
          <span className="font-medium">{t('voice.permissionRequired', 'Microphone Permission Required')}</span>
        </div>
        <p className="text-yellow-700 text-sm mt-2">
          {t('voice.permissionMessage', 'Please allow microphone access to use voice features.')}
        </p>
        <button
          onClick={checkMicrophonePermission}
          className="mt-3 bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded text-sm"
        >
          {t('voice.grantPermission', 'Grant Permission')}
        </button>
      </div>
    );
  }

  return (
    <div className="border-t border-gray-200 bg-gray-50 p-4">
      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
          <div className="text-red-800 text-sm flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="text-red-600 hover:text-red-800">
              ×
            </button>
          </div>
        </div>
      )}

      {/* Transcription Display */}
      {transcription && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
          <div className="text-blue-800 text-sm">
            <strong>{t('voice.transcription', 'Transcription:')} </strong>
            {transcription}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        {/* Voice Recording Controls */}
        <div className="flex items-center space-x-4">
          <button
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isInCall || isConnecting}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 ${
              isRecording
                ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse'
                : 'bg-blue-500 hover:bg-blue-600 text-white'
            } disabled:bg-gray-400 disabled:cursor-not-allowed`}
          >
            {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
            <span>
              {isRecording
                ? `${t('voice.recording', 'Recording')} ${formatTime(recordingTime)}`
                : t('voice.startRecording', 'Record Message')
              }
            </span>
          </button>

          {/* Audio Level Indicator */}
          {isRecording && (
            <div className="flex items-center space-x-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className={`w-1 bg-green-400 rounded-full transition-all duration-100 ${
                    audioLevel > (i * 40) ? 'h-6' : 'h-2'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Voice Call Controls */}
        <div className="flex items-center space-x-2">
          {!isInCall ? (
            <button
              onClick={startWebRTCCall}
              disabled={isRecording || isConnecting}
              className="flex items-center space-x-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors duration-200 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {isConnecting ? (
                <>
                  <Loader size={20} className="animate-spin" />
                  <span>{t('voice.connecting', 'Connecting...')}</span>
                </>
              ) : (
                <>
                  <Phone size={20} />
                  <span>{t('voice.startCall', 'Voice Call')}</span>
                </>
              )}
            </button>
          ) : (
            <button
              onClick={endCall}
              className="flex items-center space-x-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors duration-200"
            >
              <PhoneOff size={20} />
              <span>{t('voice.endCall', 'End Call')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Voice Status */}
      <div className="mt-3 text-sm text-gray-600 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Headphones size={16} />
          <span>
            {isInCall
              ? t('voice.inCall', 'In voice call with health assistant')
              : isRecording
                ? t('voice.listeningStatus', 'Listening...')
                : t('voice.readyStatus', 'Voice assistant ready')
            }
          </span>
        </div>

        {isInCall && (
          <div className="flex items-center space-x-1 text-green-600">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span>{t('voice.connected', 'Connected')}</span>
          </div>
        )}
      </div>

      {/* Voice Hints */}
      <div className="mt-2 text-xs text-gray-500">
        {t('voice.hints', 'Tip: Speak clearly and mention your health questions. The assistant can understand multiple languages.')}
      </div>
    </div>
  );
};

export default VoiceControls;