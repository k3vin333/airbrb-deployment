import { useNavigate, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import configData from '../config.json';
import { useAuth } from '../context/AuthContext';

// Host view for managing bookings + stats per listing
export default function HostedListingBookings() {
  const { listingId } = useParams();
  const navigate = useNavigate();
  const { token, email } = useAuth();
  const [listing, setListing] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [actionError, setActionError] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const backendUrl = configData.backendUrl;

  const fetchBookingsData = async () => {
    const bookingsResponse = await fetch(`${backendUrl}/bookings`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });
    const bookingsData = await bookingsResponse.json();
    if (!bookingsResponse.ok) {
      throw new Error(bookingsData.error || 'Failed to fetch bookings');
    }
    return bookingsData.bookings || [];
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      setActionError('');
      setListing(null);
      setBookings([]);
      setIsOwner(false);

      const listingResponse = await fetch(`${backendUrl}/listings/${listingId}`, {
        method: 'GET',
        headers: { 
          'Content-Type': 'application/json' 
        },
      });

      const listingData = await listingResponse.json();
      if (!listingResponse.ok) {
        throw new Error(listingData.error || 'Failed to fetch listing details');
      }

      if (!listingData.listing || listingData.listing.owner !== email) {
        throw new Error('You are not authorised to view bookings for this listing.');
      }

      const bookingsList = await fetchBookingsData();

      setListing(listingData.listing);
      const filteredBookings = bookingsList.filter(
        (booking) => String(booking.listingId) === String(listingId)
      );
      setBookings(filteredBookings);
      setIsOwner(true);
      setLoading(false);
    } catch (err) {
      setError(err.message || 'Unexpected error');
      setLoading(false);
    }
  };

  // Load listing + bookings when params/auth change
  useEffect(() => {
    if (listingId && token && email) {
      loadData();
    } else {
      setListing(null);
      setBookings([]);
      setIsOwner(false);
      setLoading(false);
    }
  }, [backendUrl, listingId, token, email]);

  const refreshBookings = async () => {
    try {
      const bookingsList = await fetchBookingsData();
      const filteredBookings = bookingsList.filter(
        (booking) => String(booking.listingId) === String(listingId)
      );
      setBookings(filteredBookings);
    } catch (err) {
      setActionError(err.message || 'Failed to refresh bookings');
    }
  };

  const updateBookingStatus = async (bookingId, action) => {
    if (!bookingId) {
      return;
    }

    try {
      setIsUpdating(true);
      setActionError('');

      const response = await fetch(`${backendUrl}/bookings/${action}/${bookingId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Failed to ${action} booking`);
      }

      await refreshBookings();
    } catch (err) {
      setActionError(err.message || `Unable to ${action} booking`);
    } finally {
      setIsUpdating(false);
    }
  };

  const pendingBookings = bookings.filter(booking => booking.status === 'pending');
  const nonPendingBookings = bookings.filter(booking => booking.status !== 'pending');
  const acceptedBookings = bookings.filter(booking => booking.status === 'accepted');

  const getPublishedDays = () => {
    if (!listing) {
      return 0;
    }
    const publishedDate = listing.postedOn || listing.publishedOn || listing.createdAt;
    if (!publishedDate) {
      return 0;
    }
    const startDate = new Date(publishedDate);
    if (Number.isNaN(startDate.getTime())) {
      return 0;
    }
    const now = new Date();
    const millisecondsPerDay = 1000 * 60 * 60 * 24;
    const difference = now.getTime() - startDate.getTime();
    if (difference < 0) {
      return 0;
    }
    return Math.floor(difference / millisecondsPerDay);
  };

  const getCurrentYearStats = () => {
    const currentYear = new Date().getFullYear();
    let totalDays = 0;
    let totalProfit = 0;

    acceptedBookings.forEach(booking => {
      if (!booking.dateRange || !booking.dateRange.from || !booking.dateRange.to) {
        return;
      }
      const startDate = new Date(booking.dateRange.from);
      const endDate = new Date(booking.dateRange.to);
      if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
        return;
      }

      const rangeStart = new Date(currentYear, 0, 1);
      const rangeEnd = new Date(currentYear, 11, 31, 23, 59, 59, 999);

      const effectiveStart = startDate > rangeStart ? startDate : rangeStart;
      const effectiveEnd = endDate < rangeEnd ? endDate : rangeEnd;

      if (effectiveEnd >= effectiveStart) {
        const millisecondsPerDay = 1000 * 60 * 60 * 24;
        const dayCount = Math.ceil((effectiveEnd - effectiveStart) / millisecondsPerDay);
        totalDays += dayCount;
        if (typeof booking.totalPrice === 'number') {
          totalProfit += booking.totalPrice;
        }
      }
    });

    return {
      totalDays,
      totalProfit
    };
  };

  const { totalDays, totalProfit } = getCurrentYearStats();

  return (
    <div className="selected-listing">
      <h1>Bookings for listing {listingId}</h1>
      {loading && <p>Loading...</p>}
      {!loading && error && (
        <div className="selected-listing-bookings">
          <p style={{ color: 'red' }}>{error}</p>
          <button className="app-button" onClick={() => navigate('/hosted-listings')}>Back to Hosted Listings</button>
        </div>
      )}
      {!loading && !error && listing && (
        <div className="selected-listing-bookings">
          <h2>{listing.title}</h2>
          <p>Published: {listing.postedOn || listing.publishedOn || 'This listing is not published yet'}</p>
          <p>Days online: {getPublishedDays()}</p>
        </div>
      )}
      {!loading && !error && isOwner && bookings.length > 0 && (
        <div>
          {actionError && <p style={{ color: 'red' }}>{actionError}</p>}
          <section className="selected-listing-bookings">
            <h3>This Year&apos;s Stats</h3>
            <p>Total days booked: {totalDays}</p>
            <p>Total profit: ${totalProfit.toFixed(2)}</p>
          </section>

          <section className="selected-listing-bookings">
            <h3>Pending Booking Requests</h3>
            {pendingBookings.length === 0 ? (
              <p>No pending requests.</p>
            ) : (
              <div>
                {pendingBookings.map((booking) => (
                  <div key={booking.id} className="booking-status">
                    <p>Booking #{booking.id}</p>
                    <p>Status: {booking.status}</p>
                    <p>Date range: {booking.dateRange?.from} - {booking.dateRange?.to}</p>
                    <p>Total price: ${booking.totalPrice}</p>
                    <div style={{ display: 'flex', gap: '10px', marginTop: '5px' }}>
                      <button
                        className="app-button"
                        onClick={() => updateBookingStatus(booking.id, 'accept')}
                        disabled={isUpdating}
                      >
                        Accept
                      </button>
                      <button
                        className="app-button"
                        onClick={() => updateBookingStatus(booking.id, 'decline')}
                        disabled={isUpdating}
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="selected-listing-bookings">
            <h3>Booking History</h3>
            {nonPendingBookings.length === 0 ? (
              <p>No booking history yet.</p>
            ) : (
              <div>
                {nonPendingBookings.map((booking) => (
                  <div key={booking.id} className="booking-status">
                    <p>Booking #{booking.id}</p>
                    <p>Status: {booking.status}</p>
                    <p>Date range: {booking.dateRange?.from} - {booking.dateRange?.to}</p>
                    <p>Total price: ${booking.totalPrice}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

