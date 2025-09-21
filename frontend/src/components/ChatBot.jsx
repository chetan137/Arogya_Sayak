import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import {
  MessageSquare,
  Send,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Minimize2,
  Maximize2,
  X,
  Bot,
  User,
  Volume2,
  VolumeX,
  Loader,
  Heart,
  Activity,
  TrendingUp,
  Plus
} from 'lucide-react';
import VoiceControls from './VoiceControls';
import VitalsLogger from './VitalsLogger';
import axios from 'axios';

const ChatBot = ({ isMinimized: externalMinimized, onToggleMinimize }) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(externalMinimized || false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [healthTips, setHealthTips] = useState([]);
  const [showHealthTips, setShowHealthTips] = useState(false);
  const [showVitalsLogger, setShowVitalsLogger] = useState(false);
  const [error, setError] = useState(null);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const API_BASE_URL = 'http://localhost:5000/api/chatbot';

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initialize chat session when opened
  useEffect(() => {
    if (isOpen && !sessionId) {
      initializeChatSession();
    }
  }, [isOpen]);

  // Load daily health tips
  useEffect(() => {
    if (isOpen) {
      loadHealthTips();
    }
  }, [isOpen, user?.language]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const initializeChatSession = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Check if user is authenticated
      if (!user || !user.id) {
        // If not authenticated, use test mode
        setSessionId('test-session-' + Date.now());
        setMessages([{
          id: Date.now(),
          role: 'assistant',
          content: t('chatbot.welcome.noAuth', 'Hello! I\'m Aarogya Sahayak, your AI health assistant. How can I help you with your health queries today?'),
          timestamp: new Date(),
          type: 'text'
        }]);
        return;
      }

      // Try to create authenticated session
      const response = await axios.post(`${API_BASE_URL}/session/start`, {
        language: user?.language || 'en'
      });

      if (response.data.success) {
        setSessionId(response.data.data.sessionId);
        setMessages([{
          id: Date.now(),
          role: 'assistant',
          content: response.data.data.greeting,
          timestamp: new Date(),
          type: 'text'
        }]);
      }
    } catch (error) {
      console.error('Failed to initialize chat session:', error);

      // Fallback to test mode if auth session fails
      setSessionId('test-session-' + Date.now());
      setMessages([{
        id: Date.now(),
        role: 'assistant',
        content: t('chatbot.fallback.greeting', 'Hello! I\'m Aarogya Sahayak. I\'m running in test mode. How can I help you today?'),
        timestamp: new Date(),
        type: 'text'
      }]);

      setError('Running in test mode. Login for full features.');
    } finally {
      setIsLoading(false);
    }
  };

  const sendMessage = async (content, messageType = 'text', voiceData = null) => {
    if (!content.trim() || !sessionId) return;

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: content.trim(),
      timestamp: new Date(),
      type: messageType,
      voiceData
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);
    setError(null);

    try {
      let response;

      // Check if running in test mode (sessionId starts with 'test-session')
      if (sessionId.startsWith('test-session')) {
        // Use test endpoint for unauthenticated users
        response = await axios.post(`${API_BASE_URL}/test`, {
          message: content.trim(),
          language: user?.language || 'en'
        });
      } else {
        // Use authenticated endpoint
        response = await axios.post(`${API_BASE_URL}/message`, {
          sessionId,
          message: content.trim(),
          messageType,
          voiceData
        });
      }

      if (response.data.success) {
        let assistantMessage;

        if (sessionId.startsWith('test-session')) {
          // Test mode response format
          assistantMessage = {
            id: Date.now() + 1,
            role: 'assistant',
            content: response.data.data.aiResponse,
            timestamp: new Date(),
            type: 'text'
          };
        } else {
          // Authenticated mode response format
          assistantMessage = {
            id: Date.now() + 1,
            role: 'assistant',
            content: response.data.data.message.content,
            timestamp: new Date(response.data.data.message.timestamp),
            type: 'text'
          };
        }

        setMessages(prev => [...prev, assistantMessage]);
      }
    } catch (error) {
      console.error('Failed to send message:', error);

      // Provide helpful error message
      let errorContent = t('chatbot.error.sendMessage', 'Sorry, I encountered an error. Please try again.');

      if (error.response?.status === 401) {
        errorContent = 'Authentication required. Please login to continue.';
      } else if (error.response?.status === 500) {
        errorContent = 'Server error. Please try again in a moment.';
      } else if (error.code === 'NETWORK_ERROR') {
        errorContent = 'Network error. Please check your connection.';
      }

      const errorMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: errorContent,
        timestamp: new Date(),
        type: 'error'
      };
      setMessages(prev => [...prev, errorMessage]);
      setError('Failed to send message. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadHealthTips = async () => {
    try {
      // Skip health tips if not authenticated (requires user profile)
      if (!user || !user.id) {
        setHealthTips([
          "Drink at least 8 glasses of water daily",
          "Get 7-8 hours of quality sleep every night",
          "Include fruits and vegetables in every meal"
        ]);
        return;
      }

      const response = await axios.get(`${API_BASE_URL}/health/tips`, {
        params: { language: user?.language || 'en' }
      });

      if (response.data.success) {
        setHealthTips(response.data.data.tips);
      }
    } catch (error) {
      console.error('Failed to load health tips:', error);
      // Fallback tips
      setHealthTips([
        "Stay hydrated throughout the day",
        "Take regular breaks from screen time",
        "Practice deep breathing for stress relief"
      ]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (inputMessage.trim()) {
      sendMessage(inputMessage);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const toggleChat = () => {
    console.log('Chat button clicked, current isOpen:', isOpen);
    setIsOpen(!isOpen);
    if (onToggleMinimize) {
      onToggleMinimize();
    }
  };

  const toggleMinimize = () => {
    setIsMinimized(!isMinimized);
    if (onToggleMinimize) {
      onToggleMinimize();
    }
  };

  const handleVitalsLogged = (vitals, analysis) => {
    // Add a message to chat about vitals being logged
    const vitalsMessage = {
      id: Date.now(),
      role: 'assistant',
      content: `📊 I've logged your vitals for today! Here's a quick summary:\n\n${formatVitalsAnalysis(analysis)}`,
      timestamp: new Date(),
      type: 'vitals'
    };

    setMessages(prev => [...prev, vitalsMessage]);
    setShowVitalsLogger(false);
  };

  const formatVitalsAnalysis = (analysis) => {
    if (!analysis) return 'Vitals saved successfully.';

    let summary = '';
    Object.entries(analysis).forEach(([key, data]) => {
      if (data && data.feedback) {
        summary += `• ${key.replace('Analysis', '').replace(/([A-Z])/g, ' $1').trim()}: ${data.feedback}\n`;
      }
    });

    return summary || 'Vitals saved and analyzed successfully.';
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderMessage = (message) => {
    const isUser = message.role === 'user';
    const isError = message.type === 'error';

    return (
      <div
        key={message.id}
        className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}
      >
        <div className={`flex ${isUser ? 'flex-row-reverse' : 'flex-row'} items-start max-w-[80%]`}>
          {/* Avatar */}
          <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
            isUser
              ? 'bg-blue-500 text-white ml-2'
              : isError
                ? 'bg-red-500 text-white mr-2'
                : 'bg-green-500 text-white mr-2'
          }`}>
            {isUser ? <User size={16} /> : isError ? <X size={16} /> : <Bot size={16} />}
          </div>

          {/* Message Content */}
          <div className={`rounded-lg px-4 py-2 ${
            isUser
              ? 'bg-blue-500 text-white'
              : isError
                ? 'bg-red-100 text-red-800 border border-red-300'
                : 'bg-gray-100 text-gray-800'
          }`}>
            <div className="whitespace-pre-wrap">{message.content}</div>
            <div className={`text-xs mt-1 ${
              isUser ? 'text-blue-100' : isError ? 'text-red-600' : 'text-gray-500'
            }`}>
              {formatTimestamp(message.timestamp)}
              {message.type === 'voice' && (
                <span className="ml-2">🎤</span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Chat button (when closed)
  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <div className="relative">
          <button
            onClick={toggleChat}
            onMouseDown={(e) => e.preventDefault()}
            className="bg-green-500 hover:bg-green-600 text-white rounded-full p-4 shadow-lg transition-all duration-300 hover:scale-110 active:scale-95 focus:outline-none focus:ring-4 focus:ring-green-300"
            aria-label={t('chatbot.openChat', 'Open Health Assistant')}
            type="button"
            style={{
              WebkitTapHighlightColor: 'transparent',
              userSelect: 'none',
              touchAction: 'manipulation'
            }}
          >
            <Heart size={24} />
          </button>

          {/* Pulse animation */}
          <div className="absolute inset-0 bg-green-400 rounded-full animate-ping opacity-75 pointer-events-none"></div>

          {/* Status indicator */}
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
        </div>

        {/* Tooltip */}
        <div className="absolute bottom-full right-0 mb-2 px-3 py-2 bg-gray-800 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap">
          {t('chatbot.clickToOpen', 'Click to open AI Health Assistant')}
        </div>
      </div>
    );
  }

  // Main chat interface
  return (
    <div className={`fixed bottom-4 right-4 z-50 transition-all duration-300 ${
      isMinimized ? 'w-80 h-16' : 'w-96 h-[600px]'
    }`}>
      <div className="bg-white rounded-lg shadow-2xl border border-gray-200 flex flex-col h-full">
        {/* Header */}
        <div className="bg-gradient-to-r from-green-500 to-blue-500 text-white px-4 py-3 rounded-t-lg flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Heart size={20} />
            <span className="font-semibold">{t('chatbot.title', 'Aarogya Sahayak')}</span>
            <Activity size={16} className="animate-pulse" />
          </div>

          <div className="flex items-center space-x-2">
            {!isMinimized && (
              <>
                <button
                  onClick={() => setShowHealthTips(!showHealthTips)}
                  className="hover:bg-white hover:bg-opacity-20 p-1 rounded"
                  title={t('chatbot.healthTips', 'Health Tips')}
                >
                  <Activity size={16} />
                </button>
                <button
                  onClick={() => setShowVitalsLogger(!showVitalsLogger)}
                  className="hover:bg-white hover:bg-opacity-20 p-1 rounded"
                  title="Log Daily Vitals"
                >
                  <TrendingUp size={16} />
                </button>
                <button
                  onClick={() => setIsVoiceMode(!isVoiceMode)}
                  className="hover:bg-white hover:bg-opacity-20 p-1 rounded"
                  title={t('chatbot.voiceMode', 'Voice Mode')}
                >
                  {isVoiceMode ? <Mic size={16} /> : <MicOff size={16} />}
                </button>
              </>
            )}

            <button
              onClick={toggleMinimize}
              className="hover:bg-white hover:bg-opacity-20 p-1 rounded"
            >
              {isMinimized ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
            </button>

            <button
              onClick={() => setIsOpen(false)}
              className="hover:bg-white hover:bg-opacity-20 p-1 rounded"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {!isMinimized && (
          <>
            {/* Health Tips Panel */}
            {showHealthTips && healthTips.length > 0 && (
              <div className="bg-blue-50 border-b border-gray-200 p-3">
                <h4 className="font-semibold text-blue-800 mb-2 flex items-center">
                  <Activity size={16} className="mr-2" />
                  {t('chatbot.dailyTips', 'Daily Health Tips')}
                </h4>
                <div className="text-sm text-blue-700 space-y-1">
                  {healthTips.slice(0, 2).map((tip, index) => (
                    <div key={index} className="flex items-start">
                      <span className="mr-2">•</span>
                      <span>{tip}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border-b border-red-200 p-3">
                <div className="text-red-800 text-sm flex items-center">
                  <X size={16} className="mr-2" />
                  {error}
                  <button
                    onClick={() => setError(null)}
                    className="ml-auto text-red-600 hover:text-red-800"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            )}

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
              {messages.length === 0 && !isLoading && (
                <div className="text-center text-gray-500 py-8">
                  <Heart size={48} className="mx-auto mb-4 text-green-400" />
                  <p>{t('chatbot.welcome', 'Welcome to your AI Health Assistant!')}</p>
                  <p className="text-sm mt-2">{t('chatbot.askAnything', 'Ask me anything about health, diet, exercise, or wellness.')}</p>
                </div>
              )}

              {messages.map(renderMessage)}

              {isLoading && (
                <div className="flex justify-start mb-4">
                  <div className="bg-gray-100 rounded-lg px-4 py-2 flex items-center space-x-2">
                    <Loader size={16} className="animate-spin" />
                    <span className="text-gray-600 text-sm">{t('chatbot.thinking', 'Thinking...')}</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Voice Controls */}
            {isVoiceMode && (
              <VoiceControls
                onVoiceMessage={sendMessage}
                isActive={isVoiceMode}
                language={user?.language || 'en'}
              />
            )}

            {/* Input Area */}
            <div className="border-t border-gray-200 p-4">
              <form onSubmit={handleSubmit} className="flex space-x-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={t('chatbot.typePlaceholder', 'Type your health question...')}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  disabled={isLoading}
                />

                <button
                  type="submit"
                  disabled={isLoading || !inputMessage.trim()}
                  className="bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white rounded-lg px-4 py-2 transition-colors duration-200 flex items-center"
                >
                  {isLoading ? (
                    <Loader size={20} className="animate-spin" />
                  ) : (
                    <Send size={20} />
                  )}
                </button>
              </form>

              <div className="text-xs text-gray-500 mt-2 text-center">
                {t('chatbot.disclaimer', 'This is for informational purposes only. Consult healthcare professionals for medical advice.')}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Vitals Logger Modal */}
      {showVitalsLogger && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
          <VitalsLogger
            onClose={() => setShowVitalsLogger(false)}
            onVitalsLogged={handleVitalsLogged}
          />
        </div>
      )}
    </div>
  );
};

export default ChatBot;