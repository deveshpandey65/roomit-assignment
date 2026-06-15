import express from 'express';
import Room from '../models/Room.js';
import Booking from '../models/Booking.js';

const RoomModel = Room.default || Room;
const BookingModel = Booking.default || Booking;

const router = express.Router();

// Get all rooms
router.get('/', async (req, res) => {
  try {
    const rooms = await RoomModel.find().select('name capacity description hourlyRate bufferTimeMinutes');
    res.json(rooms);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get room by ID with availability
router.get('/:id/availability', async (req, res) => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({ error: 'Date parameter is required' });
    }

    const room = await RoomModel.findById(id);
    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    // Get all confirmed bookings for this room on the given date
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const bookings = await BookingModel.find({
      roomId: id,
      date: { $gte: startOfDay, $lte: endOfDay },
      status: 'confirmed'
    }).select('startTime endTime bufferTimeMinutes');

    // Generate 30-minute slots from 8 AM to 6 PM
    const slots = [];
    const slotDuration = 30;
    const businessHours = { start: 8, end: 18 };

    for (let hour = businessHours.start; hour < businessHours.end; hour++) {
      for (let minutes = 0; minutes < 60; minutes += slotDuration) {
        const startHour = String(hour).padStart(2, '0');
        const startMinutes = String(minutes).padStart(2, '0');
        const endMinutes = minutes + slotDuration;
        let endHour = hour;

        if (endMinutes >= 60) {
          endHour = hour + 1;
        }

        const slotEndMinutes = endMinutes % 60;
        const endHour_ = String(endHour).padStart(2, '0');
        const endMinutes_ = String(slotEndMinutes).padStart(2, '0');

        const slotStart = `${startHour}:${startMinutes}`;
        const slotEnd = `${endHour_}:${endMinutes_}`;

        // Check if slot conflicts with any booking
        let isAvailable = true;
        for (const booking of bookings) {
          if (slotConflict(slotStart, slotEnd, booking.startTime, booking.endTime)) {
            isAvailable = false;
            break;
          }
        }

        slots.push({
          start: slotStart,
          end: slotEnd,
          available: isAvailable
        });
      }
    }

    res.json({
      room: {
        id: room._id,
        name: room.name,
        capacity: room.capacity,
        hourlyRate: room.hourlyRate,
        bufferTimeMinutes: room.bufferTimeMinutes
      },
      date,
      slots
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Helper function to check if two time slots conflict
function slotConflict(slot1Start, slot1End, slot2Start, slot2End) {
  const timeToMinutes = (time) => {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  };

  const s1 = timeToMinutes(slot1Start);
  const e1 = timeToMinutes(slot1End);
  const s2 = timeToMinutes(slot2Start);
  const e2 = timeToMinutes(slot2End);

  return s1 < e2 && e1 > s2;
}

export default router;