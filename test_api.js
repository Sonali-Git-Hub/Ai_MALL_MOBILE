
import axios from 'axios';

const testApi = async () => {
    try {
        const res = await axios.get('http://localhost:8080/api/agents');
        console.log(`API returned ${res.data.length} agents.`);
        res.data.forEach(a => {
            console.log(`- ${a.agentName} (Status: ${a.status}, Review: ${a.reviewStatus})`);
        });
    } catch (err) {
        console.error("API Call failed:", err.message);
    }
};

testApi();
