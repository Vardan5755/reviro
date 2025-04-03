import {IById} from "@common/io/ICustomService";
import {IPartner} from "@modules/fulfillment-service/services/partner/io/IPartner";
import {PartnerService} from "@modules/fulfillment-service/services/partner/PartnerService";
import {IPaginatedResult} from "@utils/pagination/app/io/IPagination";
import {FindOptions} from "sequelize";

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockFetchById = jest.fn();
const mockFetchAll = jest.fn();

describe("PartnerService", (): void => {
    let partnerService: PartnerService;
    let result: IPartner;

    const partner = {
        name: "name",
        region_id: "123"
    };

    const createdPartner: IPartner = {
        partner_id: "123",
        region_id: "123",
        name: "name",
        status: "active",
        type: "Partner",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    const params: Partial<IById> = {id: "123"};

    beforeEach((): void => {
        partnerService = {
            create: mockCreate,
            update: mockUpdate,
            fetchById: mockFetchById,
            fetchAll: mockFetchAll
        } as unknown as PartnerService;
    });

    describe("create", (): void => {
        it("should create a item successfully", async (): Promise<void> => {
            mockCreate.mockResolvedValue(createdPartner);

            result = await partnerService.create(partner);

            expect(result).toEqual(createdPartner);
            expect(mockCreate).toHaveBeenCalledWith(partner);
            expect(mockCreate).toHaveBeenCalledTimes(1);
        });
    });

    describe("update", (): void => {
        it("should update a item successfully", async (): Promise<void> => {
            mockUpdate.mockResolvedValue(createdPartner);

            result = await partnerService.update(partner);

            expect(result).toEqual(createdPartner);
            expect(mockUpdate).toHaveBeenCalledWith(partner);
            expect(mockUpdate).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchById", (): void => {
        it("should fetch a item by id", async (): Promise<void> => {
            mockFetchById.mockResolvedValue(createdPartner);

            result = await partnerService.fetchById(params);

            expect(result).toEqual(createdPartner);
            expect(mockFetchById).toHaveBeenCalledWith(params);
            expect(mockFetchById).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchAll", (): void => {
        it("should fetch all items" +
            " with pagination", async (): Promise<void> => {
            const params = {};
            const options: FindOptions = {};
            const paginatedResult: IPaginatedResult<IPartner> = {
                data: [createdPartner],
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

            const result: IPaginatedResult<IPartner> = await partnerService.fetchAll(params, options);

            expect(result).toEqual(paginatedResult);
            expect(mockFetchAll).toHaveBeenCalledWith(params, options);
            expect(mockFetchAll).toHaveBeenCalledTimes(1);
        });
    });
});
