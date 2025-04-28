import { ITemplate } from "@modules/location-service/services/io/ITemplate";
import { Browser } from "puppeteer";

export interface TemplateGenerator
{
    generate(template: ITemplate, outputPath: string, qrCodeContent: string, qrFileName: string, browser?: Browser): Promise<void>;
}
