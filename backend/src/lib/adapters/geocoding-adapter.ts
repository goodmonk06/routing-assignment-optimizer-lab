/**
 * Geocoding adapter interface for address → coordinates conversion
 */

import logger from '../logger';

export interface GeocodingResult {
  lat: number;
  lon: number;
  formattedAddress?: string;
  confidence?: number;
}

export interface IGeocodingAdapter {
  geocode(address: string): Promise<GeocodingResult | null>;
  reverseGeocode(lat: number, lon: number): Promise<string | null>;
}

/**
 * Stub geocoding adapter (returns fixed coordinates)
 */
export class StubGeocodingAdapter implements IGeocodingAdapter {
  async geocode(address: string): Promise<GeocodingResult | null> {
    logger.debug({ address }, 'Geocoding (stub)');
    // Return Tokyo coordinates as stub
    return {
      lat: 35.6812 + Math.random() * 0.1,
      lon: 139.7671 + Math.random() * 0.1,
      formattedAddress: address,
      confidence: 0.5,
    };
  }

  async reverseGeocode(lat: number, lon: number): Promise<string | null> {
    return `Stub Address for ${lat.toFixed(4)}, ${lon.toFixed(4)}`;
  }
}

/**
 * Mock geocoding adapter with realistic behavior
 */
export class MockGeocodingAdapter implements IGeocodingAdapter {
  private cache: Map<string, GeocodingResult> = new Map();

  async geocode(address: string): Promise<GeocodingResult | null> {
    // Check cache
    if (this.cache.has(address)) {
      return this.cache.get(address)!;
    }

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));

    // Generate mock coordinates based on address hash
    const hash = this.hashCode(address);
    const result: GeocodingResult = {
      lat: 35.6 + (hash % 100) / 1000,
      lon: 139.7 + (hash % 100) / 1000,
      formattedAddress: address,
      confidence: 0.85,
    };

    this.cache.set(address, result);
    return result;
  }

  async reverseGeocode(lat: number, lon: number): Promise<string | null> {
    await new Promise(resolve => setTimeout(resolve, 100));
    return `${lat.toFixed(4)}, ${lon.toFixed(4)} Mock Street, Tokyo`;
  }

  private hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }
}

// Geocoding adapter registry
class GeocodingAdapterRegistry {
  private adapter: IGeocodingAdapter = new StubGeocodingAdapter();

  setAdapter(adapter: IGeocodingAdapter): void {
    this.adapter = adapter;
  }

  getAdapter(): IGeocodingAdapter {
    return this.adapter;
  }
}

export const geocodingRegistry = new GeocodingAdapterRegistry();
