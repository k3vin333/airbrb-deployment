import { useAuth } from "../context/AuthContext";
import configData from '../config.json';
import { useNavigate } from 'react-router-dom';

// Map API Objects to HTML step 1
import { useState, useEffect } from 'react';

export default function HostedListings() {
  // user email is contained within the JWT token as per service.js in backend
  // But we can also store email in AuthContext for simpler use without decoding.
  // Added decode functionto AuthContext.js

  const { email, token } = useAuth();
  const navigate = useNavigate();
  // console.log(token)
  
  // Step 2: Map API objects to HTML
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [publishingListingId, setPublishingListingId] = useState(null);
  const [availabilityRanges, setAvailabilityRanges] = useState([{ from: '', to: '' }]);
  const [publishError, setPublishError] = useState('');

  const backendUrl = configData.backendUrl;

  // Load only listings owned by the logged-in host
  useEffect(() => {
    // Don't fetch if user is not logged in
    if (!email) {
      setLoading(false);
      return;
    }

    fetch(`${backendUrl}/listings`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    })
      .then(response => {
        return response.json().then(data => {
          if (!response.ok) {
            throw new Error(data.error || 'Failed to retrieve listings');
          }
          return data;
        });
      })
      .then(data => {
        const listingData = data.listings;
        const filteredByUserEmail = listingData.filter(listing => listing.owner === email);
        
        // Fetch full details with for each listing
        return Promise.all(
          filteredByUserEmail.map(summaryListing => 
            fetchListingDetail(summaryListing.id).then(fullListing => ({
              ...fullListing,
              // Preserve id from summary to parse into delete function
              id: summaryListing.id
            }))
          )
        );
      })
      .then(fullListings => {
        // Full listings have all data including metadata and id
        setData(fullListings);
        setLoading(false);
      })
      .catch(error => {
        setError(error.message || "Unexpected error");
        setLoading(false);
      });
  }, [email, backendUrl]);

  // Calculate average rating from reviews
  const calculateRating = (reviews) => {
    if (!reviews || reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, review) => acc + (review.rating || 0), 0);
    return sum / reviews.length;
  };

  // Render star rating using SVG symbol pattern (https://ishadeed.com/article/star-rating-svg/)
  const renderStars = (rating, listingId) => {
    const numRating = parseFloat(rating);
    const fullStars = Math.floor(numRating);
    const hasHalfStar = numRating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
    const maskId = `half-${listingId}`;
    // path data from star-icon SVG file
    const starPath = "M14.1,0.43l3.44,8.05l8.72,0.78c0.39,0.03,0.67,0.37,0.64,0.76c-0.02,0.19-0.1,0.35-0.24,0.47l0,0l-6.6,5.76l1.95,8.54c0.09,0.38-0.15,0.75-0.53,0.84c-0.19,0.04-0.39,0-0.54-0.1l-7.5-4.48l-7.52,4.5c-0.33,0.2-0.76,0.09-0.96-0.24c-0.1-0.16-0.12-0.35-0.08-0.52h0l1.95-8.54l-6.6-5.76c-0.29-0.25-0.32-0.7-0.07-0.99C0.3,9.35,0.48,9.28,0.66,9.27l8.7-0.78l3.44-8.06c0.15-0.36,0.56-0.52,0.92-0.37C13.9,0.13,14.03,0.27,14.1,0.43L14.1,0.43L14.1,0.43z";

    return (
      <div className="user-ratings" style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
        <svg width="0" height="0" style={{ position: 'absolute' }}>
          <defs>
            <mask id={maskId}>
              <rect x="0" y="0" width="25" height="25" fill="white" />
              <rect x="50%" y="0" width="25" height="25" fill="grey" />
            </mask>
            <symbol viewBox="0 0 25 25" id={`star-${listingId}`}>
              <path d={starPath} />
            </symbol>
          </defs>
        </svg>

        {[...Array(fullStars)].map((_, starIndex) => (
          <svg key={`full-${starIndex}`} className="c-icon active" width="20" height="20" viewBox="0 0 25 25">
            <use href={`#star-${listingId}`} />
          </svg>
        ))}

        {hasHalfStar && (
          <svg className="c-icon" width="20" height="20" viewBox="0 0 25 25">
            <use href={`#star-${listingId}`} mask={`url(#${maskId})`} fill="#FFD401" />
            <use href={`#star-${listingId}`} fill="none"/>
          </svg>
        )}

        {[...Array(emptyStars)].map((_, starIndex) => (
          <svg key={`empty-${starIndex}`} className="c-icon" width="20" height="20" viewBox="0 0 25 25">
            <use href={`#star-${listingId}`} />
          </svg>
        ))}
      </div>
    );
  };

  // Helper function to fetch a listing's full details (including metadata)
  const fetchListingDetail = (listingId) => {
    return fetch(`${backendUrl}/listings/${listingId}`, {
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
          return data.listing;
        });
      });
  }
  
  const editListing = (listingId) => {
    navigate(`/hosted-listings/${listingId}/edit`);
  }

  const viewBookings = (listingId) => {
    navigate(`/hosted-listings/${listingId}/bookings`);
  }

  const createListing = () => {
    navigate(`/hosted-listings/create`);
  }

  const deleteListing = (listingId) => {
    setError(null);
    return fetch(`${backendUrl}/listings/${listingId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
    })
      .then(response => {
        return response.json().then(data => {
          if (!response.ok) {
            throw new Error(data.error || 'Failed to delete listing details');
          }
        });
      })
      .then (() => {
        setData(prevData => prevData.filter(listing => listing.id !== listingId));
      })
      .catch(error => {
        setError(error.message || "unexpected error");
      });
  }

  const openPublishModal = (listingId) => {
    setPublishingListingId(listingId);
    setAvailabilityRanges([{ from: '', to: '' }]);
    setPublishError('');
    setShowPublishModal(true);
  }

  const closePublishModal = () => {
    setShowPublishModal(false);
    setPublishingListingId(null);
    setAvailabilityRanges([{ from: '', to: '' }]);
    setPublishError('');
  }

  const addAvailabilityRange = () => {
    setAvailabilityRanges([...availabilityRanges, { from: '', to: '' }]);
  }

  const removeAvailabilityRange = (index) => {
    if (availabilityRanges.length > 1) {
      setAvailabilityRanges(availabilityRanges.filter((_, i) => i !== index));
    }
  }

  const updateAvailabilityRange = (index, field, value) => {
    const updated = [...availabilityRanges];
    updated[index][field] = value;
    setAvailabilityRanges(updated);
  }

  const publishListing = (listingId) => {
    setPublishError('');

    // Validate that at least one range
    if (availabilityRanges.length === 0) {
      setPublishError('At least one availability date range is required');
      return;
    }

    // all ranges must have from and to dates, and to must be after from
    for (let i = 0; i < availabilityRanges.length; i++) {
      const range = availabilityRanges[i];
      if (!range.from || !range.to) {
        setPublishError('All date ranges must have both start and end dates');
        return;
      }
      if (new Date(range.to) <= new Date(range.from)) {
        setPublishError('End date must be after start date for all ranges');
        return;
      }
    }

    // Format availability array for API
    const availability = availabilityRanges.map(range => ({
      from: range.from,
      to: range.to
    }));

    return fetch(`${backendUrl}/listings/publish/${listingId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ availability })
    })
      .then(response => {
        return response.json().then(data => {
          if (!response.ok) {
            throw new Error(data.error || 'Failed to publish listing');
          }
        });
      })
      .then(() => {
        // Refresh the listing data to get updated published status
        return fetchListingDetail(listingId);
      })
      .then(updatedListing => {
        setData(prevData => 
          prevData.map(listing => 
            listing.id === listingId 
              ? { ...updatedListing, id: listingId }
              : listing
          )
        );
        closePublishModal();
      })
      .catch(error => {
        setPublishError(error.message || "Unexpected error");
      });
  }

  const unpublishListing = (listingId) => {
    setError(null);
    return fetch(`${backendUrl}/listings/unpublish/${listingId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
    })
      .then(response => {
        return response.json().then(data => {
          if (!response.ok) {
            throw new Error(data.error || 'Failed to unpublish listing');
          }
        });
      })
      .then(() => {
        // Refresh the listing data to get updated published status
        return fetchListingDetail(listingId);
      })
      .then(updatedListing => {
        setData(prevData => {
          // Create a new array by mapping through all existing listings
          const updatedData = prevData.map(listing => {
            // Check if this is the listing we just unpublished
            if (listing.id === listingId) {
              // Replace it with the fresh data from the server, ensuring id is preserved
              return { ...updatedListing, id: listingId };
            } else {
              // Keep all other listings unchanged
              return listing;
            }
          });
          // Return the new array to update the state
          return updatedData;
        });
      })
      .catch(error => {
        setError(error.message || "Unexpected error");
      });
  }

  return (
    <div>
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
      <h1>Hosted Listings</h1>
      <button className="app-button create-listing-button" onClick={() => createListing()}>Create Listing</button>
      {loading && <p>Loading...</p>}
      {!loading && error && (
        <h1 className="error-hosted-listings">
          There was an error retrieving hosted listings: {error}
        </h1>
      )}
      {!loading && !error && data.length === 0 && (
        <h1 className="no-hosted-listings">
          There are no listings
        </h1>
      )}
      {!loading && !error && data && (
        <div className="all-listings-grid">
          {data.map((listing) => (
            <div key={listing.id} className="listing-card hosted-listing-card">
              <img src={listing.thumbnail} alt="Listing Thumbnail" />
              <div className="listing-card-body">
                <div className="hosted-card-header">
                  <h3>{listing.title}</h3>
                  {listing.published && <span className="hosted-card-status">Published</span>}
                </div>
                <p>Price per night: {listing.price}</p>
                <div className="hosted-card-rating">
                  {(() => {
                    const rating = calculateRating(listing.reviews);
                    return (
                      <>
                        {renderStars(rating, listing.id)}
                        <span>({rating.toFixed(1)})</span>
                      </>
                    );
                  })()}
                </div>
                <p>Total reviews: {listing.reviews.length}</p>
                <p>Property type: {listing.metadata?.propertyType || 'N/A'}</p>
                <p>Beds: {listing.metadata?.beds || 'N/A'}</p>
                <p>Bathrooms: {listing.metadata?.bathrooms || 'N/A'}</p>
                <div className="hosted-card-actions">
                  <button className="app-button" onClick={() => editListing(listing.id)}>Edit</button>
                  <button className="app-button" onClick={() => viewBookings(listing.id)}>View Bookings</button>
                  <button className="app-button" onClick={() => deleteListing(listing.id)}>Delete</button>
                  {!listing.published && (
                    <button className="app-button" onClick={() => openPublishModal(listing.id)}>Publish</button>
                  )}
                  {listing.published && (
                    <button className="app-button" onClick={() => unpublishListing(listing.id)}>Unpublish</button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showPublishModal && (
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
            <h2>Publish Listing</h2>
            <p>Add availability date ranges for this listing</p>
            {publishError && <div style={{ color: 'red', marginBottom: '10px' }}>{publishError}</div>}
            
            {availabilityRanges.map((range, index) => (
              <div key={index} style={{ marginBottom: '15px', padding: '10px', border: '1px solid #ccc', borderRadius: '4px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>
                  Start Date
                  <input
                    type="date"
                    value={range.from}
                    onChange={(e) => updateAvailabilityRange(index, 'from', e.target.value)}
                    style={{ display: 'block', width: '50%', marginTop: '5px', padding: '5px' }}
                    required
                  />
                </label>
                <label style={{ display: 'block', marginBottom: '5px' }}>
                  End Date
                  <input
                    type="date"
                    value={range.to}
                    onChange={(e) => updateAvailabilityRange(index, 'to', e.target.value)}
                    style={{ display: 'block', width: '50%', marginTop: '5px', padding: '5px' }}
                    required
                  />
                </label>
                {availabilityRanges.length > 1 && (
                  <button 
                    type="button"
                    onClick={() => removeAvailabilityRange(index)}
                    style={{ marginTop: '5px', padding: '5px 10px', backgroundColor: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                  >
                    Remove Range
                  </button>
                )}
              </div>
            ))}
            
            <button 
              type="button"
              onClick={addAvailabilityRange}
              style={{ marginBottom: '15px', padding: '8px 15px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
            >
              Add Another Range
            </button>
            
            <div style={{ display: 'flex', gap: '10px' }}>
              <button 
                onClick={() => publishListing(publishingListingId)}
                style={{ padding: '8px 15px', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
              >
                Publish
              </button>
              <button 
                onClick={closePublishModal}
                style={{ padding: '8px 15px', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
