export interface TemplateGenerator
{
    generate(
        outputPath: string,
        qrCodeBuffer: Buffer,
        x: number,
        y: number,
        width: number,
        height: number,
        templatePath?: string
    ): Promise<void>;
}
