import { ITemplate } from "@modules/location-service/services/io/ITemplate";

export interface TemplateGenerator
{
    generate(template: ITemplate, outputPath: string, qrCodeContent: string, qrFileName: string): Promise<void>;
}
