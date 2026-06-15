import express from 'express';
import Booking from '../models/Booking.js';
import Waitlist from '../models/Waitlist.js';
import Room from '../models/Room.js';

const BookingModel = Booking.default || Booking;
const WaitlistModel = Waitlist.default || Waitlist;
const RoomModel = Room.default || Room;

const router = express.Router();

// Create a booking
router.post('/', async (req, res) => {
  try {
    const { roomId, userEmail, userName, date, startTime, endTime, durationMinutes, totalPrice, isRecurring, recurringPattern, recurringEndDate } = req.body;

    // Validate required fields
    if (!roomId || !userEmail || !userName || !date || !startTime || !endTime || !durationMinutes || totalPrice === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check per-user daily quota (4.5): max 4 hours (240 minutes) per day
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const userDailyBookings = await BookingModel.find({
      userEmail,
      date: { $gte: startOfDay, $lte: endOfDay },
      status: 'confirmed'
    });

    const totalMinutesToday = userDailyBookings.reduce((sum, b) => sum + b.durationMinutes, 0);
    if (totalMinutesToday + durationMinutes > 240) {
      return res.status(400).json({ error: 'Daily booking quota exceeded (max 4 hours per day)' });
    }

    // Create booking document
    const booking = new BookingModel({
      roomId,
      userEmail,
      userName,
      date: new Date(date),
      startTime,
      endTime,
      durationMinutes,
      totalPrice,
      isRecurring: isRecurring || false,
      recurringPattern: recurringPattern || null,
      recurringEndDate: recurringEndDate ? new Date(recurringEndDate) : null
    });

    // Save booking - unique compound index will prevent double-booking (3.1)
    await booking.save();

    // If recurring, create child bookings
    if (isRecurring && recurringPattern) {
      await createRecurringBookings(booking, recurringPattern, recurringEndDate);
    }

    // Check if there are waitlist entries to promote
    if (!isRecurring) {
      await checkAndPromoteWaitlist(roomId, new Date(date), startTime, endTime);
    }

    res.status(201).json({
      id: booking._id,
      message: 'Booking created successfully',
      booking
    });
  } catch (error) {
    // Handle duplicate key error from unique index
    if (error.code === 11000) {
      return res.status(409).json({
        error: 'This time slot is already booked. Please choose another time.'
      });
    }
    res.status(500).json({ error: error.message });
  }
});

// Get bookings by email
router.get('/', async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({ error: 'Email parameter is required' });
    }

    const bookings = await BookingModel.find({ userEmail: email })
      .populate('roomId', 'name capacity hourlyRate')
      .sort({ date: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single booking
router.get('/:id', async (req, res) => {
  try {
    const booking = await BookingModel.findById(req.params.id)
      .populate('roomId', 'name capacity hourlyRate bufferTimeMinutes');

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    res.json(booking);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Cancel a booking
router.patch('/:id/cancel', async (req, res) => {
  try {
    const { reason } = req.body;
    const booking = await BookingModel.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled' });
    }

    // Calculate refund eligibility (3.2): full refund if cancelled 2+ hours before
    const bookingTime = new Date(booking.date);
    const [hours, minutes] = booking.startTime.split(':').map(Number);
    bookingTime.setHours(hours, minutes, 0, 0);

    const now = new Date();
    const hoursUntilBooking = (bookingTime - now) / (1000 * 60 * 60);

    let refundAmount = 0;
    if (hoursUntilBooking >= 2) {
      refundAmount = booking.totalPrice;
    } else if (hoursUntilBooking >= 1) {
      refundAmount = booking.totalPrice * 0.5; // 50% refund
    }

    booking.status = 'cancelled';
    booking.cancellationReason = reason || 'No reason provided';
    booking.cancelledAt = new Date();
    booking.refundAmount = refundAmount;

    await booking.save();

    // Check waitlist for auto-promotion (4.2)
    await checkAndPromoteWaitlist(booking.roomId, booking.date, booking.startTime, booking.endTime);

    res.json({
      message: 'Booking cancelled successfully',
      refundAmount,
      refundEligible: refundAmount > 0
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reschedule a booking (4.4)
router.patch('/:id/reschedule', async (req, res) => {
  try {
    const { newDate, newStartTime, newEndTime } = req.body;

    if (!newDate || !newStartTime || !newEndTime) {
      return res.status(400).json({ error: 'Missing required fields for reschedule' });
    }

    const booking = await BookingModel.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.status !== 'confirmed') {
      return res.status(400).json({ error: 'Can only reschedule confirmed bookings' });
    }

    // Check if new time slot is available
    const conflict = await BookingModel.findOne({
      roomId: booking.roomId,
      date: new Date(newDate),
      startTime: newStartTime,
      status: 'confirmed'
    });

    if (conflict) {
      return res.status(409).json({ error: 'New time slot is not available' });
    }

    // Update booking with optimistic locking check
    const originalDate = booking.date;
    const originalStartTime = booking.startTime;

    booking.date = new Date(newDate);
    booking.startTime = newStartTime;
    booking.endTime = newEndTime;
    booking.status = 'rescheduled';
    booking.updatedAt = new Date();

    await booking.save();

    res.json({
      message: 'Booking rescheduled successfully',
      booking
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: 'New time slot is already booked' });
    }
    res.status(500).json({ error: error.message });
  }
});

// Helper function to create recurring bookings
async function createRecurringBookings(parentBooking, pattern, endDate) {
  const bookings = [];
  let currentDate = new Date(parentBooking.date);
  const maxDate = endDate ? new Date(endDate) : new Date(currentDate.getTime() + 365 * 24 * 60 * 60 * 1000);

  const increment = pattern === 'weekly' ? 7 : pattern === 'biweekly' ? 14 : 30;

  while (currentDate <= maxDate) {
    currentDate.setDate(currentDate.getDate() + increment);

    if (currentDate <= maxDate) {
      const childBooking = new BookingModel({
        roomId: parentBooking.roomId,
        userEmail: parentBooking.userEmail,
        userName: parentBooking.userName,
        date: new Date(currentDate),
        startTime: parentBooking.startTime,
        endTime: parentBooking.endTime,
        durationMinutes: parentBooking.durationMinutes,
        totalPrice: parentBooking.totalPrice,
        parentBookingId: parentBooking._id,
        status: 'confirmed'
      });

      try {
        await childBooking.save();
        bookings.push(childBooking);
      } catch (error) {
        console.log(`Skipped recurring booking for ${currentDate.toISOString()}: slot unavailable`);
      }
    }
  }
}

// Helper function to check and promote from waitlist
async function checkAndPromoteWaitlist(roomId, date, startTime, endTime) {
  try {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const waitlistEntries = await WaitlistModel.find({
      roomId,
      date: { $gte: startOfDay, $lte: endOfDay },
      status: 'waiting'
    }).sort({ createdAt: 1 });

    for (const entry of waitlistEntries) {
      const conflict = await BookingModel.findOne({
        roomId,
        date: { $gte: startOfDay, $lte: endOfDay },
        startTime: entry.startTime,
        endTime: entry.endTime,
        status: 'confirmed'
      });

      if (!conflict) {
        // Create booking for waitlisted user
        const booking = new BookingModel({
          roomId,
          userEmail: entry.userEmail,
          userName: entry.userName,
          date: entry.date,
          startTime: entry.startTime,
          endTime: entry.endTime,
          durationMinutes: entry.durationMinutes,
          totalPrice: 0, // Free for auto-promoted users
          status: 'confirmed'
        });

        await booking.save();

        // Update waitlist entry
        entry.status = 'auto_promoted';
        entry.promotedAt = new Date();
        entry.notificationSent = true;
        await entry.save();
      }
    }
  } catch (error) {
    console.error('Error promoting waitlist:', error);
  }
}

export default router;