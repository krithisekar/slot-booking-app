export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const data = await request.json();
    const { customerName, customerPhone, bookingDate, bookingDay, slotTime, slotDuration } = data;

    if (!customerName || !customerPhone || !bookingDate || !bookingDay || !slotTime || !slotDuration) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), { 
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const { results } = await env.DB.prepare(
      'SELECT slot_time, slot_duration FROM bookings WHERE booking_date = ?'
    ).bind(bookingDate).all();
    
    const timeToMins = (t) => {
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m;
    };
    
    const newStart = timeToMins(slotTime);
    const newEnd = newStart + parseInt(slotDuration, 10);
    
    for (const b of results) {
       const bStart = timeToMins(b.slot_time);
       const bEnd = bStart + b.slot_duration;
       if (newStart < bEnd && newEnd > bStart) {
          return new Response(JSON.stringify({ error: 'Slot is already booked' }), { 
            status: 409,
            headers: { 'Content-Type': 'application/json' }
          });
       }
    }

    await env.DB.prepare(
      'INSERT INTO bookings (customer_name, customer_phone, booking_date, booking_day, slot_time, slot_duration) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(customerName, customerPhone, bookingDate, bookingDay, slotTime, parseInt(slotDuration, 10)).run();

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return new Response(JSON.stringify({ error: 'Slot is already booked' }), { 
        status: 409,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    return new Response(JSON.stringify({ error: err.message }), { 
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
