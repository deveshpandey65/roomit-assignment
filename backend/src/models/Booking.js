import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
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
  totalPrice: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['confirmed', 'cancelled', 'rescheduled'],
    default: 'confirmed'
  },
  isRecurring: {
    type: Boolean,
    default: false
  },
  recurringPattern: {
    type: String,
    enum: ['weekly', 'biweekly', 'monthly'],
    default: null
  },
  recurringEndDate: Date,
  parentBookingId: mongoose.Schema.Types.ObjectId,
  cancellationReason: String,
  cancelledAt: Date,
  refundAmount: Number,
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Compound unique index to prevent double-booking (core requirement 3.1)
bookingSchema.index(
  { roomId: 1, date: 1, startTime: 1, status: 1 },
  { unique: true, sparse: true, partialFilterExpression: { status: 'confirmed' } }
);

// Index for quick lookups by email
bookingSchema.index({ userEmail: 1 });

// Index for recurring bookings
bookingSchema.index({ parentBookingId: 1 });

export default mongoose.model('Booking', bookingSchema);
