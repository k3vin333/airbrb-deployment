import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LogoutButton() {
  const [error, setError] = useState('');
  const { logout, token } = useAuth();
  const navigate = useNavigate();

  // Handler function inside component so can access state
  const logoutButtonSubmit = (e) => {
    return fetch('http://localhost:5005/user/auth/logout', {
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
