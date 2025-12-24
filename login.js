// debugging line
import fs from 'fs';
import path from 'path';
import { config } from './config.js';

// ==========================
// CONFIGURATION
// ==========================
const LOGIN_LOG_PATH = path.resolve('./data/login.log');
const OUTPUT_BASE_DIR = path.resolve('./reports');

const USERNAME_PREFIX = 'qastressteamsjb';
const START_NUM = config.data.firstUserNum;
const END_NUM = config.data.lastUserNum;

// ==========================
// UTILITIES
// ==========================

// debugging line
function ensureDir(dir) {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}

// debugging line
function timestamp() {
    return new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
}

// debugging line
function generateExpectedUsers(prefix, start, end) {
    const users = [];
    for (let i = start; i <= end; i++) {
        users.push(`${prefix}${i}`);
    }
    return users;
}

// ==========================
// LOGIN ANALYSIS
// ==========================

// debugging line
function analyzeLoginLog(filePath) {
    const lines = fs.readFileSync(filePath, 'utf-8').split('\n').filter(Boolean);
    const loginStats = {}; // username -> attemptCount

    for (const line of lines) {
        const [username] = line.split('|');
        if (!username) continue;

        const user = username.trim();
        if (!loginStats[user]) {
            loginStats[user] = {
                username: user,
                loginAttempts: 0,
            };
        }
        loginStats[user].loginAttempts++;
    }

    return loginStats;
}

// ==========================
// EXECUTION
// ==========================

ensureDir(OUTPUT_BASE_DIR);
const runFolderPath = path.join(OUTPUT_BASE_DIR, `login-status-report-${timestamp()}`);
ensureDir(runFolderPath);

const expectedUsers = generateExpectedUsers(USERNAME_PREFIX, START_NUM, END_NUM);
const loginStats = analyzeLoginLog(LOGIN_LOG_PATH);

// ==========================
// OUTPUT
// ==========================

// Logged in players
// Logged in players (with attempt count)
let loggedIn = expectedUsers.filter(u => loginStats[u]).sort((a, b) => a.localeCompare(b));

let content = `Logged In Players (with Login Attempt Count)
Generated At: ${new Date().toISOString()}
Total Count: ${loggedIn.length}
--------------------------------
`;

content += loggedIn.length
    ? loggedIn.map(u => `${u} | loginAttempts=${loginStats[u].loginAttempts}`).join('\n')
    : 'None';

fs.writeFileSync(path.join(runFolderPath, 'logged-in-players.log'), content, 'utf-8');

// Not logged in players 🚨
let notLoggedIn = expectedUsers.filter(u => !loginStats[u]).sort();

content = `Not Logged In Players
Generated At: ${new Date().toISOString()}
Total Count: ${notLoggedIn.length}
--------------------------------
`;
content += notLoggedIn.length ? notLoggedIn.join('\n') : 'None';

fs.writeFileSync(path.join(runFolderPath, 'not-logged-in-players.log'), content, 'utf-8');

// ==========================
// FINAL SIGNAL
// ==========================
console.log(`✅ Login status report generated at: ${runFolderPath}`);
