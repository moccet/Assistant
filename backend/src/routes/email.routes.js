const express = require('express');
const router = express.Router();
const GmailService = require('../services/gmail.service');
const DraftService = require('../services/draft.service');
const CategorizationService = require('../services/categorization.service');
const User = require('../models/user.model');
const Email = require('../models/email.model');

router.get('/emails', async (req, res) => {
  try {
    const { userId } = req.user;
    const { query = '', pageToken, category, isRead } = req.query;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const gmailService = new GmailService(user.tokens);
    const emails = await gmailService.fetchEmails(query, 50, pageToken);

    const categorizationService = new CategorizationService();
    const categorizedEmails = await categorizationService.batchCategorize(emails.messages);

    for (const email of categorizedEmails) {
      await Email.findOneAndUpdate(
        { gmailId: email.id },
        {
          userId: user._id,
          gmailId: email.id,
          threadId: email.threadId,
          from: { email: email.from },
          subject: email.subject,
          body: { text: email.body },
          snippet: email.snippet,
          category: email.category,
          categoryConfidence: email.confidence,
          categoryLabel: email.categoryLabel,
          labels: email.labelIds,
          attachments: email.attachments,
          date: new Date(email.date),
          processed: true
        },
        { upsert: true, new: true }
      );
    }

    user.stats.totalEmails += categorizedEmails.length;
    user.stats.lastSync = Date.now();
    await user.save();

    res.json({
      emails: categorizedEmails,
      nextPageToken: emails.nextPageToken
    });
  } catch (error) {
    console.error('Email fetch error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/emails/:id', async (req, res) => {
  try {
    const { userId } = req.user;
    const { id } = req.params;

    const user = await User.findById(userId);
    const gmailService = new GmailService(user.tokens);

    const email = await gmailService.getEmailDetails(id);
    await Email.findOneAndUpdate(
      { gmailId: id },
      { isRead: true },
      { new: true }
    );

    res.json(email);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/emails/categorize', async (req, res) => {
  try {
    const { emails } = req.body;
    const { userId } = req.user;

    const categorizationService = new CategorizationService();
    const categorized = await categorizationService.batchCategorize(emails);

    for (const email of categorized) {
      await Email.findOneAndUpdate(
        { gmailId: email.id },
        {
          category: email.category,
          categoryConfidence: email.confidence,
          categoryLabel: email.categoryLabel
        }
      );
    }

    res.json({ emails: categorized });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/emails/:id/draft', async (req, res) => {
  try {
    const { id } = req.params;
    const { tone, length, intent, customInstructions } = req.body;
    const { userId } = req.user;

    const user = await User.findById(userId);
    const email = await Email.findOne({ gmailId: id, userId });

    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }

    const draftService = new DraftService();
    const userContext = {
      name: user.name,
      email: user.email,
      role: user.role,
      company: user.company,
      userId: user._id
    };

    const draft = await draftService.generateDraft(
      {
        from: email.from.email,
        subject: email.subject,
        body: email.body.text || email.snippet,
        threadId: email.threadId,
        id: email.gmailId
      },
      userContext,
      { tone, length, intent, customInstructions }
    );

    email.draft = {
      generated: true,
      body: draft.body,
      subject: draft.subject,
      approved: false
    };
    await email.save();

    user.stats.totalDrafts += 1;
    await user.save();

    res.json(draft);
  } catch (error) {
    console.error('Draft generation error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/emails/:id/draft/variants', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;

    const user = await User.findById(userId);
    const email = await Email.findOne({ gmailId: id, userId });

    const draftService = new DraftService();
    const drafts = await draftService.generateMultipleDrafts(
      {
        from: email.from.email,
        subject: email.subject,
        body: email.body.text || email.snippet,
        threadId: email.threadId,
        id: email.gmailId
      },
      {
        name: user.name,
        email: user.email,
        role: user.role,
        company: user.company,
        userId: user._id
      }
    );

    email.draft.variants = drafts.map(d => ({
      tone: d.tone,
      body: d.body,
      selected: false
    }));
    await email.save();

    res.json(drafts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/emails/send', async (req, res) => {
  try {
    const { to, subject, body, threadId, inReplyTo } = req.body;
    const { userId } = req.user;

    const user = await User.findById(userId);
    const gmailService = new GmailService(user.tokens);

    const result = await gmailService.sendEmail(to, subject, body, { threadId });

    user.stats.totalSent += 1;
    user.stats.timeSaved += 5;
    await user.save();

    if (inReplyTo) {
      await Email.findOneAndUpdate(
        { gmailId: inReplyTo },
        {
          'draft.approved': true,
          'draft.sentAt': Date.now()
        }
      );
    }

    res.json({ message: 'Email sent successfully', messageId: result.id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/emails/:id/labels', async (req, res) => {
  try {
    const { id } = req.params;
    const { addLabels = [], removeLabels = [] } = req.body;
    const { userId } = req.user;

    const user = await User.findById(userId);
    const gmailService = new GmailService(user.tokens);

    const result = await gmailService.modifyLabels(id, addLabels, removeLabels);

    await Email.findOneAndUpdate(
      { gmailId: id },
      { labels: result.labelIds }
    );

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/emails/:id/read', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;

    const user = await User.findById(userId);
    const gmailService = new GmailService(user.tokens);

    await gmailService.markAsRead(id);
    await Email.findOneAndUpdate(
      { gmailId: id },
      { isRead: true }
    );

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/emails/:id/unread', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;

    const user = await User.findById(userId);
    const gmailService = new GmailService(user.tokens);

    await gmailService.markAsUnread(id);
    await Email.findOneAndUpdate(
      { gmailId: id },
      { isRead: false }
    );

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/emails/:id/trash', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.user;

    const user = await User.findById(userId);
    const gmailService = new GmailService(user.tokens);

    await gmailService.trash(id);
    await Email.findOneAndUpdate(
      { gmailId: id },
      { isTrashed: true }
    );

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/labels', async (req, res) => {
  try {
    const { userId } = req.user;
    const user = await User.findById(userId);

    const gmailService = new GmailService(user.tokens);
    const labels = await gmailService.getLabels();

    res.json(labels);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/labels', async (req, res) => {
  try {
    const { name } = req.body;
    const { userId } = req.user;

    const user = await User.findById(userId);
    const gmailService = new GmailService(user.tokens);

    const label = await gmailService.createLabel(name);
    res.json(label);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;