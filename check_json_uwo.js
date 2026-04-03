import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataPath = path.join(__dirname, 'data', 'marketplace_agents.json');
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

const uwo = data.filter(a => a.agentName === 'uwo');
console.log('UWO_IN_JSON:' + JSON.stringify(uwo.map(a => ({ name: a.agentName, status: a.status, reviewStatus: a.reviewStatus }))));
