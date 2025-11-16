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

  const backendUrl = configData.backendUrl;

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
      <button onClick={() => createListing()}>Create Listing</button>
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
        <div>
          {data.map((listing) => (
            <div key={listing.id} className="hosted-listing">
              <h1>{listing.title}</h1>
              <p>Price per night: {listing.price}</p>
              <img src={listing.thumbnail} alt="Listing Thumbnail"/>
              <div>
                {(() => {
                  const rating = calculateRating(listing.reviews);
                  return (
                    <>
                      {renderStars(rating, listing.id)}
                      <span style={{ marginLeft: '8px' }}>({rating.toFixed(1)})</span>
                    </>
                  );
                })()}
              </div>
              <p>Total reviews: {listing.reviews.length}</p>
              <p>Property type: {listing.metadata?.propertyType || 'N/A'}</p>
              <p>Beds: {listing.metadata?.beds || 'N/A'}</p>
              <p>Bathrooms: {listing.metadata?.bathrooms || 'N/A'}</p>
              <button onClick={() => editListing(listing.id)}>Edit Listing</button>
              <button onClick={() => deleteListing(listing.id)}>Delete Listing</button>
            </div>
          ))}
        </div>
      )}

      
    </div>
  );
}
