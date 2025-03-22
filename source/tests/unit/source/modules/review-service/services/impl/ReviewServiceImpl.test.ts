import Review from "@config/db/models/Review";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import {
    ReviewServiceImpl
} from "@modules/review-service/services/impl/ReviewServiceImpl";
import { IReview, IReviewTask, IUniquePlace } from "@modules/review-service/services/io/IReview";
import { ReviewService } from "@modules/review-service/services/ReviewService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ReviewDataValidator } from "@modules/review-service/services/validator/ReviewDataValidator";
import Joi, { ValidationResult } from "joi";
import pino from "pino";
import { createLogger } from "@utils/logger/Log";
import {
    LocationServiceImpl
} from "@modules/location-service/services/location/impl/LocationServiceImpl";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import { AxiosManager } from "@config/axios/AxiosManager";
import ReviewTask from "@config/db/models/ReviewTask";
import { ValidationError } from "@errors/ValidationError";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";

const review: IReview = ({
    review_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    payable: true,
    location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    reviewer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    email: "test@test.com",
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

jest.mock("@modules/location-service/services/location/impl/LocationServiceImpl", () =>
{
    return {
        LocationServiceImpl: {
            getInstance: jest.fn().mockReturnValue({
                fetchAll: jest.fn().mockResolvedValue({
                    data: [
                        {
                            location_id: "1",
                            place_id: "place1",
                            google_id: "company1",
                            is_initial_fetch: true,
                            name: "asdasd",
                            slug: "asdasd",
                            heroboard_name: "asdasd",
                            is_heroboard_active: true
                        }
                    ],
                    pages: {
                        total_items: 1,
                        current: 0,
                        hasNext: false,
                        hasPrev: false,
                        next: 0,
                        prev: 0,
                        total_pages: 0
                    }
                }),
                fetchById: jest.fn().mockResolvedValue({
                    data:
                        {
                            location_id: "1",
                            place_id: "place1",
                            google_id: "company1",
                            is_initial_fetch: true,
                            name: "asdasd",
                            slug: "asdasd",
                            heroboard_name: "asdasd",
                            is_heroboard_active: true
                        }

                })
            })
        }
    };
});

jest.mock("@config/axios/AxiosManager", () =>
{
    const mockResponse = {
        status: 202,
        statusText: "ACCEPTED",
        data: {
            id: "task-id",
            status: "pending",
            results_location: "https://results-location.com"
        }
    };

    return {
        AxiosManager: {
            getInstance: jest.fn().mockReturnValue({
                axiosClient: {
                    get: jest.fn().mockResolvedValue(mockResponse)
                }
            })
        }
    };
});

jest.mock("@utils/pagination/app/PaginationUtils", () => ({
    PaginationUtils: {
        paginate: jest.fn(),
        prepareFetchOptions: jest.fn(),
        fetchAllPages: jest.fn().mockImplementation(async (callback: any): Promise<any> =>
        {
            const params = {};
            const fetchResult: any = await callback(params);

            return fetchResult.data;
        })
    }
}));

jest.mock("@modules/review-service/services/validator/ReviewDataValidator", () => ({
    ReviewDataValidator: {
        outputAttributesValidate:jest.fn(),
        outputArrayValidate: jest.fn(),
        outputValidate:jest.fn(),
        validateOutput:jest.fn(),
        outputBulkValidate:jest.fn(),
        validateUpdateRequestBody: jest.fn(),
        outputSchema: jest.fn(),
        validateBulkInsertReviewsRequestBody: jest.fn(),
        validateReviewTaskResponse: jest.fn()
    }
}));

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

jest.mock("@config/db/PostgresManager", () =>
{
    return {
        PostgresManager: {
            getInstance: jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue({
                        commit: jest.fn(),
                        rollback: jest.fn()
                    })
                }
            })
        }
    };
});

jest.mock("@config/db/models/Reviewer", () =>
{
    const reviewer = {
        reviewer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        first_name: "John",
        last_name: "Doe",
        email: "john.doe@example.com",
        google_id: "123",
        profile_picture: "Asdasdasda",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        findOne: jest.fn(),
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                ...reviewer
            })
        })
    };
});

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
        findOne:jest.fn(),
        bulkCreate:jest.fn().mockResolvedValue({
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

jest.mock("@config/db/models/Location", () =>
{
    const location = {
        company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        slug: "slug123",
        is_heroboard_active: true,
        image: "image_url",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...location
            })
        })
    };
});

