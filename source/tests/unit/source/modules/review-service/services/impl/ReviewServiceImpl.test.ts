import Review from "@config/db/models/Review";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import {
    ReviewServiceImpl
} from "@modules/review-service/services/impl/ReviewServiceImpl";
import { IReview } from "@modules/review-service/services/io/IReview";
import { ReviewService } from "@modules/review-service/services/ReviewService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { PostgresManager } from '@config/db/PostgresManager';

const review: IReview = ({
    review_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    payable: true,
    location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    reviewer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    full_address:"asdasdasdasmk",
    review_hash: "asdasd",
    first_name: "John",
    last_name: "Doe",
    author_url: "http://www.jon.org",
    rating: 4,
    time: 123123123123132,
    sentiment: "good",
    source: "google",
    updated_at: Date.now(),
    created_at: Date.now()
});

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@config/rabbit/RabbitManager", () =>
{
    return {
        RabbitManager: {
            getInstance: jest.fn().mockReturnValue({
                publish: jest.fn().mockResolvedValue(undefined),
                getChannel: jest.fn().mockResolvedValue({})
            })
        }
    };
});
jest.mock("@config/db/PostgresManager");

jest.mock("@config/db/models/Review", () =>
{
    const review: IReview = ({
        review_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        payable:false,
        location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        reviewer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        full_address:"asdasdasdasmk",
        review_hash: "asdasd",
        first_name: "John",
        last_name: "Doe",
        author_url: "http://www.jon.org",
        rating: 4,
        time: 123123123123132,
        sentiment: "good",
        source: "google",
        updated_at: Date.now(),
        created_at: Date.now()
    });

    return {
        create: jest.fn().mockResolvedValue({
            ...review,
            dataValues: {
                ...review
            },
            toJSON: jest.fn().mockReturnValue({
                ...review
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...review
            })
        }),
        destroy: jest.fn().mockReturnValue({
            review_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...review
                    })
                }
            ]
        ])

    };
});

jest.mock('@config/db/models/Location', () =>
{
    const location = {
        company_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
        location_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
        customer_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
        slug: 'slug123',
        is_heroboard_active: true,
        image: 'image_url',
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...location
            })
        }),
    };
});


jest.mock('@config/db/models/Company', () =>
{
    const company = {
        company_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
        customer_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
        website: 'https://businesssolutions.com',
        nature_of_business: 'Business',
        size: 'size2',
        image: 'bbb',
        name: 'Example Company',
        address: '123 Main St, City, Country',
        created_at: 1733555396353,
        updated_at: 1733555396353
    };

    return {
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...company
            })
        })
    };
});

jest.mock("@utils/logger/Log");

