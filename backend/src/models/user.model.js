const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  name: {
    type: String,
    required: true
  },
  googleId: {
    type: String,
    unique: true,
    sparse: true
  },
  profilePicture: String,
  tokens: {
    access_token: String,
    refresh_token: String,
    expiry_date: Number,
    scope: String
  },
  preferences: {
    categories: {
      type: [String],
      default: ['TO_RESPOND', 'IMPORTANT', 'MEETINGS', 'FYI', 'NEWSLETTERS', 'MARKETING', 'AUTOMATED', 'SPAM']
    },
    autoRespond: {
      type: Boolean,
      default: false
    },
    syncInterval: {
      type: Number,
      default: 5
    },
    emailSignature: {
      type: String,
      default: ''
    },
    draftTone: {
      type: String,
      enum: ['professional', 'friendly', 'casual', 'formal'],
      default: 'professional'
    },
    notificationsEnabled: {
      type: Boolean,
      default: true
    }
  },
  writingStyle: {
    samples: [String],
    learned: {
      type: Boolean,
      default: false
    },
    greetings: [String],
    closings: [String],
    formalityLevel: {
      type: Number,
      default: 0
    }
  },
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'starter', 'professional', 'enterprise'],
      default: 'free'
    },
    validUntil: Date,
    features: {
      maxEmails: {
        type: Number,
        default: 100
      },
      maxDrafts: {
        type: Number,
        default: 10
      },
      aiModel: {
        type: String,
        default: 'gpt-3.5-turbo'
      }
    }
  },
  stats: {
    totalEmails: {
      type: Number,
      default: 0
    },
    totalDrafts: {
      type: Number,
      default: 0
    },
    totalSent: {
      type: Number,
      default: 0
    },
    timeSaved: {
      type: Number,
      default: 0
    },
    lastSync: Date,
    lastActive: Date
  },
  role: String,
  company: String,
  timezone: {
    type: String,
    default: 'UTC'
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

userSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

userSchema.methods.updateTokens = function(tokens) {
  this.tokens = {
    ...this.tokens,
    ...tokens
  };
  return this.save();
};

userSchema.methods.incrementStat = function(statName, value = 1) {
  if (this.stats[statName] !== undefined) {
    this.stats[statName] += value;
    return this.save();
  }
};

userSchema.methods.canUsePremiumFeatures = function() {
  if (this.subscription.plan === 'free') return false;
  if (!this.subscription.validUntil) return false;
  return new Date() < this.subscription.validUntil;
};

userSchema.methods.getEmailQuota = function() {
  return this.subscription.features.maxEmails;
};

userSchema.methods.getDraftQuota = function() {
  return this.subscription.features.maxDrafts;
};

userSchema.statics.findByEmail = function(email) {
  return this.findOne({ email: email.toLowerCase() });
};

userSchema.statics.findByGoogleId = function(googleId) {
  return this.findOne({ googleId });
};

const User = mongoose.model('User', userSchema);

module.exports = User;