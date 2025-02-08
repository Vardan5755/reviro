import { HandlebarsError } from "@errors/HandlebarsError";
import { readFile } from "fs/promises";
import Handlebars from "handlebars";
import path from "node:path";

/**
 * Utility class for Handlebars.
 */
export class HandlebarsUtils
{
    /**
     * The path to the Handlebars template.
     */
    public static readonly TEMPLATE_PATH: string = path.resolve(__dirname, "../../../assets/certificate/certificate.html");

    /**
     * Renders a Handlebars template.
     *
     * @param templatePath - The path to the Handlebars template.
     * @param data - The data to render the template with.
     * @returns The rendered template.
     */
    public static async renderHtml(data: Record<string, any>, templatePath: string = HandlebarsUtils.TEMPLATE_PATH): Promise<string>
    {
        try
        {
            const templateContent: string = await readFile(templatePath, "utf8");

            return Handlebars.compile(templateContent)(data);
        }
        catch (error)
        {
            throw new HandlebarsError(HandlebarsError.RENDERING_ERROR, `Error rendering template: ${error.message}`);
        }
    }

    /**
     * Registers the Handlebars link helper.
     */
    public static registerLink(): void
    {
        Handlebars.registerHelper("link", function(text, url)
        {
            const urlToSet: string = Handlebars.escapeExpression(url);
            const textToSet: string = Handlebars.escapeExpression(text);

            return new Handlebars.SafeString("<a href='" + urlToSet + "'>" + textToSet + "</a>");
        });
    }
}
