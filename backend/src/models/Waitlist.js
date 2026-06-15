import mongoose from 'mongoose';

const waitlistSchema = new mongoose.Schema({
  roomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: true
  },
  userEmail: {
    type: String,
    required: true
  },
  userName: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  startTime: {
    type: String,
    required: true
  },
  endTime: {
    type: String,
    required: true
  },
  durationMinutes: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['waiting', 'auto_promoted', 'cancelled'],
    default: 'waiting'
  },
  notificationSent: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  promotedAt: Date
});

// Index for quick lookups
waitlistSchema.index({ roomId: 1, date: 1, startTime: 1 });
waitlistSchema.index({ userEmail: 1 });

export default mongoose.model('Waitlist', waitlistSchema);
