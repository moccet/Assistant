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
      AUTOMATED: 'Automated/System',
      SPAM: 'Spam/Junk'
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
      8. SPAM - Spam or junk mail

      Email Details:
      From: ${email.from}
      Subject: ${email.subject}
      Body: ${email.body ? email.body.substring(0, 500) : ''}

      Return only the category key (e.g., TO_RESPOND).
    `;

    try {
      const completion = await this.openai.chat.completions.create({
        messages: [
          { role: "system", content: "You are an email categorization assistant." },
          { role: "user", content: prompt }
        ],
        model: "gpt-3.5-turbo",
        temperature: 0.3,
        max_tokens: 10
      });

      const category = completion.choices[0].message.content.trim();
      return {
        category: this.validateCategory(category),
        confidence: this.calculateConfidence(email, category),
        label: this.categories[category] || this.categories.FYI
      };
    } catch (error) {
      console.error('Categorization error:', error);
      return {
        category: 'FYI',
        confidence: 0.5,
        label: this.categories.FYI
      };
    }
  }

  validateCategory(category) {
    return Object.keys(this.categories).includes(category) ? category : 'FYI';
  }

  calculateConfidence(email, category) {
    const keywordMap = {
      TO_RESPOND: ['reply', 'respond', 'answer', 'get back', '?', 'please', 'could you', 'can you', 'would you'],
      IMPORTANT: ['urgent', 'asap', 'immediately', 'critical', 'important', 'deadline', 'emergency'],
      MEETINGS: ['meeting', 'calendar', 'schedule', 'call', 'zoom', 'teams', 'invite', 'appointment'],
      NEWSLETTERS: ['newsletter', 'unsubscribe', 'weekly', 'monthly', 'digest', 'update', 'roundup'],
      MARKETING: ['sale', 'offer', 'discount', 'promo', 'deal', 'save', 'limited time', 'special'],
      SPAM: ['winner', 'free', 'click here', 'act now', 'limited offer', 'congratulations'],
      AUTOMATED: ['noreply', 'do-not-reply', 'automated', 'system', 'notification', 'alert']
    };

    const keywords = keywordMap[category] || [];
    const text = ((email.subject || '') + ' ' + (email.body || '')).toLowerCase();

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
      confidence: categorized[index].confidence,
      categoryLabel: categorized[index].label
    }));
  }

  async extractPriority(email) {
    const highPriorityKeywords = ['urgent', 'asap', 'immediately', 'critical', 'important', 'deadline'];
    const text = ((email.subject || '') + ' ' + (email.body || '')).toLowerCase();

    for (const keyword of highPriorityKeywords) {
      if (text.includes(keyword)) {
        return 'high';
      }
    }

    if (email.category === 'IMPORTANT' || email.category === 'TO_RESPOND') {
      return 'medium';
    }

    return 'low';
  }

  getCategoryIcon(category) {
    const icons = {
      TO_RESPOND: 'reply',
      FYI: 'info',
      NEWSLETTERS: 'newspaper',
      MARKETING: 'tag',
      IMPORTANT: 'alert-circle',
      MEETINGS: 'calendar',
      AUTOMATED: 'bot',
      SPAM: 'trash'
    };
    return icons[category] || 'mail';
  }

  getCategoryColor(category) {
    const colors = {
      TO_RESPOND: '#3B82F6', // blue
      FYI: '#6B7280', // gray
      NEWSLETTERS: '#8B5CF6', // purple
      MARKETING: '#F59E0B', // amber
      IMPORTANT: '#EF4444', // red
      MEETINGS: '#10B981', // green
      AUTOMATED: '#6B7280', // gray
      SPAM: '#991B1B' // dark red
    };
    return colors[category] || '#6B7280';
  }
}

module.exports = CategorizationService;