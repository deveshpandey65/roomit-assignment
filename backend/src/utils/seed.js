import mongoose from 'mongoose';
import Room from '../models/Room.js';
import Booking from '../models/Booking.js';
import { connectDB } from '../config/db.js';

const seedDatabase = async () => {
  try {
    await connectDB();

    // Clear existing data
    await Room.deleteMany({});
    await Booking.deleteMany({});

    // Create sample rooms
    const rooms = await Room.insertMany([
      {
        name: 'Conference Room A',
        capacity: 10,
        description: 'Large conference room with video conferencing setup',
        hourlyRate: 50
      },
      {
        name: 'Meeting Room B',
        capacity: 6,
        description: 'Medium meeting room, great for team discussions',
        hourlyRate: 35
      },
      {
        name: 'Focus Room C',
        capacity: 2,
        description: 'Small focus room for 1-on-1 meetings',
        hourlyRate: 20
      },
      {
        name: 'Board Room',
        capacity: 20,
        description: 'Premium board room for executive meetings',
        hourlyRate: 100
      }
    ]);

    console.log(`Created ${rooms.length} rooms`);

    // Create sample bookings - some less than 2 hours away for refund window demo
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const now = new Date();
    const bookingsToCreate = [
      {
        roomId: rooms[0]._id,
        userEmail: 'john@example.com',
        userName: 'John Doe',
        date: today,
        startTime: '09:00',
        endTime: '10:00',
        durationMinutes: 60,
        totalPrice: 50
      },
      {
        roomId: rooms[0]._id,
        userEmail: 'jane@example.com',
        userName: 'Jane Smith',
        date: today,
        startTime: '11:00',
        endTime: '12:30',
        durationMinutes: 90,
        totalPrice: 75
      },
      {
        roomId: rooms[1]._id,
        userEmail: 'bob@example.com',
        userName: 'Bob Wilson',
        date: today,
        startTime: '14:00',
        endTime: '15:00',
        durationMinutes: 60,
        totalPrice: 35
      },
      {
        roomId: rooms[2]._id,
        userEmail: 'alice@example.com',
        userName: 'Alice Johnson',
        date: new Date(today.getTime() + 1 * 24 * 60 * 60 * 1000),
        startTime: '10:00',
        endTime: '11:00',
        durationMinutes: 60,
        totalPrice: 20
      }
    ];

    await Booking.insertMany(bookingsToCreate);
    console.log(`Created ${bookingsToCreate.length} sample bookings`);

    console.log('Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedDatabase();
