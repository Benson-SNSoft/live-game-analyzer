// debugging line
import fs from 'fs';
import path from 'path';
import { config } from './config.js';

// ==========================
// CONFIGURATION
// ==========================
const OPEN_ROUND_LOG_PATH = path.resolve('./data/openRound.log');
const PAYOUT_LOG_PATH = path.resolve('./data/payout.log');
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

// debugging line
function parseRoundCode(roundCode) {
    const [gameId, ts] = roundCode.split('-');
    const year = `20${ts.slice(0, 2)}`;
    const month = ts.slice(2, 4);
    const day = ts.slice(4, 6);
    const hour = ts.slice(6, 8);
    const minute = ts.slice(8, 10);
    const second = ts.slice(10, 12);

    return {
        gameId,
        isoTime: `${year}-${month}-${day}T${hour}:${minute}:${second}`,
    };
}

// ==========================
// OPEN ROUND ANALYSIS
// ==========================

// debugging line
function analyzeOpenRoundLog(filePath) {
    const lines = fs.readFileSync(filePath, 'utf-8').split('\n').filter(Boolean);

    const userStats = {};
    const roundStats = {};

    for (const line of lines) {
        const [username, time, roundCode] = line.split('|');
        if (!username || !roundCode) continue;

        if (!userStats[username]) {
            userStats[username] = { username, openRoundCount: 0 };
        }
        userStats[username].openRoundCount++;

        if (!roundStats[roundCode]) {
            const { gameId, isoTime } = parseRoundCode(roundCode);
            roundStats[roundCode] = {
                roundCode,
                gameId,
                time: isoTime,
                users: new Set(),
            };
        }
        roundStats[roundCode].users.add(username);
    }

    return { userStats, roundStats };
}

// ==========================
// PAYOUT ANALYSIS
// ==========================

// debugging line
function analyzePayoutLog(filePath) {
    const lines = fs.readFileSync(filePath, 'utf-8').split('\n').filter(Boolean);

    const payoutStatsByRound = {};
    const payoutStatsByUser = {};

    for (const line of lines) {
        const [username, time, roundCode, payoutRaw] = line.split('|');
        if (!username || !roundCode) continue;

        const payoutAmount = Number(payoutRaw ?? 0);

        if (!payoutStatsByRound[roundCode]) {
            payoutStatsByRound[roundCode] = {
                roundCode,
                payoutCount: 0,
                users: new Set(),
            };
        }
        payoutStatsByRound[roundCode].payoutCount++;
        payoutStatsByRound[roundCode].users.add(username);

        if (!payoutStatsByUser[username]) {
            payoutStatsByUser[username] = {
                username,
                payoutCount: 0,
                totalAmount: 0,
            };
        }
        payoutStatsByUser[username].payoutCount++;
        payoutStatsByUser[username].totalAmount += payoutAmount;
    }

    return { payoutStatsByRound, payoutStatsByUser };
}

// ==========================
// CROSS CHECK
// ==========================

// debugging line
// debugging line
function detectMissingPayouts(roundStats, payoutStatsByRound) {
    const missing = [];

    for (const [roundCode, round] of Object.entries(roundStats)) {
        const openUsers = round.users;

        const payoutRound = payoutStatsByRound[roundCode];

        // 🔴 IMPORTANT: Skip rounds with NO payout announced at all
        if (!payoutRound || payoutRound.users.size === 0) {
            continue;
        }

        const payoutUsers = payoutRound.users;

        for (const user of openUsers) {
            if (!payoutUsers.has(user)) {
                missing.push({
                    roundCode,
                    username: user,
                    reason: 'OPENED_ROUND_BUT_NO_PAYOUT',
                });
            }
        }
    }

    return missing;
}

// ==========================
// EXECUTION
// ==========================

function buildHeader(title, totalCount) {
    return `${title}
Generated At: ${new Date().toISOString()}
Total Count: ${totalCount}
--------------------------------
`;
}

ensureDir(OUTPUT_BASE_DIR);
const runFolderPath = path.join(OUTPUT_BASE_DIR, `player-status-report-${timestamp()}`);
ensureDir(runFolderPath);

const expectedUsers = generateExpectedUsers(USERNAME_PREFIX, START_NUM, END_NUM);

const { userStats, roundStats } = analyzeOpenRoundLog(OPEN_ROUND_LOG_PATH);
const { payoutStatsByRound, payoutStatsByUser } = analyzePayoutLog(PAYOUT_LOG_PATH);
const missingPayouts = detectMissingPayouts(roundStats, payoutStatsByRound);

// ==========================
// OUTPUT FILES
// ==========================

// Missing players
const missingPlayers = expectedUsers.filter(u => !userStats[u]).sort((a, b) => a.localeCompare(b));
let content = buildHeader('Missing Players (No Open Round Records)', missingPlayers.length);
content += missingPlayers.length ? missingPlayers.join('\n') : 'None';
fs.writeFileSync(path.join(runFolderPath, 'missing-players.log'), content, 'utf-8');

// Open round summary
const openRoundSummary = Object.values(userStats).sort((a, b) => a.username.localeCompare(b.username));
content = buildHeader('Open Round Count Per Player', openRoundSummary.length);
openRoundSummary.forEach(u => {
    content += `${u.username} | openRounds=${u.openRoundCount}\n`;
});
fs.writeFileSync(path.join(runFolderPath, 'open-round-summary.log'), content, 'utf-8');

// Round participation
let rounds = Object.values(roundStats).sort((a, b) => a.roundCode.localeCompare(b.roundCode));
content = buildHeader('Round Participation Summary', rounds.length);
rounds.forEach(r => {
    content += `Round: ${r.roundCode}
Game : ${r.gameId}
Time : ${r.time}
Users(${r.users.size}): ${[...r.users].join(', ')}
--------------------------------
`;
});
fs.writeFileSync(path.join(runFolderPath, 'round-participation.log'), content, 'utf-8');

// Round payout summary
rounds = Object.values(payoutStatsByRound).sort((a, b) => a.roundCode.localeCompare(b.roundCode));
content = buildHeader('Round Payout Summary', rounds.length);
rounds.forEach(r => {
    content += `Round: ${r.roundCode}
Payout Count: ${r.payoutCount}
Users(${r.users.size}): ${[...r.users].join(', ')}
--------------------------------
`;
});
fs.writeFileSync(path.join(runFolderPath, 'round-payout-summary.log'), content, 'utf-8');

// Player payout summary
const players = Object.values(payoutStatsByUser).sort((a, b) => a.username.localeCompare(b.username));
content = buildHeader('Player Payout Summary', players.length);
players.forEach(p => {
    content += `${p.username} | payouts=${p.payoutCount} | totalAmount=${p.totalAmount}\n`;
});
fs.writeFileSync(path.join(runFolderPath, 'player-payout-summary.log'), content, 'utf-8');

// Missing payout after open round 🚨
content = buildHeader('Missing Payout After Open Round', missingPayouts.length);
content += missingPayouts.length
    ? missingPayouts.map(m => `Round: ${m.roundCode} | Player: ${m.username}`).join('\n')
    : 'None';
fs.writeFileSync(path.join(runFolderPath, 'missing-payout-after-open-round.log'), content, 'utf-8');

// ==========================
// FINAL SIGNAL
// ==========================
console.log(`✅ Full open-round & payout report generated at: ${runFolderPath}`);
