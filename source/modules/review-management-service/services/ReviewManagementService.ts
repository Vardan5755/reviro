import { Service } from "@common/service/Service";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { FindOptions } from "sequelize";
import { IReview } from "./io/IReview";

export interface ReviewManagementService extends Service
{
    create(body: {}): Promise<IReview>;

    update(body: {}): Promise<IReview>;

    fetchById(params: {}): Promise<IReview>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<IReview>>;

    syncPlaceDetails(): Promise<IReview[]>;
}
