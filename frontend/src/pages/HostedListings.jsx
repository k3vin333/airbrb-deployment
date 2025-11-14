import { useAuth } from "../context/AuthContext";
import configData from '../config.json';

// Map API Objects to HTML step 1
import { useState, useEffect } from 'react';

export default function HostedListings() {
	// user email is contained within the JWT token as per service.js in backend
	// But we can also store email in AuthContext for simpler use without decoding.
	// Added decode functionto AuthContext.js

	const { email, token } = useAuth();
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
					filteredByUserEmail.map(listing => fetchListingDetail(listing.id))
				);
      })
      .then(fullListings => {
				// Full listings have all data including metadata
				setData(fullListings);
				setLoading(false);
      })
      .catch(error => {
        setError(error.message || "Unexpected error");
        setLoading(false);
      });
	}, [email, backendUrl]);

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
  

  return (
    <div>
      <h1>Hosted Listings</h1>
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
              <p>Total reviews: {listing.reviews.length}</p>
              <p>Property type: {listing.metadata?.propertyType || 'N/A'}</p>
              <p>Beds: {listing.metadata?.beds || 'N/A'}</p>
              <p>Bathrooms: {listing.metadata?.bathrooms || 'N/A'}</p>
            </div>
          ))}
        </div>
      )}

      
    </div>
  );
}

