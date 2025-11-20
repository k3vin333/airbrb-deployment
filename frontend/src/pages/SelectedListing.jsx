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

// Listing detail page: info, booking form, reviews, user status
export default function SelectedListing() {
  const backendUrl = configData.backendUrl;
  const { listingId } = useParams();
  const { token, isLoggedIn, email } = useAuth();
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
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [newReviewRating, setNewReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [reviewError, setReviewError] = useState('');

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

  // When logged in, fetch the viewer's bookings for this listing
  useEffect(() => {
    if (!token || !listingId || !email) {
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
          booking => String(booking.listingId) === String(listingId) && booking.owner === email,
        );
        setUserBookings(bookings);
      })
      .catch(fetchError => {
        console.error(fetchError);
      });
  }, [backendUrl, listingId, token, email]);

  // Compute price per stay if user selected a range on All Listings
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
              booking => String(booking.listingId) === String(listingId) && booking.owner === email,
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

  const openReviewModal = () => {
    const eligibleBookings = userBookings.filter(booking => booking.status === 'accepted' || booking.status === 'pending');
    if (eligibleBookings.length > 0) {
      setSelectedBookingId(eligibleBookings[0].id);
      setShowReviewModal(true);
      setReviewError('');
      setNewReviewRating(0);
      setReviewComment('');
    }
  };

  const closeReviewModal = () => {
    setShowReviewModal(false);
    setNewReviewRating(0);
    setReviewComment('');
    setReviewError('');
    setSelectedBookingId(null);
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    setReviewError('');

    if (newReviewRating === 0) {
      setReviewError('Please select a rating');
      return;
    }

    if (!selectedBookingId) {
      setReviewError('Please select a booking');
      return;
    }

    fetch(`${backendUrl}/listings/${listingId}/review/${selectedBookingId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        review: {
          rating: newReviewRating,
          text: reviewComment,
        },
      }),
    })
      .then(response => {
        return response.json().then(data => {
          if (!response.ok) {
            throw new Error(data.error || 'Failed to submit review');
          }
          return data;
        });
      })
      .then(() => {
        closeReviewModal();
        // Refresh listing data to show new review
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
            setReviews(listing.reviews || []);
            setReviewRating(calculateAverageRating(listing.reviews || []));
          })
          .catch(() => {
          });
      })
      .catch(fetchError => {
        setReviewError(fetchError.message || 'Failed to submit review');
      });
  };

  const renderStarRatingSelector = () => {
    const starPath = "M14.1,0.43l3.44,8.05l8.72,0.78c0.39,0.03,0.67,0.37,0.64,0.76c-0.02,0.19-0.1,0.35-0.24,0.47l0,0l-6.6,5.76l1.95,8.54c0.09,0.38-0.15,0.75-0.53,0.84c-0.19,0.04-0.39,0-0.54-0.1l-7.5-4.48l-7.52,4.5c-0.33,0.2-0.76,0.09-0.96-0.24c-0.1-0.16-0.12-0.35-0.08-0.52h0l1.95-8.54l-6.6-5.76c-0.29-0.25-0.32-0.7-0.07-0.99C0.3,9.35,0.48,9.28,0.66,9.27l8.7-0.78l3.44-8.06c0.15-0.36,0.56-0.52,0.92-0.37C13.9,0.13,14.03,0.27,14.1,0.43L14.1,0.43L14.1,0.43z";

    return (
      <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
        <svg width="0" height="0" style={{ position: 'absolute' }}>
          <defs>
            <symbol viewBox="0 0 25 25" id="review-star-selector">
              <path d={starPath} />
            </symbol>
          </defs>
        </svg>
        {[1, 2, 3, 4, 5].map(rating => (
          <svg
            key={rating}
            className={newReviewRating >= rating ? 'c-icon active' : 'c-icon'}
            width="30"
            height="30"
            viewBox="0 0 25 25"
            style={{ cursor: 'pointer' }}
            onClick={() => setNewReviewRating(rating)}
          >
            <use href="#review-star-selector" />
          </svg>
        ))}
        <span style={{ marginLeft: '10px' }}>{newReviewRating > 0 ? `${newReviewRating} / 5` : 'Select rating'}</span>
      </div>
    );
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
      <style>{`
        .c-icon {
          --star-active: #FFD401;
          --star-inactive: #6c6962;
          fill: var(--star-inactive);
        }
        .c-icon.active {
          fill: var(--star-active);
        }
      `}</style>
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
          <div key={review.id || `${review.text || review.comment}-${review.rating}`} className="review-item">
            <p><strong>Rating:</strong> {review.rating || 'N/A'}</p>
            <p><strong>Comment:</strong> {review.text || review.comment || 'No comment provided'}</p>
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
            <button type="submit" className="app-button">Confirm Booking</button>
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

      {isLoggedIn && userBookings.some(booking => booking.status === 'accepted' || booking.status === 'pending') && (
        <button onClick={openReviewModal}>Review</button>
      )}

      {showReviewModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '8px',
            maxWidth: '500px',
            width: '90%',
            maxHeight: '80vh',
            overflow: 'auto'
          }}>
            <h2>Leave a Review</h2>
            {reviewError && <div style={{ color: 'red', marginBottom: '10px' }}>{reviewError}</div>}
            <form onSubmit={handleReviewSubmit}>
              <label style={{ display: 'block', marginBottom: '15px' }}>
                <div style={{ marginBottom: '10px' }}>Rating:</div>
                {renderStarRatingSelector()}
              </label>
              <label style={{ display: 'block', marginBottom: '15px' }}>
                Comment:
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  style={{ display: 'block', width: '100%', minHeight: '100px', marginTop: '5px', padding: '5px' }}
                  placeholder="Write your review here..."
                />
              </label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" style={{ padding: '8px 15px', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                  Submit Review
                </button>
                <button type="button" onClick={closeReviewModal} style={{ padding: '8px 15px', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}