import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import AllListings from '../pages/AllListings';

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
        json: () => Promise.resolve({ listing: detailedListings[id] })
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

    const card = await screen.findByText('Sample Listing');
    expect(card).toBeInTheDocument();

    const image = container.querySelector('.listing-card img');
    expect(image).toHaveAttribute('src', 'test.png');

    fireEvent.click(card);
    expect(card).toBeInTheDocument();
  });
});

