import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useState, useEffect } from "react";
import configData from "../config.json"

// Form for editing an existing hosted listing (owner-only)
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

  // Guard against unauthenticated access and fill  form with details
  useEffect(() => {
    if (!isLoggedIn && !localStorage.getItem('authToken')) {
      navigate("/login")
    }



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
        const listingData = data.listing;
        if (listingData.owner === email) {
          setTitle(listingData.title);
          setAddress(listingData.address);
          setPrice(listingData.price);
          setThumbnail(listingData.thumbnail || '');
          setPropertyType(listingData.metadata?.propertyType || '');
          setBathrooms(listingData.metadata?.bathrooms?.toString() || '');
          setBeds(listingData.metadata?.beds?.toString() || '');
          setAmenities(listingData.metadata?.amenities?.join(', ') || '');
          setPropertyImages(listingData.metadata?.propertyImages?.join(', ') || '');
        } else {
          navigate('/hosted-listings');
        }
      })
      .catch(error => {
        setError(error.message || 'Failed to load listing');
      });
  }, [isLoggedIn, navigate, backendUrl, listingId, email]);

  // Need to check auth that the user editing this hosted listing is also the user logged in
  const editListingSubmit = (e) => {
    e.preventDefault();
    setError('');

    const metadata = {
      propertyType: propertyType,
      bathrooms: parseInt(bathrooms) || 0,
      beds: parseInt(beds) || 0,
      amenities: amenities,
      propertyImages: propertyImages
    };

    return fetch(`${backendUrl}/listings/${listingId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ title, address, price, thumbnail, metadata })
    })
      .then(response => {
        return response.json().then(data => {
          if (!response.ok) {
            throw new Error(data.error || 'Failed to edit listing');
          }
          return data;
        });
      })
      .then(() => {
        console.log(propertyImages)
        navigate('/hosted-listings');
      })
      .catch(error => {
        setError(error.message || "Unexpected error");
      });
  }
  
  return(
    <div className="auth-page">
      <div className="auth-card">
        <h1>Edit Listing Details</h1>
        {error && <div className="error-message">{error}</div>}
        <div className="auth-form">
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
            <button type="submit" className="app-button">Update Listing</button>
          </form>
        </div>
      </div>
    </div>
  )
}
