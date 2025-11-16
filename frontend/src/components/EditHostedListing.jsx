import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useState, useEffect } from "react";
import configData from "../config.json"

export default function EditHostedListing() {
    const { listingId } = useParams();
    const { isLoggedIn, token, email } = useAuth();
    const backendUrl = configData.backendUrl;
    const navigate = useNavigate();

    const [title, setTitle] = useState('');
    const [address, setAddress] = useState('');
    const [price, setPrice] = useState('');
    const [thumbnail, setThumbnail] = useState('');
    const [propertyType, setPropertyType] = useState('');
    const [bathrooms, setBathrooms] = useState('');
    const [beds, setBeds] = useState('');
    const [amenities, setAmenities] = useState('');
    const [propertyImages, setPropertyImages] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (!isLoggedIn && !localStorage.getItem('authToken')) {
            navigate("/login")
        }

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
    }, [isLoggedIn, navigate]);

    // Need to check auth that the user editing this hosted listing is also the user logged in
    const editListingSubmit = (e) => {
        e.preventDefault();
        setError('');

        
    }
    
    return(
        <div className="editListingForm">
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
