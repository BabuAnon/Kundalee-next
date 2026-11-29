export interface CityRecord {
  id: string;
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  utcOffset: number;
  aliases?: ReadonlyArray<string>;
}

/**
 * 100% offline embedded atlas of 160+ major Indian cities, all state/UT capitals,
 * Tier-1/2/3 district headquarters, classical Jyotish centers, and 35+ major global cities
 * with exact decimal coordinates and standard UTC offsets.
 */
export const OFFLINE_CITIES: ReadonlyArray<CityRecord> = [
  // =========================================================================
  // INDIA — GUJARAT
  // =========================================================================
  { id: 'ahmedabad', name: 'Ahmedabad', region: 'Gujarat', country: 'India', latitude: 23.0225, longitude: 72.5714, utcOffset: 5.5, aliases: ['Amdavad'] },
  { id: 'gandhinagar', name: 'Gandhinagar', region: 'Gujarat', country: 'India', latitude: 23.2156, longitude: 72.6369, utcOffset: 5.5 },
  { id: 'surat', name: 'Surat', region: 'Gujarat', country: 'India', latitude: 21.1702, longitude: 72.8311, utcOffset: 5.5 },
  { id: 'vadodara', name: 'Vadodara', region: 'Gujarat', country: 'India', latitude: 22.3072, longitude: 73.1812, utcOffset: 5.5, aliases: ['Baroda'] },
  { id: 'rajkot', name: 'Rajkot', region: 'Gujarat', country: 'India', latitude: 22.3039, longitude: 70.8022, utcOffset: 5.5 },
  { id: 'bhavnagar', name: 'Bhavnagar', region: 'Gujarat', country: 'India', latitude: 21.7645, longitude: 72.1519, utcOffset: 5.5 },
  { id: 'jamnagar', name: 'Jamnagar', region: 'Gujarat', country: 'India', latitude: 22.4707, longitude: 70.0577, utcOffset: 5.5 },
  { id: 'junagadh', name: 'Junagadh', region: 'Gujarat', country: 'India', latitude: 21.5222, longitude: 70.4579, utcOffset: 5.5 },
  { id: 'anand', name: 'Anand', region: 'Gujarat', country: 'India', latitude: 22.5645, longitude: 72.9289, utcOffset: 5.5 },
  { id: 'navsari', name: 'Navsari', region: 'Gujarat', country: 'India', latitude: 20.9467, longitude: 72.9520, utcOffset: 5.5 },
  { id: 'bhuj', name: 'Bhuj', region: 'Gujarat', country: 'India', latitude: 23.2420, longitude: 69.6669, utcOffset: 5.5, aliases: ['Kutch'] },
  { id: 'mehsana', name: 'Mehsana', region: 'Gujarat', country: 'India', latitude: 23.5880, longitude: 72.3693, utcOffset: 5.5 },
  { id: 'morbi', name: 'Morbi', region: 'Gujarat', country: 'India', latitude: 22.8173, longitude: 70.8377, utcOffset: 5.5 },
  { id: 'bharuch', name: 'Bharuch', region: 'Gujarat', country: 'India', latitude: 21.7051, longitude: 72.9959, utcOffset: 5.5 },
  { id: 'porbandar', name: 'Porbandar', region: 'Gujarat', country: 'India', latitude: 21.6417, longitude: 69.6293, utcOffset: 5.5 },
  { id: 'dwarka', name: 'Dwarka', region: 'Gujarat', country: 'India', latitude: 22.2442, longitude: 68.9685, utcOffset: 5.5 },
  { id: 'valsad', name: 'Valsad', region: 'Gujarat', country: 'India', latitude: 20.5992, longitude: 72.9342, utcOffset: 5.5 },

  // =========================================================================
  // INDIA — BIHAR & JHARKHAND
  // =========================================================================
  { id: 'patna', name: 'Patna', region: 'Bihar', country: 'India', latitude: 25.5941, longitude: 85.1376, utcOffset: 5.5, aliases: ['Pataliputra'] },
  { id: 'darbhanga', name: 'Darbhanga', region: 'Bihar', country: 'India', latitude: 26.1542, longitude: 85.8918, utcOffset: 5.5, aliases: ['Mithila'] },
  { id: 'gaya', name: 'Gaya', region: 'Bihar', country: 'India', latitude: 24.7914, longitude: 85.0002, utcOffset: 5.5, aliases: ['Bodh Gaya'] },
  { id: 'muzaffarpur', name: 'Muzaffarpur', region: 'Bihar', country: 'India', latitude: 26.1197, longitude: 85.3910, utcOffset: 5.5 },
  { id: 'bhagalpur', name: 'Bhagalpur', region: 'Bihar', country: 'India', latitude: 25.2425, longitude: 86.9842, utcOffset: 5.5 },
  { id: 'purnia', name: 'Purnia', region: 'Bihar', country: 'India', latitude: 25.7771, longitude: 87.4753, utcOffset: 5.5 },
  { id: 'begusarai', name: 'Begusarai', region: 'Bihar', country: 'India', latitude: 25.4182, longitude: 86.1272, utcOffset: 5.5 },
  { id: 'madhubani', name: 'Madhubani', region: 'Bihar', country: 'India', latitude: 26.3537, longitude: 86.0717, utcOffset: 5.5 },
  { id: 'ara', name: 'Arrah', region: 'Bihar', country: 'India', latitude: 25.5560, longitude: 84.6603, utcOffset: 5.5, aliases: ['Ara'] },
  { id: 'chapra', name: 'Chhapra', region: 'Bihar', country: 'India', latitude: 25.7810, longitude: 84.7480, utcOffset: 5.5, aliases: ['Chapra', 'Saran'] },
  { id: 'ranchi', name: 'Ranchi', region: 'Jharkhand', country: 'India', latitude: 23.3441, longitude: 85.3096, utcOffset: 5.5 },
  { id: 'jamshedpur', name: 'Jamshedpur', region: 'Jharkhand', country: 'India', latitude: 22.8046, longitude: 86.2029, utcOffset: 5.5, aliases: ['Tatanagar'] },
  { id: 'dhanbad', name: 'Dhanbad', region: 'Jharkhand', country: 'India', latitude: 23.7957, longitude: 86.4304, utcOffset: 5.5 },
  { id: 'bokaro', name: 'Bokaro', region: 'Jharkhand', country: 'India', latitude: 23.6693, longitude: 86.1511, utcOffset: 5.5 },
  { id: 'deoghar', name: 'Deoghar', region: 'Jharkhand', country: 'India', latitude: 24.4852, longitude: 86.6948, utcOffset: 5.5 },
  { id: 'hazaribagh', name: 'Hazaribagh', region: 'Jharkhand', country: 'India', latitude: 23.9925, longitude: 85.3637, utcOffset: 5.5 },

  // =========================================================================
  // INDIA — DELHI NCR, HARYANA, PUNJAB, HP, J&K, LADAKH
  // =========================================================================
  { id: 'delhi', name: 'New Delhi', region: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.2090, utcOffset: 5.5, aliases: ['Delhi', 'NCR'] },
  { id: 'gurugram', name: 'Gurugram', region: 'Haryana', country: 'India', latitude: 28.4595, longitude: 77.0266, utcOffset: 5.5, aliases: ['Gurgaon'] },
  { id: 'faridabad', name: 'Faridabad', region: 'Haryana', country: 'India', latitude: 28.4089, longitude: 77.3178, utcOffset: 5.5 },
  { id: 'panipat', name: 'Panipat', region: 'Haryana', country: 'India', latitude: 29.3909, longitude: 76.9635, utcOffset: 5.5 },
  { id: 'ambala', name: 'Ambala', region: 'Haryana', country: 'India', latitude: 30.3782, longitude: 76.7767, utcOffset: 5.5 },
  { id: 'rohtak', name: 'Rohtak', region: 'Haryana', country: 'India', latitude: 28.8955, longitude: 76.6066, utcOffset: 5.5 },
  { id: 'hisar', name: 'Hisar', region: 'Haryana', country: 'India', latitude: 29.1492, longitude: 75.7217, utcOffset: 5.5 },
  { id: 'karnal', name: 'Karnal', region: 'Haryana', country: 'India', latitude: 29.6857, longitude: 76.9905, utcOffset: 5.5 },
  { id: 'kurukshetra', name: 'Kurukshetra', region: 'Haryana', country: 'India', latitude: 29.9695, longitude: 76.8783, utcOffset: 5.5 },
  { id: 'chandigarh', name: 'Chandigarh', region: 'Chandigarh', country: 'India', latitude: 30.7333, longitude: 76.7794, utcOffset: 5.5 },
  { id: 'amritsar', name: 'Amritsar', region: 'Punjab', country: 'India', latitude: 31.6340, longitude: 74.8723, utcOffset: 5.5 },
  { id: 'ludhiana', name: 'Ludhiana', region: 'Punjab', country: 'India', latitude: 30.9010, longitude: 75.8573, utcOffset: 5.5 },
  { id: 'jalandhar', name: 'Jalandhar', region: 'Punjab', country: 'India', latitude: 31.3260, longitude: 75.5762, utcOffset: 5.5 },
  { id: 'patiala', name: 'Patiala', region: 'Punjab', country: 'India', latitude: 30.3398, longitude: 76.3869, utcOffset: 5.5 },
  { id: 'bathinda', name: 'Bathinda', region: 'Punjab', country: 'India', latitude: 30.2110, longitude: 74.9455, utcOffset: 5.5 },
  { id: 'shimla', name: 'Shimla', region: 'Himachal Pradesh', country: 'India', latitude: 31.1048, longitude: 77.1734, utcOffset: 5.5 },
  { id: 'dharamshala', name: 'Dharamshala', region: 'Himachal Pradesh', country: 'India', latitude: 32.2190, longitude: 76.3234, utcOffset: 5.5 },
  { id: 'mandi', name: 'Mandi', region: 'Himachal Pradesh', country: 'India', latitude: 31.7088, longitude: 76.9320, utcOffset: 5.5 },
  { id: 'srinagar', name: 'Srinagar', region: 'Jammu & Kashmir', country: 'India', latitude: 34.0837, longitude: 74.7973, utcOffset: 5.5 },
  { id: 'jammu', name: 'Jammu', region: 'Jammu & Kashmir', country: 'India', latitude: 32.7266, longitude: 74.8570, utcOffset: 5.5 },
  { id: 'leh', name: 'Leh', region: 'Ladakh', country: 'India', latitude: 34.1526, longitude: 77.5771, utcOffset: 5.5 },

  // =========================================================================
  // INDIA — UTTAR PRADESH & UTTARAKHAND
  // =========================================================================
  { id: 'varanasi', name: 'Varanasi', region: 'Uttar Pradesh', country: 'India', latitude: 25.3176, longitude: 82.9739, utcOffset: 5.5, aliases: ['Kashi', 'Benares', 'Banaras'] },
  { id: 'lucknow', name: 'Lucknow', region: 'Uttar Pradesh', country: 'India', latitude: 26.8467, longitude: 80.9462, utcOffset: 5.5 },
  { id: 'kanpur', name: 'Kanpur', region: 'Uttar Pradesh', country: 'India', latitude: 26.4499, longitude: 80.3319, utcOffset: 5.5 },
  { id: 'prayagraj', name: 'Prayagraj', region: 'Uttar Pradesh', country: 'India', latitude: 25.4358, longitude: 81.8463, utcOffset: 5.5, aliases: ['Allahabad'] },
  { id: 'agra', name: 'Agra', region: 'Uttar Pradesh', country: 'India', latitude: 27.1767, longitude: 78.0081, utcOffset: 5.5 },
  { id: 'noida', name: 'Noida', region: 'Uttar Pradesh', country: 'India', latitude: 28.5355, longitude: 77.3910, utcOffset: 5.5 },
  { id: 'ghaziabad', name: 'Ghaziabad', region: 'Uttar Pradesh', country: 'India', latitude: 28.6692, longitude: 77.4538, utcOffset: 5.5 },
  { id: 'meerut', name: 'Meerut', region: 'Uttar Pradesh', country: 'India', latitude: 28.9845, longitude: 77.7064, utcOffset: 5.5 },
  { id: 'gorakhpur', name: 'Gorakhpur', region: 'Uttar Pradesh', country: 'India', latitude: 26.7606, longitude: 83.3732, utcOffset: 5.5 },
  { id: 'bareilly', name: 'Bareilly', region: 'Uttar Pradesh', country: 'India', latitude: 28.3670, longitude: 79.4304, utcOffset: 5.5 },
  { id: 'aligarh', name: 'Aligarh', region: 'Uttar Pradesh', country: 'India', latitude: 27.8974, longitude: 78.0880, utcOffset: 5.5 },
  { id: 'moradabad', name: 'Moradabad', region: 'Uttar Pradesh', country: 'India', latitude: 28.8386, longitude: 78.7733, utcOffset: 5.5 },
  { id: 'jhansi', name: 'Jhansi', region: 'Uttar Pradesh', country: 'India', latitude: 25.4484, longitude: 78.5685, utcOffset: 5.5 },
  { id: 'mathura', name: 'Mathura', region: 'Uttar Pradesh', country: 'India', latitude: 27.4924, longitude: 77.6737, utcOffset: 5.5, aliases: ['Vrindavan'] },
  { id: 'ayodhya', name: 'Ayodhya', region: 'Uttar Pradesh', country: 'India', latitude: 26.7922, longitude: 82.1998, utcOffset: 5.5, aliases: ['Faizabad'] },
  { id: 'saharanpur', name: 'Saharanpur', region: 'Uttar Pradesh', country: 'India', latitude: 29.9680, longitude: 77.5552, utcOffset: 5.5 },
  { id: 'dehradun', name: 'Dehradun', region: 'Uttarakhand', country: 'India', latitude: 30.3165, longitude: 78.0322, utcOffset: 5.5 },
  { id: 'haridwar', name: 'Haridwar', region: 'Uttarakhand', country: 'India', latitude: 29.9457, longitude: 78.1642, utcOffset: 5.5 },
  { id: 'rishikesh', name: 'Rishikesh', region: 'Uttarakhand', country: 'India', latitude: 30.0869, longitude: 78.2676, utcOffset: 5.5 },
  { id: 'nainital', name: 'Nainital', region: 'Uttarakhand', country: 'India', latitude: 29.3919, longitude: 79.4542, utcOffset: 5.5 },
  { id: 'haldwani', name: 'Haldwani', region: 'Uttarakhand', country: 'India', latitude: 29.2183, longitude: 79.5130, utcOffset: 5.5 },

  // =========================================================================
  // INDIA — MAHARASHTRA & GOA
  // =========================================================================
  { id: 'mumbai', name: 'Mumbai', region: 'Maharashtra', country: 'India', latitude: 19.0760, longitude: 72.8777, utcOffset: 5.5, aliases: ['Bombay'] },
  { id: 'pune', name: 'Pune', region: 'Maharashtra', country: 'India', latitude: 18.5204, longitude: 73.8567, utcOffset: 5.5, aliases: ['Poona'] },
  { id: 'nagpur', name: 'Nagpur', region: 'Maharashtra', country: 'India', latitude: 21.1458, longitude: 79.0882, utcOffset: 5.5 },
  { id: 'nashik', name: 'Nashik', region: 'Maharashtra', country: 'India', latitude: 19.9975, longitude: 73.7898, utcOffset: 5.5 },
  { id: 'thane', name: 'Thane', region: 'Maharashtra', country: 'India', latitude: 19.2183, longitude: 72.9781, utcOffset: 5.5 },
  { id: 'aurangabad', name: 'Chhatrapati Sambhajinagar', region: 'Maharashtra', country: 'India', latitude: 19.8762, longitude: 75.3433, utcOffset: 5.5, aliases: ['Aurangabad'] },
  { id: 'solapur', name: 'Solapur', region: 'Maharashtra', country: 'India', latitude: 17.6599, longitude: 75.9064, utcOffset: 5.5 },
  { id: 'kolhapur', name: 'Kolhapur', region: 'Maharashtra', country: 'India', latitude: 16.7050, longitude: 74.2433, utcOffset: 5.5 },
  { id: 'amravati', name: 'Amravati', region: 'Maharashtra', country: 'India', latitude: 20.9320, longitude: 77.7523, utcOffset: 5.5 },
  { id: 'sangli', name: 'Sangli', region: 'Maharashtra', country: 'India', latitude: 16.8524, longitude: 74.5815, utcOffset: 5.5 },
  { id: 'jalgaon', name: 'Jalgaon', region: 'Maharashtra', country: 'India', latitude: 21.0077, longitude: 75.5626, utcOffset: 5.5 },
  { id: 'akola', name: 'Akola', region: 'Maharashtra', country: 'India', latitude: 20.7002, longitude: 77.0082, utcOffset: 5.5 },
  { id: 'nanded', name: 'Nanded', region: 'Maharashtra', country: 'India', latitude: 19.1383, longitude: 77.3210, utcOffset: 5.5 },
  { id: 'satara', name: 'Satara', region: 'Maharashtra', country: 'India', latitude: 17.6805, longitude: 74.0183, utcOffset: 5.5 },
  { id: 'panaji', name: 'Panaji', region: 'Goa', country: 'India', latitude: 15.4909, longitude: 73.8278, utcOffset: 5.5, aliases: ['Panjim', 'Goa'] },
  { id: 'margao', name: 'Margao', region: 'Goa', country: 'India', latitude: 15.2832, longitude: 73.9862, utcOffset: 5.5 },

  // =========================================================================
  // INDIA — RAJASTHAN, MADHYA PRADESH & CHHATTISGARH
  // =========================================================================
  { id: 'jaipur', name: 'Jaipur', region: 'Rajasthan', country: 'India', latitude: 26.9124, longitude: 75.7873, utcOffset: 5.5 },
  { id: 'jodhpur', name: 'Jodhpur', region: 'Rajasthan', country: 'India', latitude: 26.2389, longitude: 73.0243, utcOffset: 5.5 },
  { id: 'udaipur', name: 'Udaipur', region: 'Rajasthan', country: 'India', latitude: 24.5854, longitude: 73.7125, utcOffset: 5.5 },
  { id: 'kota', name: 'Kota', region: 'Rajasthan', country: 'India', latitude: 25.2138, longitude: 75.8648, utcOffset: 5.5 },
  { id: 'ajmer', name: 'Ajmer', region: 'Rajasthan', country: 'India', latitude: 26.4499, longitude: 74.6399, utcOffset: 5.5, aliases: ['Pushkar'] },
  { id: 'bikaner', name: 'Bikaner', region: 'Rajasthan', country: 'India', latitude: 28.0229, longitude: 73.3119, utcOffset: 5.5 },
  { id: 'alwar', name: 'Alwar', region: 'Rajasthan', country: 'India', latitude: 27.5530, longitude: 76.6346, utcOffset: 5.5 },
  { id: 'bhilwara', name: 'Bhilwara', region: 'Rajasthan', country: 'India', latitude: 25.3407, longitude: 74.6313, utcOffset: 5.5 },
  { id: 'sikar', name: 'Sikar', region: 'Rajasthan', country: 'India', latitude: 27.6094, longitude: 75.1399, utcOffset: 5.5 },
  { id: 'ujjain', name: 'Ujjain (Lanka Meridian)', region: 'Madhya Pradesh', country: 'India', latitude: 23.1765, longitude: 75.7667, utcOffset: 5.5, aliases: ['Avanti', 'Ujjayini'] },
  { id: 'bhopal', name: 'Bhopal', region: 'Madhya Pradesh', country: 'India', latitude: 23.2599, longitude: 77.4126, utcOffset: 5.5 },
  { id: 'indore', name: 'Indore', region: 'Madhya Pradesh', country: 'India', latitude: 22.7196, longitude: 75.8577, utcOffset: 5.5 },
  { id: 'jabalpur', name: 'Jabalpur', region: 'Madhya Pradesh', country: 'India', latitude: 23.1815, longitude: 79.9864, utcOffset: 5.5 },
  { id: 'gwalior', name: 'Gwalior', region: 'Madhya Pradesh', country: 'India', latitude: 26.2183, longitude: 78.1828, utcOffset: 5.5 },
  { id: 'rewa', name: 'Rewa', region: 'Madhya Pradesh', country: 'India', latitude: 24.5362, longitude: 81.3037, utcOffset: 5.5 },
  { id: 'satna', name: 'Satna', region: 'Madhya Pradesh', country: 'India', latitude: 24.6005, longitude: 80.8322, utcOffset: 5.5 },
  { id: 'sagar', name: 'Sagar', region: 'Madhya Pradesh', country: 'India', latitude: 23.8388, longitude: 78.7378, utcOffset: 5.5 },
  { id: 'ratlam', name: 'Ratlam', region: 'Madhya Pradesh', country: 'India', latitude: 23.3315, longitude: 75.0367, utcOffset: 5.5 },
  { id: 'raipur', name: 'Raipur', region: 'Chhattisgarh', country: 'India', latitude: 21.2514, longitude: 81.6296, utcOffset: 5.5 },
  { id: 'bilaspur', name: 'Bilaspur', region: 'Chhattisgarh', country: 'India', latitude: 22.0797, longitude: 82.1391, utcOffset: 5.5 },
  { id: 'bhilai', name: 'Bhilai', region: 'Chhattisgarh', country: 'India', latitude: 21.1938, longitude: 81.3509, utcOffset: 5.5, aliases: ['Durg'] },
  { id: 'jagdalpur', name: 'Jagdalpur', region: 'Chhattisgarh', country: 'India', latitude: 19.0822, longitude: 82.0209, utcOffset: 5.5 },

  // =========================================================================
  // INDIA — WEST BENGAL, ODISHA & NORTHEAST
  // =========================================================================
  { id: 'kolkata', name: 'Kolkata', region: 'West Bengal', country: 'India', latitude: 22.5726, longitude: 88.3639, utcOffset: 5.5, aliases: ['Calcutta'] },
  { id: 'siliguri', name: 'Siliguri', region: 'West Bengal', country: 'India', latitude: 26.7271, longitude: 88.3953, utcOffset: 5.5 },
  { id: 'durgapur', name: 'Durgapur', region: 'West Bengal', country: 'India', latitude: 23.5204, longitude: 87.3119, utcOffset: 5.5 },
  { id: 'asansol', name: 'Asansol', region: 'West Bengal', country: 'India', latitude: 23.6739, longitude: 86.9524, utcOffset: 5.5 },
  { id: 'darjeeling', name: 'Darjeeling', region: 'West Bengal', country: 'India', latitude: 27.0410, longitude: 88.2663, utcOffset: 5.5 },
  { id: 'kharagpur', name: 'Kharagpur', region: 'West Bengal', country: 'India', latitude: 22.3460, longitude: 87.2320, utcOffset: 5.5 },
  { id: 'bhubaneswar', name: 'Bhubaneswar', region: 'Odisha', country: 'India', latitude: 20.2961, longitude: 85.8245, utcOffset: 5.5 },
  { id: 'cuttack', name: 'Cuttack', region: 'Odisha', country: 'India', latitude: 20.4625, longitude: 85.8830, utcOffset: 5.5 },
  { id: 'puri', name: 'Puri', region: 'Odisha', country: 'India', latitude: 19.8135, longitude: 85.8312, utcOffset: 5.5, aliases: ['Jagannath Puri'] },
  { id: 'rourkela', name: 'Rourkela', region: 'Odisha', country: 'India', latitude: 22.2604, longitude: 84.8536, utcOffset: 5.5 },
  { id: 'sambalpur', name: 'Sambalpur', region: 'Odisha', country: 'India', latitude: 21.4669, longitude: 83.9812, utcOffset: 5.5 },
  { id: 'berhampur', name: 'Berhampur', region: 'Odisha', country: 'India', latitude: 19.3150, longitude: 84.7941, utcOffset: 5.5, aliases: ['Brahmapur'] },
  { id: 'guwahati', name: 'Guwahati', region: 'Assam', country: 'India', latitude: 26.1445, longitude: 91.7362, utcOffset: 5.5, aliases: ['Gauhati', 'Dispur'] },
  { id: 'dibrugarh', name: 'Dibrugarh', region: 'Assam', country: 'India', latitude: 27.4728, longitude: 94.9120, utcOffset: 5.5 },
  { id: 'silchar', name: 'Silchar', region: 'Assam', country: 'India', latitude: 24.8333, longitude: 92.7789, utcOffset: 5.5 },
  { id: 'shillong', name: 'Shillong', region: 'Meghalaya', country: 'India', latitude: 25.5788, longitude: 91.8933, utcOffset: 5.5 },
  { id: 'imphal', name: 'Imphal', region: 'Manipur', country: 'India', latitude: 24.8170, longitude: 93.9368, utcOffset: 5.5 },
  { id: 'agartala', name: 'Agartala', region: 'Tripura', country: 'India', latitude: 23.8315, longitude: 91.2868, utcOffset: 5.5 },
  { id: 'aizawl', name: 'Aizawl', region: 'Mizoram', country: 'India', latitude: 23.7271, longitude: 92.7176, utcOffset: 5.5 },
  { id: 'kohima', name: 'Kohima', region: 'Nagaland', country: 'India', latitude: 25.6751, longitude: 94.1086, utcOffset: 5.5 },
  { id: 'itanagar', name: 'Itanagar', region: 'Arunachal Pradesh', country: 'India', latitude: 27.0844, longitude: 93.6053, utcOffset: 5.5 },
  { id: 'gangtok', name: 'Gangtok', region: 'Sikkim', country: 'India', latitude: 27.3389, longitude: 88.6065, utcOffset: 5.5 },

  // =========================================================================
  // INDIA — SOUTH (KARNATAKA, TAMIL NADU, KERALA, TELANGANA, ANDHRA, UTs)
  // =========================================================================
  { id: 'bengaluru', name: 'Bengaluru', region: 'Karnataka', country: 'India', latitude: 12.9716, longitude: 77.5946, utcOffset: 5.5, aliases: ['Bangalore'] },
  { id: 'mysuru', name: 'Mysuru', region: 'Karnataka', country: 'India', latitude: 12.2958, longitude: 76.6394, utcOffset: 5.5, aliases: ['Mysore'] },
  { id: 'mangaluru', name: 'Mangaluru', region: 'Karnataka', country: 'India', latitude: 12.9141, longitude: 74.8560, utcOffset: 5.5, aliases: ['Mangalore'] },
  { id: 'hubballi', name: 'Hubballi-Dharwad', region: 'Karnataka', country: 'India', latitude: 15.3647, longitude: 75.1240, utcOffset: 5.5, aliases: ['Hubli', 'Dharwad'] },
  { id: 'belagavi', name: 'Belagavi', region: 'Karnataka', country: 'India', latitude: 15.8497, longitude: 74.4977, utcOffset: 5.5, aliases: ['Belgaum'] },
  { id: 'kalaburagi', name: 'Kalaburagi', region: 'Karnataka', country: 'India', latitude: 17.3297, longitude: 76.8343, utcOffset: 5.5, aliases: ['Gulbarga'] },
  { id: 'shivamogga', name: 'Shivamogga', region: 'Karnataka', country: 'India', latitude: 13.9299, longitude: 75.5681, utcOffset: 5.5, aliases: ['Shimoga'] },
  { id: 'udupi', name: 'Udupi', region: 'Karnataka', country: 'India', latitude: 13.3409, longitude: 74.7421, utcOffset: 5.5 },
  { id: 'chennai', name: 'Chennai', region: 'Tamil Nadu', country: 'India', latitude: 13.0827, longitude: 80.2707, utcOffset: 5.5, aliases: ['Madras'] },
  { id: 'coimbatore', name: 'Coimbatore', region: 'Tamil Nadu', country: 'India', latitude: 11.0168, longitude: 76.9558, utcOffset: 5.5 },
  { id: 'madurai', name: 'Madurai', region: 'Tamil Nadu', country: 'India', latitude: 9.9252, longitude: 78.1198, utcOffset: 5.5 },
  { id: 'tiruchirappalli', name: 'Tiruchirappalli', region: 'Tamil Nadu', country: 'India', latitude: 10.7905, longitude: 78.7047, utcOffset: 5.5, aliases: ['Trichy'] },
  { id: 'salem', name: 'Salem', region: 'Tamil Nadu', country: 'India', latitude: 11.6643, longitude: 78.1460, utcOffset: 5.5 },
  { id: 'erode', name: 'Erode', region: 'Tamil Nadu', country: 'India', latitude: 11.3410, longitude: 77.7172, utcOffset: 5.5 },
  { id: 'tirunelveli', name: 'Tirunelveli', region: 'Tamil Nadu', country: 'India', latitude: 8.7139, longitude: 77.7567, utcOffset: 5.5 },
  { id: 'vellore', name: 'Vellore', region: 'Tamil Nadu', country: 'India', latitude: 12.9165, longitude: 79.1325, utcOffset: 5.5 },
  { id: 'thanjavur', name: 'Thanjavur', region: 'Tamil Nadu', country: 'India', latitude: 10.7870, longitude: 79.1378, utcOffset: 5.5, aliases: ['Tanjore'] },
  { id: 'kanchipuram', name: 'Kanchipuram', region: 'Tamil Nadu', country: 'India', latitude: 12.8342, longitude: 79.7036, utcOffset: 5.5 },
  { id: 'kanyakumari', name: 'Kanyakumari', region: 'Tamil Nadu', country: 'India', latitude: 8.0883, longitude: 77.5385, utcOffset: 5.5 },
  { id: 'puducherry', name: 'Puducherry', region: 'Puducherry', country: 'India', latitude: 11.9416, longitude: 79.8083, utcOffset: 5.5, aliases: ['Pondicherry'] },
  { id: 'kochi', name: 'Kochi', region: 'Kerala', country: 'India', latitude: 9.9312, longitude: 76.2673, utcOffset: 5.5, aliases: ['Cochin', 'Ernakulam'] },
  { id: 'thiruvananthapuram', name: 'Thiruvananthapuram', region: 'Kerala', country: 'India', latitude: 8.5241, longitude: 76.9366, utcOffset: 5.5, aliases: ['Trivandrum'] },
  { id: 'kozhikode', name: 'Kozhikode', region: 'Kerala', country: 'India', latitude: 11.2588, longitude: 75.7804, utcOffset: 5.5, aliases: ['Calicut'] },
  { id: 'thrissur', name: 'Thrissur', region: 'Kerala', country: 'India', latitude: 10.5276, longitude: 76.2144, utcOffset: 5.5, aliases: ['Trichur'] },
  { id: 'kollam', name: 'Kollam', region: 'Kerala', country: 'India', latitude: 8.8932, longitude: 76.6141, utcOffset: 5.5, aliases: ['Quilon'] },
  { id: 'kannur', name: 'Kannur', region: 'Kerala', country: 'India', latitude: 11.8745, longitude: 75.3704, utcOffset: 5.5 },
  { id: 'kottayam', name: 'Kottayam', region: 'Kerala', country: 'India', latitude: 9.5916, longitude: 76.5222, utcOffset: 5.5 },
  { id: 'palakkad', name: 'Palakkad', region: 'Kerala', country: 'India', latitude: 10.7867, longitude: 76.6548, utcOffset: 5.5 },
  { id: 'hyderabad', name: 'Hyderabad', region: 'Telangana', country: 'India', latitude: 17.3850, longitude: 78.4867, utcOffset: 5.5, aliases: ['Secunderabad'] },
  { id: 'warangal', name: 'Warangal', region: 'Telangana', country: 'India', latitude: 17.9689, longitude: 79.5941, utcOffset: 5.5 },
  { id: 'nizamabad', name: 'Nizamabad', region: 'Telangana', country: 'India', latitude: 18.6725, longitude: 78.0941, utcOffset: 5.5 },
  { id: 'karimnagar', name: 'Karimnagar', region: 'Telangana', country: 'India', latitude: 18.4386, longitude: 79.1288, utcOffset: 5.5 },
  { id: 'visakhapatnam', name: 'Visakhapatnam', region: 'Andhra Pradesh', country: 'India', latitude: 17.6868, longitude: 83.2185, utcOffset: 5.5, aliases: ['Vizag'] },
  { id: 'vijayawada', name: 'Vijayawada', region: 'Andhra Pradesh', country: 'India', latitude: 16.5062, longitude: 80.6480, utcOffset: 5.5, aliases: ['Amaravati'] },
  { id: 'guntur', name: 'Guntur', region: 'Andhra Pradesh', country: 'India', latitude: 16.3067, longitude: 80.4365, utcOffset: 5.5 },
  { id: 'tirupati', name: 'Tirupati', region: 'Andhra Pradesh', country: 'India', latitude: 13.6288, longitude: 79.4192, utcOffset: 5.5 },
  { id: 'nellore', name: 'Nellore', region: 'Andhra Pradesh', country: 'India', latitude: 14.4426, longitude: 79.9865, utcOffset: 5.5 },
  { id: 'kurnool', name: 'Kurnool', region: 'Andhra Pradesh', country: 'India', latitude: 15.8281, longitude: 78.0373, utcOffset: 5.5 },
  { id: 'rajahmundry', name: 'Rajahmundry', region: 'Andhra Pradesh', country: 'India', latitude: 17.0005, longitude: 81.8040, utcOffset: 5.5 },
  { id: 'kakinada', name: 'Kakinada', region: 'Andhra Pradesh', country: 'India', latitude: 16.9891, longitude: 82.2475, utcOffset: 5.5 },
  { id: 'port-blair', name: 'Port Blair', region: 'Andaman & Nicobar', country: 'India', latitude: 11.6234, longitude: 92.7265, utcOffset: 5.5 },
  { id: 'daman', name: 'Daman', region: 'Dadra & Nagar Haveli and Daman & Diu', country: 'India', latitude: 20.3974, longitude: 72.8328, utcOffset: 5.5 },
  { id: 'silvassa', name: 'Silvassa', region: 'Dadra & Nagar Haveli and Daman & Diu', country: 'India', latitude: 20.2763, longitude: 73.0083, utcOffset: 5.5 },
  { id: 'kavaratti', name: 'Kavaratti', region: 'Lakshadweep', country: 'India', latitude: 10.5593, longitude: 72.6358, utcOffset: 5.5 },

  // =========================================================================
  // SOUTH ASIA NEIGHBORS
  // =========================================================================
  { id: 'kathmandu', name: 'Kathmandu', region: 'Bagmati', country: 'Nepal', latitude: 27.7172, longitude: 85.3240, utcOffset: 5.75 },
  { id: 'pokhara', name: 'Pokhara', region: 'Gandaki', country: 'Nepal', latitude: 28.2096, longitude: 83.9856, utcOffset: 5.75 },
  { id: 'colombo', name: 'Colombo', region: 'Western', country: 'Sri Lanka', latitude: 6.9271, longitude: 79.8612, utcOffset: 5.5 },
  { id: 'kandy', name: 'Kandy', region: 'Central', country: 'Sri Lanka', latitude: 7.2906, longitude: 80.6337, utcOffset: 5.5 },
  { id: 'dhaka', name: 'Dhaka', region: 'Dhaka', country: 'Bangladesh', latitude: 23.8103, longitude: 90.4125, utcOffset: 6.0 },
  { id: 'karachi', name: 'Karachi', region: 'Sindh', country: 'Pakistan', latitude: 24.8607, longitude: 67.0011, utcOffset: 5.0 },
  { id: 'lahore', name: 'Lahore', region: 'Punjab', country: 'Pakistan', latitude: 31.5204, longitude: 74.3587, utcOffset: 5.0 },
  { id: 'thimphu', name: 'Thimphu', region: 'Thimphu', country: 'Bhutan', latitude: 27.4728, longitude: 89.6390, utcOffset: 6.0 },

  // =========================================================================
  // MAJOR GLOBAL CITIES (30+)
  // =========================================================================
  { id: 'new-york', name: 'New York', region: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.0060, utcOffset: -5.0, aliases: ['NYC'] },
  { id: 'san-francisco', name: 'San Francisco', region: 'California', country: 'United States', latitude: 37.7749, longitude: -122.4194, utcOffset: -8.0, aliases: ['SF', 'Bay Area'] },
  { id: 'los-angeles', name: 'Los Angeles', region: 'California', country: 'United States', latitude: 34.0522, longitude: -118.2437, utcOffset: -8.0, aliases: ['LA'] },
  { id: 'chicago', name: 'Chicago', region: 'Illinois', country: 'United States', latitude: 41.8781, longitude: -87.6298, utcOffset: -6.0 },
  { id: 'houston', name: 'Houston', region: 'Texas', country: 'United States', latitude: 29.7604, longitude: -95.3698, utcOffset: -6.0 },
  { id: 'dallas', name: 'Dallas', region: 'Texas', country: 'United States', latitude: 32.7767, longitude: -96.7970, utcOffset: -6.0 },
  { id: 'seattle', name: 'Seattle', region: 'Washington', country: 'United States', latitude: 47.6062, longitude: -122.3321, utcOffset: -8.0 },
  { id: 'boston', name: 'Boston', region: 'Massachusetts', country: 'United States', latitude: 42.3601, longitude: -71.0589, utcOffset: -5.0 },
  { id: 'washington-dc', name: 'Washington, D.C.', region: 'District of Columbia', country: 'United States', latitude: 38.9072, longitude: -77.0369, utcOffset: -5.0 },
  { id: 'atlanta', name: 'Atlanta', region: 'Georgia', country: 'United States', latitude: 33.7490, longitude: -84.3880, utcOffset: -5.0 },
  { id: 'toronto', name: 'Toronto', region: 'Ontario', country: 'Canada', latitude: 43.6532, longitude: -79.3832, utcOffset: -5.0 },
  { id: 'vancouver', name: 'Vancouver', region: 'British Columbia', country: 'Canada', latitude: 49.2827, longitude: -123.1207, utcOffset: -8.0 },
  { id: 'london', name: 'London', region: 'England', country: 'United Kingdom', latitude: 51.5074, longitude: -0.1278, utcOffset: 0.0 },
  { id: 'birmingham', name: 'Birmingham', region: 'England', country: 'United Kingdom', latitude: 52.4862, longitude: -1.8904, utcOffset: 0.0 },
  { id: 'paris', name: 'Paris', region: 'Ile-de-France', country: 'France', latitude: 48.8566, longitude: 2.3522, utcOffset: 1.0 },
  { id: 'berlin', name: 'Berlin', region: 'Berlin', country: 'Germany', latitude: 52.5200, longitude: 13.4050, utcOffset: 1.0 },
  { id: 'frankfurt', name: 'Frankfurt', region: 'Hesse', country: 'Germany', latitude: 50.1109, longitude: 8.6821, utcOffset: 1.0 },
  { id: 'amsterdam', name: 'Amsterdam', region: 'North Holland', country: 'Netherlands', latitude: 52.3676, longitude: 4.9041, utcOffset: 1.0 },
  { id: 'zurich', name: 'Zurich', region: 'Zurich', country: 'Switzerland', latitude: 47.3769, longitude: 8.5417, utcOffset: 1.0 },
  { id: 'dublin', name: 'Dublin', region: 'Leinster', country: 'Ireland', latitude: 53.3498, longitude: -6.2603, utcOffset: 0.0 },
  { id: 'rome', name: 'Rome', region: 'Lazio', country: 'Italy', latitude: 41.9028, longitude: 12.4964, utcOffset: 1.0 },
  { id: 'dubai', name: 'Dubai', region: 'Dubai', country: 'UAE', latitude: 25.2048, longitude: 55.2708, utcOffset: 4.0 },
  { id: 'abu-dhabi', name: 'Abu Dhabi', region: 'Abu Dhabi', country: 'UAE', latitude: 24.4539, longitude: 54.3773, utcOffset: 4.0 },
  { id: 'doha', name: 'Doha', region: 'Doha', country: 'Qatar', latitude: 25.2854, longitude: 51.5310, utcOffset: 3.0 },
  { id: 'muscat', name: 'Muscat', region: 'Muscat', country: 'Oman', latitude: 23.5880, longitude: 58.3829, utcOffset: 4.0 },
  { id: 'singapore', name: 'Singapore', region: 'Central', country: 'Singapore', latitude: 1.3521, longitude: 103.8198, utcOffset: 8.0 },
  { id: 'kuala-lumpur', name: 'Kuala Lumpur', region: 'Federal Territory', country: 'Malaysia', latitude: 3.1390, longitude: 101.6869, utcOffset: 8.0 },
  { id: 'bangkok', name: 'Bangkok', region: 'Bangkok', country: 'Thailand', latitude: 13.7563, longitude: 100.5018, utcOffset: 7.0 },
  { id: 'hong-kong', name: 'Hong Kong', region: 'Hong Kong', country: 'China', latitude: 22.3193, longitude: 114.1694, utcOffset: 8.0 },
  { id: 'tokyo', name: 'Tokyo', region: 'Kanto', country: 'Japan', latitude: 35.6762, longitude: 139.6503, utcOffset: 9.0 },
  { id: 'seoul', name: 'Seoul', region: 'Seoul', country: 'South Korea', latitude: 37.5665, longitude: 126.9780, utcOffset: 9.0 },
  { id: 'sydney', name: 'Sydney', region: 'New South Wales', country: 'Australia', latitude: -33.8688, longitude: 151.2093, utcOffset: 10.0 },
  { id: 'melbourne', name: 'Melbourne', region: 'Victoria', country: 'Australia', latitude: -37.8136, longitude: 144.9631, utcOffset: 10.0 },
  { id: 'brisbane', name: 'Brisbane', region: 'Queensland', country: 'Australia', latitude: -27.4698, longitude: 153.0251, utcOffset: 10.0 },
  { id: 'auckland', name: 'Auckland', region: 'Auckland', country: 'New Zealand', latitude: -36.8485, longitude: 174.7633, utcOffset: 12.0 },
  { id: 'johannesburg', name: 'Johannesburg', region: 'Gauteng', country: 'South Africa', latitude: -26.2041, longitude: 28.0473, utcOffset: 2.0 },
  { id: 'nairobi', name: 'Nairobi', region: 'Nairobi', country: 'Kenya', latitude: -1.2921, longitude: 36.8219, utcOffset: 3.0 },
  { id: 'sao-paulo', name: 'São Paulo', region: 'São Paulo', country: 'Brazil', latitude: -23.5505, longitude: -46.6333, utcOffset: -3.0 },
];

