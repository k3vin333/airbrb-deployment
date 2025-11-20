import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import AllListings from '../pages/AllListings';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ token: null, email: null })
}));

const summaryListings = [
  { id: 1, owner: 'kevintest1@example.com' }
];

const detailedListings = {
  1: {
    title: 'Test Listing',
    price: 100,
    published: true,
    thumbnail: 'test.png',
    reviews: [{ rating: 5 }],
    metadata: { beds: 2, bathrooms: 1, propertyType: 'House' }
  }
};

describe('Listing card', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    vi.spyOn(global, 'fetch').mockImplementation((url) => {
      if (url.endsWith('/listings')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ listings: summaryListings })
        });
      }
      const id = url.split('/').pop();
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ listing: detailedListings[Number(id)] || detailedListings[id] })
      });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders listing details and handles click', async () => {
    const { container } = render(
      <BrowserRouter>
        <AllListings />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Test Listing')).toBeInTheDocument();
    });

    const image = container.querySelector('.listing-card img');
    expect(image).toHaveAttribute('src', 'test.png');

    const card = container.querySelector('.listing-card');
    expect(card).toBeInTheDocument();

    fireEvent.click(card);
    expect(mockNavigate).toHaveBeenCalledWith('/listings/1', { state: { startDate: '', endDate: '' } });
  });
});

