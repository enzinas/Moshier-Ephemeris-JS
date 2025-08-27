// Simple test for Julian date functionality
// Run with: node test-julian-simple.js

// Import the library
const Ephemeris = require('./build/ephemeris-1.2.1-julian.bundle.js').default;

console.log('🧪 Testing Julian Date Functionality\n');

// Test 1: Traditional UTC input (baseline)
console.log('📅 Test 1: Traditional UTC Input');
try {
  const ephemeris1 = new Ephemeris({
    year: 2024, month: 0, day: 1, hours: 12, minutes: 0, seconds: 0,
    latitude: 40.7128, longitude: -74.0060
  });
  console.log(`✅ Created ephemeris with UTC input`);
  console.log(`   Julian Date: ${ephemeris1.Observer.Date.julian}`);
} catch (error) {
  console.log(`❌ UTC input failed: ${error.message}`);
}

// Test 2: Direct Julian date input (new functionality)
console.log('\n📅 Test 2: Direct Julian Date Input');
try {
  const ephemeris2 = new Ephemeris({
    julianDate: 2460100.5, // Julian date for Jan 1, 2024 12:00 UTC
    latitude: 40.7128, longitude: -74.0060
  });
  console.log(`✅ Created ephemeris with Julian date input`);
  console.log(`   Julian Date: ${ephemeris2.Observer.Date.julian}`);
} catch (error) {
  console.log(`❌ Julian date input failed: ${error.message}`);
}

// Test 3: Convenience method (new functionality)
console.log('\n📅 Test 3: Convenience Method (fromJulianDate)');
try {
  const ephemeris3 = Ephemeris.fromJulianDate({
    julianDate: 2460100.5,
    latitude: 40.7128, longitude: -74.0060
  });
  console.log(`✅ Created ephemeris with fromJulianDate method`);
  console.log(`   Julian Date: ${ephemeris3.Observer.Date.julian}`);
} catch (error) {
  console.log(`❌ fromJulianDate method failed: ${error.message}`);
}

// Test 4: Validation
console.log('\n🔍 Test 4: Validation');
try {
  Ephemeris.fromJulianDate({}); // Missing julianDate
  console.log('❌ Should have thrown error for missing julianDate');
} catch (error) {
  console.log(`✅ Correctly threw error: ${error.message}`);
}

console.log('\n🎉 Testing Complete!');
