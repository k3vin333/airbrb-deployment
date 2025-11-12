import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import configData from '../config.json';

export default function LoginForm() {
  // State for each email and password
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const backendUrl = configData.backendUrl;


  // Handler function inside component so can access state
  const loginFormSubmit = (e) => {
    e.preventDefault();
    // Clear previous errors
    setError('');

    return fetch(`${backendUrl}/user/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password })
    })
      // (notes) response -> contains response.ok, response.status, response.json
      .then(response => {
        return response.json().then(data => {
          if (!response.ok) {
            throw new Error(data.error || 'Failed to login user');
          }
          return data;
        });
      })
      .then(data => {
        const authToken = data.token;
        login(authToken);
        navigate('/');
      })
      .catch(error => {
        setError(error.message || "Unexpected error");
      });
  }

  return (
    <div className="loginForm">
      {error && <div className="error-message">{error}</div>}
      <form onSubmit={loginFormSubmit}>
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