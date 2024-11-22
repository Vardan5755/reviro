import { Service } from "@common/service/Service";
import { PaginatedResult } from "@utils/pagination/io/IPagination";
import { FindOptions } from "sequelize";
import { IReview } from "./io/IReview";

export interface ReviewManagementService extends Service
{
    create(body: {}): Promise<IReview>;

    update(body: {}): Promise<IReview>;

    fetchById(params: {}): Promise<IReview>;

    fetchAll(params: {}, options?: FindOptions): Promise<PaginatedResult<IReview>>;

    syncPlaceDetails(): Promise<IReview[]>;
}
