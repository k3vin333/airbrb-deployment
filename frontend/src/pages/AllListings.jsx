import configData from '../config.json';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AllListings() {
  const backendUrl = configData.backendUrl;
  const [data, setData] = useState({ listings: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { token, email } = useAuth();

  const [searchText, setSearchText] = useState('');
  const [minBeds, setMinBeds] = useState('');
  const [maxBeds, setMaxBeds] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [ratingOrder, setRatingOrder] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [filteredListings, setFilteredListings] = useState([]);
  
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
        const listings = (data.listings || []).filter(listing => listing.published || listing.owner === email);
        const alphabeticalListings = [...listings].sort((a, b) => a.title.localeCompare(b.title));

        if (!token) {
          setData({ listings: alphabeticalListings });
          setLoading(false);
          return null;
        }

        return getPrioritisedListings(alphabeticalListings);
      })
      .then(orderedListings => {
        if (orderedListings) {
          setData({ listings: orderedListings });
        }
        setLoading(false);
      })
      .catch(error => {
        setError(error.message || "Unexpected error");
        setLoading(false);
      });
  }, [backendUrl, token, email]);
  const getPrioritisedListings = (alphabeticalListings) => {
    setError(null);
    return fetch(`${backendUrl}/bookings`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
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
        const bookingData = data.bookings || [];
        const priorityListingIds = new Set(
          bookingData
            .filter(booking => booking.status === 'accepted' || booking.status === 'pending')
            .map(booking => booking.listingId)
        );

        // Include listings owned by the logged in user
        alphabeticalListings.forEach(listing => {
          if (listing.owner === email) {
            priorityListingIds.add(listing.id);
          }
        });

        if (priorityListingIds.size === 0) {
          return alphabeticalListings;
        }

        const priorityListings = alphabeticalListings.filter(listing => priorityListingIds.has(listing.id));
        const otherListings = alphabeticalListings.filter(listing => !priorityListingIds.has(listing.id));

        return [...priorityListings, ...otherListings];
      })
      .catch(error => {
        setError(error.message || 'Failed to retrieve bookings');
        return alphabeticalListings;
      });
  };

  const applyFilters = () => {
    let filtered = [...data.listings];

    // build our filter, since im working solo I only need to focus on 1 filter at a time
    let currentFilter = '';
    if (minBeds || maxBeds) {
      currentFilter = 'bedrooms';
    } else if (startDate || endDate) {
      currentFilter = 'dates';
    } else if (minPrice || maxPrice) {
      currentFilter = 'price';
    } else if (ratingOrder) {
      currentFilter = 'rating';
    }

    if (currentFilter === 'price') {
      // If mininum/maximum price exists, parseFloat, if not, sset to 0/infinity to ensure theres always a number
      const min = minPrice ? parseFloat(minPrice) : 0;
      const max = maxPrice ? parseFloat(maxPrice) : Infinity;
      filtered = filtered.filter(listing => {
        const price = parseFloat(listing.price) || 0;
        return price >= min && price <= max;
      });
    }
  };

  return (
    <div>
      <h1>All Listings</h1>
      <div className="search-section">
        <form onSubmit={(e) => { e.preventDefault(); }}>
          <label>
            Search (Title or City)
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search listings..."
            />
          </label>
          
          <label>
            Min Bedrooms
            <input
              type="number"
              value={minBeds}
              onChange={(e) => setMinBeds(e.target.value)}
              min="0"
            />
          </label>
          
          <label>
            Max Bedrooms
            <input
              type="number"
              value={maxBeds}
              onChange={(e) => setMaxBeds(e.target.value)}
              min="0"
            />
          </label>
          
          <label>
            Start Date
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </label>
          
          <label>
            End Date
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </label>
          
          <label>
            Min Price
            <input
              type="number"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              min="0"
              step="0.01"
            />
          </label>
          
          <label>
            Max Price
            <input
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              min="0"
              step="0.01"
            />
          </label>
          
          <label>
            Rating Order
            <select
              value={ratingOrder}
              onChange={(e) => setRatingOrder(e.target.value)}
            >
              <option value="">None</option>
              <option value="desc">Highest to Lowest</option>
              <option value="asc">Lowest to Highest</option>
            </select>
          </label>
          
          <button type="submit">Search</button>
        </form>
      </div>
      {!loading && !error && data && (
        <div>
          {data.listings.map((listing) => (
            <div key={listing.id} className="hosted-listing">
              <h3>{listing.title}</h3>
              <img src={listing.thumbnail} alt="Listing Thumbnail"/>
              <p>Total Reviews: {listing.reviews.length}</p>
              <p>Price (per night): {listing.price}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

