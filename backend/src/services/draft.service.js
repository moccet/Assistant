const OpenAI = require('openai');

class DraftService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
    this.userStyles = new Map();
  }

  async generateDraft(email, userContext, options = {}) {
    const prompt = this.buildPrompt(email, userContext, options);

    try {
      const completion = await this.openai.chat.completions.create({
        messages: [
          {
            role: "system",
            content: "You are an email assistant that writes professional, concise emails matching the user's style."
          },
          { role: "user", content: prompt }
        ],
        model: options.model || "gpt-4",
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
      Content: ${email.body || email.snippet}

      User Context:
      - Name: ${userContext.name}
      - Role: ${userContext.role || 'Professional'}
      - Company: ${userContext.company || ''}
      - Email: ${userContext.email}

      Writing Style Guidelines:
      ${this.getUserStyleGuidelines(userContext.userId)}

      Instructions:
      - ${options.tone || 'Professional and friendly'} tone
      - ${options.length || 'Concise'} length
      - ${options.intent || 'Acknowledge and provide helpful response'}
      ${options.customInstructions ? `- ${options.customInstructions}` : ''}

      Generate only the email body, starting with an appropriate greeting and ending with a professional closing.
    `;
  }

  async learnUserStyle(userId, sentEmails) {
    const stylePatterns = {
      greetings: [],
      closings: [],
      phraseFrequency: {},
      averageLength: 0,
      formalityLevel: 0,
      commonPhrases: []
    };

    sentEmails.forEach(email => {
      const greetingMatch = email.body.match(/^(Hi|Hey|Hello|Dear|Good\s+\w+)[,\s]+(\w+)?/i);
      if (greetingMatch) stylePatterns.greetings.push(greetingMatch[0]);

      const closingMatch = email.body.match(/(Best|Regards|Thanks|Sincerely|Cheers|Kind regards|Best regards)[\s,]*/i);
      if (closingMatch) stylePatterns.closings.push(closingMatch[0]);

      stylePatterns.averageLength += email.body.length;

      const formalIndicators = ['please', 'kindly', 'would you', 'could you', 'sincerely'];
      const casualIndicators = ['hey', 'thanks', 'cool', 'awesome', 'sure'];

      let formalCount = 0;
      let casualCount = 0;

      formalIndicators.forEach(word => {
        if (email.body.toLowerCase().includes(word)) formalCount++;
      });

      casualIndicators.forEach(word => {
        if (email.body.toLowerCase().includes(word)) casualCount++;
      });

      stylePatterns.formalityLevel += (formalCount - casualCount);
    });

    stylePatterns.averageLength /= sentEmails.length;
    stylePatterns.formalityLevel /= sentEmails.length;

    this.userStyles.set(userId, stylePatterns);
    return stylePatterns;
  }

  getUserStyleGuidelines(userId) {
    const style = this.userStyles.get(userId);
    if (!style) return 'Write in a professional, clear manner with appropriate greetings and closings.';

    const mostCommonGreeting = style.greetings.length > 0 ? style.greetings[0] : 'Hi';
    const mostCommonClosing = style.closings.length > 0 ? style.closings[0] : 'Best regards';

    return `
      - Use greetings like: ${mostCommonGreeting}
      - Use closings like: ${mostCommonClosing}
      - Target length: ${style.averageLength < 200 ? 'brief and to the point' : 'detailed and comprehensive'}
      - Formality: ${style.formalityLevel > 0 ? 'formal and professional' : 'casual and friendly'}
    `;
  }

  formatDraft(draft, originalEmail) {
    return {
      subject: originalEmail.subject.startsWith('Re:')
        ? originalEmail.subject
        : `Re: ${originalEmail.subject}`,
      body: draft,
      threadId: originalEmail.threadId,
      inReplyTo: originalEmail.id,
      references: originalEmail.id,
      originalEmail: {
        id: originalEmail.id,
        from: originalEmail.from,
        subject: originalEmail.subject
      }
    };
  }

  async generateMultipleDrafts(email, userContext, count = 3) {
    const tones = ['professional', 'friendly', 'brief'];
    const drafts = [];

    for (let i = 0; i < Math.min(count, 3); i++) {
      const draft = await this.generateDraft(email, userContext, {
        tone: tones[i],
        temperature: 0.7 + (i * 0.1)
      });
      drafts.push({
        ...draft,
        tone: tones[i],
        variant: i + 1
      });
    }

    return drafts;
  }

  async improveD

(email, draft, feedback) {
    const prompt = `
      Improve this email draft based on the feedback:

      Original Email:
      From: ${email.from}
      Subject: ${email.subject}

      Current Draft:
      ${draft}

      Feedback:
      ${feedback}

      Generate an improved version of the draft that addresses the feedback.
    `;

    try {
      const completion = await this.openai.chat.completions.create({
        messages: [
          {
            role: "system",
            content: "You are an email improvement assistant."
          },
          { role: "user", content: prompt }
        ],
        model: "gpt-3.5-turbo",
        temperature: 0.7,
        max_tokens: 500
      });

      return completion.choices[0].message.content;
    } catch (error) {
      console.error('Draft improvement error:', error);
      throw error;
    }
  }

  async generateSubjectLine(emailBody) {
    const prompt = `
      Generate a concise and clear email subject line for this email body:

      ${emailBody.substring(0, 500)}

      Return only the subject line, no quotes or additional text.
    `;

    try {
      const completion = await this.openai.chat.completions.create({
        messages: [
          { role: "user", content: prompt }
        ],
        model: "gpt-3.5-turbo",
        temperature: 0.7,
        max_tokens: 20
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      console.error('Subject generation error:', error);
      return 'Email Response';
    }
  }
}

module.exports = DraftService;