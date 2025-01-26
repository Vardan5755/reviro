export interface TemplateGenerator
{
    generate(
        outputPath: string,
        qrCodeBuffer: Buffer,
        qrCodeContent: string,
        renderCase: string,
        x: number,
        y: number,
        text_x: number,
        text_y: number,
        width: number,
        height: number,
        text_input_width: number,
        templatePath?: string
    ): Promise<void>;
}
