import configData from '../config.json';
import { useState, useEffect } from 'react';

export default function AllListings() {
  const backendUrl = configData.backendUrl;
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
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
        setData(data);
        setLoading(false);
      })
      .catch(error => {
        setError(error.message || "Unexpected error");
        setLoading(false);
      });
  }, []);
  console.log(data.listings)
  if (data.listings) {
  data.listings.sort((a, b) => a.title.localeCompare(b.title));

  }
  // TODO: Function to check if booking status accepted or pending
  
  return (
    <div>
      <h1>All Listings</h1>
      {!loading && !error && data && (
        <div>
          {data.listings.map((listing) => (
            <div key={listing.id} className="hosted-listing">
              <h3>{listing.title}</h3>
              <img src={listing.thumbnail} alt="Listing Thumbnail"/>
              <p>Total Reviews: {listing.reviews.length}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

