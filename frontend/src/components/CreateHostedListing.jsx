import configData from '../config.json';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function CreateHostedListing() {
    const [title, setTitle] = useState('');
    const [address, setAddress] = useState('');
    const [price, setPrice] = useState('');
    const [thumbnail, setThumbnail] = useState('');
    const [metadata, setMetadata] = useState('');
    const [propertyType, setPropertyType] = useState('');
    const [bathrooms, setBathrooms] = useState('');
    const [bedrooms, setBedrooms] = useState('');
    const [amenities, setAmenities] = useState('');
    const [error, setError] = useState('');

    const backendUrl = configData.backendUrl;

    const createdListingSubmit = (e) => {
        e.preventDefault();
        setError('');

        setMetadata([propertyType, bathrooms, bedrooms, amenities]);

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
                  throw new Error(data.error || 'Failed to create user');
                }
                return data;
              });
        })
        .then(data => {
            setListingId(data.listingId);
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
            Email
            <input
              type="email"
              name="Email"
              value={email}
              /* Update email state on change */
              onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            Password
            <input
              type="password"
              name="Password"
              value={password}
              /* Update password state on change */
              onChange={(e) => setPassword(e.target.value)}/>
          </label>
          <input type="submit" value="Submit" />
        </form>
      </div>
    );
}