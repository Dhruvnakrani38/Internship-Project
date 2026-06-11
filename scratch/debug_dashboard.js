import axios from 'axios';

const test = async () => {
  try {
    console.log('1. Attempting login as vendor...');
    const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'vendor@vendorbridge.com',
      password: 'password123'
    });
    
    const token = loginRes.data.token;
    console.log('Login successful. Token acquired.');

    console.log('2. Requesting dashboard API with token...');
    const dbRes = await axios.get('http://localhost:5000/api/dashboard', {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('Dashboard Response status:', dbRes.status);
    console.log('Dashboard Data keys:', Object.keys(dbRes.data));
    console.log('Health:', dbRes.data.health);
    console.log('Insights count:', dbRes.data.insights.length);
    console.log('Notifications count:', dbRes.data.notifications.length);

  } catch (error) {
    console.error('Error during backend test:');
    if (error.response) {
      console.error('Response Status:', error.response.status);
      console.error('Response Data:', error.response.data);
    } else {
      console.error(error.message);
    }
  }
};

test();