/**
 * Fast, 100% offline city search ranking exact prefix matches on name/aliases first,
 * followed by substring matches across name, aliases, state/region, and country.
 */
export function searchOfflineCities(
  rawQuery: string,
  limit = 16
): ReadonlyArray<CityRecord> {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return OFFLINE_CITIES.slice(0, limit);
  }

  const exactPrefix: CityRecord[] = [];
  const nameContains: CityRecord[] = [];
  const regionOrCountry: CityRecord[] = [];

  for (const city of OFFLINE_CITIES) {
    const nameLower = city.name.toLowerCase();
    const aliasMatchPrefix = city.aliases?.some((a) =>
      a.toLowerCase().startsWith(q)
    );
    const aliasMatchSub = city.aliases?.some((a) =>
      a.toLowerCase().includes(q)
    );

    if (nameLower.startsWith(q) || aliasMatchPrefix) {
      exactPrefix.push(city);
    } else if (nameLower.includes(q) || aliasMatchSub) {
      nameContains.push(city);
    } else if (
      city.region.toLowerCase().includes(q) ||
      city.country.toLowerCase().includes(q)
    ) {
      regionOrCountry.push(city);
    }
  }

  return [...exactPrefix, ...nameContains, ...regionOrCountry].slice(0, limit);
}
