import { HandlebarsError } from '@errors/HandlebarsError';
import * as fs from 'fs/promises';
import Handlebars from 'handlebars';
import { HandlebarsUtils } from 'source/utils/rendering/HandlebarsUtils';

jest.mock('fs/promises', () => ({
    readFile: jest.fn()
}));

jest.mock('handlebars', () => ({
    compile: jest.fn()
}));

describe('HandlebarsUtils', (): void =>
{
    describe('renderHtml', (): void =>
    {
        it('should render the template successfully', async (): Promise<void> =>
        {
            const data = { name: 'John Doe' };
            const templateContent = '<p>Hello, {{name}}!</p>';
            const renderedHtml = '<p>Hello, John Doe!</p>';

            (fs.readFile as jest.Mock).mockResolvedValue(templateContent);
            (Handlebars.compile as jest.Mock).mockReturnValue((): string => renderedHtml);

            const result: string = await HandlebarsUtils.renderHtml(data);

            expect(result).toBe(renderedHtml);
            expect(fs.readFile).toHaveBeenCalledWith(HandlebarsUtils.TEMPLATE_PATH, 'utf8');
            expect(Handlebars.compile).toHaveBeenCalledWith(templateContent);
        });

        it('should throw a HandlebarsError if readFile fails', async (): Promise<void> =>
        {
            const errorMessage = 'File not found';
            const data = { name: 'John Doe' };

            (fs.readFile as jest.Mock).mockRejectedValue(new Error(errorMessage));

            await expect(HandlebarsUtils.renderHtml(data)).rejects.toThrow(
                new HandlebarsError(HandlebarsError.RENDERING_ERROR, `Error rendering template: ${errorMessage}`)
            );
        });

        it('should throw a HandlebarsError if Handlebars.compile fails', async (): Promise<void> =>
        {
            const data = { name: 'John Doe' };
            const templateContent = '<p>Hello, {{name}}!</p>';

            (fs.readFile as jest.Mock).mockResolvedValue(templateContent);
            (Handlebars.compile as jest.Mock).mockImplementationOnce((): never =>
            {
                throw new Error('Template compilation error');
            });

            await expect(HandlebarsUtils.renderHtml(data)).rejects.toThrow(
                new HandlebarsError(HandlebarsError.RENDERING_ERROR, 'Error rendering template: Template compilation error')
            );
        });
    });
});
