import path from "path";
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const config = {
    shouldFlag: {
        printOutcomeDetail: true,
    },
    data: {
        firstUserNum: 240101,
        lastUserNum: 240600
    }
};