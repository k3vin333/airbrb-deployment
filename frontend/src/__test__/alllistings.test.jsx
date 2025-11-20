import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import AllListings from '../pages/AllListings';

// Make AuthContext return a logged-out state so AllListings renders publicly
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ token: null, email: null })
}));

const listingsSummary = [
  { id: 1, owner: 'kevintest1@example.com' },
  { id: 2, owner: 'kevintest2@example.com' },
];

const listingsDetail = {
  1: {
    title: 'Nice House 1',
    price: 200,
    published: true,
    thumbnail: 'thumbnail-1',
    reviews: [],
    metadata: { beds: 2, bathrooms: 2, propertyType: 'House' },
  },
  2: {
    title: 'Apartment 1',
    price: 150,
    published: true,
    thumbnail: 'thumbnail-2',
    reviews: [],
    metadata: { beds: 1, bathrooms: 1, propertyType: 'Apartment' },
  },
};

const renderWithRouter = () => render(
  <BrowserRouter>
    <AllListings />
  </BrowserRouter>
);

describe('AllListings search form', () => {
  beforeEach(() => {
    vi.spyOn(global, 'fetch').mockImplementation((url) => {
      if (url.endsWith('/listings')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ listings: listingsSummary }),
        });
      }
      const id = url.split('/').pop();
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ listing: listingsDetail[id] }),
      });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows fetched listings', async () => {
    renderWithRouter();
    expect(await screen.findByText('Nice House 1')).toBeInTheDocument();
    expect(screen.getByText('Apartment 1')).toBeInTheDocument();
  });

  it('filters by search text when form submits', async () => {
    renderWithRouter();
    await screen.findByText('Nice House 1');

    fireEvent.change(screen.getByPlaceholderText('Search listings...'), {
      target: { value: 'Apartment' },
    });
    fireEvent.click(screen.getByRole('button', { name: /search/i }));

    await waitFor(() => {
      expect(screen.getByText('Apartment 1')).toBeInTheDocument();
      expect(screen.queryByText('Nice House 1')).not.toBeInTheDocument();
    });
  });
});

