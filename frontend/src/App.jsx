import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LoginForm from './components/LoginForm';
import RegisterForm from './components/RegisterForm';
import AuthPage from './pages/AuthPage';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import HostedListings from './pages/HostedListings';
import AllListings from './pages/AllListings';
import CreateHostedListing from './components/CreateHostedListing';
import EditHostedListing from './components/EditHostedListing';
import SelectedListing from './pages/SelectedListing'
import HostedListingBookings from './pages/HostedListingBookings';

export default function App() {
  /*
    Notes:
    <AuthProvider> Provides auth context (token, isLoggedIn, login, logout) to all child components
    Navbar, Homepage, and LoginForm can access auth state using useAuth()

    <BrowserRouter> must wrap components that use routing features, allows link, useNavigate() and routes to work

    <Navbar> imports component from Navbar.jsx that conditionally shows Login/Register, Logout, Renders on every page
    because insidee BrowserRouter, but outside Routes. 
    
    <Navbar> Brings us to the page, http://localhost:3001/, then App.jsx renders the components of all listings

    Routes -> Routes renders the element prop of each <route>. login renders <AuthPage> (from /pages), and AuthPage 
    receives <LoginForm /> as a prop. So the flow is: URL -> Routes element -> AuthPage -> receives form component as 
    prop -> renders it
  */
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar> </Navbar>
        <Routes>
          <Route path="/" element={<AllListings />}> </Route>
          <Route path="/listings/:listingId" element={<SelectedListing />}> </Route>
          <Route path="/login" element={<AuthPage title="Login" form={<LoginForm />} linkText="Don't have an account? Register" linkTo="/register" />} />
          <Route path="/register" element={<AuthPage title="Register" form={<RegisterForm />} linkText="Already registered? Login" linkTo="/login" />} />
          <Route path="/hosted-listings" element={<HostedListings />}> </Route>
          <Route path="/hosted-listings/create" element={<CreateHostedListing />}> </Route>
          <Route path="/hosted-listings/:listingId/edit" element={<EditHostedListing />}> </Route>
          <Route path="/hosted-listings/:listingId/bookings" element={<HostedListingBookings />}> </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
