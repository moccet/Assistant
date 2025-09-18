const { google } = require('googleapis');
const GoogleAuthService = require('../config/google.config');

class GmailService {
  constructor(tokens) {
    this.authService = new GoogleAuthService();
    this.authService.setCredentials(tokens);
    this.gmail = google.gmail({ version: 'v1', auth: this.authService.oauth2Client });
  }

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

  async getLabels() {
    const response = await this.gmail.users.labels.list({
      userId: 'me'
    });
    return response.data.labels;
  }

  async markAsRead(messageId) {
    return this.modifyLabels(messageId, [], ['UNREAD']);
  }

  async markAsUnread(messageId) {
    return this.modifyLabels(messageId, ['UNREAD'], []);
  }

  async trash(messageId) {
    const response = await this.gmail.users.messages.trash({
      userId: 'me',
      id: messageId
    });
    return response.data;
  }

  async untrash(messageId) {
    const response = await this.gmail.users.messages.untrash({
      userId: 'me',
      id: messageId
    });
    return response.data;
  }

  async getProfile() {
    const response = await this.gmail.users.getProfile({
      userId: 'me'
    });
    return response.data;
  }
}

module.exports = GmailService;