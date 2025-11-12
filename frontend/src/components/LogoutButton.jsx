import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import configData from '../config.json';

export default function LogoutButton() {
  const [error, setError] = useState('');
  const { logout, token } = useAuth();
  const navigate = useNavigate();

  const backendUrl = configData.backendUrl;

  // Handler function inside component so can access state
  const logoutButtonSubmit = () => {
    return fetch(`${backendUrl}/user/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
    })
      .then(response => {
        return response.json().then(data => {
          if (!response.ok) {
            throw new Error(data.error || 'Failed to logout user');
          }
          return data;
        });
      })
      .then(() => {
        logout();
        navigate('/');
      })
      .catch(error => {
        setError(error.message || "Unexpected error");
      });
  }

  return (
    <div className="logout-container">
      {error && <div className="error-message">{error}</div>}
      <button onClick={logoutButtonSubmit}>Logout</button>
    </div>
  );
}
