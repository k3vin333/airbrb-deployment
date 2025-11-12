import { useAuth } from "../context/AuthContext";
import configData from '../config.json';

// Map API Objects to HTML step 1
import { useState, useEffect } from 'react';

export default function HostedListings() {
	// user email is contained within the JWT token as per service.js in backend
	// But we can also store email in AuthContext for simpler use without decoding.
	// Added decode functionto AuthContext.js

	const { email } = useAuth();
	
	// Step 2: Map API objects to HTML
	const [data, setData] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);

	const backendUrl = configData.backendUrl;

	useEffect(() => {
		return fetch(`${backendUrl}/listings`, {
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
				const listingData = data.listings
				const filteredByUserEmail = listingData.filter(listing => listing.owner === email)
				setData(filteredByUserEmail);
				setLoading(false);
      })
      .catch(error => {
        setError(error.message || "Unexpected error");
      });
	}, []);

  return (
    <div>
      <h1>Hosted Listings</h1>
    </div>
  );
}

