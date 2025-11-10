import { Link } from 'react-router-dom';

function AuthPage({ title, form, linkText, linkTo }) {
    return (
        <div className='auth-page-container'>
            <h1>{title}</h1>
            {form}
            <Link to={linkTo}>{linkText}</Link>
        </div>    
    );
}

export default AuthPage;