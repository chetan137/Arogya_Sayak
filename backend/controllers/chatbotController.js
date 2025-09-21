const ChatConversation = require('../models/ChatConversation');
const geminiService = require('../services/geminiService');
const vapiService = require('../services/vapiService');
const healthContextService = require('../services/healthContextService');
const { v4: uuidv4 } = require('uuid');

class ChatbotController {
  // Initialize a new chat session
  async startChatSession(req, res) {
    try {
      const { userId } = req.user;
      const { language = 'en', initialMessage } = req.body;

      // Generate unique session ID
      const sessionId = uuidv4();

      // Get user health context
      const healthContext = await healthContextService.getUserHealthContext(userId);

      // Create new conversation
      const conversation = new ChatConversation({
        userId,
        sessionId,
        language,
        healthContext: {
          primaryConcern: initialMessage || 'General health consultation'
        }
      });

      // Add initial greeting message
      const greetingMessage = this.getGreetingMessage(language, healthContext.user?.name);
      conversation.messages.push({
        role: 'assistant',
        content: greetingMessage,
        language,
        timestamp: new Date()
      });

      await conversation.save();

      res.status(201).json({
        success: true,
        data: {
          sessionId,
          conversationId: conversation._id,
          greeting: greetingMessage,
          healthContext: {
            hasProfile: !!healthContext.userProfile,
            language: healthContext.user.language
          }
        }
      });
    } catch (error) {
      console.error('Start Chat Session Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to start chat session'
      });
    }
  }

  // Send a message and get AI response
  async sendMessage(req, res) {
    try {
      const { sessionId, message, messageType = 'text', voiceData } = req.body;
      const { userId } = req.user;

      // Find conversation
      const conversation = await ChatConversation.findOne({ sessionId, userId });
      if (!conversation) {
        return res.status(404).json({
          success: false,
          error: 'Conversation not found'
        });
      }

      // Add user message to conversation
      const userMessage = {
        role: 'user',
        content: message,
        messageType,
        language: conversation.language,
        timestamp: new Date()
      };

      if (voiceData) {
        userMessage.voiceData = voiceData;
      }

      conversation.messages.push(userMessage);

      // Get user health context
      const healthContext = await healthContextService.getUserHealthContext(userId);

      // Add recent conversation history to context
      healthContext.conversationHistory = conversation.messages.slice(-10);

      // Check if message is vitals-related and enhance context
      const enhancedHealthContext = await this.enhanceContextForVitals(healthContext, message, userId);

      // Generate AI response using Gemini
      const aiResponse = await geminiService.generateHealthResponse(
        message,
        enhancedHealthContext,
        conversation.language
      );

      if (!aiResponse.success) {
        throw new Error(aiResponse.error || 'Failed to generate AI response');
      }

      // Add AI response to conversation
      const assistantMessage = {
        role: 'assistant',
        content: aiResponse.response,
        language: conversation.language,
        timestamp: new Date()
      };

      conversation.messages.push(assistantMessage);
      conversation.updatedAt = new Date();

      await conversation.save();

      res.json({
        success: true,
        data: {
          message: assistantMessage,
          usage: aiResponse.usage,
          conversationId: conversation._id
        }
      });
    } catch (error) {
      console.error('Send Message Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to process message'
      });
    }
  }

  // Get conversation history
  async getConversationHistory(req, res) {
    try {
      const { sessionId } = req.params;
      const { userId } = req.user;

      const conversation = await ChatConversation.findOne({ sessionId, userId });
      if (!conversation) {
        return res.status(404).json({
          success: false,
          error: 'Conversation not found'
        });
      }

      res.json({
        success: true,
        data: {
          sessionId: conversation.sessionId,
          messages: conversation.messages,
          createdAt: conversation.createdAt,
          updatedAt: conversation.updatedAt,
          isActive: conversation.isActive
        }
      });
    } catch (error) {
      console.error('Get Conversation History Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve conversation history'
      });
    }
  }

  // Get user's chat sessions
  async getChatSessions(req, res) {
    try {
      const { userId } = req.user;
      const { page = 1, limit = 10 } = req.query;

      const skip = (page - 1) * limit;

      const sessions = await ChatConversation.find({ userId })
        .select('sessionId title createdAt updatedAt isActive messages')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit));

      // Transform sessions to include preview
      const sessionsWithPreview = sessions.map(session => ({
        sessionId: session.sessionId,
        title: session.title,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        isActive: session.isActive,
        messageCount: session.messages.length,
        lastMessage: session.messages.length > 0
          ? session.messages[session.messages.length - 1]
          : null,
        preview: session.messages.length > 0
          ? session.messages[session.messages.length - 1].content.substring(0, 100) + '...'
          : 'New conversation'
      }));

      const total = await ChatConversation.countDocuments({ userId });

      res.json({
        success: true,
        data: {
          sessions: sessionsWithPreview,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            pages: Math.ceil(total / limit)
          }
        }
      });
    } catch (error) {
      console.error('Get Chat Sessions Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve chat sessions'
      });
    }
  }

  // Start a voice call
  async startVoiceCall(req, res) {
    try {
      const { userId } = req.user;
      const { phoneNumber, sessionId } = req.body;

      // Get user health context
      const healthContext = await healthContextService.getUserHealthContext(userId);

      // Create voice call with Vapi (phone number is optional)
      const callResult = await vapiService.createCall(phoneNumber, null, healthContext);

      if (!callResult.success) {
        throw new Error(callResult.error || 'Failed to create voice call');
      }

      // Update conversation with voice call info if sessionId provided
      if (sessionId) {
        await ChatConversation.findOneAndUpdate(
          { sessionId, userId },
          {
            $set: {
              'metadata.voiceCallId': callResult.callId,
              'metadata.voiceCallStatus': callResult.status
            }
          }
        );
      }

      res.json({
        success: true,
        data: {
          callId: callResult.callId,
          status: callResult.status,
          sessionId
        }
      });
    } catch (error) {
      console.error('Start Voice Call Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to start voice call'
      });
    }
  }

  // Start WebRTC voice call
  async startWebRTCCall(req, res) {
    try {
      const { userId } = req.user;
      const { sessionId } = req.body;

      // Get user health context
      const healthContext = await healthContextService.getUserHealthContext(userId);

      // Create WebRTC call with Vapi
      const callResult = await vapiService.createWebRTCCall(healthContext);

      if (!callResult.success) {
        throw new Error(callResult.error || 'Failed to create WebRTC call');
      }

      // Update conversation with WebRTC info if sessionId provided
      if (sessionId) {
        await ChatConversation.findOneAndUpdate(
          { sessionId, userId },
          {
            $set: {
              'metadata.webRTCCallId': callResult.callId,
              'metadata.webRTCUrl': callResult.webRTCUrl
            }
          }
        );
      }

      res.json({
        success: true,
        data: {
          callId: callResult.callId,
          webRTCUrl: callResult.webRTCUrl,
          sessionId
        }
      });
    } catch (error) {
      console.error('Start WebRTC Call Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to start WebRTC call'
      });
    }
  }

  // End a voice call
  async endVoiceCall(req, res) {
    try {
      const { callId } = req.params;

      const result = await vapiService.endCall(callId);

      if (!result.success) {
        throw new Error(result.error || 'Failed to end voice call');
      }

      res.json({
        success: true,
        message: 'Voice call ended successfully'
      });
    } catch (error) {
      console.error('End Voice Call Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to end voice call'
      });
    }
  }

  // Generate daily health tips
  async generateHealthTips(req, res) {
    try {
      const { userId } = req.user;
      const { language = 'en' } = req.query;

      // Get user health context
      const healthContext = await healthContextService.getUserHealthContext(userId, false);

      // Generate personalized health tips
      const tipsResult = await geminiService.generateHealthTips(
        healthContext.userProfile,
        language
      );

      if (!tipsResult.success) {
        throw new Error(tipsResult.error || 'Failed to generate health tips');
      }

      res.json({
        success: true,
        data: {
          tips: tipsResult.tips || tipsResult.fallbackTips,
          generatedAt: new Date(),
          language
        }
      });
    } catch (error) {
      console.error('Generate Health Tips Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to generate health tips'
      });
    }
  }

  // Analyze symptoms
  async analyzeSymptoms(req, res) {
    try {
      const { userId } = req.user;
      const { symptoms, language = 'en' } = req.body;

      if (!symptoms || !Array.isArray(symptoms) || symptoms.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Symptoms array is required'
        });
      }

      // Get user health context
      const healthContext = await healthContextService.getUserHealthContext(userId, false);

      // Analyze symptoms
      const analysisResult = await geminiService.analyzeSymptoms(
        symptoms,
        healthContext.userProfile,
        language
      );

      if (!analysisResult.success) {
        throw new Error(analysisResult.error || 'Failed to analyze symptoms');
      }

      res.json({
        success: true,
        data: {
          analysis: analysisResult.analysis || analysisResult.fallbackResponse,
          symptoms,
          analyzedAt: new Date(),
          language,
          disclaimer: 'This analysis is for informational purposes only. Please consult a healthcare professional for proper medical evaluation.'
        }
      });
    } catch (error) {
      console.error('Analyze Symptoms Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to analyze symptoms'
      });
    }
  }

  // Handle Vapi webhooks
  async handleVapiWebhook(req, res) {
    try {
      const eventData = req.body;

      // Process the webhook event
      const result = vapiService.processWebhookEvent(eventData);

      // Store relevant data from voice interactions
      if (eventData.type === 'transcript' && eventData.call?.metadata?.sessionId) {
        const { sessionId } = eventData.call.metadata;
        const { role, content } = eventData.message;

        // Find and update conversation
        await ChatConversation.findOneAndUpdate(
          { sessionId },
          {
            $push: {
              messages: {
                role,
                content,
                messageType: 'voice',
                timestamp: new Date()
              }
            },
            $set: { updatedAt: new Date() }
          }
        );
      }

      res.json({
        success: true,
        processed: result.processed
      });
    } catch (error) {
      console.error('Vapi Webhook Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to process webhook'
      });
    }
  }

  // Test chatbot functionality (no auth required for testing)
  async testChatbot(req, res) {
    try {
      const { message, language = 'en' } = req.body;

      if (!message) {
        return res.status(400).json({
          success: false,
          error: 'Message is required'
        });
      }

      // Generate AI response using Gemini
      const aiResponse = await geminiService.generateHealthResponse(
        message,
        { user: { language } },
        language
      );

      if (!aiResponse.success) {
        return res.status(500).json({
          success: false,
          error: aiResponse.error,
          fallback: aiResponse.fallbackResponse
        });
      }

      res.json({
        success: true,
        data: {
          userMessage: message,
          aiResponse: aiResponse.response,
          language,
          usage: aiResponse.usage,
          timestamp: new Date()
        }
      });
    } catch (error) {
      console.error('Test Chatbot Error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to test chatbot functionality'
      });
    }
  }

  // Helper method to enhance context with vitals data
  async enhanceContextForVitals(healthContext, message, userId) {
    try {
      // Check if message is related to vitals
      const vitalsKeywords = [
        'blood pressure', 'bp', 'systolic', 'diastolic', 'hypertension',
        'blood sugar', 'glucose', 'diabetes', 'fasting', 'post meal',
        'weight', 'bmi', 'cholesterol', 'ldl', 'hdl', 'triglycerides',
        'vitals', 'readings', 'measurement', 'monitor'
      ];

      const isVitalsRelated = vitalsKeywords.some(keyword =>
        message.toLowerCase().includes(keyword.toLowerCase())
      );

      if (isVitalsRelated) {
        // Import DailyVitals model and get recent readings
        const DailyVitals = require('../models/DailyVitals');

        // Get today's vitals
        const todaysVitals = await DailyVitals.findTodaysVitals(userId);

        // Get last 7 days trends
        const recentVitals = await DailyVitals.getVitalsHistory(userId, 7);

        if (todaysVitals || recentVitals.length > 0) {
          healthContext.vitalsContext = {
            todaysVitals,
            recentTrends: recentVitals.slice(0, 3), // Last 3 readings
            hasRecentData: true
          };

          // Add summary to context
          if (todaysVitals) {
            let vitalsSummary = '\n\nTODAY\'S VITALS:\n';

            if (todaysVitals.bloodPressure?.systolic) {
              vitalsSummary += `- Blood Pressure: ${todaysVitals.bloodPressure.systolic}/${todaysVitals.bloodPressure.diastolic} mmHg\n`;
            }

            if (todaysVitals.bloodSugar?.fasting?.value) {
              vitalsSummary += `- Fasting Blood Sugar: ${todaysVitals.bloodSugar.fasting.value} mg/dL\n`;
            }

            if (todaysVitals.bloodSugar?.postMeal?.value) {
              vitalsSummary += `- Post-Meal Blood Sugar: ${todaysVitals.bloodSugar.postMeal.value} mg/dL\n`;
            }

            if (todaysVitals.weight?.value) {
              vitalsSummary += `- Weight: ${todaysVitals.weight.value} ${todaysVitals.weight.unit}\n`;
            }

            // Add analysis if available
            if (todaysVitals.analysis) {
              vitalsSummary += '\nANALYSIS SUMMARY:\n';
              Object.entries(todaysVitals.analysis).forEach(([key, analysis]) => {
                if (analysis && analysis.feedback) {
                  vitalsSummary += `- ${key.replace('Analysis', '')}: ${analysis.feedback}\n`;
                }
              });
            }

            healthContext.vitalsContext.summary = vitalsSummary;
          }
        }
      }

      return healthContext;
    } catch (error) {
      console.error('Error enhancing context with vitals:', error);
      return healthContext;
    }
  }

  // Helper method to get greeting message
  getGreetingMessage(language, userName) {
    const greetings = {
      'en': `Hello${userName ? ` ${userName}` : ''}! I'm Aarogya Sahayak, your AI health assistant. How can I help you with your health queries today?`,
      'hi': `नमस्ते${userName ? ` ${userName}` : ''}! मैं आरोग्य सहायक हूं, आपका AI स्वास्थ्य सहायक। आज मैं आपकी स्वास्थ्य संबंधी किसी भी जानकारी में कैसे सहायता कर सकता हूं?`,
      'mr': `नमस्कार${userName ? ` ${userName}` : ''}! मी आरोग्य सहायक आहे, तुमचा AI आरोग्य सहायक। आज मी तुमच्या आरोग्याशी संबंधित कोणत्याही प्रश्नात कशी मदत करू शकते?`
    };

    return greetings[language] || greetings['en'];
  }
}

module.exports = new ChatbotController();