import express from 'express';
import Waitlist from '../models/Waitlist.js';
import Booking from '../models/Booking.js';

const WaitlistModel = Waitlist.default || Waitlist;
const BookingModel = Booking.default || Booking;

const router = express.Router();

// Add to waitlist
router.post('/', async (req, res) => {
  try {
    const { roomId, userEmail, userName, date, startTime, endTime, durationMinutes } = req.body;

    if (!roomId || !userEmail || !userName || !date || !startTime || !endTime || !durationMinutes) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const waitlist = new WaitlistModel({
      roomId,
      userEmail,
      userName,
      date: new Date(date),
      startTime,
      endTime,
      durationMinutes,
      status: 'waiting'
    });

    await waitlist.save();

    res.status(201).json({
      message: 'Added to waitlist successfully',
      waitlist
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get waitlist for a user
router.get('/', async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({ error: 'Email parameter is required' });
    }

    const entries = await WaitlistModel.find({ userEmail: email })
      .populate('roomId', 'name capacity hourlyRate')
      .sort({ createdAt: -1 });

    res.json(entries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Remove from waitlist
router.delete('/:id', async (req, res) => {
  try {
    const entry = await WaitlistModel.findByIdAndUpdate(
      req.params.id,
      { status: 'cancelled' },
      { new: true }
    );

    if (!entry) {
      return res.status(404).json({ error: 'Waitlist entry not found' });
    }

    res.json({ message: 'Removed from waitlist', entry });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;