jest.mock("@config/db/models/Company", () =>
{
    const company = {
        company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        website: "https://businesssolutions.com",
        nature_of_business: "Business",
        size: "size2",
        image: "bbb",
        name: "Example Company",
        address: "123 Main St, City, Country",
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

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
        info: jest.fn()
    })
}));

const logger: pino.Logger = createLogger(module);

describe("ReviewServiceImpl", (): void =>
{
    let reviewService: ReviewServiceImpl;
    const params = { page: 1, size: 10 };
    const body = { id: "1" };
    let result: IReview;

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

    describe("validateOutput", (): void =>
    {
        const mockInvalidReview = {};
        const mockValidationResult: ValidationResult = {
            error: {
                message: "Invalid bulk data",
                name: "ValidationError",
                isJoi: false,
                details: [],
                annotate: function (): string
                {
                    throw new Error("Function not implemented.");
                },
                _original: undefined
            },
            value: null
        };

        const mockSuccessValidationResult = {
            error: null,
            value: [review]
        };

        it("should validate a single review using the SINGLE validation type", (): void =>
        {
            const mockValidationResult: ValidationResult = {
                error: null,
                value: review
            };
            (ReviewDataValidator.outputValidate as jest.Mock).mockReturnValue(mockValidationResult);

            const result = reviewService.validateOutput(review, ValidationTypes.SINGLE);

            expect(ReviewDataValidator.outputValidate).toHaveBeenCalledWith(review);
            expect(result).toBe(review);
        });

        it("should throw ValidationError when SINGLE validation fails", (): void =>
        {
            (ReviewDataValidator.outputValidate as jest.Mock).mockReturnValue(mockValidationResult);

            expect(() => reviewService.validateOutput(mockInvalidReview, ValidationTypes.SINGLE)).toThrow(
                new ValidationError(ValidationError.OUTPUT, "Invalid bulk data")
            );
        });

        it("should validate an array of reviews using the ALL validation type", (): void =>
        {
            (ReviewDataValidator.outputArrayValidate as jest.Mock).mockReturnValue(mockSuccessValidationResult);

            const result = reviewService.validateOutput([review], ValidationTypes.ALL);

            expect(ReviewDataValidator.outputArrayValidate).toHaveBeenCalledWith([review]);
            expect(result).toEqual([review]);
        });

        it("should throw ValidationError when ALL validation fails", (): void =>
        {
            (ReviewDataValidator.outputArrayValidate as jest.Mock).mockReturnValue(mockValidationResult);

            expect(() => reviewService.validateOutput([mockInvalidReview], ValidationTypes.ALL)).toThrow(
                new ValidationError(ValidationError.OUTPUT, "Invalid bulk data")
            );
        });

        it("should validate bulk reviews using the BULK validation type", (): void =>
        {
            (ReviewDataValidator.outputBulkValidate as jest.Mock).mockReturnValue(mockSuccessValidationResult);

            const result = reviewService.validateOutput([review], ValidationTypes.BULK);

            expect(ReviewDataValidator.outputBulkValidate).toHaveBeenCalledWith([review]);
            expect(result).toEqual([review]);
        });

        it("should throw ValidationError when BULK validation fails", (): void =>
        {
            (ReviewDataValidator.outputBulkValidate as jest.Mock).mockReturnValue(mockValidationResult);

            expect(() => reviewService.validateOutput([mockInvalidReview], ValidationTypes.BULK)).toThrow(
                new ValidationError(ValidationError.OUTPUT, "Invalid bulk data")
            );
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

            jest.spyOn(reviewService, "validateOutput").mockReturnValue({ ...review } as IReview);

            result = await reviewService.create({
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

    describe("bulkInsertReviews", (): void =>
    {
        it("should bulkInsert a review successfully", async (): Promise<void> =>
        {
            jest.spyOn(ReviewDataValidator, "validateBulkInsertReviewsRequestBody").mockReturnValue({
                ...review,
                error: undefined,
                value: undefined
            });

            (Review.bulkCreate as jest.Mock).mockResolvedValue([
                {
                    ...review,
                    toJSON: jest.fn().mockReturnValue({ ...review })
                }
            ]);

            jest.spyOn(reviewService, "validateOutput").mockReturnValue({ ...review } as IReview);

            const result: IReview[] = await reviewService.bulkInsertReviews([
                {
                    ...review
                }
            ]);

            expect(ReviewDataValidator.validateBulkInsertReviewsRequestBody).toHaveBeenCalled();
            expect(Review.bulkCreate).toHaveBeenCalled();
            expect(result).toEqual(review);
        });

        it("should throw a ServerError if bulkCreate fails", async (): Promise<void> =>
        {
            jest.spyOn(ReviewDataValidator, "validateBulkInsertReviewsRequestBody").mockReturnValue({
                error: undefined,
                value: [{}]
            });

            const mockError = {
                errors: [{ message: "Database error occurred" }],
                message: "Some generic database error"
            };

            jest.spyOn(Review, "bulkCreate").mockRejectedValue(mockError);

            await expect(reviewService.bulkInsertReviews([{}]))
                .rejects.toThrow(
                    new ServerError(ServerError.INTERNAL, `Failed to bulk insert review with error:  ${JSON.stringify(mockError.errors) || mockError.message}`)
                );

            expect(Review.bulkCreate).toHaveBeenCalled();
        });

        it("should throw a ValidationError if validation fails", async (): Promise<void> =>
        {
            const mockValidationError = new Joi.ValidationError(
                "Invalid input",
                [],
                {}
            );

            jest.spyOn(ReviewDataValidator, "validateBulkInsertReviewsRequestBody").mockReturnValue({
                error: mockValidationError,
                value: undefined
            });

            await expect(reviewService.bulkInsertReviews([{}]))
                .rejects.toThrow(mockValidationError);

            expect(ReviewDataValidator.validateBulkInsertReviewsRequestBody).toHaveBeenCalled();
        });

        it("should throw an error if review bulkInsertion fails", async (): Promise<void> =>
        {
            const reviewData: Partial<IReview> = { review_id: "Test Company" };

            Review.bulkCreate = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(reviewService.create(reviewData)).rejects.toThrow(ServerError);
        });
    });

    describe("initiateFetchReviewsJob", (): void =>
    {
        it("should successfully fetch reviews for unique places", async (): Promise<void> =>
        {
            const mockLocations: {id: number; name: string}[] = [
                { id: 1, name: "Location 1" },
                { id: 2, name: "Location 2" }
            ];
            const mockUniquePlaces: {placeId: number; name: string}[] = [
                { placeId: 1, name: "Place 1" },
                { placeId: 2, name: "Place 2" }
            ];

            jest.spyOn(reviewService as any, "fetchLocations").mockResolvedValueOnce(mockLocations);
            jest.spyOn(reviewService as any, "getUniquePlaces").mockReturnValueOnce(mockUniquePlaces);
            jest.spyOn(reviewService as any, "fetchReviewsForPlaces").mockResolvedValueOnce(undefined);

            await expect(reviewService.initiateFetchReviewsJob()).resolves.toBeUndefined();

            expect(reviewService["fetchLocations"]).toHaveBeenCalled();
            expect(reviewService["getUniquePlaces"]).toHaveBeenCalledWith(mockLocations);
            expect(reviewService["fetchReviewsForPlaces"]).toHaveBeenCalledWith(mockUniquePlaces);
        });

        it("should throw an error if fetching reviews fails", async (): Promise<void> =>
        {
            const errorMessage = "Failed to fetch locations";

            jest.spyOn(reviewService as any, "fetchLocations").mockRejectedValueOnce(new Error(errorMessage));

            await expect(reviewService.initiateFetchReviewsJob()).rejects.toThrow(new ServerError(ServerError.INTERNAL, `Failed to sync place details. ${errorMessage}`));

            expect(logger.error).toHaveBeenCalledWith(`Failed to sync place details. ${errorMessage}`);
        });
    });

    describe("delete()", (): void =>
    {
        it("should delete a review successfully", async (): Promise<void> =>
        {
            const mockReview = { destroy: jest.fn() };

            (Review.findByPk as jest.Mock).mockResolvedValue(mockReview);

            await reviewService.delete(body);

            expect(Review.destroy).toHaveBeenCalled();
        });

        it("should throw a ServerError if delete fails", async (): Promise<void> =>
        {
            const mockError = {
                errors: [{ message: "Some generic database error" }],
                message: "Some generic database error"
            };

            jest.spyOn(Review, "destroy").mockRejectedValue(mockError);

            await expect(reviewService.delete({ review_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd" }))
                .rejects.toThrow(
                    new ServerError(ServerError.INTERNAL, `Failed to create review with error:  ${mockError.errors[0].message || mockError.message}`)
                );

            expect(Review.destroy).toHaveBeenCalled();
        });

        it("should throw an error if review is not found", async (): Promise<void> =>
        {
            Review.destroy = jest.fn();

            Review.findByPk = jest.fn().mockResolvedValue(null);

            await expect(reviewService.delete(body)).rejects.toThrow(ServerError);
        });
    });

    describe("update()", (): void =>
    {
        const body: Partial<IReview> = {
            review_id: "1"
        };

        it("should update a review successfully", async (): Promise<void> =>
        {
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
            Review.update = jest.fn().mockRejectedValue(new Error("Update failed"));

            await expect(reviewService.update(body)).rejects.toThrow("Failed to create review with error:  Update failed");
        });

        it("should throw ServerError if no review is updated", async (): Promise<void> =>
        {
            const body = { id: "123", name: "John Doe" };
            (ReviewDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({ value: body });

            (Review.update as jest.Mock).mockResolvedValue([
                0,
                []
            ]);

            await expect(reviewService.update(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Review with ID ${body.id} not found.`)
            );
        });
    });

    describe("fetchById()", (): void =>
    {
        it("should fetch a review by ID successfully", async (): Promise<void> =>
        {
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

        it("should throw a ServerError if fetching the review by id fails", async (): Promise<void> =>
        {
            const errorMessage = "Database error";
            jest.spyOn(Review, "findByPk").mockRejectedValue(new Error(errorMessage));

            await expect(reviewService.fetchById(body))
                .rejects.toThrow(new ServerError(ServerError.INTERNAL, `Failed to get review by id with error:  ${errorMessage}`));

            expect(Review.findByPk).toHaveBeenCalledWith(body.id, expect.objectContaining({
                include: expect.arrayContaining([
                    expect.objectContaining({
                        model: expect.anything(),
                        attributes: expect.arrayContaining([expect.any(String)])
                    })
                ])
            }));
        });

        it("should throw an error if review is not found", async (): Promise<void> =>
        {
            Review.findByPk = jest.fn().mockResolvedValue(null);

            await expect(reviewService.fetchById(body)).rejects.toThrow("Review with ID 1 not found.");
        });
    });

    describe("initiateOutscraperReviewsRetrieval", (): void =>
    {
        const uniquePlace = {
            placeId: "place1",
            locationId: "location1",
            companyId: "company1",
            is_initial_fetch: true
        };

        it("should initiate Outscraper review retrieval successfully", async (): Promise<void> =>
        {
            const mockValidation = {
                error: null,
                value: {
                    id: "task-id",
                    status: "pending",
                    results_location: "https://results-location.com"
                }
            };

            ReviewDataValidator.validateReviewTaskResponse = jest.fn().mockReturnValue(mockValidation);

            LocationServiceImpl.getInstance().update = jest.fn().mockResolvedValue({});

            ReviewTask.create = jest.fn().mockResolvedValue({
                status: 200,
                id:"task-id",
                results_location: "https://results-location.com"
            });

            const result: IReviewTask = await reviewService["initiateOutscraperReviewsRetrieval"](uniquePlace);

            expect(result).toEqual({
                location_id: "location1",
                company_id: "company1",
                external_task_id: "task-id",
                status: "pending",
                results_location: "https://results-location.com"
            });

            expect(LocationServiceImpl.getInstance().update).toHaveBeenCalled();
            expect(AxiosManager.getInstance().axiosClient.get).toHaveBeenCalled();
            expect(ReviewTask.create).toHaveBeenCalled();
        });

        it("should set validateStatus function to always return true", async (): Promise<void> =>
        {
            const mockResponse = {
                status: 202,
                statusText: "ACCEPTED",
                data: {
                    id: "task-id",
                    status: "pending",
                    results_location: "https://results-location.com"
                }
            };

            const axiosGetSpy = jest.fn().mockResolvedValue(mockResponse);
            AxiosManager.getInstance = jest.fn().mockReturnValue({
                axiosClient: {
                    get: axiosGetSpy
                }
            });

            ReviewDataValidator.validateReviewTaskResponse = jest.fn().mockReturnValue({
                error: null,
                value: mockResponse.data
            });

            LocationServiceImpl.getInstance().update = jest.fn().mockResolvedValue({});
            ReviewTask.create = jest.fn().mockResolvedValue({});

            await reviewService["initiateOutscraperReviewsRetrieval"](uniquePlace);

            const axiosOptions: any = axiosGetSpy.mock.calls[0][1];
            expect(axiosOptions).toHaveProperty("validateStatus");
            expect(typeof axiosOptions.validateStatus).toBe("function");
            expect(axiosOptions.validateStatus()).toBe(true);
        });

        it("should include cutoff in params when is_initial_fetch is false", async (): Promise<void> =>
        {
            const uniquePlaceWithCutoff = {
                placeId: "place1",
                locationId: "location1",
                companyId: "company1",
                is_initial_fetch: false
            };

            const mockResponse = {
                status: 202,
                statusText: "ACCEPTED",
                data: { id: "task-id", status: "pending", results_location: "https://results-location.com" }
            };

            const axiosGetSpy = jest.fn().mockResolvedValue(mockResponse);
            AxiosManager.getInstance = jest.fn().mockReturnValue({
                axiosClient: {
                    get: axiosGetSpy
                }
            });

            ReviewTask.create = jest.fn().mockResolvedValue({
                status: 200,
                id: "task-id",
                results_location: "https://results-location.com"
            });

            const validationMock = jest.spyOn(ReviewDataValidator, "validateReviewTaskResponse").mockReturnValue({
                error: undefined,
                value: mockResponse.data
            });

            const result: IReviewTask = await reviewService["initiateOutscraperReviewsRetrieval"](uniquePlaceWithCutoff);

            const axiosOptions: any = axiosGetSpy.mock.calls[0][1];
            expect(axiosOptions.params).toHaveProperty("cutoff");
            expect(axiosOptions.params.cutoff).toBeDefined();

            expect(validationMock).toHaveBeenCalled();
            expect(result).toBeDefined();
        });

        it("should log and rethrow an error if the Axios request fails", async (): Promise<void> =>
        {
            const mockError = new Error("Network Error");

            AxiosManager.getInstance = jest.fn().mockReturnValue({
                axiosClient: {
                    get: jest.fn().mockRejectedValue(mockError)
                }
            });

            await expect(reviewService["initiateOutscraperReviewsRetrieval"](uniquePlace))
                .rejects.toThrow("Network Error");

            expect(logger.error).toHaveBeenCalledWith(`Failed to initiate Outscraper retrieval: ${mockError.message}`);
        });

        it("should log validation errors and throw a ValidationError if validation fails", async (): Promise<void> =>
        {
            const mockResponse = {
                status: 202,
                statusText: "ACCEPTED",
                data: {}
            };

            const mockValidationError = {
                message: "Validation failed for the review task response."
            };

            jest.spyOn(console, "log").mockImplementation((): void =>
            {});
            ReviewDataValidator.validateReviewTaskResponse = jest.fn().mockReturnValue({
                error: mockValidationError,
                value: null
            });

            AxiosManager.getInstance = jest.fn().mockReturnValue({
                axiosClient: {
                    get: jest.fn().mockResolvedValue(mockResponse)
                }
            });

            await expect(reviewService["initiateOutscraperReviewsRetrieval"](uniquePlace))
                .rejects.toThrow(new ValidationError(ValidationError.INPUT, mockValidationError.message));
        });

        it("should handle failure if Outscraper response is not json", async (): Promise<void> =>
        {
            const mockResponse = {
                status: 202,
                statusText: "ACCEPTED",
                data: "invalid json"
            };

            AxiosManager.getInstance().axiosClient.get = jest.fn().mockResolvedValue(mockResponse);

            await expect(reviewService["initiateOutscraperReviewsRetrieval"](uniquePlace))
                .rejects
                .toThrow(ServerError);

            expect(AxiosManager.getInstance().axiosClient.get).toHaveBeenCalled();
        });

        it("should handle failure if Outscraper request fails", async (): Promise<void> =>
        {
            const mockResponse = {
                status: 500,
                statusText: "ERROR",
                data: {}
            };

            AxiosManager.getInstance().axiosClient.get = jest.fn().mockResolvedValue(mockResponse);

            await expect(reviewService["initiateOutscraperReviewsRetrieval"](uniquePlace))
                .rejects
                .toThrow(ServerError);

            expect(AxiosManager.getInstance().axiosClient.get).toHaveBeenCalled();
        });

        it("should rollback transaction, log the error, and throw a ServerError if an error occurs during the transaction", async (): Promise<void> =>
        {
            const mockValidation = {
                error: null,
                value: {
                    id: "task-id",
                    status: "pending",
                    results_location: "https://results-location.com"
                }
            };

            const mockError = new Error("Database error");

            AxiosManager.getInstance = jest.fn().mockReturnValue({
                axiosClient: {
                    get: jest.fn().mockResolvedValue({
                        status: 202,
                        statusText: "ACCEPTED",
                        data: mockValidation.value
                    })
                }
            });

            ReviewDataValidator.validateReviewTaskResponse = jest.fn().mockReturnValue(mockValidation);

            ReviewTask.create = jest.fn().mockRejectedValue(mockError);

            await expect(reviewService["initiateOutscraperReviewsRetrieval"](uniquePlace))
                .rejects.toThrow(new ServerError(ServerError.INTERNAL, `Failed to create review task with error:  ${mockError.message}`));

            expect(logger.error).toHaveBeenCalledWith(`Failed to create review task with error:  ${mockError.message}`);
        });
    });

    describe("fetchByHeroboardId()", (): void =>
    {
        const outputResultMock = {
            pages: {
                total_items: 0,
                current: 0,
                hasNext: false,
                hasPrev: false,
                next: 0,
                prev: 0,
                total_pages: 0
            },
            data: []
        };

        const pagesResultMock = {
            rows: [],
            count: 0,
            page: 1,
            totalPages: 0,
            pages: { total_items: 1 }
        };

        const options = {};
        const params = { heroboard_id: "some-heroboard-id" };

        it("should throw a ServerError if no reviews are found for the given heroboard_id", async (): Promise<void> =>
        {
            jest.spyOn(PaginationUtils, "prepareFetchOptions").mockReturnValueOnce({
                paginationParams: {},
                filters: {}
            });

            jest.spyOn(PaginationUtils, "paginate").mockResolvedValueOnce(outputResultMock);

            jest.spyOn(reviewService, "validateOutput").mockReturnValueOnce(outputResultMock);

            await expect(reviewService.fetchByHeroboardId(params, options, true))
                .rejects
                .toThrow(new ServerError(ServerError.NOT_FOUND, `Reviews with Heroboard ID ${params.heroboard_id} not found.`));
        });

        it("should fetch all reviews successfully", async (): Promise<void> =>
        {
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

        it("should fetch reviews again with a different condition if no reviews are found", async (): Promise<void> =>
        {
            jest.spyOn(PaginationUtils, "prepareFetchOptions").mockReturnValueOnce({
                paginationParams: {},
                filters: {}
            });

            const mockFirstPaginate = jest.spyOn(PaginationUtils, "paginate")
                .mockResolvedValueOnce(outputResultMock)
                .mockResolvedValueOnce({
                    pages: {
                        total_items: 1,
                        current: 0,
                        hasNext: false,
                        hasPrev: false,
                        next: 0,
                        prev: 0,
                        total_pages: 0
                    },
                    data: [{ ...review, text:"asda" }]
                });

            await reviewService.fetchByHeroboardId(params, options);

            expect(mockFirstPaginate).toHaveBeenCalled();

            expect(mockFirstPaginate).toHaveBeenCalled();
        });

        it("should throw a ServerError if pagination fails", async (): Promise<void> =>
        {
            jest.spyOn(PaginationUtils, "prepareFetchOptions").mockReturnValueOnce({
                paginationParams: {},
                filters: {}
            });
            const errorMessage = "Pagination error";
            jest.spyOn(PaginationUtils, "paginate").mockRejectedValue(new Error(errorMessage));

            await expect(reviewService.fetchByHeroboardId(params, options))
                .rejects.toThrow(new ServerError(ServerError.INTERNAL, `Failed to get all reviews with error:  ${errorMessage}`));
        });

        it("should throw an error if fetching reviews fails", async (): Promise<void> =>
        {
            const options = { where: { first_name: "Nonexistent" } };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: { name: "Nonexistent" } }
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(pagesResultMock);

            const validateOutputMock = jest.spyOn(reviewService, "validateOutput").mockReturnValue(pagesResultMock as unknown as IPaginatedResult<IReview>);

            const result: IPaginatedResult<IReview> = await reviewService.fetchByHeroboardId(params, options);

            expect(result).toEqual(pagesResultMock);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Review,
                expect.objectContaining({ page: 1, size: 10 }),
                expect.objectContaining({ where: { first_name: "Nonexistent" } })
            );
        });
    });

    describe("fetchLocations", (): void =>
    {
        it("should fetch all locations successfully via private method", async (): Promise<void> =>
        {
            const result: ILocation[] = await reviewService["fetchLocations"]();

            const fetchAllMock = LocationServiceImpl.getInstance().fetchAll as jest.Mock;
            const fetchAllPagesMock = PaginationUtils.fetchAllPages as jest.Mock;

            expect(fetchAllMock).toHaveBeenCalledTimes(1);
            expect(fetchAllPagesMock).toHaveBeenCalledTimes(1);
            expect(result).toEqual([
                {
                    location_id: "1",
                    place_id: "place1",
                    google_id: "company1",
                    is_initial_fetch: true,
                    name: "asdasd",
                    slug: "asdasd",
                    heroboard_name: "asdasd",
                    is_heroboard_active: true
                }
            ]);
        });

        it("should handle errors when fetching locations", async (): Promise<void> =>
        {
            const fetchAllPagesMock = jest.spyOn(PaginationUtils, "fetchAllPages").mockRejectedValue(new Error("Failed to fetch locations"));

            await expect(reviewService["fetchLocations"]()).rejects.toThrow("Failed to fetch locations");

            expect(fetchAllPagesMock).toHaveBeenCalled();
        });
    });

    describe("fetchReviewsForPlaces", (): void =>
    {
        it("should fetch reviews for all unique places successfully", async (): Promise<void> =>
        {
            const uniquePlaces = [{ locationId: "place1", companyId: "Place 1" }];

            const mockReviewTask = { task_id: "task1", status: "completed" };

            const spy = jest.spyOn(ReviewServiceImpl.getInstance() as any, "initiateOutscraperReviewsRetrieval");
            spy.mockResolvedValue(mockReviewTask);

            const reviewService: ReviewService = ReviewServiceImpl.getInstance();
            const result: any = await reviewService["fetchReviewsForPlaces"](uniquePlaces);

            expect(spy).toHaveBeenCalledTimes(uniquePlaces.length);

            expect(result).toEqual([mockReviewTask]);
        });
    });

    describe("getUniquePlaces", (): void =>
    {
        it("should return unique places from locations array", (): void =>
        {
            const locations: Partial<ILocation>[] = [
                { place_id: "place1", location_id: "location1", company_id: "company1", is_initial_fetch: true },
                { place_id: "place2", location_id: "location2", company_id: "company2", is_initial_fetch: false }
            ];

            const expectedUniquePlaces: IUniquePlace[] = [
                { placeId: "place1", locationId: "location1", companyId: "company1", is_initial_fetch: true },
                { placeId: "place2", locationId: "location2", companyId: "company2", is_initial_fetch: false }
            ];

            const result: IUniquePlace[] = reviewService["getUniquePlaces"](locations);

            expectedUniquePlaces.forEach(expectedPlace =>
            {
                expect(result).toContainEqual(expectedPlace);
            });
        });
    });

    describe("ReviewService start", (): void =>
    {
        beforeEach((): void =>
        {
            process.env.IS_FIRST_RUN = "true";
            process.env.DISABLE_CRON = "false";
        });

        it("should complete the initial fetch job and start the cron job successfully", async (): Promise<void> =>
        {
            reviewService["initiateFetchReviewsJob"] = jest.fn().mockResolvedValue(undefined);
            reviewService["startCronJob"] = jest.fn();

            await reviewService.start();

            expect(reviewService["initiateFetchReviewsJob"]).toHaveBeenCalled();
            expect(logger.info).toHaveBeenCalledWith("✅ Initial fetch job completed.");
            expect(reviewService["startCronJob"]).toHaveBeenCalled();
        });

        it("should return early if DISABLE_CRON is set to true", async (): Promise<void> =>
        {
            process.env.DISABLE_CRON = "true";

            reviewService["initiateFetchReviewsJob"] = jest.fn();
            reviewService["startCronJob"] = jest.fn();
            logger.info = jest.fn();
            await reviewService.start();

            expect(reviewService["initiateFetchReviewsJob"]).not.toHaveBeenCalled();
            expect(reviewService["startCronJob"]).not.toHaveBeenCalled();
            expect(logger.info).not.toHaveBeenCalled();
        });

        it("should log an error if the initial fetch job fails", async (): Promise<void> =>
        {
            reviewService["initiateFetchReviewsJob"] = jest.fn().mockRejectedValue(new Error("Fetch error"));
            reviewService["startCronJob"] = jest.fn();

            await reviewService.start();

            expect(logger.error).toHaveBeenCalledWith("❌ Error in initial fetch job: Fetch error");

            expect(reviewService["startCronJob"]).toHaveBeenCalled();
        });

        it("should call initiateFetchReviewsJob and startCronJob even if logger is not mocked", async (): Promise<void> =>
        {
            reviewService["initiateFetchReviewsJob"] = jest.fn().mockResolvedValue(undefined);
            reviewService["startCronJob"] = jest.fn();

            await reviewService.start();

            expect(reviewService["initiateFetchReviewsJob"]).toHaveBeenCalled();

            expect(reviewService["startCronJob"]).toHaveBeenCalled();
        });
    });

    describe("fetchAll()", (): void =>
    {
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

        const pageResult = {
            rows: [],
            count: 0,
            page: 1,
            totalPages: 0
        };

        it("should fetch all reviews successfully", async (): Promise<void> =>
        {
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

        it("should include a 'where' condition when search_value is provided", async (): Promise<void> =>
        {
            const params = { search_value: "John" };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: {} }
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockReview);

            jest.spyOn(reviewService, "validateOutput").mockReturnValue({ ...mockReview } as unknown as IPaginatedResult<IReview>);

            await reviewService.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
        });

        it("should throw a ServerError when an error occurs in paginate", async (): Promise<void> =>
        {
            const params = {};

            jest.spyOn(PaginationUtils, "prepareFetchOptions").mockReturnValueOnce({
                paginationParams: {},
                filters: {}
            });

            const mockPaginate = jest.spyOn(PaginationUtils, "paginate").mockRejectedValueOnce(new Error("Database connection failed"));

            await expect(reviewService.fetchAll(params, options))
                .rejects
                .toThrow(
                    new ServerError(ServerError.INTERNAL, "Failed to get all reviews with error:  Database connection failed")
                );

            expect(mockPaginate).toHaveBeenCalled();
        });

        it("should throw an error if fetching reviews fails", async (): Promise<void> =>
        {
            const options = { where: { first_name: "Nonexistent" } };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: { name: "Nonexistent" } }
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(pageResult);

            const validateOutputMock = jest.spyOn(reviewService, "validateOutput").mockReturnValue(pageResult as unknown as IPaginatedResult<IReview>);

            const result: IPaginatedResult<IReview> = await reviewService.fetchAll(params, options);

            expect(result).toEqual(pageResult);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Review,
                expect.objectContaining({ page: 1, size: 10 }),
                expect.objectContaining({ where: { first_name: "Nonexistent" } })
            );
        });
    });
});
