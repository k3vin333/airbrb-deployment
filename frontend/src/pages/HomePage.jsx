import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { isLoggedIn } = useAuth();
  return (
    <div>
      <h1>Home1</h1>
      <Link to="/login">Login</Link>
      {isLoggedIn && <div className="logged-in-message">User is logged in</div>}
    </div>
  );
}