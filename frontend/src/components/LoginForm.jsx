import { useState } from 'react';

export default function LoginForm() {
  // State for each email and password
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Handler function inside component so can access state
  const loginFormSubmit = (e) => {
    e.preventDefault();

    return fetch('http://localhost:5005/user/auth/login', {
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
        const authToken = data.authToken;
        localStorage.setItem('authToken', authToken);
      })
      .catch(error => {
        console.error("Failed to login user", error.message);
        // Add setError handling here
      });
  }

  return (
    <div className="loginForm">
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