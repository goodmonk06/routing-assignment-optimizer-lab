import { describe, it, expect } from 'vitest';
import { haversineDistance, euclideanDistance } from './distance';

describe('Distance Calculations', () => {
  describe('haversineDistance', () => {
    it('should calculate distance between two points accurately', () => {
      // Tokyo to Yokohama (approximately 30km)
      const tokyo = { lat: 35.6812, lon: 139.7671 };
      const yokohama = { lat: 35.4437, lon: 139.6380 };

      const distance = haversineDistance(tokyo.lat, tokyo.lon, yokohama.lat, yokohama.lon);

      // Should be roughly 30km (allowing some tolerance)
      expect(distance).toBeGreaterThan(25);
      expect(distance).toBeLessThan(35);
    });

    it('should return 0 for same location', () => {
      const distance = haversineDistance(35.6812, 139.7671, 35.6812, 139.7671);
      expect(distance).toBe(0);
    });

    it('should handle coordinates across the meridian', () => {
      const point1 = { lat: 0, lon: -179 };
      const point2 = { lat: 0, lon: 179 };

      const distance = haversineDistance(point1.lat, point1.lon, point2.lat, point2.lon);

      // Should be about 222km (2 degrees at equator)
      expect(distance).toBeGreaterThan(200);
      expect(distance).toBeLessThan(250);
    });
  });

  describe('euclideanDistance', () => {
    it('should calculate Euclidean distance correctly', () => {
      const distance = euclideanDistance(0, 0, 3, 4);
      expect(distance).toBe(5); // 3-4-5 triangle
    });

    it('should return 0 for same point', () => {
      const distance = euclideanDistance(5, 10, 5, 10);
      expect(distance).toBe(0);
    });

    it('should handle negative coordinates', () => {
      const distance = euclideanDistance(-1, -1, 2, 3);
      expect(distance).toBe(5); // sqrt(9 + 16)
    });
  });
});
