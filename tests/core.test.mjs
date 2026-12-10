import assert from 'node:assert/strict';
import test from 'node:test';
import { formatDistanceKm, formatINR, fuzzCoordinates, haversineDistanceKm } from '../lib/location/privacy.ts';
import { loginSchema, signupSchema } from '../lib/validation/auth.ts';
import { createListingSchema, wantedRequestSchema } from '../lib/validation/listing.ts';

test('fuzzCoordinates keeps tight neighborhood precision for 500m search', () => {
  const origin = { lat: 18.5204, lng: 73.8567 };
  const fuzzed = fuzzCoordinates(origin.lat, origin.lng);
  const distKm = haversineDistanceKm(origin.lat, origin.lng, fuzzed.lat, fuzzed.lng);
  assert.ok(distKm <= 0.1, `Expected fuzzed offset <= 0.1 km, got ${distKm}`);
});

test('haversineDistanceKm computes realistic Pune-to-Mumbai distance', () => {
  const km = haversineDistanceKm(18.5204, 73.8567, 19.076, 72.8777);
  assert.ok(km > 110 && km < 130, `Expected ~120 km, got ${km}`);
});

test('formatDistanceKm and formatINR format cleanly', () => {
  assert.equal(formatDistanceKm(0.45), '450 m away');
  assert.equal(formatDistanceKm(0.5), '500 m away');
  assert.equal(formatDistanceKm(1), '1.0 km away');
  assert.equal(formatDistanceKm(3.25), '3.3 km away');
  assert.equal(formatINR(420), '₹420');
});

test('createListingSchema supports sale, rent, both, swap, and rejects donate', () => {
  const validSwap = createListingSchema.safeParse({
    title: 'Project Hail Mary',
    category: 'Fiction & Novels',
    language: 'English',
    condition: 'good',
    listing_type: 'swap',
    sale_price: null,
    rental_price: null,
    swap_preferences: 'Sci-fi paperbacks',
    pickup_area: 'Indiranagar',
    city: 'Bengaluru',
    lat: 12.9716,
    lng: 77.5946,
    images: [],
  });
  assert.equal(validSwap.success, true);

  const rejectedDonate = createListingSchema.safeParse({
    title: 'Illustrated Storybooks',
    category: 'Children & Young Adult',
    language: 'English',
    condition: 'poor',
    listing_type: 'donate',
    sale_price: 0,
    rental_price: null,
    pickup_area: 'Kothrud',
    city: 'Pune',
    lat: 18.5204,
    lng: 73.8567,
    images: [],
  });
  assert.equal(rejectedDonate.success, false);

  const missingRentalPrice = createListingSchema.safeParse({
    title: 'Designing Data-Intensive Applications',
    category: 'Science & Technology',
    language: 'English',
    condition: 'new',
    listing_type: 'rent',
    sale_price: null,
    rental_price: null,
    pickup_area: 'Powai',
    city: 'Mumbai',
    lat: 19.076,
    lng: 72.8777,
    images: [],
  });
  assert.equal(missingRentalPrice.success, false);
});

test('wantedRequestSchema validates reader wanted requests', () => {
  const valid = wantedRequestSchema.safeParse({
    title: 'Dune',
    category: 'Fiction & Novels',
    language: 'English',
    transaction_preference: 'swap',
    budget: null,
    pickup_area: 'Koramangala',
    city: 'Bengaluru',
    lat: 12.9716,
    lng: 77.5946,
    radius_km: 10,
  });
  assert.equal(valid.success, true);
});

test('auth schemas validate email and password constraints', () => {
  assert.equal(loginSchema.safeParse({ email: 'bad', password: '123' }).success, false);
  assert.equal(
    signupSchema.safeParse({
      displayName: 'Aarav',
      email: 'aarav@example.com',
      password: 'strongpassword',
    }).success,
    true,
  );
});
