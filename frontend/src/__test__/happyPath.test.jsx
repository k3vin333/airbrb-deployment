import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import App from '../App';

// Use real AuthProvider but mock localStorage
const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
};
global.localStorage = mockLocalStorage;

vi.mock('../config.json', () => ({
  default: {
    backendUrl: 'http://localhost:5005'
  }
}));

describe('Admin flow happy path ui testing', () => {
  let mockFetch;

  beforeEach(() => {
    // Clear localStorage
    mockLocalStorage.getItem.mockReturnValue(null);
    mockLocalStorage.setItem.mockClear();
    mockLocalStorage.removeItem.mockClear();

    // Mock fetch for all API calls
    mockFetch = vi.spyOn(global, 'fetch').mockImplementation((url, options) => {
      // Register endpoint
      if (url.includes('/user/auth/register')) {
        const body = JSON.parse(options.body);
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            token: 'mock-token',
            user: { email: body.email, name: body.name }
          })
        });
      }

      // Login endpoint
      if (url.includes('/user/auth/login')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            token: 'mock-token',
            user: { email: 'test@example.com' }
          })
        });
      }

      // Create listing endpoint
      if (url.includes('/listings/new')) {
        const body = JSON.parse(options.body);
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            listingId: 999,
            ...body
          })
        });
      }

      // Update listing endpoint
      if (url.includes('/listings/999') && options?.method === 'PUT') {
        const body = JSON.parse(options.body);
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            listingId: 999,
            ...body
          })
        });
      }

      // Get single listing (for edit page)
      if (url.includes('/listings/999')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            listing: {
              id: 999,
              title: 'Beach House',
              address: 'Beach',
              price: '150',
              thumbnail: 'old-thumbnail.jpg',
              owner: 'test@gmail.com',
              metadata: {
                propertyType: 'House',
                bathrooms: 2,
                beds: 3,
                amenities: '',
                propertyImages: ''
              }
            }
          })
        });
      }

      // Get listings (for hosted listings page)
      if (url.includes('/listings') && !url.includes('/listings/new') && !url.includes('/listings/999')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            listings: [{
              id: 999,
              title: 'Beach House',
              thumbnail: 'old-thumbnail.jpg',
              owner: 'test@gmail.com'
            }]
          })
        });
      }

      return Promise.reject(new Error(`problem fetch: ${url}`));
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('registers successfully and creates a new listing', async () => {
    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    );

    // Navigate to register page
    const registerLink = screen.getByText(/register/i);
    fireEvent.click(registerLink);

    await waitFor(() => {
      expect(screen.getByText(/register/i)).toBeInTheDocument();
    });

    // Fill registration form
    const nameInput = screen.getByLabelText(/name/i);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmPasswordInput = screen.getByLabelText(/confirm password/i);

    fireEvent.change(nameInput, { target: { value: 'Test User' } });
    fireEvent.change(emailInput, { target: { value: 'test@gmail.com' } });
    fireEvent.change(passwordInput, { target: { value: '123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: '123' } });

    // Submit registration
    const registerForm = nameInput.closest('form');
    fireEvent.submit(registerForm);

    // ENsure registration API was called with correct data
    await waitFor(() => {
      const calls = mockFetch.mock.calls;
      const registerCall = calls.find(call => call[0].includes('/user/auth/register'));
      expect(registerCall).toBeDefined();

      const requestBody = JSON.parse(registerCall[1].body);
      expect(requestBody.name).toBe('Test User');
      expect(requestBody.email).toBe('test@gmail.com');
      expect(requestBody.password).toBe('123');
    }, { timeout: 2000 });

    // Wait for registration to complete and navigate to home
    // After successful registration, user should be logged in and see "Hosted Listings" link in navbar
    await waitFor(() => {
      // Should be on home page (All Listings)
      expect(screen.getByText(/all listings/i)).toBeInTheDocument();
      // Navbar should show "Hosted Listings" link for logged-in users
      expect(screen.getByText(/hosted listings/i)).toBeInTheDocument();
    }, { timeout: 3000 });

    const hostedListingsLink = screen.getByText(/hosted listings/i);
    fireEvent.click(hostedListingsLink);

    // Wait for hosted listings page and click create listing
    await waitFor(() => {
      expect(screen.getByText(/hosted listings/i)).toBeInTheDocument();
    });

    const createListingButton = screen.getByText(/create listing/i);
    fireEvent.click(createListingButton);

    // Fill create listing form
    await waitFor(() => {
      expect(screen.getByText(/enter listing details/i)).toBeInTheDocument();
    });

    const titleInput = screen.getByLabelText(/title/i);
    const addressInput = screen.getByLabelText(/address/i);
    const priceInput = screen.getByLabelText(/price/i);
    const propertyTypeInput = screen.getByLabelText(/property type/i);
    const bathroomsInput = screen.getByLabelText(/bathrooms/i);
    const bedsInput = screen.getByLabelText(/beds/i);

    fireEvent.change(titleInput, { target: { value: 'Beach House' } });
    fireEvent.change(addressInput, { target: { value: 'Beach' } });
    fireEvent.change(priceInput, { target: { value: '150' } });
    fireEvent.change(propertyTypeInput, { target: { value: 'House' } });
    fireEvent.change(bathroomsInput, { target: { value: '2' } });
    fireEvent.change(bedsInput, { target: { value: '3' } });

    // Submit create listing form
    const createForm = titleInput.closest('form');
    fireEvent.submit(createForm);

    // Verify listing was created and navigated back to hosted listings
    await waitFor(() => {
      const calls = mockFetch.mock.calls;
      const createCall = calls.find(call => call[0].includes('/listings/new'));
      expect(createCall).toBeDefined();

      const requestBody = JSON.parse(createCall[1].body);
      expect(requestBody.title).toBe('Beach House');
      expect(requestBody.address).toBe('Beach');
      expect(requestBody.price).toBe('150');
      expect(requestBody.metadata.propertyType).toBe('House');
      expect(requestBody.metadata.bathrooms).toBe(2);
      expect(requestBody.metadata.beds).toBe(3);
    }, { timeout: 3000 });

    // Verify navigation back to hosted listings page
    await waitFor(() => {
      expect(screen.getByText(/hosted listings/i)).toBeInTheDocument();
    }, { timeout: 2000 });

    // Update thumbnail and title of the listing
    // Wait for listing to appear and click Edit button
    await waitFor(() => {
      expect(screen.getByText(/beach house/i)).toBeInTheDocument();
    });

    const editButton = screen.getByRole('button', { name: /edit/i });
    fireEvent.click(editButton);

    // Wait for edit form to load
    await waitFor(() => {
      expect(screen.getByLabelText(/title/i)).toBeInTheDocument();
    });

    // Update title and thumbnail
    const editTitleInput = screen.getByLabelText(/title/i);
    const thumbnailInput = screen.getByLabelText(/thumbnail \(image url or base64\)/i);

    fireEvent.change(editTitleInput, { target: { value: 'Updated Beach House' } });
    fireEvent.change(thumbnailInput, { target: { value: 'new-thumbnail.jpg' } });

    // Submit edit form
    const editForm = editTitleInput.closest('form');
    fireEvent.submit(editForm);

    // Verify update API was called with correct data
    await waitFor(() => {
      const calls = mockFetch.mock.calls;
      const updateCall = calls.find(call => {
        return call[0].includes('/listings/999') && call[1]?.method === 'PUT';
      });
      expect(updateCall).toBeDefined();

      const requestBody = JSON.parse(updateCall[1].body);
      expect(requestBody.title).toBe('Updated Beach House');
      expect(requestBody.thumbnail).toBe('new-thumbnail.jpg');
    }, { timeout: 3000 });
  });
});

