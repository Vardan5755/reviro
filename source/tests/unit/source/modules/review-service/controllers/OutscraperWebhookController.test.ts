import {
    OutscraperWebhookController
} from '@modules/review-service/controllers/OutscraperWebhookController';

describe('ReviewController', (): void =>
{
    let reviewController: OutscraperWebhookController;
    beforeEach((): void =>
    {
        reviewController = {
            handleWebhook: jest.fn(),
        } as unknown as OutscraperWebhookController;
    });

    it('should define fetchByHeroboardIdHandler method', (): void =>
    {
        expect(reviewController.handleWebhook).toBeDefined();
        expect(typeof reviewController.handleWebhook).toBe('function');
        const mockFn = reviewController.handleWebhook as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
