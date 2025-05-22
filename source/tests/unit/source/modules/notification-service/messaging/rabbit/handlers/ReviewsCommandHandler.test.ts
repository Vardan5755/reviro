import {ReviewsCommandHandler} from "@modules/notification-service/messaging/rabbit/handlers/ReviewsCommandHandler";
import {ChannelWrapper} from "amqp-connection-manager";
import {Message} from "amqplib";
import {AxiosManager} from "@config/axios/AxiosManager";
import {PostgresManager} from "@config/db/PostgresManager";
import {
    OutscraperWebhookDataValidator
} from "@modules/review-service/services/validator/OutscraperWebhookDataValidator";
import {ReviewServiceImpl} from "@modules/review-service/services/impl/ReviewServiceImpl";
import {createLogger} from "@utils/logger/Log";
import {Transaction} from "sequelize";
import {
    IGoogleIdToReviewMap,
    IPlaceResponse,
    IPLaceResult,
    IReview,
    IReviewData,
    IUniquePlace,
    IWebhookData
} from "@modules/review-service/services/io/IReview";
import {ReviewConstants} from "@modules/review-service/services/io/ReviewConstants";
import {LocationServiceImpl} from "@modules/location-service/services/location/impl/LocationServiceImpl";
import {PaginationUtils} from "@utils/pagination/app/PaginationUtils";
import {ILocation} from "@modules/location-service/services/io/ILocation";
import {ReviewerConstants} from "@modules/user-service/services/io/ReviewerConstants";
import {ReviewerServiceImpl} from "@modules/user-service/services/reviewer/impl/ReviewerServiceImpl";
import {IReviewer} from "@modules/user-service/services/io/IReviewer";
import {RabbitConfig} from "@config/rabbit/RabbitConfig";
import {RabbitManager} from "@config/rabbit/RabbitManager";
import ReviewTask from "@config/db/models/ReviewTask";
import {ServerError} from "@errors/ServerError";
import {ValidationError} from "@errors/ValidationError";
import {Constants} from "@common/io/Constants";
import {HashUtils} from "@utils/hash/HashUtils";

jest.mock("@config/axios/AxiosManager", () => {
    return {
        AxiosManager: {
            getInstance: jest.fn().mockReturnValue({
                axiosClient: {
                    get: jest.fn() as jest.Mock<Promise<any>, [string, any?]>
                }
            })
        }
    };
});
jest.mock("@config/db/PostgresManager", () => {
    return {
        PostgresManager: {
            getInstance: jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn()
                }
            })
        }
    };
});
jest.mock("@modules/review-service/services/validator/OutscraperWebhookDataValidator");
jest.mock("@modules/review-service/services/impl/ReviewServiceImpl", () => {
    return {
        ReviewServiceImpl: {
            getInstance: jest.fn().mockReturnValue({
                bulkInsertReviews: jest.fn().mockResolvedValue(null)
            })
        }
    };
});
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn(),
        warn: jest.fn()

    })
}));

jest.mock("uuid", () => ({
    v4: jest.fn((): string => "mocked-uuid")
}));

const logger = createLogger(module);

