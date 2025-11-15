import configData from '../config.json';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function CreateHostedListing() {
    const [title, setTitle] = useState('');
    const [address, setAddress] = useState('');
    const [price, setPrice] = useState('');
    const [thumbnail, setThumbnail] = useState('');
    const [propertyType, setPropertyType] = useState('');
    const [bathrooms, setBathrooms] = useState('');
    const [beds, setBeds] = useState('');
    const [amenities, setAmenities] = useState('');
    const [error, setError] = useState('');

    const { token } = useAuth();
    const navigate = useNavigate();
    const backendUrl = configData.backendUrl;

    const createListingSubmit = (e) => {
        e.preventDefault();
        setError('');

        // Build metadata object from form fields
        const metadata = {
            propertyType: propertyType,
            bathrooms: parseInt(bathrooms) || 0,
            beds: parseInt(beds) || 0,
            amenities: amenities
        };

        return fetch(`${backendUrl}/listings/new`,  {
            method: 'POST',
            headers:  {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ title, address, price, thumbnail, metadata }) 
        })
        .then(response => {
            return response.json().then(data => {
                if (!response.ok) {
                  throw new Error(data.error || 'Failed to create listing');
                }
                return data;
              });
        })
        .then(data => {
            // Navigate back to hosted listings after successful creation
            navigate('/hosted-listings');
        })
        .catch(error => {
            setError(error.message || "Unexpected Error");
        });
    }

    return (
        <div className="createListingForm">
            <h1>Enter Listing Details</h1>
            {error && <div className="error-message">{error}</div>}
            <form onSubmit={createListingSubmit}>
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
                <input type="submit" value="Create Listing" />
            </form>
        </div>
    );
}