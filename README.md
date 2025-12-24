# 📘 User Manual

Project Name: live-game-analyzer

---

## 1. Purpose

live-game-analyzer centralizes live-game log analysis into structured, repeatable workflows.
Users manually input raw operational data and run targeted analysis scripts to extract insights efficiently.

This tool is designed for quick diagnostics, validation, and reporting support.

---

## 2. Data Preparation

All analysis is data-driven.
1. Navigate to the data/ folder.
2.Copy and paste raw data into the corresponding file:
    - Open Round data
    - Payout data
    - Login data
    - Error data
3.	Ensure:
    - Correct file placement
    - Original format is preserved
    - No unrelated data is mixed across files

> ⚠️ Incorrect data mapping will directly impact analysis accuracy.

---

## 3. Running Analysis Scripts

Each analysis script runs independently and targets a specific data type.
Execute scripts from the project root directory.

#### Available Analysis Scripts

**▶ Open Round Analysis**

```bash
node ./analyzeOpenRound.js
```

Analyzes open-round behavior and outputs structured results.

---

**▶ Error Analysis**

```bash
node ./analyzeError.js
```

Processes error logs to identify failure patterns and anomalies.

---

**▶ Login Analysis**

```bash
node ./login.js
```

Analyzes login-related data such as response behavior and failures.

---

**▶ Payout Analysis**
(If applicable, run the corresponding payout analysis script following the same pattern.)

---

## 4. Execution Principles
- Each script only analyzes its own data domain
- Scripts can be executed in any order
- Multiple scripts may be run sequentially after updating data
- No dependency between analysis runs

This modular design ensures clarity, isolation, and fast turnaround.

---

## 5. Best Practices
- Update only one data file at a time
- Re-run the relevant script after every data change
- Keep a backup of raw data before overwriting
- Use results immediately to avoid version mismatch

---

## 6. Operational Notes
- Output quality depends entirely on input data integrity
- No environment reconfiguration is required for daily use
- Designed for rapid analysis cycles during QA, incident review, and reporting
