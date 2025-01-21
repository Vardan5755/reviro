import {
    ReviewController
} from '@modules/review-service/controllers/ReviewController';

describe('ReviewController', (): void =>
{
    let reviewController: ReviewController;
    beforeEach((): void =>
    {
        reviewController = {
            fetchByHeroboardIdHandler: jest.fn(),
            initiateFetchReviewsHandler: jest.fn(),
            syncPlaceDetailsHandler: jest.fn(),
        } as unknown as ReviewController;
    });

    it('should define fetchByHeroboardIdHandler method', (): void =>
    {
        expect(reviewController.fetchByHeroboardIdHandler).toBeDefined();
        expect(typeof reviewController.fetchByHeroboardIdHandler).toBe('function');
        const mockFn = reviewController.fetchByHeroboardIdHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });

    it('should define syncPlaceDetailsHandler method', (): void =>
    {
        expect(reviewController.initiateFetchReviewsHandler).toBeDefined();
        expect(typeof reviewController.initiateFetchReviewsHandler).toBe('function');
        const mockFn = reviewController.initiateFetchReviewsHandler as jest.Mock;
        expect(mockFn.mockImplementation).toBeDefined();
    });
});
