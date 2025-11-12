import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
// Import LogoutButton and render as component
// Render react component <ComponentName></ComponentName>
import LogoutButton from "./LogoutButton";

export default function Navbar() {
    const { isLoggedIn } = useAuth();
    return <nav className="nav">
        <Link to="/" className="site-title">Airbrb</Link>
        <ul>
            <li>
                {!isLoggedIn && <Link to="/login" className="login-link">Login</Link>}
            </li>
            <li>
                {!isLoggedIn && <Link to="/register" className="register-link">Register</Link>}
            </li>
            <li>
                {isLoggedIn && <Link to="/hosted-listings" className="hosted-listings-link">Hosted Listings</Link>}
            </li>
            <li>
                {isLoggedIn && <Link to="/all-listings" className="all-hosted-listings-link">All Listings</Link>}
            </li>
            <li>
                {isLoggedIn && <LogoutButton></LogoutButton>}
            </li>
        </ul>
    </nav>
}