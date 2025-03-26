import { SupportedCurrency } from '@common/io/enum/Currency';
import { SupportedLanguage } from '@common/io/enum/Language';
import { IById } from '@common/io/ICustomService';
import { IItem } from '@modules/fulfillment-service/services/item/io/IItem';
import {
    ItemService
} from '@modules/fulfillment-service/services/item/ItemService';
import { IPaginatedResult } from '@utils/pagination/app/io/IPagination';
import { FindOptions } from 'sequelize';

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockFetchById = jest.fn();
const mockFetchAll = jest.fn();

describe("ItemService", (): void =>
{
    let itemService: ItemService;
    let result: IItem;

    const item = {
        name: "name",
        price_per_batch: 1,
        currency: SupportedCurrency.EUR,
        language: SupportedLanguage.GERMAN,
        batch_size: 3,
        status: "true",
        template: "/image",
        preview: "/image",
        min_order_quantity: 1,
        heroboard_url: "http://example.com",
        threshold_quantity: 1,
        partner_id: "partner123"
    };

    const createdItem: IItem = {
        item_id: "123",
        name: "name",
        price_per_batch: 1,
        currency: SupportedCurrency.EUR,
        language: SupportedLanguage.GERMAN,
        batch_size: 3,
        status: "true",
        template: "/image",
        preview: "/image",
        heroboard_url: "http://example.com",
        min_order_quantity: 1,
        threshold_quantity: 1,
        created_at: Date.now(),
        updated_at: Date.now()
    };

    const params: Partial<IById> = { id: "123" };

    beforeEach((): void =>
    {
        itemService = {
            create: mockCreate,
            update: mockUpdate,
            fetchById: mockFetchById,
            fetchAll: mockFetchAll
        } as unknown as ItemService;
    });

    describe("create", (): void =>
    {
        it("should create a item successfully", async (): Promise<void> =>
        {
            mockCreate.mockResolvedValue(createdItem);

            result = await itemService.create(item);

            expect(result).toEqual(createdItem);
            expect(mockCreate).toHaveBeenCalledWith(item);
            expect(mockCreate).toHaveBeenCalledTimes(1);
        });
    });

    describe("update", (): void =>
    {
        it("should update a item successfully", async (): Promise<void> =>
        {
            mockUpdate.mockResolvedValue(createdItem);

            result = await itemService.update(item);

            expect(result).toEqual(createdItem);
            expect(mockUpdate).toHaveBeenCalledWith(item);
            expect(mockUpdate).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch a item by id", async (): Promise<void> =>
        {
            mockFetchById.mockResolvedValue(createdItem);

            result = await itemService.fetchById(params);

            expect(result).toEqual(createdItem);
            expect(mockFetchById).toHaveBeenCalledWith(params);
            expect(mockFetchById).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchAll", (): void =>
    {
        it("should fetch all items" +
            " with pagination", async (): Promise<void> =>
        {
            const params = {};
            const options: FindOptions = {};
            const paginatedResult: IPaginatedResult<IItem> = {
                data: [createdItem],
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

            const result: IPaginatedResult<IItem> = await itemService.fetchAll(params, options);

            expect(result).toEqual(paginatedResult);
            expect(mockFetchAll).toHaveBeenCalledWith(params, options);
            expect(mockFetchAll).toHaveBeenCalledTimes(1);
        });
    });
});
