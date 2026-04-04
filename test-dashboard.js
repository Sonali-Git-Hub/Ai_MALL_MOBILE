import axios from 'axios';

async function test() {
  try {
    const loginRes = await axios.post('http://localhost:8080/api/auth/login', {
      email: 'test3@test.com',
      password: 'password123'
    });
    const token = loginRes.data.token;
    console.log("Token:", token.substring(0, 15) + "...");
    
    // Testing dashboard stats
    console.log("Fetching /api/dashboard/stats...");
    const statsRes = await axios.get('http://localhost:8080/api/dashboard/stats', {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 5000
    });
    console.log("Stats Success:", statsRes.data);
  } catch(err) {
    if (err.response) {
      console.error("ERROR Response:", err.response.status, err.response.data);
    } else {
      console.error("ERROR Message:", err.message);
    }
  }
}
test();
