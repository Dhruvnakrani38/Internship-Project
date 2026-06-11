import axios from 'axios';

const test = async () => {
  try {
    console.log('1. Attempting login as vendor...');
    const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'vendor@vendorbridge.com',
      password: 'password123'
    });
    
    const token = loginRes.data.token;
    console.log('Login successful. Token:', token);

    console.log('2. Requesting dashboard API with token...');
    const dbRes = await axios.get('http://localhost:5000/api/dashboard', {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('Dashboard Data keys:', Object.keys(dbRes.data));
  } catch (error) {
    console.error('ERROR OCCURRED:', error.message);
    if (error.response) {
      console.error('Data:', error.response.data);
    }
  }
};

test();
