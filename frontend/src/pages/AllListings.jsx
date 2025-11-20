import configData from '../config.json';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

// Displays all published listings plus search/filter controls for guests
export default function AllListings() {
  const backendUrl = configData.backendUrl;
  const navigate = useNavigate();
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
  
  // Fetch all listings + details whenever auth context changes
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
      .then(async data => {
        const summaryListings = data.listings || [];
        const detailedListings = await Promise.all(
          summaryListings.map(summary => fetchListingDetail(summary.id))
        );
        const listingsWithId = detailedListings.map((fullListing, index) => ({
          ...fullListing,
          id: summaryListings[index].id,
          owner: summaryListings[index].owner,
          published: fullListing.published ?? summaryListings[index].published,
        }));
        const visibleListings = listingsWithId.filter(listing => listing.published || listing.owner === email);
        const alphabeticalListings = [...visibleListings].sort((a, b) => a.title.localeCompare(b.title));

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

  // Helper used by both the grid and rating sort
  const calculateRating = (reviews) => {
    if (!reviews || reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, review) => acc + (review.rating || 0), 0);
    return sum / reviews.length;
  };

  const applyFilters = () => {
    let filtered = [...data.listings];

    // Apply text search (always active if searchText is provided)
    if (searchText.trim()) {
      const searchWords = searchText.trim().toLowerCase().split(/\s+/);
      filtered = filtered.filter(listing => {
        const title = (listing.title || '').toLowerCase();
        const address = listing.address || {};
        const city = (typeof address === 'string' ? '' : address.city || '').toLowerCase();
        const addressStr = typeof address === 'string' ? address.toLowerCase() : '';
        
        return searchWords.every(word => 
          title.includes(word) || city.includes(word) || addressStr.includes(word)
        );
      });
    }

    // Determine which filter is active (only one at a time)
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

    // Apply the active filter
    if (currentFilter === 'bedrooms') {
      const min = minBeds ? parseInt(minBeds) : 0;
      const max = maxBeds ? parseInt(maxBeds) : Infinity;
      filtered = filtered.filter(listing => {
        const beds = listing.metadata?.beds || 0;
        return beds >= min && beds <= max;
      });
    } else if (currentFilter === 'dates') {
      if (startDate && endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        filtered = filtered.filter(listing => {
          const availability = listing.availability || [];
          // Check if any availability range covers the entire requested date range
          return availability.some(range => {
            const rangeStart = new Date(range.from);
            const rangeEnd = new Date(range.to);
            return rangeStart <= start && rangeEnd >= end;
          });
        });
      }
    } else if (currentFilter === 'price') {
      const min = minPrice ? parseFloat(minPrice) : 0;
      const max = maxPrice ? parseFloat(maxPrice) : Infinity;
      filtered = filtered.filter(listing => {
        const price = parseFloat(listing.price) || 0;
        return price >= min && price <= max;
      });
    } else if (currentFilter === 'rating') {
      // Rating is a sort, not a filter - handled below
    }

    // Apply rating sorting if specified
    if (ratingOrder) {
      filtered.sort((a, b) => {
        const ratingA = calculateRating(a.reviews || []);
        const ratingB = calculateRating(b.reviews || []);
        if (ratingOrder === 'desc') {
          return ratingB - ratingA;
        } else {
          return ratingA - ratingB;
        }
      });
    }

    setFilteredListings(filtered);
    setActiveFilter(currentFilter);
  };

  const fetchListingDetail = (listingId) => {
    return fetch(`${backendUrl}/listings/${listingId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    })
      .then(response => response.json().then(data => {
        if (!response.ok) {
          throw new Error(data.error || 'Failed to retrieve listing details');
        }
        return data.listing;
      }));
  };

  return (
    <div className="all-listings-page">
      <h1>All Listings</h1>
      <div className="all-listings-search">
        <h2>Search Listings</h2>
        <form onSubmit={(e) => { 
          e.preventDefault(); 
          applyFilters();
        }}>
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
          
          <button type="submit" className="app-button">Search</button>
        </form>
      </div>
      {!loading && !error && data && (
        <div className="all-listings-grid">
          {(activeFilter || searchText.trim())
            ? filteredListings.map((listing) => (
              <div
                key={listing.id}
                className="listing-card"
                onClick={() => {
                  if (listing.id) {
                    // Include in the search context the startDate and endDate
                    navigate(`/listings/${listing.id}`, {
                      state: { startDate, endDate },
                    });
                  } else {
                    console.error('Listing ID is missing:', listing);
                  }
                }}
              >
                <img src={listing.thumbnail} alt="Listing Thumbnail" />
                <div className="listing-card-body">
                  <h3>{listing.title}</h3>
                  <p>Total Reviews: {listing.reviews?.length || 0}</p>
                  <p>Price (per night): {listing.price}</p>
                </div>
              </div>
            ))
            : data.listings.map((listing) => (
              <div
                key={listing.id}
                className="listing-card"
                onClick={() => {
                  if (listing.id) {
                    navigate(`/listings/${listing.id}`, {
                      state: { startDate, endDate },
                    });
                  } else {
                    console.error('Listing ID is missing:', listing);
                  }
                }}
              >
                <img src={listing.thumbnail} alt="Listing Thumbnail" />
                <div className="listing-card-body">
                  <h3>{listing.title}</h3>
                  <p>Total Reviews: {listing.reviews?.length || 0}</p>
                  <p>Price (per night): {listing.price}$ AUD</p>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