describe("ReviewServiceImpl", (): void =>
{
    let reviewService: ReviewServiceImpl;

    beforeEach((): void =>
    {
        reviewService = ReviewServiceImpl.getInstance() as ReviewServiceImpl;
    });

    describe("getInstance", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: ReviewService = ReviewServiceImpl.getInstance();
            const instance2: ReviewService = ReviewServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): ReviewServiceImpl => new ReviewServiceImpl((): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("create()", (): void =>
    {
        it("should create a review successfully", async (): Promise<void> =>
        {
            (Review.create as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue({
                    ...review
                })
            });

            jest.spyOn(PostgresManager, 'getInstance').mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue({
                        commit: jest.fn(),
                        rollback: jest.fn()
                    })
                }
            } as unknown as ReturnType<typeof PostgresManager.getInstance>);

            jest.spyOn(reviewService, "validateOutput").mockReturnValue({ ...review } as IReview);

            const result: IReview = await reviewService.create({
                ...review
            });

            expect(Review.create).toHaveBeenCalled();
            expect(result).toEqual(review);
        });

        it("should throw an error if review creation fails", async (): Promise<void> =>
        {
            const reviewData: Partial<IReview> = { review_id: "Test Company" };
            Review.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(reviewService.create(reviewData)).rejects.toThrow(ServerError);
        });
    });

    describe("delete()", (): void =>
    {
        it("should delete a review successfully", async (): Promise<void> =>
        {
            const body = { id: "1" };
            const mockReview = { destroy: jest.fn() };

            (Review.findByPk as jest.Mock).mockResolvedValue(mockReview);

            await reviewService.delete(body);

            expect(Review.destroy).toHaveBeenCalled();
        });

        it("should throw an error if review is not found", async (): Promise<void> =>
        {
            const body = { id: "1" };
            Review.destroy = jest.fn();

            Review.findByPk = jest.fn().mockResolvedValue(null);

            await expect(reviewService.delete(body)).rejects.toThrow(ServerError);
        });
    });

    describe("update()", (): void =>
    {
        it("should update a review successfully", async (): Promise<void> =>
        {
            const body: Partial<IReview> = {
                review_id: "1"
            };

            const mockReview = {
                update: jest.fn().mockResolvedValue(body),
                toJSON: jest.fn().mockReturnValue(body),
                reload: jest.fn().mockResolvedValue(true),
                billing: {
                    update: jest.fn().mockResolvedValue(true),
                    $create: jest.fn().mockResolvedValue(true)
                }
            };

            jest.spyOn(reviewService, "validateOutput").mockReturnValue({ ...review } as IReview);
            (Review.findByPk as jest.Mock).mockResolvedValue(mockReview);

            await reviewService.update(body);

            expect(Review.update).toHaveBeenCalled();
        });

        it("should throw an error if review update fails", async (): Promise<void> =>
        {
            const body: Partial<IReview> = {
                review_id: "1"
            };
            Review.update = jest.fn().mockRejectedValue(new Error("Update failed"));

            await expect(reviewService.update(body)).rejects.toThrow("Failed to create review with error:  Update failed");
        });
    });

    // TODO:syncPlaceDetails

    describe("fetchById()", (): void =>
    {
        it("should fetch a review by ID successfully", async (): Promise<void> =>
        {
            const body = { id: "1" };
            const mockReview = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    slug: "Test Company"
                })
            };
            jest.spyOn(reviewService, "validateOutput").mockReturnValue({ ...review } as IReview);
            Review.findOne = jest.fn().mockResolvedValue(mockReview);

            await reviewService.fetchById(body);

            expect(Review.findByPk).toHaveBeenCalled();
        });

        it("should throw an error if review is not found", async (): Promise<void> =>
        {
            const body = { id: "1" };
            Review.findByPk = jest.fn().mockResolvedValue(null);

            await expect(reviewService.fetchById(body)).rejects.toThrow("Review with ID 1 not found.");
        });
    });

    describe("fetchByHeroboardId()", (): void =>
    {
        it("should fetch all reviews successfully", async (): Promise<void> =>
        {
            const params = { page: 1, size: 10 };
            const options = {};
            const mockReview = {
                rows: [
                    {
                        id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        name: "John Doe",
                        email: "john.doe@example.com"
                    }
                ],
                count: 1,
                page: 1,
                totalPages: 1,
                pages: { total_items: 1 }
            };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: {} }
            });

            const validateOutputMock = jest.spyOn(reviewService, "validateOutput").mockReturnValue({ ...review } as IReview);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockReview);

            await reviewService.fetchByHeroboardId(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching reviews fails", async (): Promise<void> =>
        {
            const params = { page: 1, size: 10 };
            const options = { where: { first_name: "Nonexistent" } };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: { name: "Nonexistent" } }
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0,
                pages: { total_items: 1 }
            });

            const validateOutputMock = jest.spyOn(reviewService, "validateOutput").mockReturnValue({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0,
                pages: { total_items: 1 }
            } as unknown as IPaginatedResult<IReview>);

            const result: IPaginatedResult<IReview> = await reviewService.fetchByHeroboardId(params, options);

            expect(result).toEqual({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0,
                pages: { total_items: 1 }
            });

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Review,
                expect.objectContaining({ page: 1, size: 10 }),
                expect.objectContaining({ where: { first_name: "Nonexistent" } })
            );
        });
    });

    describe("fetchAll()", (): void =>
    {
        it("should fetch all reviews successfully", async (): Promise<void> =>
        {
            const params = { page: 1, size: 10 };
            const options = {};
            const mockReview = {
                rows: [
                    {
                        id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        name: "John Doe",
                        email: "john.doe@example.com"
                    }
                ],
                count: 1,
                page: 1,
                totalPages: 1
            };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: {} }
            });

            const validateOutputMock = jest.spyOn(reviewService, "validateOutput").mockReturnValue({ ...review } as IReview);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockReview);

            await reviewService.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching reviews fails", async (): Promise<void> =>
        {
            const params = { page: 1, size: 10 };
            const options = { where: { first_name: "Nonexistent" } };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: { name: "Nonexistent" } }
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            });

            const validateOutputMock = jest.spyOn(reviewService, "validateOutput").mockReturnValue({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            } as unknown as IPaginatedResult<IReview>);

            const result: IPaginatedResult<IReview> = await reviewService.fetchAll(params, options);

            expect(result).toEqual({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            });

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Review,
                expect.objectContaining({ page: 1, size: 10 }),
                expect.objectContaining({ where: { first_name: "Nonexistent" } })
            );
        });
    });
});
