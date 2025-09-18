# Complete Gmail Integration Guide for Email AI Assistant

## Table of Contents
1. [Google Cloud Project Setup](#1-google-cloud-project-setup)
2. [Backend Implementation](#2-backend-implementation-nodejs)
3. [Authentication Implementation](#3-authentication-implementation)
4. [Gmail Service Implementation](#4-gmail-service-implementation)
5. [Email Categorization System](#5-email-categorization-system)
6. [Email Draft Generation](#6-email-draft-generation)
7. [Real-time Email Monitoring](#7-real-time-email-monitoring)
8. [Background Job Processing](#8-background-job-processing)
9. [API Routes](#9-api-routes)
10. [Database Models](#10-database-models)
11. [Main Application Setup](#11-main-application-setup)
12. [Environment Variables](#12-environment-variables)
13. [Next Steps](#next-steps-to-build)

## 1. Google Cloud Project Setup

### Initial Configuration
```bash
# Steps to set up Google Cloud Project
1. Go to https://console.cloud.google.com
2. Create new project
3. Enable these APIs:
   - Gmail API
   - Google OAuth 2.0
   - Google Pub/Sub (for real-time updates)
   
# Required API Scopes
https://www.googleapis.com/auth/gmail.modify
https://www.googleapis.com/auth/gmail.compose
https://www.googleapis.com/auth/gmail.send
https://www.googleapis.com/auth/gmail.labels
```

### OAuth 2.0 Credentials Setup
```javascript
// credentials.json structure
{
  "web": {
    "client_id": "YOUR_CLIENT_ID.apps.googleusercontent.com",
    "client_secret": "YOUR_CLIENT_SECRET",
    "redirect_uris": ["http://localhost:3000/auth/google/callback"],
    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
    "token_uri": "https://oauth2.googleapis.com/token"
  }
}
```

## 2. Backend Implementation (Node.js)

### Project Structure
```
gmail-ai-assistant/
├── server/
│   ├── config/
│   │   └── google.config.js
│   ├── services/
│   │   ├── gmail.service.js
│   │   ├── ai.service.js
│   │   └── categorization.service.js
│   ├── models/
│   │   ├── user.model.js
│   │   └── email.model.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   └── email.routes.js
│   └── app.js
├── client/
└── package.json
```

### Install Dependencies
```bash
npm init -y
npm install express googleapis google-auth-library 
npm install openai dotenv cors body-parser
npm install node-cron bull redis
npm install mongoose # or pg for PostgreSQL
```

## 3. Authentication Implementation

### OAuth Flow Setup
```javascript
// server/config/google.config.js
const { google } = require('googleapis');
const { OAuth2Client } = require('google-auth-library');

class GoogleAuthService {
  constructor() {
    this.oauth2Client = new OAuth2Client(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );
    
    this.scopes = [
      'https://www.googleapis.com/auth/gmail.modify',
      'https://www.googleapis.com/auth/gmail.compose',
      'https://www.googleapis.com/auth/gmail.send',
      'https://www.googleapis.com/auth/userinfo.email',
      'https://www.googleapis.com/auth/userinfo.profile'
    ];
  }

  getAuthUrl() {
    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: this.scopes,
      prompt: 'consent'
    });
  }

  async getTokens(code) {
    const { tokens } = await this.oauth2Client.getToken(code);
    return tokens;
  }

  setCredentials(tokens) {
    this.oauth2Client.setCredentials(tokens);
  }

  async refreshAccessToken(refreshToken) {
    this.oauth2Client.setCredentials({
      refresh_token: refreshToken
    });
    
    const { credentials } = await this.oauth2Client.refreshAccessToken();
    return credentials;
  }
}

module.exports = GoogleAuthService;
```

### Auth Routes
```javascript
// server/routes/auth.routes.js
const express = require('express');
const router = express.Router();
const GoogleAuthService = require('../config/google.config');
const User = require('../models/user.model');

const authService = new GoogleAuthService();

// Initiate OAuth flow
router.get('/auth/google', (req, res) => {
  const authUrl = authService.getAuthUrl();
  res.redirect(authUrl);
});

// OAuth callback
router.get('/auth/google/callback', async (req, res) => {
  const { code } = req.query;
  
  try {
    // Exchange code for tokens
    const tokens = await authService.getTokens(code);
    
    // Get user info
    authService.setCredentials(tokens);
    const oauth2 = google.oauth2({ version: 'v2', auth: authService.oauth2Client });
    const { data } = await oauth2.userinfo.get();
    
    // Save user and tokens to database
    const user = await User.findOneAndUpdate(
      { email: data.email },
      {
        email: data.email,
        name: data.name,
        googleId: data.id,
        tokens: {
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token,
          expiry_date: tokens.expiry_date
        }
      },
      { upsert: true, new: true }
    );
    
    // Set session or JWT
    req.session.userId = user._id;
    res.redirect('/dashboard');
    
  } catch (error) {
    console.error('OAuth error:', error);
    res.status(500).send('Authentication failed');
  }
});

module.exports = router;
```

## 4. Gmail Service Implementation

### Core Gmail Operations
```javascript
// server/services/gmail.service.js
const { google } = require('googleapis');
const GoogleAuthService = require('../config/google.config');

class GmailService {
  constructor(tokens) {
    this.authService = new GoogleAuthService();
    this.authService.setCredentials(tokens);
    this.gmail = google.gmail({ version: 'v1', auth: this.authService.oauth2Client });
  }

  // Fetch emails with pagination
  async fetchEmails(query = '', maxResults = 50, pageToken = null) {
    try {
      const response = await this.gmail.users.messages.list({
        userId: 'me',
        q: query,
        maxResults,
        pageToken
      });

      const messages = await Promise.all(
        (response.data.messages || []).map(msg => this.getEmailDetails(msg.id))
      );

      return {
        messages,
        nextPageToken: response.data.nextPageToken
      };
    } catch (error) {
      console.error('Error fetching emails:', error);
      throw error;
    }
  }

  // Get detailed email content
  async getEmailDetails(messageId) {
    const response = await this.gmail.users.messages.get({
      userId: 'me',
      id: messageId,
      format: 'full'
    });

    const email = response.data;
    const headers = this.extractHeaders(email.payload.headers);
    const body = this.extractBody(email.payload);
    const attachments = this.extractAttachments(email.payload);

    return {
      id: email.id,
      threadId: email.threadId,
      labelIds: email.labelIds,
      snippet: email.snippet,
      from: headers.from,
      to: headers.to,
      subject: headers.subject,
      date: headers.date,
      body,
      attachments,
      raw: email
    };
  }

  // Extract headers
  extractHeaders(headers) {
    const result = {};
    headers.forEach(header => {
      const name = header.name.toLowerCase();
      if (['from', 'to', 'subject', 'date', 'cc', 'bcc'].includes(name)) {
        result[name] = header.value;
      }
    });
    return result;
  }

  // Extract email body
  extractBody(payload) {
    let body = '';
    
    if (payload.parts) {
      payload.parts.forEach(part => {
        if (part.mimeType === 'text/plain' && part.body.data) {
          body += Buffer.from(part.body.data, 'base64').toString('utf-8');
        } else if (part.mimeType === 'text/html' && !body && part.body.data) {
          body = Buffer.from(part.body.data, 'base64').toString('utf-8');
        } else if (part.parts) {
          body += this.extractBody(part);
        }
      });
    } else if (payload.body && payload.body.data) {
      body = Buffer.from(payload.body.data, 'base64').toString('utf-8');
    }
    
    return body;
  }

  // Extract attachments info
  extractAttachments(payload, attachments = []) {
    if (payload.parts) {
      payload.parts.forEach(part => {
        if (part.filename && part.body.attachmentId) {
          attachments.push({
            filename: part.filename,
            mimeType: part.mimeType,
            size: part.body.size,
            attachmentId: part.body.attachmentId
          });
        }
        if (part.parts) {
          this.extractAttachments(part, attachments);
        }
      });
    }
    return attachments;
  }

  // Send email
  async sendEmail(to, subject, body, options = {}) {
    const email = [
      `To: ${to}`,
      `Subject: ${subject}`,
      options.cc ? `Cc: ${options.cc}` : '',
      options.bcc ? `Bcc: ${options.bcc}` : '',
      'Content-Type: text/html; charset=utf-8',
      '',
      body
    ].filter(Boolean).join('\n');

    const encodedEmail = Buffer.from(email).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');

    const response = await this.gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: encodedEmail,
        threadId: options.threadId
      }
    });

    return response.data;
  }

  // Create/modify labels
  async createLabel(name, options = {}) {
    const response = await this.gmail.users.labels.create({
      userId: 'me',
      requestBody: {
        name,
        labelListVisibility: options.visibility || 'labelShow',
        messageListVisibility: options.messageVisibility || 'show'
      }
    });
    return response.data;
  }

  // Apply labels to messages
  async modifyLabels(messageId, addLabelIds = [], removeLabelIds = []) {
    const response = await this.gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: {
        addLabelIds,
        removeLabelIds
      }
    });
    return response.data;
  }

  // Create draft
  async createDraft(to, subject, body, options = {}) {
    const email = [
      `To: ${to}`,
      `Subject: ${subject}`,
      'Content-Type: text/html; charset=utf-8',
      '',
      body
    ].join('\n');

    const encodedEmail = Buffer.from(email).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');

    const response = await this.gmail.users.drafts.create({
      userId: 'me',
      requestBody: {
        message: {
          raw: encodedEmail,
          threadId: options.threadId
        }
      }
    });

    return response.data;
  }
}

module.exports = GmailService;
```

## 5. Email Categorization System

### AI-Powered Categorization
```javascript
// server/services/categorization.service.js
const OpenAI = require('openai');

class CategorizationService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
    
    this.categories = {
      TO_RESPOND: 'Requires Response',
      FYI: 'For Your Information',
      NEWSLETTERS: 'Newsletters',
      MARKETING: 'Marketing/Promotional',
      IMPORTANT: 'Important/Urgent',
      MEETINGS: 'Meeting Related',
      AUTOMATED: 'Automated/System'
    };
  }

  async categorizeEmail(email) {
    const prompt = `
      Categorize the following email into one of these categories:
      1. TO_RESPOND - Requires a response from me
      2. FYI - Just for information, no action needed
      3. NEWSLETTERS - Newsletter subscriptions
      4. MARKETING - Marketing or promotional emails
      5. IMPORTANT - Important or urgent matters
      6. MEETINGS - Meeting invitations or related
      7. AUTOMATED - Automated system notifications

      Email Details:
      From: ${email.from}
      Subject: ${email.subject}
      Body: ${email.body.substring(0, 500)}

      Return only the category key (e.g., TO_RESPOND).
    `;

    try {
      const completion = await this.openai.chat.completions.create({
        messages: [{ role: "system", content: prompt }],
        model: "gpt-3.5-turbo",
        temperature: 0.3,
        max_tokens: 10
      });

      const category = completion.choices[0].message.content.trim();
      return {
        category,
        confidence: this.calculateConfidence(email, category)
      };
    } catch (error) {
      console.error('Categorization error:', error);
      return { category: 'FYI', confidence: 0.5 };
    }
  }

  calculateConfidence(email, category) {
    // Simple confidence scoring based on keywords
    const keywordMap = {
      TO_RESPOND: ['reply', 'respond', 'answer', 'get back', '?', 'please'],
      IMPORTANT: ['urgent', 'asap', 'immediately', 'critical', 'important'],
      MEETINGS: ['meeting', 'calendar', 'schedule', 'call', 'zoom', 'teams'],
      NEWSLETTERS: ['newsletter', 'unsubscribe', 'weekly', 'monthly', 'digest'],
      MARKETING: ['sale', 'offer', 'discount', 'promo', 'deal', 'save']
    };

    const keywords = keywordMap[category] || [];
    const text = (email.subject + ' ' + email.body).toLowerCase();
    
    let matches = 0;
    keywords.forEach(keyword => {
      if (text.includes(keyword)) matches++;
    });

    return Math.min(0.5 + (matches * 0.1), 1.0);
  }

  async batchCategorize(emails) {
    const categorized = await Promise.all(
      emails.map(email => this.categorizeEmail(email))
    );
    
    return emails.map((email, index) => ({
      ...email,
      category: categorized[index].category,
      confidence: categorized[index].confidence
    }));
  }
}

module.exports = CategorizationService;
```

## 6. Email Draft Generation

### AI Draft Generator
```javascript
// server/services/draft.service.js
const OpenAI = require('openai');

class DraftService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
    this.userStyles = new Map(); // Cache user writing styles
  }

  async generateDraft(email, userContext, options = {}) {
    const prompt = this.buildPrompt(email, userContext, options);
    
    try {
      const completion = await this.openai.chat.completions.create({
        messages: [
          { role: "system", content: "You are an email assistant that writes professional, concise emails matching the user's style." },
          { role: "user", content: prompt }
        ],
        model: "gpt-4",
        temperature: options.temperature || 0.7,
        max_tokens: options.maxTokens || 500
      });

      const draft = completion.choices[0].message.content;
      return this.formatDraft(draft, email);
    } catch (error) {
      console.error('Draft generation error:', error);
      throw error;
    }
  }

  buildPrompt(email, userContext, options) {
    return `
      Generate a response to this email:
      
      From: ${email.from}
      Subject: ${email.subject}
      Content: ${email.body}
      
      User Context:
      - Name: ${userContext.name}
      - Role: ${userContext.role || 'Professional'}
      - Company: ${userContext.company || ''}
      
      Writing Style Guidelines:
      ${this.getUserStyleGuidelines(userContext.userId)}
      
      Instructions:
      - ${options.tone || 'Professional and friendly'} tone
      - ${options.length || 'Concise'} length
      - ${options.intent || 'Acknowledge and provide helpful response'}
      
      Generate only the email body, no subject or greetings unless specifically needed.
    `;
  }

  async learnUserStyle(userId, sentEmails) {
    // Analyze sent emails to learn writing style
    const stylePatterns = {
      greetings: [],
      closings: [],
      phraseFrequency: {},
      averageLength: 0,
      formalityLevel: 0
    };

    sentEmails.forEach(email => {
      // Extract greeting patterns
      const greetingMatch = email.body.match(/^(Hi|Hey|Hello|Dear|Good\s+\w+)[,\s]+(\w+)?/i);
      if (greetingMatch) stylePatterns.greetings.push(greetingMatch[0]);

      // Extract closing patterns  
      const closingMatch = email.body.match(/(Best|Regards|Thanks|Sincerely|Cheers)[\s,]*/i);
      if (closingMatch) stylePatterns.closings.push(closingMatch[0]);

      // Calculate average length
      stylePatterns.averageLength += email.body.length;
    });

    stylePatterns.averageLength /= sentEmails.length;
    
    // Store learned style
    this.userStyles.set(userId, stylePatterns);
    return stylePatterns;
  }

  getUserStyleGuidelines(userId) {
    const style = this.userStyles.get(userId);
    if (!style) return 'Write in a professional, clear manner.';

    return `
      - Use greetings like: ${style.greetings.slice(0, 3).join(', ')}
      - Use closings like: ${style.closings.slice(0, 3).join(', ')}
      - Target length: ${style.averageLength < 200 ? 'brief' : 'detailed'}
      - Formality: ${style.formalityLevel > 0.5 ? 'formal' : 'casual'}
    `;
  }

  formatDraft(draft, originalEmail) {
    return {
      subject: `Re: ${originalEmail.subject}`,
      body: draft,
      threadId: originalEmail.threadId,
      inReplyTo: originalEmail.id,
      references: originalEmail.id
    };
  }
}

module.exports = DraftService;
```

## 7. Real-time Email Monitoring

### Gmail Push Notifications Setup
```javascript
// server/services/pubsub.service.js
const { PubSub } = require('@google-cloud/pubsub');
const { google } = require('googleapis');

class GmailWatchService {
  constructor() {
    this.pubsub = new PubSub({
      projectId: process.env.GOOGLE_CLOUD_PROJECT_ID
    });
    this.topicName = 'gmail-notifications';
  }

  async setupWatch(userTokens) {
    const authService = new GoogleAuthService();
    authService.setCredentials(userTokens);
    const gmail = google.gmail({ version: 'v1', auth: authService.oauth2Client });

    try {
      // Create Pub/Sub topic if doesn't exist
      await this.createTopicIfNotExists();

      // Set up Gmail watch
      const response = await gmail.users.watch({
        userId: 'me',
        requestBody: {
          topicName: `projects/${process.env.GOOGLE_CLOUD_PROJECT_ID}/topics/${this.topicName}`,
          labelIds: ['INBOX']
        }
      });

      return response.data; // Returns historyId and expiration
    } catch (error) {
      console.error('Watch setup error:', error);
      throw error;
    }
  }

  async createTopicIfNotExists() {
    try {
      await this.pubsub.createTopic(this.topicName);
    } catch (error) {
      if (error.code !== 6) { // 6 = already exists
        throw error;
      }
    }
  }

  async processNotification(message) {
    const data = JSON.parse(Buffer.from(message.data, 'base64').toString());
    
    // data contains: { emailAddress, historyId }
    // Fetch changes since last historyId
    return this.fetchHistoryChanges(data.emailAddress, data.historyId);
  }

  async fetchHistoryChanges(email, startHistoryId) {
    // Get user tokens from database
    const user = await User.findOne({ email });
    
    const authService = new GoogleAuthService();
    authService.setCredentials(user.tokens);
    const gmail = google.gmail({ version: 'v1', auth: authService.oauth2Client });

    const response = await gmail.users.history.list({
      userId: 'me',
      startHistoryId,
      historyTypes: ['messageAdded', 'labelAdded']
    });

    return response.data.history || [];
  }
}

module.exports = GmailWatchService;
```

## 8. Background Job Processing

### Email Processing Queue
```javascript
// server/services/queue.service.js
const Queue = require('bull');
const Redis = require('ioredis');

const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379
});

class EmailQueueService {
  constructor() {
    this.emailQueue = new Queue('email-processing', { redis });
    this.setupWorkers();
  }

  setupWorkers() {
    // Process email categorization
    this.emailQueue.process('categorize', async (job) => {
      const { email, userId } = job.data;
      
      const categorizationService = new CategorizationService();
      const result = await categorizationService.categorizeEmail(email);
      
      // Save to database
      await EmailModel.findByIdAndUpdate(email._id, {
        category: result.category,
        categoryConfidence: result.confidence
      });
      
      return result;
    });

    // Generate draft responses
    this.emailQueue.process('generate-draft', async (job) => {
      const { email, userId, options } = job.data;
      
      const user = await User.findById(userId);
      const draftService = new DraftService();
      
      const draft = await draftService.generateDraft(email, {
        name: user.name,
        role: user.role,
        company: user.company,
        userId: user._id
      }, options);
      
      // Save draft
      await DraftModel.create({
        userId,
        emailId: email._id,
        subject: draft.subject,
        body: draft.body,
        threadId: draft.threadId
      });
      
      return draft;
    });

    // Sync emails periodically
    this.emailQueue.process('sync-emails', async (job) => {
      const { userId } = job.data;
      const user = await User.findById(userId);
      
      const gmailService = new GmailService(user.tokens);
      const emails = await gmailService.fetchEmails('is:unread', 20);
      
      // Queue categorization for each email
      for (const email of emails.messages) {
        await this.addJob('categorize', { email, userId });
      }
      
      return { synced: emails.messages.length };
    });
  }

  async addJob(type, data, options = {}) {
    return this.emailQueue.add(type, data, {
      delay: options.delay || 0,
      attempts: options.attempts || 3,
      backoff: {
        type: 'exponential',
        delay: 2000
      }
    });
  }

  async scheduleRecurringSync(userId, intervalMinutes = 5) {
    this.emailQueue.add('sync-emails', { userId }, {
      repeat: {
        every: intervalMinutes * 60 * 1000
      }
    });
  }
}

module.exports = EmailQueueService;
```

## 9. API Routes

### Email Management Routes
```javascript
// server/routes/email.routes.js
const express = require('express');
const router = express.Router();
const GmailService = require('../services/gmail.service');
const DraftService = require('../services/draft.service');
const CategorizationService = require('../services/categorization.service');
const EmailQueueService = require('../services/queue.service');

const queueService = new EmailQueueService();

// Fetch emails
router.get('/emails', async (req, res) => {
  try {
    const user = await User.findById(req.session.userId);
    const gmailService = new GmailService(user.tokens);
    
    const { query = '', pageToken } = req.query;
    const emails = await gmailService.fetchEmails(query, 50, pageToken);
    
    res.json(emails);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Categorize emails
router.post('/emails/categorize', async (req, res) => {
  try {
    const { emails } = req.body;
    const userId = req.session.userId;
    
    // Queue categorization jobs
    const jobs = emails.map(email => 
      queueService.addJob('categorize', { email, userId })
    );
    
    await Promise.all(jobs);
    res.json({ message: 'Categorization queued', count: emails.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate draft
router.post('/emails/:id/draft', async (req, res) => {
  try {
    const { id } = req.params;
    const { tone, length, intent } = req.body;
    const userId = req.session.userId;
    
    const email = await EmailModel.findById(id);
    
    const job = await queueService.addJob('generate-draft', {
      email,
      userId,
      options: { tone, length, intent }
    });
    
    res.json({ message: 'Draft generation queued', jobId: job.id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Send email
router.post('/emails/send', async (req, res) => {
  try {
    const { to, subject, body, threadId } = req.body;
    const user = await User.findById(req.session.userId);
    
    const gmailService = new GmailService(user.tokens);
    const result = await gmailService.sendEmail(to, subject, body, { threadId });
    
    res.json({ message: 'Email sent', messageId: result.id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create/update labels
router.post('/labels', async (req, res) => {
  try {
    const { name } = req.body;
    const user = await User.findById(req.session.userId);
    
    const gmailService = new GmailService(user.tokens);
    const label = await gmailService.createLabel(name);
    
    res.json(label);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
```

## 10. Database Models

### MongoDB Schema
```javascript
// server/models/user.model.js
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  name: String,
  googleId: String,
  tokens: {
    access_token: String,
    refresh_token: String,
    expiry_date: Number
  },
  preferences: {
    categories: [String],
    autoRespond: { type: Boolean, default: false },
    syncInterval: { type: Number, default: 5 }
  },
  writingStyle: {
    samples: [String],
    learned: { type: Boolean, default: false }
  },
  subscription: {
    plan: { type: String, enum: ['free', 'standard', 'pro'], default: 'free' },
    validUntil: Date
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);

// server/models/email.model.js
const emailSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  gmailId: String,
  threadId: String,
  from: String,
  to: String,
  subject: String,
  body: String,
  snippet: String,
  category: String,
  categoryConfidence: Number,
  labels: [String],
  attachments: [{
    filename: String,
    mimeType: String,
    size: Number
  }],
  date: Date,
  processed: { type: Boolean, default: false },
  draft: {
    generated: Boolean,
    body: String,
    approved: Boolean
  }
});

module.exports = mongoose.model('Email', emailSchema);
```

## 11. Main Application Setup

### Express Server
```javascript
// server/app.js
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const mongoose = require('mongoose');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');
const emailRoutes = require('./routes/email.routes');

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Routes
app.use('/api', authRoutes);
app.use('/api', emailRoutes);

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gmail-ai', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

## 12. Environment Variables

```bash
# .env file
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback
GOOGLE_CLOUD_PROJECT_ID=your-project-id

OPENAI_API_KEY=sk-your-openai-key

MONGODB_URI=mongodb://localhost:27017/gmail-ai
REDIS_HOST=localhost
REDIS_PORT=6379

SESSION_SECRET=your-session-secret
CLIENT_URL=http://localhost:3000
NODE_ENV=development
```

## Next Steps to Build

1. **Set up Google Cloud Project** and enable Gmail API
2. **Install dependencies** and create project structure
3. **Implement authentication** flow first
4. **Test email fetching** before adding AI features
5. **Add categorization** one category at a time
6. **Implement draft generation** with simple templates first
7. **Add background processing** for scalability
8. **Create frontend** dashboard with React/Next.js
9. **Add real-time updates** with WebSockets
10. **Implement analytics** and usage tracking

## Additional Features to Consider

### Security Enhancements
- Implement rate limiting
- Add input validation
- Set up CSRF protection
- Enable security headers
- Implement API key rotation

### Performance Optimizations
- Add caching layers
- Implement database indexing
- Use connection pooling
- Add request compression
- Implement lazy loading

### Advanced Features
- Email templates
- Scheduled sending
- Email tracking
- Attachment processing
- Multi-language support
- Team collaboration
- Analytics dashboard
- Mobile app integration

## Testing Strategy

### Unit Tests
```javascript
// Example test for email categorization
describe('CategorizationService', () => {
  it('should categorize email as TO_RESPOND', async () => {
    const email = {
      from: 'client@example.com',
      subject: 'Please reply to this request',
      body: 'Could you please send me the report?'
    };
    
    const service = new CategorizationService();
    const result = await service.categorizeEmail(email);
    
    expect(result.category).toBe('TO_RESPOND');
    expect(result.confidence).toBeGreaterThan(0.5);
  });
});
```

### Integration Tests
- Test OAuth flow
- Test Gmail API operations
- Test database operations
- Test queue processing

### End-to-End Tests
- Test complete user journey
- Test email sync and categorization
- Test draft generation and sending

## Deployment Considerations

### Production Setup
```yaml
# docker-compose.yml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
    depends_on:
      - mongodb
      - redis
  
  mongodb:
    image: mongo:latest
    volumes:
      - mongo_data:/data/db
  
  redis:
    image: redis:alpine
    volumes:
      - redis_data:/data

volumes:
  mongo_data:
  redis_data:
```

### Monitoring
- Set up error tracking (Sentry)
- Add performance monitoring (New Relic)
- Implement logging (Winston)
- Set up alerts (PagerDuty)

## License
MIT

## Contributing
Please read CONTRIBUTING.md for details on our code of conduct and the process for submitting pull requests.

## Support
For support, email support@yourdomain.com or create an issue in the GitHub repository.