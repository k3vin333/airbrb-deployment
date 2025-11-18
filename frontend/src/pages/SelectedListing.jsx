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
                setAmenities(listing.metadata?.amenities ?? '');;
                setLoading(false);

                if (state?.startDate && state?.endDate) {
                    setDateRange(true);
                } else {
                    setDateRange(false);
                }
            })
            .catch(error => {
                setError(error.message || 'Failed to load listing');
                setLoading(false);
            });
    }, [backendUrl, listingId, state]);

    return(
      <div className="selected-listing">
        <h1>Listing Details</h1>
        {error && <div className="error-message">{error}</div>}
        <h1>{title}</h1>
        <p>Address: {address}</p>
        <p>Amenities: {Array.isArray(amenities) ? amenities.join(', ') : (amenities || 'None listed')}</p>
        {dateRange && (<p>Price per stay: {pricePerStay}</p>)}
        {!dateRange && (<p>Price per night: {pricePerNight}</p>) }
      </div>
    )
}