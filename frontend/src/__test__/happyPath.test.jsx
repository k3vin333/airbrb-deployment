import { Buffer } from 'buffer';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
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
  let listingState;
  let bookingsState;

  const base64Encode = (value) => {
    if (typeof globalThis !== 'undefined' && typeof globalThis.btoa === 'function') {
      return globalThis.btoa(value);
    }
    return Buffer.from(value, 'binary').toString('base64');
  };

  const createMockToken = (email) => {
    const header = 'eyJhbGciOiJIUzI1NiJ9';
    const payload = base64Encode(JSON.stringify({ email }));
    return `${header}.${payload}.signature`;
  };

  beforeEach(() => {
    listingState = null;
    bookingsState = [];
    // Clear localStorage
    mockLocalStorage.getItem.mockReturnValue(null);
    mockLocalStorage.setItem.mockClear();
    mockLocalStorage.removeItem.mockClear();

    // Mock fetch for all API calls
    mockFetch = vi.spyOn(global, 'fetch').mockImplementation((url, options) => {
      // Register endpoint
      if (url.includes('/user/auth/register')) {
        const body = JSON.parse(options.body);
        const token = createMockToken(body.email);
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            token,
            user: { email: body.email, name: body.name }
          })
        });
      }

      // Login endpoint
      if (url.includes('/user/auth/login')) {
        const body = JSON.parse(options.body);
        const email = body.email || 'test@example.com';
        const token = createMockToken(email);
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            token,
            user: { email }
          })
        });
      }

      // Logout endpoint
      if (url.includes('/user/auth/logout')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true })
        });
      }

      // Create listing endpoint
      if (url.includes('/listings/new')) {
        const body = JSON.parse(options.body);
        listingState = {
          id: 999,
          title: body.title,
          address: body.address,
          price: body.price,
          thumbnail: body.thumbnail || 'old-thumbnail.jpg',
          owner: 'test@gmail.com',
          published: false,
          reviews: [],
          metadata: body.metadata || {},
          availability: []
        };
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            listingId: 999,
            ...body
          })
        });
      }

      // Update listing endpoint
      if (url.includes('/listings/999') && options.method === 'PUT' && !url.includes('/publish') && !url.includes('/unpublish')) {
        const body = JSON.parse(options.body);
        listingState = {
          ...listingState,
          title: body.title,
          address: body.address,
          price: body.price,
          thumbnail: body.thumbnail,
          metadata: {
            ...listingState.metadata,
            ...body.metadata
          }
        };
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            listingId: 999,
            ...body
          })
        });
      }

      // Publish listing endpoint
      if (url.includes('/listings/publish/')) {
        const body = JSON.parse(options.body);
        listingState = {
          ...listingState,
          published: true,
          availability: body.availability
        };
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true })
        });
      }

      // Unpublish listing endpoint
      if (url.includes('/listings/unpublish/')) {
        listingState = {
          ...listingState,
          published: false,
          availability: []
        };
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true })
        });
      }

      // Create booking endpoint
      if (url.includes('/bookings/new/')) {
        const listingId = Number(url.split('/bookings/new/')[1]);
        const body = JSON.parse(options.body);
        const newBooking = {
          id: bookingsState.length + 1,
          listingId,
          owner: 'test@gmail.com',
          status: 'pending',
          dateRange: body.dateRange,
          totalPrice: body.totalPrice
        };
        bookingsState.push(newBooking);
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            bookingId: newBooking.id
          })
        });
      }

      // Get bookings endpoint
      if (url.endsWith('/bookings')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            bookings: bookingsState
          })
        });
      }

      // Get single listing (for edit/publish refresh)
      if (url.includes('/listings/999')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            listing: listingState || {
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
      if (url.includes('/listings')) {
        const listings = listingState ? [{
          id: listingState.id,
          owner: listingState.owner,
          title: listingState.title,
          published: listingState.published,
          thumbnail: listingState.thumbnail
        }] : [];
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            listings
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
    render(<App />);

    // Navigate to register page
    const registerLink = screen.getByText(/register/i);
    fireEvent.click(registerLink);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /register/i })).toBeInTheDocument();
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
      expect(screen.getByRole('link', { name: /hosted listings/i })).toBeInTheDocument();
    }, { timeout: 3000 });

    const hostedListingsLink = screen.getByRole('link', { name: /hosted listings/i });
    fireEvent.click(hostedListingsLink);

    // Wait for hosted listings page and click create listing
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /hosted listings/i })).toBeInTheDocument();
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
      expect(screen.getByRole('heading', { name: /hosted listings/i })).toBeInTheDocument();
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

    // Publish the listing by adding an availability range
    const publishButton = screen.getByRole('button', { name: /^publish$/i });
    fireEvent.click(publishButton);

    await waitFor(() => {
      expect(screen.getByText(/publish listing/i)).toBeInTheDocument();
    });

    const modalHeading = screen.getByText(/publish listing/i);
    const modalContainer = modalHeading.closest('div');
    const modal = within(modalContainer);

    const startDateInput = modal.getByLabelText(/start date/i);
    const endDateInput = modal.getByLabelText(/end date/i);

    fireEvent.change(startDateInput, { target: { value: '2025-12-01' } });
    fireEvent.change(endDateInput, { target: { value: '2025-12-05' } });

    const modalPublishButton = modal.getByRole('button', { name: /^publish$/i });
    fireEvent.click(modalPublishButton);

    await waitFor(() => {
      const calls = mockFetch.mock.calls;
      const publishCall = calls.find(call => call[0].includes('/listings/publish/999'));
      expect(publishCall).toBeDefined();

      const requestBody = JSON.parse(publishCall[1].body);
      expect(requestBody.availability).toEqual([{ from: '2025-12-01', to: '2025-12-05' }]);
    }, { timeout: 3000 });

    await waitFor(() => {
      expect(screen.queryByText(/publish listing/i)).not.toBeInTheDocument();
      expect(screen.getByText(/published/i)).toBeInTheDocument();
    }, { timeout: 3000 });

    // Unpublish the listing
    const unpublishButton = screen.getByRole('button', { name: /unpublish/i });
    fireEvent.click(unpublishButton);

    await waitFor(() => {
      const calls = mockFetch.mock.calls;
      const unpublishCall = calls.find(call => call[0].includes('/listings/unpublish/999'));
      expect(unpublishCall).toBeDefined();
    }, { timeout: 3000 });

    await waitFor(() => {
      expect(screen.queryByText(/published/i)).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^publish$/i })).toBeInTheDocument();
    }, { timeout: 3000 });

    // Publish again so the listing can be booked from All Listings
    const publishAgainButton = screen.getByRole('button', { name: /^publish$/i });
    fireEvent.click(publishAgainButton);

    await waitFor(() => {
      expect(screen.getByText(/publish listing/i)).toBeInTheDocument();
    });

    const secondModalHeading = screen.getByText(/publish listing/i);
    const secondModal = within(secondModalHeading.closest('div'));
    const secondStartDateInput = secondModal.getByLabelText(/start date/i);
    const secondEndDateInput = secondModal.getByLabelText(/end date/i);

    fireEvent.change(secondStartDateInput, { target: { value: '2026-01-05' } });
    fireEvent.change(secondEndDateInput, { target: { value: '2026-01-10' } });

    const secondModalPublishButton = secondModal.getByRole('button', { name: /^publish$/i });
    fireEvent.click(secondModalPublishButton);

    await waitFor(() => {
      const publishCalls = mockFetch.mock.calls.filter(call => call[0].includes('/listings/publish/999'));
      expect(publishCalls.length).toBeGreaterThanOrEqual(2);
      const latestCall = publishCalls[publishCalls.length - 1];
      const requestBody = JSON.parse(latestCall[1].body);
      expect(requestBody.availability).toEqual([{ from: '2026-01-05', to: '2026-01-10' }]);
    }, { timeout: 3000 });

    await waitFor(() => {
      expect(screen.queryByText(/publish listing/i)).not.toBeInTheDocument();
      expect(screen.getByText(/published/i)).toBeInTheDocument();
    }, { timeout: 3000 });

    // Navigate back to All Listings to make a booking as a guest
    const homeLink = screen.getByText(/airbrb/i);
    fireEvent.click(homeLink);

    await waitFor(() => {
      expect(screen.getByText(/all listings/i)).toBeInTheDocument();
    }, { timeout: 3000 });

    await waitFor(() => {
      expect(screen.getByText(/updated beach house/i)).toBeInTheDocument();
    }, { timeout: 3000 });

    const listingHeading = screen.getByText(/updated beach house/i);
    const listingCard = listingHeading.closest('.listing-card');
    expect(listingCard).not.toBeNull();
    if (listingCard) {
      fireEvent.click(listingCard);
    }

    // Fill booking form on selected listing page
    await waitFor(() => {
      expect(screen.getByText(/make a booking/i)).toBeInTheDocument();
    }, { timeout: 3000 });

    const bookingStartInput = screen.getByLabelText(/start date/i);
    const bookingEndInput = screen.getByLabelText(/end date/i);

    fireEvent.change(bookingStartInput, { target: { value: '2026-01-06' } });
    fireEvent.change(bookingEndInput, { target: { value: '2026-01-09' } });

    const bookingForm = bookingStartInput.closest('form');
    fireEvent.submit(bookingForm);

    await waitFor(() => {
      const bookingCalls = mockFetch.mock.calls.filter(call => call[0].includes('/bookings/new/999'));
      expect(bookingCalls.length).toBeGreaterThan(0);
      const bookingCall = bookingCalls[bookingCalls.length - 1];
      const requestBody = JSON.parse(bookingCall[1].body);
      expect(requestBody.dateRange).toEqual({
        from: '2026-01-06',
        to: '2026-01-09'
      });
      expect(requestBody.totalPrice).toBe(450);
    }, { timeout: 3000 });

    await waitFor(() => {
      expect(screen.getByText(/booking created successfully/i)).toBeInTheDocument();
      expect(screen.getAllByText(/status: pending/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/2026-01-06/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/2026-01-09/i).length).toBeGreaterThanOrEqual(1);
    }, { timeout: 3000 });

    // Logout of the application
    const logoutButton = screen.getByRole('button', { name: /logout/i });
    fireEvent.click(logoutButton);

    await waitFor(() => {
      const logoutCall = mockFetch.mock.calls.find(call => call[0].includes('/user/auth/logout'));
      expect(logoutCall).toBeDefined();
    }, { timeout: 3000 });

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /^login$/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /register/i })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /hosted listings/i })).toBeNull();
    }, { timeout: 3000 });

    // Log back into the application
    const loginLinkNav = screen.getByRole('link', { name: /^login$/i });
    fireEvent.click(loginLinkNav);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /login/i })).toBeInTheDocument();
    }, { timeout: 3000 });

    const loginEmailInput = screen.getByLabelText(/email/i);
    const loginPasswordInput = screen.getByLabelText(/^password$/i);
    fireEvent.change(loginEmailInput, { target: { value: 'test@gmail.com' } });
    fireEvent.change(loginPasswordInput, { target: { value: '123' } });

    const loginForm = loginEmailInput.closest('form');
    fireEvent.submit(loginForm);

    await waitFor(() => {
      expect(screen.getByText(/all listings/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /hosted listings/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /logout/i })).toBeInTheDocument();
    }, { timeout: 3000 });
  });
});

