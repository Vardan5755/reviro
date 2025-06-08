import {PostgresManager} from "@config/db/PostgresManager";
import {MetricsCommandHandler} from "@modules/notification-service/messaging/rabbit/handlers/MetricsCommandHandler";
import {MessageValidator} from "@modules/notification-service/messaging/rabbit/validator/MessageValidator";
import {IReview} from "@modules/review-service/services/io/IReview";
import {ChannelWrapper} from "amqp-connection-manager";
import {Message} from "amqplib";
import {ValidationResult} from "joi";
import {createLogger} from "@utils/logger/Log";
import pino from "pino";
import {ModelStatic, Op, Transaction} from "sequelize";
import LocationMetrics from "@config/db/models/LocationMetrics";
import CompanyMetrics from "@config/db/models/CompanyMetrics";
import CustomerMetrics from "@config/db/models/CustomerMetrics";
import {IChartData, ICompanyMetrics, ILocationMetrics} from "@modules/company-service/services/io/IMetrics";
import {NumberFormatter} from "@utils/formatter/number/NumberFormatter";
import Company from "@config/db/models/Company";
import {ReviewConstants} from "../../../../../../../../modules/review-service/services/io/ReviewConstants";

const logger: pino.Logger = createLogger(module);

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
jest.mock("@modules/notification-service/messaging/rabbit/validator/MessageValidator");
jest.mock("amqp-connection-manager");
jest.mock("@config/db/models/Company");

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

const message = {
    fields: {
        routingKey: "test",
        deliveryTag: 0,
        redelivered: false,
        exchange: ""
    },
    properties: {
        contentType: undefined,
        contentEncoding: undefined,
        headers: undefined,
        deliveryMode: undefined,
        priority: undefined,
        correlationId: undefined,
        replyTo: undefined,
        expiration: undefined,
        messageId: undefined,
        timestamp: undefined,
        type: undefined,
        userId: undefined,
        appId: undefined,
        clusterId: undefined
    }
};

