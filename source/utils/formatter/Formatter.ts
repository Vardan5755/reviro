import { createLogger } from "@utils/logger/Log";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

export class Formatter
{
    /**
     * Parses a raw message string to JSON.
     *
     * @param {string} dataRaw - The raw message string.
     * @returns {Object|null} The parsed JSON object or null if parsing fails.
     */
    public static parseStringToJson(dataRaw: string): {} | null
    {
        try
        {
            return JSON.parse(dataRaw);
        }
        catch (err)
        {
            logger.error(`Failed to parse message as JSON: '${dataRaw}'`);

            return null;
        }
    }
}