describe("ReviewsCommandHandler", (): void => {
    let channel: jest.Mocked<ChannelWrapper>;
    let handler: ReviewsCommandHandler;
    let mockMessage: Message;

    beforeEach((): void => {
        channel = {
            ack: jest.fn(),
            nack: jest.fn()
        } as any;
        mockMessage = {content: Buffer.from("{}")} as unknown as Message;
        handler = ReviewsCommandHandler.getInstance(channel);
    });

    afterEach((): void => {
        ReviewsCommandHandler["instance"] = null;
    });

    describe("handle", (): void => {
        it("should handle message when data is invalid", async (): Promise<void> => {
            OutscraperWebhookDataValidator.validateWebhookResponse = jest.fn().mockReturnValue({
                error: {message: "Invalid data"},
                value: {}
            });

            await handler.handle(mockMessage);

            expect(channel.ack).toHaveBeenCalled();
        });

        it("should ack message when messageData is falsy", async (): Promise<void> => {
            const falsyMessage = {content: {toString: (): string => ""}} as Message;

            await handler.handle(falsyMessage);

            expect(channel.ack).toHaveBeenCalledWith(falsyMessage);
        });

        it("should log error and ack message when handleWebhook throws ValidationError", async (): Promise<void> => {
            const validationError = new ValidationError(
                "404",
                "Validation Error"
            );

            handler["handleWebhook"] = jest.fn().mockRejectedValue(validationError);

            OutscraperWebhookDataValidator.validateWebhookResponse = jest.fn().mockReturnValue({
                error: undefined,
                value: {}
            });

            await handler.handle(mockMessage);

            expect(logger.error).toHaveBeenCalledWith("Validation Error");
            expect(channel.ack).toHaveBeenCalledWith(mockMessage);
            expect(channel.nack).not.toHaveBeenCalled();
        });

        it("should call logger.error and channel.nack when handleWebhook throws an error", async (): Promise<void> => {
            handler["handleWebhook"] = jest.fn().mockRejectedValue(new Error("Something went wrong"));

            OutscraperWebhookDataValidator.validateWebhookResponse = jest.fn().mockReturnValue({
                error: undefined,
                value: {}
            });

            await handler.handle(mockMessage);

            expect(logger.error).toHaveBeenCalledWith("Something went wrong");

            expect(channel.nack).toHaveBeenCalledWith(mockMessage);

            expect(channel.ack).not.toHaveBeenCalled();
        });

        it("should handle message when data is valid", async (): Promise<void> => {
            const validData = {id: "1", status: "success"};
            OutscraperWebhookDataValidator.validateWebhookResponse = jest.fn().mockReturnValue({
                error: null,
                value: validData
            });
            handler["handleWebhook"] = jest.fn();

            await handler.handle(mockMessage);

            expect(handler["handleWebhook"]).toHaveBeenCalledWith(validData);
            expect(channel.ack).toHaveBeenCalled();
        });

        it("should ack message on validation error", async (): Promise<void> => {
            const invalidData = {status: "error"};
            OutscraperWebhookDataValidator.validateWebhookResponse = jest.fn().mockReturnValue({
                error: {message: "Validation failed"},
                value: invalidData
            });

            await handler.handle(mockMessage);

            expect(channel.ack).toHaveBeenCalled();
        });
    });

    describe("requestReviews", (): void => {
        let webhookData: IWebhookData;
        let mockAxiosInstance: jest.Mocked<any>;

        beforeEach((): void => {
            mockAxiosInstance = AxiosManager.getInstance().axiosClient;
            webhookData = {id: "12345"} as IWebhookData;
        });

        afterEach((): void => {
            ReviewsCommandHandler["instance"] = null;
        });

        it("should log error and throw ServerError when response data is not a valid object", async (): Promise<void> => {
            const mockResponse = {
                status: 200,
                data: "Invalid response data"
            };

            mockAxiosInstance.get.mockResolvedValue(mockResponse);

            OutscraperWebhookDataValidator.validateRequestReviewsResponse = jest.fn().mockReturnValue({
                error: null,
                value: {data: mockResponse.data}
            });

            await expect(handler["requestReviews"](webhookData)).rejects.toThrowError(ServerError);
            expect(logger.error).toHaveBeenCalledWith(
                {req: expect.any(Object), res: mockResponse.data},
                "Outscraper: Fetch Reviews response is not json"
            );
        });

        it("should throw ServerError if response data is not an object", async (): Promise<void> => {
            const mockResponse = {
                status: 200,
                data: "Not JSON"
            };

            mockAxiosInstance.get.mockResolvedValue(mockResponse);

            await expect(handler["requestReviews"](webhookData)).rejects.toThrow(
                "response data is not json."
            );

            expect(logger.error).toHaveBeenCalledWith(
                {req: expect.any(Object), res: mockResponse.data},
                "Outscraper: Fetch Reviews response is not json"
            );
        });

        it("should return early when response status is PENDING", async (): Promise<void> => {
            const mockResponse = {
                status: 400,
                data: {
                    status: "pending",
                    data: [{place_id: "1", reviews_data: []}]
                }
            };

            OutscraperWebhookDataValidator.validateRequestReviewsResponse = jest.fn().mockReturnValue({
                error: null,
                value: {data: mockResponse.data.data}
            });

            mockAxiosInstance.get.mockResolvedValue(mockResponse);

            handler["processReviews"] = jest.fn();

            await handler["requestReviews"](webhookData);

            expect(handler["processReviews"]).not.toHaveBeenCalled();

            expect(OutscraperWebhookDataValidator.validateRequestReviewsResponse).not.toHaveBeenCalled();
        });

        it("should handle requestReviews failure", async (): Promise<void> => {
            const error = new Error("Network error");

            (AxiosManager.getInstance().axiosClient.get as jest.Mock).mockRejectedValue(error);

            await expect(handler["requestReviews"]({id: "1", status: "success"} as any))
                .rejects
                .toThrow(Error);

            expect(logger.error).toHaveBeenCalledWith("Failed to fetch reviews: Network error");
        });

        it("should throw ServerError if response status is not 200 or status is not SUCCESS", async (): Promise<void> => {
            const mockResponse = {
                status: 400,
                data: {
                    status: "error"
                }
            };

            mockAxiosInstance.get.mockResolvedValue(mockResponse);

            await expect(handler["requestReviews"](webhookData)).rejects.toThrow(
                "Outscraper: Fetch Reviews request failed"
            );

            expect(logger.error).toHaveBeenCalledWith(
                {req: expect.any(Object), res: mockResponse.data},
                "Outscraper: Fetch Reviews request failed"
            );
        });

        it("should call processReviews when validation succeeds", async (): Promise<void> => {
            const mockResponse = {
                status: 200,
                data: {
                    status: "success",
                    data: [{place_id: "1", reviews_data: []}]
                }
            };

            OutscraperWebhookDataValidator.validateRequestReviewsResponse = jest.fn().mockReturnValue({
                error: null,
                value: {data: mockResponse.data.data}
            });

            mockAxiosInstance.get.mockResolvedValue(mockResponse);

            handler["processReviews"] = jest.fn();

            await handler["requestReviews"](webhookData);

            expect(handler["processReviews"]).toHaveBeenCalledWith(mockResponse.data.data);
            expect(handler["processReviews"]).toHaveBeenCalledTimes(1);

            expect(OutscraperWebhookDataValidator.validateRequestReviewsResponse).toHaveBeenCalledWith(mockResponse.data);
        });

        it("should throw ValidationError on validation failure", async (): Promise<void> => {
            const mockResponse = {
                status: 200,
                data: {
                    status: "success",
                    data: [{invalidField: "value"}]
                }
            };

            OutscraperWebhookDataValidator.validateRequestReviewsResponse = jest.fn().mockReturnValue({
                error: {message: "Invalid response"},
                value: {}
            });

            mockAxiosInstance.get.mockResolvedValue(mockResponse);

            await expect(handler["requestReviews"](webhookData)).rejects.toThrow(
                "Invalid response"
            );

            expect(OutscraperWebhookDataValidator.validateRequestReviewsResponse).toHaveBeenCalledWith(
                mockResponse.data
            );
        });
    });

    describe("handleWebhook", (): void => {
        let webhookData: IWebhookData;

        beforeEach((): void => {
            webhookData = {id: "12345", status: "success"} as IWebhookData;
            handler["requestReviews"] = jest.fn();
            handler["updateReviewTask"] = jest.fn();
        });

        afterEach((): void => {
            ReviewsCommandHandler["instance"] = null;
        });

        it("should call requestReviews when status is success", async (): Promise<void> => {
            webhookData.status = "success";

            await handler["handleWebhook"](webhookData);

            expect(handler["requestReviews"]).toHaveBeenCalledWith(webhookData);
            expect(handler["updateReviewTask"]).toHaveBeenCalledWith(webhookData.id, webhookData.status);
        });

        it("should not call requestReviews when status is not success", async (): Promise<void> => {
            webhookData.status = "error";

            await handler["handleWebhook"](webhookData);

            expect(handler["requestReviews"]).not.toHaveBeenCalled();
            expect(handler["updateReviewTask"]).toHaveBeenCalledWith(webhookData.id, webhookData.status);
        });
    });

    describe("transformOutscraperResults", (): void => {

        beforeEach((): void => {
            jest.spyOn(handler as any, "generateReviewHash").mockReturnValue("hashed-review");
        });

        it("should return empty array if all places are skipped", (): void => {
            const result: IPlaceResponse[] = handler["transformOutscraperResults"]([], new Map(), new Map());
            expect(result).toEqual([]);
        });

        it("should skip if place_id not in uniquePlaces", (): void => {
            const results = [{place_id: "abc"}];
            const uniquePlaces = new Map();
            const reviewersMap = new Map();
            const response: IPlaceResponse[] = handler["transformOutscraperResults"](results, uniquePlaces, reviewersMap);
            expect(response).toEqual([]);
        });

        it("should skip if reviews_data is missing", (): void => {
            const results = [{place_id: "abc"}];
            const uniquePlaces = new Map([["abc", {locationId: "1", companyId: "2", is_heroboard_active: true}]]);
            const reviewersMap = new Map();
            const response: IPlaceResponse[] = handler["transformOutscraperResults"](results, uniquePlaces, reviewersMap);
            expect(response).toEqual([]);
        });

        it("should skip review with non-Google author link", (): void => {
            const results = [{
                place_id: "abc",
                full_address: "address",
                rating: 4.5,
                reviews_data: [{
                    author_title: "John-Doe",
                    author_link: "http://badlink.com",
                    author_id: "gid1",
                    review_timestamp: 111111,
                    review_text: "Text",
                    review_rating: 5
                }]
            }];
            const uniquePlaces = new Map([["abc", {locationId: "1", companyId: "2", is_heroboard_active: true}]]);
            const reviewersMap = new Map();
            const response: IPlaceResponse[] = handler["transformOutscraperResults"](results as any, uniquePlaces, reviewersMap);
            expect(response[0].reviews).toEqual([]);
        });

        it("should create a valid review when author_link is Google and reviewer is new", (): void => {
            const reviewData: IReviewData = {
                author_title: "John-Doe",
                author_link: "https://www.google.com/maps/contrib/1",
                author_id: "gid1",
                review_timestamp: 111111,
                review_text: "Great!",
                review_rating: 5,
                google_id: "",
                author_image: "",
                review_img_url: "",
                review_img_urls: [],
                owner_answer: "",
                owner_answer_timestamp: undefined,
                owner_answer_timestamp_datetime_utc: undefined,
                review_datetime_utc: "",
                review_likes: 0,
                reviews_id: ""
            };

            const results = [{
                place_id: "abc",
                full_address: "123 St",
                rating: 4.2,
                reviews_data: [reviewData]
            }];

            const uniquePlaces = new Map([
                ["abc", {locationId: "loc1", companyId: "comp1", is_heroboard_active: true}]
            ]);
            const reviewersMap = new Map();

            const response: IPlaceResponse[] = handler["transformOutscraperResults"](results, uniquePlaces, reviewersMap);

            expect(response.length).toBe(1);
            expect(response[0].reviews.length).toBe(1);
            const review: IReview = response[0].reviews[0];
            expect(review.reviewer_id).toBe("mocked-uuid");
            expect(review.first_name).toBe("John-Doe");
            expect(review.last_name).toBe("John-Doe");
            expect(review.email).toBeNull();
            expect(review.payable).toBe(true);
            expect(review.sentiment).toBe(ReviewConstants.GOOD);
            expect(review.review_hash).toBe("hashed-review");
            expect(review.source).toBe(ReviewConstants.GOOGLE);
        });

        it("should mark review as non-payable if is_heroboard_active is false", (): void => {
            const reviewData = {
                author_title: "Jane-Smith",
                author_link: Constants.GOOGLE_URL + "/123",
                author_id: "gid2",
                review_timestamp: 222222,
                review_text: "Bad review",
                review_rating: 2
            };
            const results = [{
                place_id: "xyz",
                full_address: "456 Ave",
                rating: 3.2,
                reviews_data: [reviewData]
            }];
            const uniquePlaces = new Map([
                ["xyz", {locationId: "loc2", companyId: "comp2", is_heroboard_active: false}]
            ]);
            const reviewersMap = new Map();

            const response: IPlaceResponse[] = handler["transformOutscraperResults"](results as any, uniquePlaces, reviewersMap);
            const review: IReview = response[0].reviews[0];
            expect(review.payable).toBe(false);
            expect(review.sentiment).toBe(ReviewConstants.BAD);
        });

        it("should reuse existing reviewer from reviewersMap", (): void => {
            const reviewer_id = "existing-id";
            const reviewersMap = new Map([["gid3", {reviewer_id, email: "test@example.com"}]]);
            const reviewData = {
                author_title: "Jake-Doe",
                author_link: Constants.GOOGLE_URL + "/u",
                author_id: "gid3",
                review_timestamp: 123456,
                review_text: "Nice!",
                review_rating: 5
            };
            const results = [{
                place_id: "p123",
                full_address: "Main Street",
                rating: 4.9,
                reviews_data: [reviewData]
            }];
            const uniquePlaces = new Map([
                ["p123", {locationId: "loc3", companyId: "comp3", is_heroboard_active: true}]
            ]);

            const response: IPlaceResponse[] = handler["transformOutscraperResults"](results as any, uniquePlaces, reviewersMap);
            const review: IReview = response[0].reviews[0];
            expect(review.reviewer_id).toBe(reviewer_id);
            expect(review.email).toBe("test@example.com");
            expect(review.source).toBe(ReviewConstants.REVIRO);
        });
    });

    describe("fetchLocations", (): void => {
        let transaction: Transaction;
        let mockFetchAll: jest.Mock;
        let mockFetchAllPages: jest.Mock;
        let result: ILocation[];

        beforeEach((): void => {
            transaction = {} as Transaction;

            mockFetchAllPages = jest.fn().mockImplementation((fetchMethod: Function): any => {
                return fetchMethod({page: 1, limit: 10}).then((response: any): any => response);
            });

            mockFetchAll = jest.fn().mockResolvedValue({
                data: [
                    {
                        locationId: "loc_1",
                        companyId: "company_1",
                        is_heroboard_active: true,
                        placeId: "place_1",
                        customerId: "customer_1"
                    }
                ],
                pagination: {
                    total_items: 1,
                    limit: 10,
                    page: 1,
                    pages: 1,
                    hasNext: true,
                    hasPrev: true
                }
            });

            jest.spyOn(LocationServiceImpl.getInstance(), "fetchAll").mockImplementation(mockFetchAll);

            jest.spyOn(PaginationUtils, "fetchAllPages").mockImplementation(mockFetchAllPages);
        });

        it("should fetch all locations and return the correct result", async (): Promise<void> => {
            result = await handler["fetchLocations"](transaction);

            expect(mockFetchAll).toHaveBeenCalledWith(
                expect.objectContaining({
                    limit: 10,
                    page: 1
                }),
                expect.objectContaining({
                    attributes: [
                        ReviewConstants.PLACE_ID,
                        ReviewConstants.CUSTOMER_ID,
                        ReviewConstants.COMPANY_ID,
                        ReviewConstants.LOCATION_ID,
                        ReviewConstants.IS_HEROBOARD_ACTIVE
                    ],
                    transaction
                })
            );

            expect(result).toHaveProperty("data");
        });

        it("should throw an error if fetchAll fails", async (): Promise<void> => {
            mockFetchAll.mockRejectedValue(new Error("Database error"));

            await expect(handler["fetchLocations"](transaction)).rejects.toThrow("Database error");
        });

        describe("fetchReviewers", (): void => {
            it("should fetch all reviewers and return the correct result", async (): Promise<void> => {
                const mockFetchAll = jest.spyOn(ReviewerServiceImpl.getInstance(), "fetchAll").mockResolvedValue({
                    data: [
                        {
                            reviewer_id: "rev_1",
                            google_id: "google_1",
                            email: "reviewer1@example.com",
                            location_id: "",
                            first_name: "",
                            last_name: "",
                            profile_picture: "",
                            created_at: 0,
                            updated_at: 0
                        }
                    ],
                    pages: {
                        total_pages: 5,
                        next: 3,
                        prev: 1,
                        total_items: 1,
                        current: 2,
                        hasNext: true,
                        hasPrev: true
                    }
                });

                await handler["fetchReviewers"](transaction);

                expect(mockFetchAll).toHaveBeenCalledWith(
                    expect.objectContaining({
                        page: 1,
                        limit: 10
                    }),
                    expect.objectContaining({
                        attributes: [
                            ReviewerConstants.REVIEWER_ID,
                            ReviewerConstants.GOOGLE_ID,
                            ReviewerConstants.EMAIL
                        ],
                        transaction
                    })
                );
            });

            it("should fetch all existing review hashes and return the correct result", async (): Promise<void> => {
                const mockInstance = {
                    fetchAll: jest.fn().mockResolvedValue({
                        data: [
                            {
                                review_hash: "hash_1",
                                location_id: "",
                                full_address: "",
                                company_id: "",
                                reviewer_id: "",
                                first_name: "",
                                last_name: "",
                                rating: 0,
                                time: 0,
                                sentiment: "good",
                                payable: false,
                                source: "google"
                            }
                        ],
                        pagination: {
                            total_items: 1,
                            limit: 10,
                            page: 1,
                            pages: 1,
                            hasNext: true,
                            hasPrev: true
                        }
                    })
                };

                jest.spyOn(ReviewServiceImpl, "getInstance").mockReturnValue(mockInstance as any);

                await handler["fetchExistingHashes"](transaction);

                expect(mockInstance.fetchAll).toHaveBeenCalledWith(
                    expect.objectContaining({
                        page: 1,
                        limit: 10
                    }),
                    expect.objectContaining({
                        attributes: [ReviewConstants.REVIEW_HASH],
                        transaction
                    })
                );
            });
        });
    });

    it("should correctly map reviewers to a GoogleId to Review map", (): void => {
        const reviewers: IReviewer[] = [
            {
                reviewer_id: "rev_1",
                google_id: "google_1",
                email: "reviewer1@example.com",
                location_id: "",
                first_name: "",
                last_name: "",
                profile_picture: "",
                created_at: 0,
                updated_at: 0
            },
            {
                reviewer_id: "rev_2",
                google_id: "google_2",
                email: "reviewer2@example.com",
                location_id: "",
                first_name: "",
                last_name: "",
                profile_picture: "",
                created_at: 0,
                updated_at: 0
            }
        ];

        const result: IGoogleIdToReviewMap = handler["mapReviewers"](reviewers);

        expect(result).toBeInstanceOf(Map);
        expect(result.size).toBe(2);
        expect(result.get("google_1")).toEqual({
            reviewer_id: "rev_1",
            email: "reviewer1@example.com"
        });
        expect(result.get("google_2")).toEqual({
            reviewer_id: "rev_2",
            email: "reviewer2@example.com"
        });
    });

    describe("generateReviewHash", (): void => {
        it("should generate hash correctly", (): void => {
            const reviewData = {
                author_title: "Jane Doe",
                review_timestamp: 1234567890,
                review_text: "Nice review"
            };

            jest.spyOn(HashUtils, "generateHash").mockReturnValue("hashed-value");

            const hash: any = (handler as any).generateReviewHash(reviewData);

            expect(HashUtils.generateHash).toHaveBeenCalledWith(
                `${reviewData.author_title}-${reviewData.review_timestamp * 1000}-${reviewData.review_text}`
            );

            expect(hash).toBe("hashed-value");
        });
    });

    describe("updateReviewTask", (): void => {
        const status = "completed";
        const externalTaskId = "external_task_1";

        it("should update the review task status when a review task is found", async (): Promise<void> => {
            const mockUpdate = jest.fn();
            const mockFindOne = jest.spyOn(ReviewTask, "findOne").mockResolvedValue({
                update: mockUpdate
            } as any);

            await handler["updateReviewTask"](externalTaskId, status);

            expect(mockFindOne).toHaveBeenCalledWith({
                where: {
                    external_task_id: externalTaskId
                }
            });

            expect(mockUpdate).toHaveBeenCalledWith({status});

            mockFindOne.mockRestore();
        });

        it("should catch and log errors and throw ServerError if an error occurs", async (): Promise<void> => {
            jest.spyOn(ReviewTask, "findOne").mockRejectedValue(new Error("Database error"));

            await expect(handler["updateReviewTask"](externalTaskId, status)).rejects.toThrow(ServerError);

            expect(logger.error).toHaveBeenCalledWith("Database error", expect.any(Error));
        });
    });

    it("should publish reviews in batches and send certificates for reviews with email and source 'REVIRO'", async (): Promise<void> => {
        const mockPublish = jest.spyOn(RabbitManager.getInstance(), "publish").mockResolvedValue(undefined);

        const reviews: IReview[] = [
            {
                review_id: "review_2",
                email: "email2@example.com",
                source: "reviro",
                first_name: "Jane",
                last_name: "Smith",
                full_address: "Company B",
                location_id: "",
                company_id: "",
                reviewer_id: "",
                review_hash: "",
                rating: 0,
                time: 0,
                sentiment: "good",
                payable: false
            }
        ];

        const batchSize: number = ReviewsCommandHandler["BATCH_SIZE"];
        const totalBatches: number = Math.ceil(reviews.length / batchSize);

        await handler["butchPublishReviews"](reviews);

        for (let i: number = 0; i < totalBatches; i++) {
            const batch: IReview[] = reviews.slice(i * batchSize, (i + 1) * batchSize);
            expect(mockPublish).toHaveBeenCalledWith(batch, RabbitConfig.exchanges.metricsChangesExchange.name, RabbitConfig.queues.metricsCommand.bindingKey);
        }

        reviews.filter(
            (review: IReview): boolean => review.email !== null && review.source === ReviewConstants.REVIRO
        );

        expect(mockPublish).toHaveBeenCalled();
    });

    it("should return a map of unique places with valid place_id and location_id", async (): Promise<void> => {
        const locations: Partial<ILocation>[] = [
            {place_id: "place_1", location_id: "loc_1", company_id: "company_1", is_heroboard_active: true},
            {place_id: "place_2", location_id: "loc_2", company_id: "company_2", is_heroboard_active: false},
            {place_id: "place_3", location_id: "loc_3", company_id: "company_3", is_heroboard_active: true},
            {place_id: "place_4", location_id: "", company_id: "company_4", is_heroboard_active: false},
            {place_id: "", location_id: "loc_5", company_id: "company_5", is_heroboard_active: true}
        ];

        const expectedMap = new Map<string, IUniquePlace>([
            [
                "place_1",
                {locationId: "loc_1", companyId: "company_1", is_heroboard_active: true}
            ],
            [
                "place_2",
                {locationId: "loc_2", companyId: "company_2", is_heroboard_active: false}
            ],
            [
                "place_3",
                {locationId: "loc_3", companyId: "company_3", is_heroboard_active: true}
            ]
        ]);

        const result: Map<string, IUniquePlace> = await handler["getUniquePlaces"](locations);

        expect(result).toEqual(expectedMap);
    });

    describe("filterNewReviews", (): void => {
        const placeResponses: IPlaceResponse[] = [
            {
                reviews: [
                    {
                        review_hash: "hash_1", reviewer_id: "rev_1", email: "reviewer1@example.com",
                        location_id: "",
                        full_address: "",
                        company_id: "",
                        first_name: "",
                        last_name: "",
                        rating: 0,
                        time: 0,
                        sentiment: "good",
                        payable: false,
                        source: "google"
                    },
                    {
                        review_hash: "hash_1", reviewer_id: "rev_3", email: "reviewer3@example.com",
                        location_id: "",
                        full_address: "",
                        company_id: "",
                        first_name: "",
                        last_name: "",
                        rating: 0,
                        time: 0,
                        sentiment: "good",
                        payable: false,
                        source: "google"
                    }
                ]
            },
            {
                reviews: [
                    {
                        review_hash: "hash_3", reviewer_id: "rev_4", email: "reviewer4@example.com",
                        location_id: "",
                        full_address: "",
                        company_id: "",
                        first_name: "",
                        last_name: "",
                        rating: 0,
                        time: 0,
                        sentiment: "good",
                        payable: false,
                        source: "google"
                    }
                ]
            }
        ];
        let result: IReview[];

        it("should filter new reviews correctly", (): void => {
            const existingHashes: Set<string> = new Set([
                "hash_1",
                "hash_4"
            ]);

            result = handler["filterNewReviews"](placeResponses, existingHashes);

            expect(result).toHaveLength(1);
            expect(result[0].review_hash).toBe("hash_3");

            expect(result.find((review: IReview): boolean => review.review_hash === "hash_1")).toBeUndefined();
            expect(result.find((review: IReview): boolean => review.review_hash === "hash_4")).toBeUndefined();
        });

        it("should exclude duplicate reviews within the same place response", (): void => {
            const existingHashes: Set<string> = new Set();

            result = handler["filterNewReviews"](placeResponses, existingHashes);

            expect(result).toHaveLength(2);
            expect(result[0].review_hash).toBe("hash_1");
            expect(result[1].review_hash).toBe("hash_3");

            expect(result.find((review: IReview): boolean => review.review_hash === "hash_1" && review.reviewer_id === "rev_3")).toBeUndefined();
        });

        it("should return an empty array if there are no reviews in place responses", (): void => {
            const placeResponses: IPlaceResponse[] = [];

            const existingHashes: Set<string> = new Set();

            result = handler["filterNewReviews"](placeResponses, existingHashes);

            expect(result).toHaveLength(0);
        });
    });

    describe("processReviews", (): void => {
        const transaction = {commit: jest.fn(), rollback: jest.fn()} as unknown as Transaction;
        const placeResult = [{place_id: "1", reviews_data: []}];

        beforeEach((): void => {
            jest.clearAllMocks();
        });

        it("should insert new reviews and publish them when newReviews.length > 0", async (): Promise<void> => {
            PostgresManager.getInstance().sequelize.transaction = jest.fn().mockResolvedValue(transaction);

            handler["fetchInitialData"] = jest.fn().mockResolvedValue([
                [],
                [],
                []
            ]);
            handler["mapReviewers"] = jest.fn().mockReturnValue(new Map());
            handler["getUniquePlaces"] = jest.fn().mockResolvedValue(new Map());
            handler["transformOutscraperResults"] = jest.fn().mockReturnValue([{review_hash: "unique_hash_1"}]);
            handler["filterNewReviews"] = jest.fn().mockReturnValue([{review_hash: "unique_hash_1"}]);

            ReviewServiceImpl.getInstance().bulkInsertReviews = jest.fn().mockResolvedValue(null);
            handler["butchPublishReviews"] = jest.fn().mockResolvedValue(null);

            await handler["processReviews"](placeResult);

            expect(handler["fetchInitialData"]).toHaveBeenCalled();
            expect(handler["filterNewReviews"]).toHaveBeenCalled();
            expect(ReviewServiceImpl.getInstance().bulkInsertReviews).toHaveBeenCalledWith(
                [{review_hash: "unique_hash_1"}],
            );
            expect(handler["butchPublishReviews"]).toHaveBeenCalledWith([{review_hash: "unique_hash_1"}]);
        });

        it("should log the error, rollback the transaction, and throw ServerError on failure", async (): Promise<void> => {
            PostgresManager.getInstance().sequelize.transaction = jest.fn().mockResolvedValue(transaction);

            const mockError = new Error("Simulated error");

            handler["fetchInitialData"] = jest.fn().mockRejectedValue(mockError);

            await expect(handler["processReviews"](placeResult)).rejects.toThrow("Simulated error");

            expect(logger.error).toHaveBeenCalledWith(mockError.message, mockError);
        });

        it("should fetch or create reviewer when review has a google_id", async (): Promise<void> => {
            PostgresManager.getInstance().sequelize.transaction = jest.fn().mockResolvedValue(transaction);

            const placeResult = [
                {
                    place_id: "1",
                    reviews_data: [
                        {
                            google_id: "google_123",
                            reviewer_id: "rev_1",
                            location_id: "loc_1",
                            email: "test@example.com",
                            first_name: "John",
                            last_name: "Doe"
                        }
                    ]
                }
            ] as any;

            handler["fetchInitialData"] = jest.fn().mockResolvedValue([
                [],
                [],
                []
            ]);
            handler["mapReviewers"] = jest.fn().mockReturnValue(new Map());
            handler["getUniquePlaces"] = jest.fn().mockResolvedValue(new Map());
            handler["transformOutscraperResults"] = jest.fn().mockReturnValue([{
                review_hash: "unique_hash_1",
                google_id: "google_123",
                reviewer_id: "rev_1",
                location_id: "loc_1",
                email: "test@example.com",
                first_name: "John",
                last_name: "Doe"
            }]);
            handler["filterNewReviews"] = jest.fn().mockReturnValue([{
                review_hash: "unique_hash_1",
                google_id: "google_123",
                reviewer_id: "rev_1",
                location_id: "loc_1",
                email: "test@example.com",
                first_name: "John",
                last_name: "Doe"
            }]);

            ReviewerServiceImpl.getInstance().fetchByGoogleId = jest.fn().mockResolvedValue(null);
            ReviewerServiceImpl.getInstance().create = jest.fn().mockResolvedValue({
                google_id: "google_123",
                reviewer_id: "rev_1",
                location_id: "loc_1",
                email: "test@example.com",
                first_name: "John",
                last_name: "Doe"
            });

            ReviewServiceImpl.getInstance().bulkInsertReviews = jest.fn().mockResolvedValue(null);
            handler["butchPublishReviews"] = jest.fn().mockResolvedValue(null);

            await handler["processReviews"](placeResult);

            expect(ReviewerServiceImpl.getInstance().fetchByGoogleId).toHaveBeenCalledWith(
                {google_id: "google_123"},
                false,
            );

            expect(ReviewerServiceImpl.getInstance().create).toHaveBeenCalledWith(
                {
                    reviewer_id: "rev_1",
                    google_id: "google_123",
                    location_id: "loc_1",
                    email: "test@example.com",
                    first_name: "John",
                    last_name: "Doe"
                },
            );
        });

        it("should return locations, reviewers, and reviews when fetchInitialData is called", async (): Promise<void> => {
            const mockLocations = [{id: 1, name: "Location 1"}];
            const mockReviewers = [{id: 1, name: "Reviewer 1"}];
            const mockReviews = [{id: 1, content: "Great review!"}];

            handler["fetchLocations"] = jest.fn().mockResolvedValue(mockLocations);
            handler["fetchReviewers"] = jest.fn().mockResolvedValue(mockReviewers);
            handler["fetchExistingHashes"] = jest.fn().mockResolvedValue(mockReviews);

            const result = await handler["fetchInitialData"]();

            expect(handler["fetchLocations"]).toHaveBeenCalledTimes(1);
            expect(handler["fetchReviewers"]).toHaveBeenCalledTimes(1);
            expect(handler["fetchExistingHashes"]).toHaveBeenCalledTimes(1);

            expect(result).toEqual([
                mockLocations,
                mockReviewers,
                mockReviews
            ]);
        });

        it("should return early when placeResult is empty", async (): Promise<void> => {
            const placeResult: Partial<IPLaceResult>[] = [];

            await handler["processReviews"](placeResult);

            expect(PostgresManager.getInstance().sequelize.transaction).not.toHaveBeenCalled();
            expect(logger.error).not.toHaveBeenCalled();
        });
    });
});
