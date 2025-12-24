// analyze-log.js
// debugging line

import fs from 'fs';
import readline from 'readline';
import path from 'path';

// ==========================
// CONFIGURATION
// ==========================
const INPUT_FILE = path.resolve('./data/error.log');
const OUTPUT_FILE = path.resolve('./error/output_filtered.log');
const TARGET_ERROR = 'Error 5002';

// ==========================
// TIME FORMATTER (MY + MS)
// ==========================
const myFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
});

function toMalaysiaTimeWithMs(timestamp) {
    const ts = Number(timestamp);
    if (Number.isNaN(ts)) return 'INVALID_TIMESTAMP';

    const date = new Date(ts);
    const formatted = myFormatter.format(date).replace(',', '');
    const ms = String(date.getMilliseconds()).padStart(3, '0');

    // Convert DD/MM/YYYY → YYYY-MM-DD (more professional)
    const [day, month, year, time] = formatted.split(/[/ ]/);

    return `${year}-${month}-${day} ${time}.${ms}`;
}

function ensureDir(dir) {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}

function timestamp() {
    return new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
}

function buildHeader(title, totalCount) {
    return `${title}
Generated At: ${new Date().toISOString()}
Total Count: ${totalCount}
--------------------------------
`;
}
// ==========================
// MAIN PROCESS
// ==========================
async function analyzeLog() {
    const rl = readline.createInterface({
        input: fs.createReadStream(INPUT_FILE),
        crlfDelay: Infinity,
    });

    const output = fs.createWriteStream(OUTPUT_FILE, { flags: 'w' });

    let matchedCount = 0;

    for await (const line of rl) {
        if (!line.trim()) continue;

        const parts = line.split('|');
        if (parts.length < 5) continue;

        const [username, error, preRequestTime, requestTime, responseTime] = parts;

        if (error !== TARGET_ERROR) continue;

        output.write(
            `Username: ${username} | ` +
                `Pre-Request Time (MY): ${toMalaysiaTimeWithMs(preRequestTime)} | ` +
                `Request Time (MY): ${toMalaysiaTimeWithMs(requestTime)} | ` +
                `Response Time (MY): ${toMalaysiaTimeWithMs(responseTime)}\n`
        );

        matchedCount++;
    }

    output.end();

    console.log(`✔ Export complete. ${matchedCount} record(s) written to ${OUTPUT_FILE}`);
}

// ==========================
// EXECUTION
// ==========================
analyzeLog().catch(err => {
    console.error('❌ Log analysis failed:', err);
});
