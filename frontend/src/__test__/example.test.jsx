import { render, screen } from '@testing-library/react';
import { describe, expect, it } from "vitest";
import App from "../App";

describe("example test", () => {
  it("should pass", () => {
    expect(true).toBe(true);
  });
});

describe("app test", () => {
  it("shows the landing heading and search form", () => {
    render(<App />);
    expect(screen.getByText('All Listings')).toBeInTheDocument();
    expect(screen.getByText('Search Listings')).toBeInTheDocument();
  });

  it("has login and register links in the navbar", () => {
    render(<App />);
    expect(screen.getByText('Login')).toBeInTheDocument();
    expect(screen.getByText('Register')).toBeInTheDocument();
  });
});
