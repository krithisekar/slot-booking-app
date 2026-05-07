import { useState, useEffect, useMemo } from 'react';
import { format, addDays, subDays, isSameDay, startOfDay } from 'date-fns';
import { ChevronLeft, ChevronRight, CheckCircle2, Clock } from 'lucide-react';

const DURATION_OPTIONS = [
  { label: '30 Min', value: 30 },
  { label: '1 Hour', value: 60 },
  { label: '2 Hours', value: 120 }
];

const generateSlots = (duration) => {
  const slots = [];
  const addWindow = (startH, endH) => {
    for (let h = startH; h < endH; h++) {
      for (let m = 0; m < 60; m += 30) {
        if (h * 60 + m + duration <= endH * 60) {
          slots.push(`${h.toString().padStart(2, '0')}:${m === 0 ? '00' : '30'}`);
        }
      }
    }
  };
  addWindow(10, 14); 
  addWindow(16, 20); 
  return slots;
};

const timeToMins = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

function App() {
  const [currentDate, setCurrentDate] = useState(startOfDay(new Date()));
  const [duration, setDuration] = useState(60);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  useEffect(() => {
    fetchSlots(currentDate);
  }, [currentDate]);

  const fetchSlots = async (date) => {
    setLoading(true);
    try {
      const dateStr = format(date, 'yyyy-MM-dd');
      const res = await fetch(`/api/slots?date=${dateStr}`);
      if (res.ok) {
        const data = await res.json();
        setBookedSlots(data.slots || []);
      }
    } catch (err) {
      console.error('Error fetching slots:', err);
    } finally {
      setLoading(false);
    }
  };

  const availableSlots = useMemo(() => {
    const allSlots = generateSlots(duration);
    const now = new Date();
    const isToday = isSameDay(currentDate, now);
    const currentMins = now.getHours() * 60 + now.getMinutes();
    
    return allSlots.map(time => {
      const startMins = timeToMins(time);
      const endMins = startMins + duration;
      
      if (isToday && startMins <= currentMins) {
        return { time, available: false };
      }
      
      const isOverlap = bookedSlots.some(b => {
        const bStart = timeToMins(b.slot_time);
        const bEnd = bStart + b.slot_duration;
        return startMins < bEnd && endMins > bStart;
      });
      
      return { time, available: !isOverlap };
    });
  }, [duration, currentDate, bookedSlots]);

  const handleBook = (slotTime) => {
    setSelectedSlot(slotTime);
    setIsModalOpen(true);
  };

  return (
    <div className="app-container">
      <Header currentDate={currentDate} setCurrentDate={setCurrentDate} />
      
      <div className="duration-selector">
        {DURATION_OPTIONS.map(opt => (
          <button 
            key={opt.value}
            className={`duration-btn ${duration === opt.value ? 'active' : ''}`}
            onClick={() => setDuration(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="slot-section">
        <h2>Available Slots</h2>
        {loading ? (
          <div className="loading">Loading slots...</div>
        ) : availableSlots.length === 0 ? (
           <div className="loading">No slots available for this duration.</div>
        ) : (
          <div className="slot-grid">
            {availableSlots.map(slot => (
              <button 
                key={slot.time}
                className="slot-btn"
                disabled={!slot.available}
                onClick={() => handleBook(slot.time)}
              >
                <Clock size={16} />
                {format(new Date(`2000-01-01T${slot.time}`), 'h:mm a')}
              </button>
            ))}
          </div>
        )}
      </div>

      {isModalOpen && (
        <BookingModal 
          date={currentDate}
          time={selectedSlot}
          duration={duration}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => {
            fetchSlots(currentDate);
          }}
        />
      )}
    </div>
  );
}

function Header({ currentDate, setCurrentDate }) {
  const isToday = isSameDay(currentDate, new Date());
  
  return (
    <div className="header">
      <div className="date-display">
        <h1>{format(currentDate, 'EEEE')}</h1>
        <p>{format(currentDate, 'MMMM d, yyyy')}</p>
      </div>
      <div className="date-picker">
        <button 
          className="icon-btn" 
          disabled={isToday}
          onClick={() => setCurrentDate(subDays(currentDate, 1))}
        >
          <ChevronLeft size={20} />
        </button>
        <span>{isToday ? 'Today' : format(currentDate, 'MMM d')}</span>
        <button 
          className="icon-btn"
          onClick={() => setCurrentDate(addDays(currentDate, 1))}
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}

function BookingModal({ date, time, duration, onClose, onSuccess }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !phone) {
      setError('Please fill in all fields');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: name,
          customerPhone: phone,
          bookingDate: format(date, 'yyyy-MM-dd'),
          bookingDay: format(date, 'EEEE'),
          slotTime: time,
          slotDuration: duration
        })
      });

      const data = await res.json();
      if (res.ok) {
        setIsSuccess(true);
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 2500);
      } else {
        setError(data.error || 'Failed to book slot');
      }
    } catch (err) {
      setError('Network error, please try again');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content">
        {isSuccess ? (
          <div className="success-message">
            <CheckCircle2 className="success-icon" />
            <h2>Booking Confirmed!</h2>
            <p>Your shoot is booked for {format(date, 'EEEE')}, {format(new Date(`2000-01-01T${time}`), 'h:mm a')}!</p>
          </div>
        ) : (
          <>
            <h2>Confirm Booking</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
              {format(date, 'EEEE, MMM d')} at {format(new Date(`2000-01-01T${time}`), 'h:mm a')}
            </p>
            
            {error && <div className="error-banner">{error}</div>}
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Full Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="John Doe"
                  value={name}
                  onChange={e => setName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Phone Number</label>
                <input 
                  type="tel" 
                  className="form-input" 
                  placeholder="Enter phone number"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                />
              </div>
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Booking...' : 'Book Now'}
              </button>
              <button type="button" className="btn-cancel" onClick={onClose} disabled={submitting}>
                Cancel
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
