import { useNavigate, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import configData from '../config.json';
import { useAuth } from '../context/AuthContext';

export default function HostedListingBookings() {
  const { listingId } = useParams();
  const navigate = useNavigate();
  const { token, email } = useAuth();
  const [listing, setListing] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOwner, setIsOwner] = useState(false);

  const backendUrl = configData.backendUrl;

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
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

        if (isMounted) {
          setListing(listingData.listing);
          const filteredBookings = (bookingsData.bookings || []).filter(
            (booking) => String(booking.listingId) === String(listingId)
          );
          setBookings(filteredBookings);
          setIsOwner(true);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Unexpected error');
          setLoading(false);
        }
      }
    };

    if (listingId && token) {
      fetchData();
    } else {
      setListing(null);
      setBookings([]);
      setIsOwner(false);
      setLoading(false);
    }

    return () => {
      isMounted = false;
    };
  }, [backendUrl, listingId, token]);

  return (
    <div>
      <h1>Bookings for listing {listingId}</h1>
      {loading && <p>Loading...</p>}
      {!loading && error && (
        <div>
          <p style={{ color: 'red' }}>{error}</p>
          <button onClick={() => navigate('/hosted-listings')}>Back to Hosted Listings</button>
        </div>
      )}
      {!loading && !error && listing && (
        <div>
          <h2>{listing.title}</h2>
          <p>Published: {listing.postedOn || listing.publishedOn || 'This listing is not published yet'}</p>
        </div>
      )}
      {!loading && !error && isOwner && bookings.length > 0 && (
        <div>
          <h3>Bookings</h3>
          <ul>
            {bookings.map((booking) => (
              <li key={booking.id}>
                Booking #{booking.id} - Status: {booking.status}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

