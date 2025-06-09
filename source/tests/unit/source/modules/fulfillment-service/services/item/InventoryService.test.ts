import {SupportedCurrency} from '@common/io/enum/Currency';
import {SupportedLanguage} from '@common/io/enum/Language';
import {IItem} from '@modules/fulfillment-service/services/item/io/IItem';
import {InventoryService} from '@modules/fulfillment-service/services/item/InventoryService';
import {IPaginatedResult} from '@utils/pagination/app/io/IPagination';
import {FindOptions} from 'sequelize';

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockFetchById = jest.fn();
const mockFetchAll = jest.fn();

describe("InventoryService", (): void => {
    let itemService: InventoryService;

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
        updated_at: Date.now(),
        batch_quantity: 0
    };

    beforeEach((): void => {
        itemService = {
            create: mockCreate,
            update: mockUpdate,
            fetchById: mockFetchById,
            fetchAll: mockFetchAll
        } as unknown as InventoryService;
    });

    describe("fetchAll", (): void => {
        it("should fetch all items" +
            " with pagination", async (): Promise<void> => {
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
