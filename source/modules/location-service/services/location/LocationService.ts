import {IById, IOldestDate} from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import {
    ILocation,
    ILocationBulk,
    ILocationBulkSelf,
    IOldestDate
} from "@modules/location-service/services/io/ILocation";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

export interface LocationService extends Service
{
    create(body: Partial<ILocationBulk>, options?: FindOptions, isOnboardingFlow?: boolean): Promise<ILocation[]>;

    createSelf(body: ILocationBulkSelf, options?: FindOptions): Promise<ILocation[]>;

    update(body: Partial<ILocation>, options?: FindOptions): Promise<ILocation>;

    fetchById(params: Partial<IById>, options?: FindOptions, shouldThrow?: boolean): Promise<ILocation>;

    fetchOldestReviewDateByLocationId(params: Partial<IById>, options?: FindOptions): Promise<IOldestDate>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<ILocation>>;
}
