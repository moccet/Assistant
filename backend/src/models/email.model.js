const mongoose = require('mongoose');

const emailSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  gmailId: {
    type: String,
    required: true,
    unique: true
  },
  threadId: {
    type: String,
    index: true
  },
  from: {
    email: String,
    name: String
  },
  to: [{
    email: String,
    name: String
  }],
  cc: [{
    email: String,
    name: String
  }],
  bcc: [{
    email: String,
    name: String
  }],
  subject: String,
  body: {
    text: String,
    html: String
  },
  snippet: String,
  category: {
    type: String,
    enum: ['TO_RESPOND', 'FYI', 'NEWSLETTERS', 'MARKETING', 'IMPORTANT', 'MEETINGS', 'AUTOMATED', 'SPAM'],
    default: 'FYI',
    index: true
  },
  categoryConfidence: {
    type: Number,
    min: 0,
    max: 1
  },
  categoryLabel: String,
  priority: {
    type: String,
    enum: ['high', 'medium', 'low'],
    default: 'medium'
  },
  labels: [String],
  attachments: [{
    filename: String,
    mimeType: String,
    size: Number,
    attachmentId: String
  }],
  isRead: {
    type: Boolean,
    default: false,
    index: true
  },
  isStarred: {
    type: Boolean,
    default: false
  },
  isArchived: {
    type: Boolean,
    default: false
  },
  isTrashed: {
    type: Boolean,
    default: false
  },
  draft: {
    generated: {
      type: Boolean,
      default: false
    },
    body: String,
    subject: String,
    approved: Boolean,
    sentAt: Date,
    variants: [{
      tone: String,
      body: String,
      selected: Boolean
    }]
  },
  sentiment: {
    score: Number,
    label: {
      type: String,
      enum: ['positive', 'neutral', 'negative']
    }
  },
  metadata: {
    wordCount: Number,
    responseTime: Number,
    processingTime: Number
  },
  tags: [String],
  notes: String,
  followUp: {
    required: Boolean,
    date: Date,
    completed: Boolean
  },
  date: {
    type: Date,
    required: true,
    index: true
  },
  processed: {
    type: Boolean,
    default: false,
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

emailSchema.index({ userId: 1, date: -1 });
emailSchema.index({ userId: 1, category: 1, date: -1 });
emailSchema.index({ userId: 1, isRead: 1, date: -1 });
emailSchema.index({ threadId: 1, date: 1 });

emailSchema.pre('save', function(next) {
  this.updatedAt = Date.now();

  if (this.body && this.body.text) {
    this.metadata = this.metadata || {};
    this.metadata.wordCount = this.body.text.split(/\s+/).length;
  }

  next();
});

emailSchema.methods.markAsRead = function() {
  this.isRead = true;
  return this.save();
};

emailSchema.methods.markAsUnread = function() {
  this.isRead = false;
  return this.save();
};

emailSchema.methods.star = function() {
  this.isStarred = true;
  return this.save();
};

emailSchema.methods.unstar = function() {
  this.isStarred = false;
  return this.save();
};

emailSchema.methods.archive = function() {
  this.isArchived = true;
  return this.save();
};

emailSchema.methods.unarchive = function() {
  this.isArchived = false;
  return this.save();
};

emailSchema.methods.trash = function() {
  this.isTrashed = true;
  return this.save();
};

emailSchema.methods.untrash = function() {
  this.isTrashed = false;
  return this.save();
};

emailSchema.methods.setCategory = function(category, confidence = 1) {
  this.category = category;
  this.categoryConfidence = confidence;
  return this.save();
};

emailSchema.methods.addTag = function(tag) {
  if (!this.tags.includes(tag)) {
    this.tags.push(tag);
    return this.save();
  }
};

emailSchema.methods.removeTag = function(tag) {
  this.tags = this.tags.filter(t => t !== tag);
  return this.save();
};

emailSchema.methods.setFollowUp = function(date) {
  this.followUp = {
    required: true,
    date: date,
    completed: false
  };
  return this.save();
};

emailSchema.statics.findByGmailId = function(gmailId) {
  return this.findOne({ gmailId });
};

emailSchema.statics.findByThread = function(threadId) {
  return this.find({ threadId }).sort({ date: 1 });
};

emailSchema.statics.findUnprocessed = function(userId, limit = 10) {
  return this.find({ userId, processed: false })
    .limit(limit)
    .sort({ date: -1 });
};

emailSchema.statics.findByCategory = function(userId, category, options = {}) {
  const query = { userId, category };

  if (options.isRead !== undefined) query.isRead = options.isRead;
  if (options.isStarred !== undefined) query.isStarred = options.isStarred;
  if (options.startDate || options.endDate) {
    query.date = {};
    if (options.startDate) query.date.$gte = options.startDate;
    if (options.endDate) query.date.$lte = options.endDate;
  }

  return this.find(query)
    .limit(options.limit || 50)
    .skip(options.skip || 0)
    .sort({ date: -1 });
};

const Email = mongoose.model('Email', emailSchema);

module.exports = Email;