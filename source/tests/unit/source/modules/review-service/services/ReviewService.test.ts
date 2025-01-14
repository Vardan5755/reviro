import { IById } from "@common/io/ICustomService";
import { IReview } from "@modules/review-service/services/io/IReview";
import { ReviewService } from "@modules/review-service/services/ReviewService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockFetchById = jest.fn();
const mockFetchAll = jest.fn();
const mockFetchByHeroboardId = jest.fn();
const mockInitiateFetchReviewsJob = jest.fn();

const review: IReview = {
    company_id: "company123",
    location_id: "location123",
    reviewer_id: "reviewer123",
    review_hash: "asdasd",
    first_name: "John",
    last_name: "Doe",
    author_url: "http://www.jon.org",
    full_address:"asdasdasdasmk",
    payable: false,
    rating: 4,
    time: 123123123123132,
    sentiment: "good",
    source: "google",
    updated_at: Date.now(),
    created_at: Date.now()
};

const body: Partial<IReview> = {
    company_id: "company123",
    location_id: "location123",
    reviewer_id: "reviewer123",
    review_hash: "asdasd",
    first_name: "John",
    last_name: "Doe",
    author_url: "http://www.jon.org",
    rating: 4,
    time: 123123123123132,
    sentiment: "good",
    source: "google"
};

describe("ReviewService", (): void =>
{
    let reviewService: ReviewService;

    beforeEach((): void =>
    {
        reviewService = {
            create: mockCreate,
            update: mockUpdate,
            fetchById: mockFetchById,
            fetchAll: mockFetchAll,
            fetchByHeroboardId: mockFetchByHeroboardId,
            initiateFetchReviewsJob: mockInitiateFetchReviewsJob
        } as unknown as ReviewService;
    });

    describe("create", (): void =>
    {
        it("should create a review successfully", async (): Promise<void> =>
        {
            mockCreate.mockResolvedValue(review);

            const result: IReview = await reviewService.create(body);

            expect(result).toEqual(review);
            expect(mockCreate).toHaveBeenCalledWith(body);
            expect(mockCreate).toHaveBeenCalledTimes(1);
        });
    });

    describe("update", (): void =>
    {
        it("should update a review successfully", async (): Promise<void> =>
        {
            mockUpdate.mockResolvedValue(review);

            const result: IReview = await reviewService.update(body);

            expect(result).toEqual(review);
            expect(mockUpdate).toHaveBeenCalledWith(body);
            expect(mockUpdate).toHaveBeenCalledTimes(1);
        });
    });

    describe("initiateFetchReviewsJob", (): void =>
    {
        it("should update a review successfully", async (): Promise<void> =>
        {
            const result: void = await reviewService.initiateFetchReviewsJob();

            expect(result).toEqual(undefined);
            expect(mockInitiateFetchReviewsJob).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch a review by id", async (): Promise<void> =>
        {
            const params: Partial<IById> = { id: "123" };

            mockFetchById.mockResolvedValue(review);

            const result: IReview = await reviewService.fetchById(params);

            expect(result).toEqual(review);
            expect(mockFetchById).toHaveBeenCalledWith(params);
            expect(mockFetchById).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchByHeroboardId", (): void =>
    {
        it("should fetch all reviews with pagination", async (): Promise<void> =>
        {
            const params = {};
            const paginatedResult: IPaginatedResult<IReview> = {
                data: [
                    {
                        ...review
                    }
                ],
                pages: {
                    current: 1,
                    next: 1,
                    prev: 1,
                    hasNext: true,
                    hasPrev: true,
                    total_pages: 3,
                    total_items: 3
                }
            };

            mockFetchByHeroboardId.mockResolvedValue(paginatedResult);

            const result: IPaginatedResult<IReview> = await reviewService.fetchByHeroboardId(params);

            expect(result).toEqual(paginatedResult);
            expect(mockFetchByHeroboardId).toHaveBeenCalledWith(params);
            expect(mockFetchByHeroboardId).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchAll", (): void =>
    {
        it("should fetch all reviews with pagination", async (): Promise<void> =>
        {
            const params = {};
            const options: FindOptions = {};
            const paginatedResult: IPaginatedResult<IReview> = {
                data: [
                    {
                        ...review
                    }
                ],
                pages: {
                    current: 1,
                    next: 1,
                    prev: 1,
                    hasNext: true,
                    hasPrev: true,
                    total_pages: 3,
                    total_items: 3
                }
            };

            mockFetchAll.mockResolvedValue(paginatedResult);

            const result: IPaginatedResult<IReview> = await reviewService.fetchAll(params, options);

            expect(result).toEqual(paginatedResult);
            expect(mockFetchAll).toHaveBeenCalledWith(params, options);
            expect(mockFetchAll).toHaveBeenCalledTimes(1);
        });
    });
});