describe("MetricsCommandHandler", (): void => {
    let mockChannel: jest.Mocked<ChannelWrapper>;
    let handler: MetricsCommandHandler;
    let modelMock: ModelStatic<LocationMetrics | CompanyMetrics | CustomerMetrics>;
    let transactionMock: Transaction;
    const mockTransaction = {commit: jest.fn(), rollback: jest.fn()};
    const metricsMap = new Map([
        [
            "1",
            {location_id: "1", total_reviews: 10, total_good: 6, total_bad: 4, rating_sum: 30, chart_data: []}
        ],
        [
            "2",
            {location_id: "2", total_reviews: 20, total_good: 15, total_bad: 5, rating_sum: 50, chart_data: []}
        ]
    ]);

    beforeEach((): void => {
        mockChannel = {
            ack: jest.fn(),
            nack: jest.fn()
        } as any;

        modelMock = {
            findAll: jest.fn(),
            bulkCreate: jest.fn()
        } as unknown as ModelStatic<LocationMetrics | CompanyMetrics | CustomerMetrics>;

        transactionMock = {} as Transaction;

        handler = MetricsCommandHandler.getInstance(mockChannel);
    });

    afterEach((): void => {
        MetricsCommandHandler["instance"] = null;
    });

    describe("handle", (): void => {
        it("should ack the message if the message is falsy", async (): Promise<void> => {
            const mockMessage = null;
            await handler.handle(mockMessage);
            expect(mockChannel.ack).toHaveBeenCalledWith(mockMessage);
            expect(mockChannel.nack).not.toHaveBeenCalled();
        });

        it("should nack the message if validation fails", async (): Promise<void> => {
            const mockValidationError = {
                error: {message: "Invalid data"},
                value: []
            };
            (MessageValidator.validateUpdateMetrics as jest.Mock).mockReturnValue(mockValidationError);

            const mockMessage = {
                content: {
                    toString: jest.fn().mockReturnValue(JSON.stringify([
                        {
                            location_id: "123",
                            sentiment: "GOOD",
                            rating: 5
                        }
                    ]))
                }
            } as any;

            await handler.handle(mockMessage);

            expect(mockChannel.nack).toHaveBeenCalled();
        });

        it("should handle errors and nack the message when an error is thrown", async (): Promise<void> => {
            const mockMessage: Message = {
                content: Buffer.from("{\"location_id\": \"123\", \"company_id\": \"456\", \"review\": \"test\"}"),
                ...message
            };

            const mockValidatedData: ValidationResult = {
                error: null,
                value: [{location_id: "123", company_id: "456"}]
            };

            jest.spyOn(handler as any, "aggregateMetrics").mockReturnValue(new Map());
            const mergeAndUpsertMetricsMock = jest.spyOn(handler as any, "mergeAndUpsertMetrics").mockRejectedValue(new Error("Mock error"));

            PostgresManager.getInstance().sequelize.transaction = jest.fn().mockResolvedValue(mockTransaction);

            MessageValidator.validateUpdateMetrics = jest.fn().mockReturnValue(mockValidatedData);

            await handler.handle(mockMessage);

            expect(mergeAndUpsertMetricsMock).toHaveBeenCalled();
            expect(mockTransaction.rollback).toHaveBeenCalled();
            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining("Error handling metrics command: Mock error"));
            expect(mockChannel.nack).toHaveBeenCalledWith(mockMessage);
        });

        it("should handle a valid message and commit the transaction", async (): Promise<void> => {
            const mockMessage: Message = {
                content: Buffer.from("{\"location_id\": \"123\", \"company_id\": \"456\", \"review\": \"test\"}"),
                ...message
            };

            const mockValidatedData: ValidationResult = {
                error: null,
                value: [{location_id: "123", company_id: "456"}]
            };
            const aggregateMetricsMock = jest.spyOn(handler as any, "aggregateMetrics").mockReturnValue(new Map());
            const mergeAndUpsertMetricsMock = jest.spyOn(handler as any, "mergeAndUpsertMetrics").mockResolvedValue(undefined);
            const aggregateCustomerMetricsMock = jest.spyOn(handler as any, "aggregateCustomerMetrics").mockResolvedValue(new Map());

            PostgresManager.getInstance().sequelize.transaction = jest.fn().mockResolvedValue(mockTransaction);

            MessageValidator.validateUpdateMetrics = jest.fn().mockReturnValue(mockValidatedData);

            await handler.handle(mockMessage);

            expect(aggregateMetricsMock).toHaveBeenCalledTimes(2);
            expect(mergeAndUpsertMetricsMock).toHaveBeenCalledTimes(3);
            expect(aggregateCustomerMetricsMock).toHaveBeenCalledTimes(1);
            expect(mockTransaction.commit).toHaveBeenCalled();
            expect(mockChannel.ack).toHaveBeenCalled();
        });
    });

    describe("aggregateMetrics", (): void => {
        it("should aggregate metrics by location_id", (): void => {
            const reviews: IReview[] = [
                {
                    location_id: "123",
                    sentiment: "good",
                    rating: 5,
                    payable: false,
                    time: 1638508650000,
                    full_address: "aksdmaskmd",
                    company_id: "",
                    reviewer_id: "",
                    review_hash: "",
                    first_name: "",
                    last_name: "",
                    author_url: "",
                    source: "google"
                },
                {
                    location_id: "123",
                    payable: false,
                    sentiment: "bad",
                    full_address: "aksdmaskmd",
                    rating: 3,
                    time: 1638508650000,
                    company_id: "",
                    reviewer_id: "",
                    review_hash: "",
                    first_name: "",
                    last_name: "",
                    author_url: "",
                    source: "google"
                }
            ];

            const result = handler["aggregateMetrics"](reviews, "location_id");
            expect(result.get("123")).toEqual(expect.objectContaining({
                chart_data: expect.arrayContaining([
                    expect.objectContaining({
                        bad: 1,
                        good: 1
                    })
                ]),
                rating_sum: 8,
                total_bad: 1,
                total_good: 1,
                total_reviews: 2
            }));
        });

        it("should aggregate metrics by location_id and count total_trees", (): void => {
            const reviews: IReview[] = [
                {
                    location_id: "123",
                    sentiment: "good",
                    rating: 5,
                    payable: false,
                    time: 1638508650000,
                    full_address: "aksdmaskmd",
                    company_id: "",
                    reviewer_id: "",
                    review_hash: "",
                    first_name: "",
                    last_name: "",
                    author_url: "",
                    source: "google"
                },
                {
                    location_id: "123",
                    payable: false,
                    sentiment: "bad",
                    full_address: "aksdmaskmd",
                    rating: 3,
                    time: 1638508650000,
                    company_id: "",
                    reviewer_id: "",
                    review_hash: "",
                    first_name: "",
                    last_name: "",
                    author_url: "",
                    source: "google"
                },
                {
                    location_id: "123",
                    sentiment: "good",
                    rating: 4,
                    payable: false,
                    time: 1638508650000,
                    full_address: "aksdmaskmd",
                    company_id: "",
                    reviewer_id: "",
                    review_hash: "",
                    first_name: "",
                    last_name: "",
                    author_url: "",
                    source: ReviewConstants.REVIRO
                }
            ];

            const result = handler["aggregateMetrics"](reviews, "location_id");
            expect(result.get("123")).toEqual(expect.objectContaining({
                chart_data: expect.arrayContaining([
                    expect.objectContaining({
                        bad: 1,
                        good: 2
                    })
                ]),
                rating_sum: 12,
                total_bad: 1,
                total_good: 2,
                total_reviews: 3,
                total_trees: 1
            }));
        });
    });

    describe("mergeAndUpsertMetrics", (): void => {
        it("should call processBatch with the correct arguments", async (): Promise<void> => {
            const modelMock: ModelStatic<LocationMetrics | CompanyMetrics | CustomerMetrics> = {} as any;

            const handlerSpy = jest.spyOn<any, any>(handler, "processBatch").mockResolvedValue(undefined);

            await handler["mergeAndUpsertMetrics"](modelMock, metricsMap, "location_id", transactionMock, 2);

            expect(handlerSpy).toHaveBeenCalledWith(modelMock, new Map([
                [
                    "1",
                    metricsMap.get("1")!
                ],
                [
                    "2",
                    metricsMap.get("2")!
                ]
            ]), "location_id", transactionMock);
        });
    });

    describe("processBatch", (): void => {
        it("should process and upsert metrics correctly, covering the existing metrics logic", async (): Promise<void> => {
            const existingMetrics = [
                {
                    location_id: "1",
                    total_reviews: 5,
                    total_good: 3,
                    total_bad: 2,
                    rating: 4,
                    chart_data: [],
                    toJSON: jest.fn().mockReturnValue({
                        location_id: "1",
                        total_reviews: 5,
                        total_good: 3,
                        total_bad: 2,
                        rating: 4,
                        chart_data: []
                    })
                },
                {
                    location_id: "2",
                    total_reviews: 10,
                    total_good: 7,
                    total_bad: 3,
                    rating: 4.5,
                    chart_data: [],
                    toJSON: jest.fn().mockReturnValue({
                        location_id: "2",
                        total_reviews: 10,
                        total_good: 7,
                        total_bad: 3,
                        rating: 4.5,
                        chart_data: []
                    })
                }
            ];

            (modelMock.findAll as jest.Mock).mockResolvedValue(existingMetrics);

            const mergeChartDataMock = jest.spyOn<any, any>(handler, "mergeChartData").mockReturnValue([]);

            const toDecimalMock = jest.spyOn(NumberFormatter, "toDecimal").mockReturnValue(4.0);

            await handler["processBatch"](modelMock, metricsMap, "location_id", transactionMock);

            expect(modelMock.findAll).toHaveBeenCalledWith({
                where: {
                    location_id: {
                        [Op.in]: [
                            "1",
                            "2"
                        ]
                    }
                },
                transaction: transactionMock
            });

            expect(modelMock.bulkCreate).toHaveBeenCalledWith(
                [
                    {
                        location_id: "1",
                        total_reviews: 15,
                        total_good: 9,
                        total_bad: 6,
                        rating: 4.0,
                        chart_data: [],
                        total_trees: 0
                    },
                    {
                        location_id: "2",
                        total_reviews: 30,
                        total_good: 22,
                        total_bad: 8,
                        rating: 4.0,
                        chart_data: [],
                        total_trees: 0
                    }
                ],
                {
                    updateOnDuplicate: [
                        "total_reviews",
                        "total_good",
                        "total_bad",
                        "rating",
                        "chart_data",
                        "total_trees"
                    ],
                    transaction: transactionMock
                }
            );

            expect(mergeChartDataMock).toHaveBeenCalled();
            expect(toDecimalMock).toHaveBeenCalledWith(3.3333333333333335);
        });
    });

    describe("mergeChartData", (): void => {
        const existingChartData: IChartData[] = [
            {timestamp: 1, good: 5, bad: 3},
            {timestamp: 2, good: 6, bad: 4}
        ];

        const newChartData: IChartData[] = [
            {timestamp: 3, good: 2, bad: 1},
            {timestamp: 4, good: 7, bad: 5}
        ];

        it("should merge two non-overlapping datasets correctly", (): void => {
            const result: IChartData[] = handler["mergeChartData"](existingChartData, newChartData);

            expect(result.length).toBe(4);
            expect(result[0].timestamp).toBe(1);
            expect(result[1].timestamp).toBe(2);
            expect(result[2].timestamp).toBe(3);
            expect(result[3].timestamp).toBe(4);
            expect(result[0].good).toBe(5);
            expect(result[1].good).toBe(6);
            expect(result[2].good).toBe(2);
            expect(result[3].good).toBe(7);
        });

        it("should merge datasets with overlapping timestamps by adding good and bad values", (): void => {
            const newChartData: IChartData[] = [
                {timestamp: 1, good: 2, bad: 1},
                {timestamp: 4, good: 3, bad: 2}
            ];

            const result: IChartData[] = handler["mergeChartData"](existingChartData, newChartData);

            expect(result.length).toBe(3);
            expect(result[0].timestamp).toBe(1);
            expect(result[1].timestamp).toBe(2);
            expect(result[2].timestamp).toBe(4);

            expect(result[0].good).toBe(7);
            expect(result[0].bad).toBe(4);
        });

        it("should handle empty existingChartData correctly", (): void => {
            const existingChartData: IChartData[] = [];

            const result: IChartData[] = handler["mergeChartData"](existingChartData, newChartData);

            expect(result.length).toBe(2);
            expect(result[0].timestamp).toBe(3);
            expect(result[1].timestamp).toBe(4);
            expect(result[0].good).toBe(2);
            expect(result[1].good).toBe(7);
        });
    });

    describe("aggregateCustomerMetrics", (): void => {
        it("should aggregate customer metrics correctly", async (): Promise<void> => {
            const companyMetricsMap = new Map<string, ILocationMetrics | ICompanyMetrics>([
                [
                    "1",
                    {total_reviews: 10, total_good: 6, total_bad: 4, rating_sum: 30, chart_data: []}
                ],
                [
                    "2",
                    {total_reviews: 20, total_good: 15, total_bad: 5, rating_sum: 50, chart_data: []}
                ]
            ]);

            const companiesMock = [
                {company_id: "1", customer_id: "100"},
                {company_id: "2", customer_id: "100"}
            ];

            (Company.findAll as jest.Mock).mockResolvedValue(companiesMock);

            const mergeChartDataMock = jest.spyOn<any, any>(handler, "mergeChartData").mockReturnValue([]);

            const result = await handler["aggregateCustomerMetrics"](companyMetricsMap, transactionMock);

            expect(Company.findAll).toHaveBeenCalledWith({
                attributes: [
                    "company_id",
                    "customer_id"
                ],
                where: {
                    company_id: {
                        [Op.in]: [
                            "1",
                            "2"
                        ]
                    }
                },
                transaction: transactionMock
            });

            expect(result.size).toBe(1);
            const customerMetrics: ICompanyMetrics = result.get("100");

            expect(customerMetrics).toBeDefined();
            expect(customerMetrics?.total_reviews).toBe(30);
            expect(customerMetrics?.total_good).toBe(21);
            expect(customerMetrics?.total_bad).toBe(9);
            expect(customerMetrics?.rating_sum).toBe(80);
            expect(customerMetrics?.chart_data).toEqual([]);

            expect(mergeChartDataMock).toHaveBeenCalledTimes(2);
        });
    });

    describe("getInstance", (): void => {
        it("should return the singleton instance", (): void => {
            const instance1: MetricsCommandHandler = MetricsCommandHandler.getInstance(mockChannel);
            const instance2: MetricsCommandHandler = MetricsCommandHandler.getInstance(mockChannel);
            expect(instance1).toBe(instance2);
        });
    });
});
