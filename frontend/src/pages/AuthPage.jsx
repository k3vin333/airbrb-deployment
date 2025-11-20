import { Link } from 'react-router-dom';

export default function AuthPage({ title, form, linkText, linkTo }) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>{title}</h1>
        {form}
        <Link to={linkTo}>{linkText}</Link>
      </div>
    </div>
  );
}
