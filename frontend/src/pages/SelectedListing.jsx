import { useState, useEffect } from "react";
import { useParams, useLocation } from 'react-router-dom';
import configData from '../config.json';

export default function SelectedListing() {
    const backendUrl = configData.backendUrl;
    const { listingId } = useParams();
    const [title, setTitle] = useState('');
    const [address, setAddress] = useState('');
    // If user used date range set state to true, then display price per stay
    const [dateRange, setDateRange] = useState(false);
    const [pricePerNight, setPricePerNight] = useState('');
    const [propertyImages, setPropertyImages] = useState([]);
    const [propertyType, setPropertyType] = useState('');
    const [reviews, setReviews] = useState([]);
    const [reviewRating, setReviewRating] = useState(0);
    const [numBeds, setNumBeds] = useState('');
    const [numBedrooms, setNumBedrooms] = useState('');
    const [bathrooms, setBathrooms] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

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
                setNumBeds(listing.metadata?.beds ?? '');
                setNumBedrooms(listing.metadata?.bedrooms ?? '');
                setBathrooms(listing.metadata?.bathrooms ?? '');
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

    return(
    <div className="selected-listing">
      <h1>Edit Listing Details</h1>
      {error && <div className="error-message">{error}</div>}
      <form onSubmit={editListingSubmit}>
        <label>
          Title
          <input
            type="text"
            name="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required />
        </label>
        <label>
          Address
          <input
            type="text"
            name="Address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required />
        </label>
        <label>
          Price (per night)
          <input
            type="number"
            name="Price"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            min="0"
            step="0.01"
            required />
        </label>
        <label>
          Thumbnail (image URL or base64)
          <input
            type="text"
            name="Thumbnail"
            value={thumbnail}
            onChange={(e) => setThumbnail(e.target.value)}
            placeholder="Leave empty to use default image" />
        </label>
        <label>
          Property Type
          <input
            type="text"
            name="PropertyType"
            value={propertyType}
            onChange={(e) => setPropertyType(e.target.value)}
            placeholder="House, Apartment, Villa..."
            required />
        </label>
        <label>
          Number of Bathrooms
          <input
            type="number"
            name="Bathrooms"
            value={bathrooms}
            onChange={(e) => setBathrooms(e.target.value)}
            min="0"
            required />
        </label>
        <label>
          Number of Beds
          <input
            type="number"
            name="Beds"
            value={beds}
            onChange={(e) => setBeds(e.target.value)}
            min="0"
            required />
        </label>
        <label>
          Amenities (comma-separated)
          <input
            type="text"
            name="Amenities"
            value={amenities}
            onChange={(e) => setAmenities(e.target.value)}
            placeholder="WiFi, Pool, Sauna..." />
        </label>
        <label>
          Property Images
          <input
            type="text"
            name="Property Images (comma-seperated)"
            value={propertyImages}
            onChange={(e) => setPropertyImages(e.target.value)}
            placeholder="Image 1 URL, Image 2 Url, Image 3 Url..." />
        </label>
        <input type="submit" value="Update Listing" />
      </form>
      </div>
    )
}