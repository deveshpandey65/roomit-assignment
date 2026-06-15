import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true
  },
  capacity: {
    type: Number,
    required: true
  },
  description: String,
  hourlyRate: {
    type: Number,
    required: true,
    default: 50
  },
  bufferTimeMinutes: {
    type: Number,
    default: 30,
    description: 'Cleanup buffer after each booking'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model('Room', roomSchema);
