import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import SelectedListing from '../pages/SelectedListing';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({ listingId: '1' }),
    useLocation: () => ({ state: null }),
  };
});

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    token: 'test-token',
    isLoggedIn: true,
    email: 'test@example.com'
  })
}));

vi.mock('../config.json', () => ({
  default: {
    backendUrl: 'http://localhost:5005'
  }
}));

const mockListing = {
  listing: {
    id: 1,
    title: 'Test Listing',
    price: 100,
    address: '123 Test St',
    published: true,
    thumbnail: 'test.png',
    reviews: [],
    metadata: {
      beds: 2,
      bathrooms: 1,
      propertyType: 'House',
      amenities: 'WiFi, Pool'
    }
  }
};

describe('Booking form in SelectedListing', () => {
  let mockFetch;

  beforeEach(() => {
    mockNavigate.mockClear();
    if (mockFetch) {
      mockFetch.mockClear();
    }
    mockFetch = vi.spyOn(global, 'fetch').mockImplementation((url) => {
      if (url.includes('/listings/1')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockListing)
        });
      }
      if (url.includes('/bookings')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ bookings: [] })
        });
      }
      if (url.includes('/bookings/new/1')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ bookingId: 123 })
        });
      }
      return Promise.reject(new Error(`Unhandled fetch url: ${url}`));
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('updates state when date inputs change', async () => {
    render(
      <BrowserRouter>
        <SelectedListing />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Test Listing')).toBeInTheDocument();
    });

    const startDateInput = screen.getByLabelText(/start date/i);
    const endDateInput = screen.getByLabelText(/end date/i);

    fireEvent.change(startDateInput, { target: { value: '2025-01-15' } });
    fireEvent.change(endDateInput, { target: { value: '2025-01-20' } });

    expect(startDateInput.value).toBe('2025-01-15');
    expect(endDateInput.value).toBe('2025-01-20');
  });

  it('shows validation error when end date is before start date', async () => {
    render(
      <BrowserRouter>
        <SelectedListing />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Test Listing')).toBeInTheDocument();
    });

    const startDateInput = screen.getByLabelText(/start date/i);
    const endDateInput = screen.getByLabelText(/end date/i);
    const form = startDateInput.closest('form');

    fireEvent.change(startDateInput, { target: { value: '2025-01-20' } });
    fireEvent.change(endDateInput, { target: { value: '2025-01-15' } });
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByText(/end date must be after start date/i)).toBeInTheDocument();
    });
  });

  it('shows validation error when dates are missing', async () => {
    render(
      <BrowserRouter>
        <SelectedListing />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Test Listing')).toBeInTheDocument();
    });

    const startDateInput = screen.getByLabelText(/start date/i);
    const form = startDateInput.closest('form');
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByText(/please select both start and end dates/i)).toBeInTheDocument();
    });
  });

  it('submits booking with computed total price', async () => {
    render(
      <BrowserRouter>
        <SelectedListing />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Test Listing')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText(/make a booking/i)).toBeInTheDocument();
    });

    const startDateInput = screen.getByLabelText(/start date/i);
    const endDateInput = screen.getByLabelText(/end date/i);
    const form = startDateInput.closest('form');

    fireEvent.change(startDateInput, { target: { value: '2025-01-15' } });
    fireEvent.change(endDateInput, { target: { value: '2025-01-20' } });
    fireEvent.submit(form);

    await waitFor(() => {
      const calls = mockFetch.mock.calls;
      const bookingCall = calls.find(call => {
        const url = typeof call[0] === 'string' ? call[0] : call[0].toString();
        return url.includes('bookings/new') && url.includes('1');
      });
      expect(bookingCall).toBeDefined();
      
      const requestOptions = bookingCall[1];
      expect(requestOptions.method).toBe('POST');
      expect(requestOptions.headers['Content-Type']).toBe('application/json');
      expect(requestOptions.headers.Authorization).toBe('Bearer test-token');
      
      const requestBody = JSON.parse(requestOptions.body);
      expect(requestBody.dateRange.from).toBe('2025-01-15');
      expect(requestBody.dateRange.to).toBe('2025-01-20');
      // 5 nights * 100 per night
      expect(requestBody.totalPrice).toBe(500);
    }, { timeout: 3000 });

    await waitFor(() => {
      expect(screen.getByText(/booking created successfully/i)).toBeInTheDocument();
    });
  });
});

