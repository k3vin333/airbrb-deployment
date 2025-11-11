import { Link } from "react-router-dom";

export default function Navbar() {
    return <nav className="nav">
        <Link to="/" className="site-title">Site Name</Link>
        <ul>
            <li>
                <Link to="/login" className="login-link">Login</Link>
            </li>
            <li>
                <Link to="/register" className="register-link">Register</Link>
            </li>
            <li>
                <Link to="/logout" className="logout-link">Logout</Link>
            </li>
        </ul>
    </nav>
}