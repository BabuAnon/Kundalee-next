export interface CityRecord {
  id: string;
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  utcOffset: number;
}

/**
 * Curated offline database of 68 major Indian and world cities
 * with precise coordinates and standard UTC offsets.
 */
export const CITIES_DATABASE: ReadonlyArray<CityRecord> = [
  // Major Indian Cities & Classical Astronomical Centers
  { id: 'ahmedabad', name: 'Ahmedabad', region: 'Gujarat', country: 'India', latitude: 23.0225, longitude: 72.5714, utcOffset: 5.5 },
  { id: 'delhi', name: 'New Delhi', region: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.2090, utcOffset: 5.5 },
  { id: 'mumbai', name: 'Mumbai', region: 'Maharashtra', country: 'India', latitude: 19.0760, longitude: 72.8777, utcOffset: 5.5 },
  { id: 'varanasi', name: 'Varanasi', region: 'Uttar Pradesh', country: 'India', latitude: 25.3176, longitude: 82.9739, utcOffset: 5.5 },
  { id: 'kolkata', name: 'Kolkata', region: 'West Bengal', country: 'India', latitude: 22.5726, longitude: 88.3639, utcOffset: 5.5 },
  { id: 'bengaluru', name: 'Bengaluru', region: 'Karnataka', country: 'India', latitude: 12.9716, longitude: 77.5946, utcOffset: 5.5 },
  { id: 'ujjain', name: 'Ujjain (Lanka Meridian)', region: 'Madhya Pradesh', country: 'India', latitude: 23.1765, longitude: 75.7667, utcOffset: 5.5 },
  { id: 'chennai', name: 'Chennai', region: 'Tamil Nadu', country: 'India', latitude: 13.0827, longitude: 80.2707, utcOffset: 5.5 },
  { id: 'hyderabad', name: 'Hyderabad', region: 'Telangana', country: 'India', latitude: 17.3850, longitude: 78.4867, utcOffset: 5.5 },
  { id: 'pune', name: 'Pune', region: 'Maharashtra', country: 'India', latitude: 18.5204, longitude: 73.8567, utcOffset: 5.5 },
  { id: 'jaipur', name: 'Jaipur', region: 'Rajasthan', country: 'India', latitude: 26.9124, longitude: 75.7873, utcOffset: 5.5 },
  { id: 'lucknow', name: 'Lucknow', region: 'Uttar Pradesh', country: 'India', latitude: 26.8467, longitude: 80.9462, utcOffset: 5.5 },
  { id: 'patna', name: 'Patna', region: 'Bihar', country: 'India', latitude: 25.5941, longitude: 85.1376, utcOffset: 5.5 },
  { id: 'darbhanga', name: 'Darbhanga', region: 'Bihar', country: 'India', latitude: 26.1542, longitude: 85.8918, utcOffset: 5.5 },
  { id: 'bhopal', name: 'Bhopal', region: 'Madhya Pradesh', country: 'India', latitude: 23.2599, longitude: 77.4126, utcOffset: 5.5 },
  { id: 'indore', name: 'Indore', region: 'Madhya Pradesh', country: 'India', latitude: 22.7196, longitude: 75.8577, utcOffset: 5.5 },
  { id: 'surat', name: 'Surat', region: 'Gujarat', country: 'India', latitude: 21.1702, longitude: 72.8311, utcOffset: 5.5 },
  { id: 'vadodara', name: 'Vadodara', region: 'Gujarat', country: 'India', latitude: 22.3072, longitude: 73.1812, utcOffset: 5.5 },
  { id: 'rajkot', name: 'Rajkot', region: 'Gujarat', country: 'India', latitude: 22.3039, longitude: 70.8022, utcOffset: 5.5 },
  { id: 'nagpur', name: 'Nagpur', region: 'Maharashtra', country: 'India', latitude: 21.1458, longitude: 79.0882, utcOffset: 5.5 },
  { id: 'nashik', name: 'Nashik', region: 'Maharashtra', country: 'India', latitude: 19.9975, longitude: 73.7898, utcOffset: 5.5 },
  { id: 'kochi', name: 'Kochi', region: 'Kerala', country: 'India', latitude: 9.9312, longitude: 76.2673, utcOffset: 5.5 },
  { id: 'thiruvananthapuram', name: 'Thiruvananthapuram', region: 'Kerala', country: 'India', latitude: 8.5241, longitude: 76.9366, utcOffset: 5.5 },
  { id: 'coimbatore', name: 'Coimbatore', region: 'Tamil Nadu', country: 'India', latitude: 11.0168, longitude: 76.9558, utcOffset: 5.5 },
  { id: 'madurai', name: 'Madurai', region: 'Tamil Nadu', country: 'India', latitude: 9.9252, longitude: 78.1198, utcOffset: 5.5 },
  { id: 'erode', name: 'Erode', region: 'Tamil Nadu', country: 'India', latitude: 11.3410, longitude: 77.7172, utcOffset: 5.5 },
  { id: 'visakhapatnam', name: 'Visakhapatnam', region: 'Andhra Pradesh', country: 'India', latitude: 17.6868, longitude: 83.2185, utcOffset: 5.5 },
  { id: 'bhubaneswar', name: 'Bhubaneswar', region: 'Odisha', country: 'India', latitude: 20.2961, longitude: 85.8245, utcOffset: 5.5 },
  { id: 'puri', name: 'Puri', region: 'Odisha', country: 'India', latitude: 19.8135, longitude: 85.8312, utcOffset: 5.5 },
  { id: 'guwahati', name: 'Guwahati', region: 'Assam', country: 'India', latitude: 26.1445, longitude: 91.7362, utcOffset: 5.5 },
  { id: 'chandigarh', name: 'Chandigarh', region: 'Punjab/Haryana', country: 'India', latitude: 30.7333, longitude: 76.7794, utcOffset: 5.5 },
  { id: 'amritsar', name: 'Amritsar', region: 'Punjab', country: 'India', latitude: 31.6340, longitude: 74.8723, utcOffset: 5.5 },
  { id: 'shimla', name: 'Shimla', region: 'Himachal Pradesh', country: 'India', latitude: 31.1048, longitude: 77.1734, utcOffset: 5.5 },
  { id: 'dehradun', name: 'Dehradun', region: 'Uttarakhand', country: 'India', latitude: 30.3165, longitude: 78.0322, utcOffset: 5.5 },
  { id: 'haridwar', name: 'Haridwar', region: 'Uttarakhand', country: 'India', latitude: 29.9457, longitude: 78.1642, utcOffset: 5.5 },
  { id: 'prayagraj', name: 'Prayagraj', region: 'Uttar Pradesh', country: 'India', latitude: 25.4358, longitude: 81.8463, utcOffset: 5.5 },
  { id: 'ayodhya', name: 'Ayodhya', region: 'Uttar Pradesh', country: 'India', latitude: 26.7922, longitude: 82.1998, utcOffset: 5.5 },
  { id: 'mathura', name: 'Mathura', region: 'Uttar Pradesh', country: 'India', latitude: 27.4924, longitude: 77.6737, utcOffset: 5.5 },
  { id: 'kanpur', name: 'Kanpur', region: 'Uttar Pradesh', country: 'India', latitude: 26.4499, longitude: 80.3319, utcOffset: 5.5 },
  { id: 'mysuru', name: 'Mysuru', region: 'Karnataka', country: 'India', latitude: 12.2958, longitude: 76.6394, utcOffset: 5.5 },
  { id: 'mangaluru', name: 'Mangaluru', region: 'Karnataka', country: 'India', latitude: 12.9141, longitude: 74.8560, utcOffset: 5.5 },
  { id: 'ranchi', name: 'Ranchi', region: 'Jharkhand', country: 'India', latitude: 23.3441, longitude: 85.3096, utcOffset: 5.5 },
  { id: 'srinagar', name: 'Srinagar', region: 'Jammu & Kashmir', country: 'India', latitude: 34.0837, longitude: 74.7973, utcOffset: 5.5 },
  { id: 'panaji', name: 'Panaji', region: 'Goa', country: 'India', latitude: 15.4909, longitude: 73.8278, utcOffset: 5.5 },
  { id: 'jodhpur', name: 'Jodhpur', region: 'Rajasthan', country: 'India', latitude: 26.2389, longitude: 73.0243, utcOffset: 5.5 },
  { id: 'udaipur', name: 'Udaipur', region: 'Rajasthan', country: 'India', latitude: 24.5854, longitude: 73.7125, utcOffset: 5.5 },

  // South Asia Neighbors
  { id: 'kathmandu', name: 'Kathmandu', region: 'Bagmati', country: 'Nepal', latitude: 27.7172, longitude: 85.3240, utcOffset: 5.75 },
  { id: 'colombo', name: 'Colombo', region: 'Western', country: 'Sri Lanka', latitude: 6.9271, longitude: 79.8612, utcOffset: 5.5 },
  { id: 'dhaka', name: 'Dhaka', region: 'Dhaka', country: 'Bangladesh', latitude: 23.8103, longitude: 90.4125, utcOffset: 6.0 },
  { id: 'karachi', name: 'Karachi', region: 'Sindh', country: 'Pakistan', latitude: 24.8607, longitude: 67.0011, utcOffset: 5.0 },

  // Major World Cities
  { id: 'new-york', name: 'New York', region: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.0060, utcOffset: -5.0 },
  { id: 'london', name: 'London', region: 'England', country: 'United Kingdom', latitude: 51.5074, longitude: -0.1278, utcOffset: 0.0 },
  { id: 'san-francisco', name: 'San Francisco', region: 'California', country: 'United States', latitude: 37.7749, longitude: -122.4194, utcOffset: -8.0 },
  { id: 'los-angeles', name: 'Los Angeles', region: 'California', country: 'United States', latitude: 34.0522, longitude: -118.2437, utcOffset: -8.0 },
  { id: 'chicago', name: 'Chicago', region: 'Illinois', country: 'United States', latitude: 41.8781, longitude: -87.6298, utcOffset: -6.0 },
  { id: 'houston', name: 'Houston', region: 'Texas', country: 'United States', latitude: 29.7604, longitude: -95.3698, utcOffset: -6.0 },
  { id: 'toronto', name: 'Toronto', region: 'Ontario', country: 'Canada', latitude: 43.6532, longitude: -79.3832, utcOffset: -5.0 },
  { id: 'vancouver', name: 'Vancouver', region: 'British Columbia', country: 'Canada', latitude: 49.2827, longitude: -123.1207, utcOffset: -8.0 },
  { id: 'sydney', name: 'Sydney', region: 'New South Wales', country: 'Australia', latitude: -33.8688, longitude: 151.2093, utcOffset: 10.0 },
  { id: 'melbourne', name: 'Melbourne', region: 'Victoria', country: 'Australia', latitude: -37.8136, longitude: 144.9631, utcOffset: 10.0 },
  { id: 'auckland', name: 'Auckland', region: 'Auckland', country: 'New Zealand', latitude: -36.8485, longitude: 174.7633, utcOffset: 12.0 },
  { id: 'singapore', name: 'Singapore', region: 'Central', country: 'Singapore', latitude: 1.3521, longitude: 103.8198, utcOffset: 8.0 },
  { id: 'tokyo', name: 'Tokyo', region: 'Kanto', country: 'Japan', latitude: 35.6762, longitude: 139.6503, utcOffset: 9.0 },
  { id: 'dubai', name: 'Dubai', region: 'Dubai', country: 'UAE', latitude: 25.2048, longitude: 55.2708, utcOffset: 4.0 },
  { id: 'paris', name: 'Paris', region: 'Ile-de-France', country: 'France', latitude: 48.8566, longitude: 2.3522, utcOffset: 1.0 },
  { id: 'berlin', name: 'Berlin', region: 'Berlin', country: 'Germany', latitude: 52.5200, longitude: 13.4050, utcOffset: 1.0 },
  { id: 'zurich', name: 'Zurich', region: 'Zurich', country: 'Switzerland', latitude: 47.3769, longitude: 8.5417, utcOffset: 1.0 },
  { id: 'johannesburg', name: 'Johannesburg', region: 'Gauteng', country: 'South Africa', latitude: -26.2041, longitude: 28.0473, utcOffset: 2.0 },
];
