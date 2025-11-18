import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import configData from '../config.json';

const calculateAverageRating = (listingReviews) => {
  if (!listingReviews || listingReviews.length === 0) {
    return 0;
  }
  const sum = listingReviews.reduce((acc, review) => acc + (review.rating || 0), 0);
  return sum / listingReviews.length;
};

export default function SelectedListing() {
  const backendUrl = configData.backendUrl;
  const { listingId } = useParams();
  const { token, isLoggedIn } = useAuth();
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  // If user used date range set state to true, then display price per stay
  const [dateRange, setDateRange] = useState(false);
  const [pricePerNight, setPricePerNight] = useState('');
  const [pricePerStay, setPricePerStay] = useState('');
  const [propertyImages, setPropertyImages] = useState([]);
  const [propertyType, setPropertyType] = useState('');
  const [reviews, setReviews] = useState([]);
  const [reviewRating, setReviewRating] = useState(0);
  const [numBeds, setNumBeds] = useState('');
  const [numBedrooms, setNumBedrooms] = useState('');
  const [bathrooms, setBathrooms] = useState('');
  const [loading, setLoading] = useState(true);
  const [amenities, setAmenities] = useState('');
  const [error, setError] = useState(null);
  const [userBookings, setUserBookings] = useState([]);
  const [bookingStartDate, setBookingStartDate] = useState('');
  const [bookingEndDate, setBookingEndDate] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');

  const location = useLocation();
  const { state } = location;

  useEffect(() => {
    if (!listingId) {
      setError('Listing ID is missing');
      setLoading(false);
      return;
    }

    setLoading(true);
    fetch(`${backendUrl}/listings/${listingId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    })
      .then(response => {
        return response.json().then(data => {
          if (!response.ok) {
            throw new Error(data.error || 'Failed to retrieve listing details');
          }
          return data;
        });
      })
      .then(data => {
        const listing = data.listing;
        setTitle(listing.title);
        setAddress(typeof listing.address === 'string' ? listing.address : JSON.stringify(listing.address));
        setPricePerNight(listing.price);
        setPropertyImages(listing.metadata?.propertyImages || []);
        setPropertyType(listing.metadata?.propertyType || '');
        setReviews(listing.reviews || []);
        setReviewRating(calculateAverageRating(listing.reviews || []));
        setNumBeds(listing.metadata?.beds ?? '');
        setNumBedrooms(listing.metadata?.bedrooms ?? '');
        setBathrooms(listing.metadata?.bathrooms ?? '');
        setAmenities(listing.metadata?.amenities ?? '');
        setLoading(false);

        if (state?.startDate && state?.endDate) {
          setDateRange(true);
        } else {
          setDateRange(false);
        }
      })
      .catch(fetchError => {
        setError(fetchError.message || 'Failed to load listing');
        setLoading(false);
      });
  }, [backendUrl, listingId, state]);

  useEffect(() => {
    if (!token || !listingId) {
      setUserBookings([]);
      return;
    }

    fetch(`${backendUrl}/bookings`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })
      .then(response => {
        return response.json().then(data => {
          if (!response.ok) {
            throw new Error(data.error || 'Failed to retrieve bookings');
          }
          return data;
        });
      })
      .then(data => {
        const bookings = (data.bookings || []).filter(
          booking => String(booking.listingId) === String(listingId),
        );
        setUserBookings(bookings);
      })
      .catch(fetchError => {
        console.error(fetchError);
      });
  }, [backendUrl, listingId, token]);

  useEffect(() => {
    if (!state?.startDate || !state?.endDate) {
      setDateRange(false);
      setPricePerStay('');
      return;
    }

    setDateRange(true);
    if (!pricePerNight) {
      setPricePerStay('');
      return;
    }

    const start = new Date(state.startDate);
    const end = new Date(state.endDate);
    if (Number.isNaN(start) || Number.isNaN(end)) {
      setPricePerStay('');
      return;
    }

    const millisecondsPerDay = 1000 * 60 * 60 * 24;
    const nights = Math.max(1, Math.round((end - start) / millisecondsPerDay));
    const total = nights * Number(pricePerNight);
    setPricePerStay(total.toFixed(2));
  }, [state, pricePerNight]);

  const handleBookingSubmit = (e) => {
    e.preventDefault();
    setBookingError('');
    setBookingSuccess('');

    if (!bookingStartDate || !bookingEndDate) {
      setBookingError('Please select both start and end dates');
      return;
    }

    const start = new Date(bookingStartDate);
    const end = new Date(bookingEndDate);

    if (Number.isNaN(start) || Number.isNaN(end)) {
      setBookingError('Invalid date format');
      return;
    }

    if (end <= start) {
      setBookingError('End date must be after start date');
      return;
    }

    const millisecondsPerDay = 1000 * 60 * 60 * 24;
    const nights = Math.max(1, Math.round((end - start) / millisecondsPerDay));
    const totalPrice = nights * Number(pricePerNight);

    fetch(`${backendUrl}/bookings/new/${listingId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        dateRange: {
          from: bookingStartDate,
          to: bookingEndDate,
        },
        totalPrice: totalPrice,
      }),
    })
      .then(response => {
        return response.json().then(data => {
          if (!response.ok) {
            throw new Error(data.error || 'Failed to create booking');
          }
          return data;
        });
      })
      .then(() => {
        setBookingSuccess('Booking created successfully!');
        setBookingStartDate('');
        setBookingEndDate('');
        
        // Refresh bookings list
        fetch(`${backendUrl}/bookings`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        })
          .then(response => {
            return response.json().then(data => {
              if (!response.ok) {
                throw new Error(data.error || 'Failed to retrieve bookings');
              }
              return data;
            });
          })
          .then(data => {
            const bookings = (data.bookings || []).filter(
              booking => String(booking.listingId) === String(listingId),
            );
            setUserBookings(bookings);
          })
          .catch(() => {
          });

        setTimeout(() => {
          setBookingSuccess('');
        }, 5000);
      })
      .catch(fetchError => {
        setBookingError(fetchError.message || 'Failed to create booking');
      });
  };

  if (loading) {
    return (
      <div className="selected-listing">
        <p>Loading listing...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="selected-listing">
        <p>Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="selected-listing">
      <h1>{title}</h1>
      <p>Address: {address}</p>
      <p>Type: {propertyType || 'Not specified'}</p>
      <p>Amenities: {Array.isArray(amenities) ? amenities.join(', ') : (amenities || 'None listed')}</p>
      <p>Beds: {numBeds || 'N/A'}</p>
      <p>Bedrooms: {numBedrooms || 'N/A'}</p>
      <p>Bathrooms: {bathrooms || 'N/A'}</p>
      <p>
        Average Rating: {reviewRating.toFixed(1)} ({reviews.length} reviews)
      </p>
      {dateRange && <p>Price per stay: {pricePerStay}</p>}
      {!dateRange && <p>Price per night: {pricePerNight}</p>}

      {propertyImages.length > 0 && (
        <div className="selected-listing-images">
          {propertyImages.map((image, index) => (
            <img key={image || index} src={image} alt={`property-${index}`} />
          ))}
        </div>
      )}

      <div className="selected-listing-reviews">
        <h2>Reviews</h2>
        {reviews.length === 0 && <p>No reviews yet.</p>}
        {reviews.map(review => (
          <div key={review.id || `${review.comment}-${review.rating}`} className="review-item">
            <p><strong>Rating:</strong> {review.rating || 'N/A'}</p>
            <p><strong>Comment:</strong> {review.comment || 'No comment provided'}</p>
          </div>
        ))}
      </div>

      {token && (
        <div className="selected-listing-bookings">
          <h2>Your bookings for this listing</h2>
          {userBookings.length === 0 && <p>No bookings made yet.</p>}
          {userBookings.map(booking => (
            <div key={booking.id} className="booking-status">
              <p>Booking ID: {booking.id}</p>
              <p>Status: {booking.status}</p>
              <p>
                Date range: {booking.dateRange?.start || booking.dateRange?.from || 'N/A'} - 
                {booking.dateRange?.end || booking.dateRange?.to || 'N/A'}
              </p>
            </div>
          ))}
        </div>
      )}
      {isLoggedIn && (
        <div className="booking-form">
          <h2>Make a Booking</h2>
          {bookingError && <div className="error-message">{bookingError}</div>}
          {bookingSuccess && <div className="success-message">{bookingSuccess}</div>}
          <form onSubmit={handleBookingSubmit}>
            <label>
              Start Date
              <input
                type="date"
                value={bookingStartDate}
                onChange={(e) => setBookingStartDate(e.target.value)}
                required
              />
            </label>
            <label>
              End Date
              <input
                type="date"
                value={bookingEndDate}
                onChange={(e) => setBookingEndDate(e.target.value)}
                required
              />
            </label>
            <button type="submit">Confirm Booking</button>
          </form>
          {userBookings.length > 0 && (
            <div className="user-bookings-summary">
              <h3>Your Bookings</h3>
              {userBookings.map(booking => (
                <div key={booking.id}>
                  <p>
                    {booking.dateRange?.start || booking.dateRange?.from || 'N/A'} - {booking.dateRange?.end || booking.dateRange?.to || 'N/A'} (Status: {booking.status})
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}