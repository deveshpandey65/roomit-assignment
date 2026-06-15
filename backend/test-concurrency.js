import axios from 'axios';

/**
 * Test Requirement 3.1: Double-Booking Prevention
 * 
 * This script demonstrates that MongoDB's unique compound index
 * prevents two simultaneous booking requests from double-booking
 * the same time slot. One request will succeed (201), the other
 * will fail with a 409 Conflict error.
 */

const API_URL = 'http://localhost:5000/api';

async function testConcurrentBooking() {
  console.log('\n🧪 Testing Double-Booking Prevention (3.1)\n');
  console.log('Two concurrent booking requests for the SAME time slot...\n');

  // Room ID and date (you can change these)
  const roomId = 'need-real-id'; // Will be replaced with actual room ID
  const testDate = new Date().toISOString().split('T')[0];
  const testTime = '10:00';
  const endTime = '11:00';

  // First, get a real room ID
  try {
    const roomsRes = await axios.get(`${API_URL}/rooms`);
    const actualRoomId = roomsRes.data[0]._id;

    console.log(`Room: ${roomsRes.data[0].name}`);
    console.log(`Date: ${testDate}`);
    console.log(`Time: ${testTime} - ${endTime}`);
    console.log('\n---\n');

    // Create two identical booking payloads
    const bookingPayload1 = {
      roomId: actualRoomId,
      userEmail: 'user1@test.com',
      userName: 'User One',
      date: testDate,
      startTime: testTime,
      endTime: endTime,
      durationMinutes: 60,
      totalPrice: 50
    };

    const bookingPayload2 = {
      roomId: actualRoomId,
      userEmail: 'user2@test.com',
      userName: 'User Two',
      date: testDate,
      startTime: testTime,
      endTime: endTime,
      durationMinutes: 60,
      totalPrice: 50
    };

    // Send both requests simultaneously
    console.log('Sending 2 simultaneous booking requests...\n');

    const [res1, res2] = await Promise.allSettled([
      axios.post(`${API_URL}/bookings`, bookingPayload1),
      axios.post(`${API_URL}/bookings`, bookingPayload2)
    ]);

    // Results
    console.log('REQUEST 1 (User One):');
    if (res1.status === 'fulfilled') {
      console.log(`✅ SUCCESS (201 Created)`);
      console.log(`   Booking ID: ${res1.value.data.id}`);
    } else {
      console.log(`❌ FAILED (${res1.reason.response?.status})`);
      console.log(`   Error: ${res1.reason.response?.data?.error}`);
    }

    console.log('\nREQUEST 2 (User Two):');
    if (res2.status === 'fulfilled') {
      console.log(`✅ SUCCESS (201 Created)`);
      console.log(`   Booking ID: ${res2.value.data.id}`);
    } else {
      console.log(`❌ FAILED (${res2.reason.response?.status})`);
      console.log(`   Error: ${res2.reason.response?.data?.error}`);
    }

    console.log('\n---\n');

    // Analysis
    const succeeded = [res1, res2].filter(r => r.status === 'fulfilled').length;
    const failed = [res1, res2].filter(r => r.status === 'rejected').length;

    console.log('RESULT ANALYSIS:');
    console.log(`✅ Succeeded: ${succeeded}`);
    console.log(`❌ Failed: ${failed}`);

    if (succeeded === 1 && failed === 1) {
      console.log('\n✨ PERFECT! Double-booking prevention is working!');
      console.log('   • One request succeeded (got the slot)');
      console.log('   • One request failed (409 Conflict - slot already taken)');
      console.log('   • No double-booking occurred');
    } else if (succeeded === 2) {
      console.log('\n⚠️  WARNING: Both requests succeeded!');
      console.log('   • Double-booking prevention is NOT working');
      console.log('   • Check MongoDB unique index on Booking schema');
    } else if (failed === 2) {
      console.log('\n⚠️  WARNING: Both requests failed!');
      console.log('   • Slot might not be available');
      console.log('   • Try with a different date/time');
    }

    console.log('\n✅ Test complete!\n');

  } catch (error) {
    console.error('Error during test:', error.message);
    console.log('\nMake sure:');
    console.log('1. Backend is running on http://localhost:5000');
    console.log('2. MongoDB is connected');
    console.log('3. Run "npm run seed" to create sample rooms');
  }
}

// Run the test
testConcurrentBooking();
