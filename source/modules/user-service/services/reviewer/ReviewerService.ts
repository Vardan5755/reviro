import { IById } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IReviewer } from "@modules/user-service/services/io/IReviewer";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

export interface ReviewerService extends Service
{
    create(body: Partial<IReviewer>, options?: FindOptions): Promise<IReviewer>;

    update(body: Partial<IReviewer>): Promise<IReviewer>;

    fetchById(params: Partial<IById>, options?: FindOptions): Promise<IReviewer>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<IReviewer>>;

    fetchByEmail(params: {}, shouldThrow?: boolean, options?: FindOptions): Promise<IReviewer>;

    fetchByGoogleId(params: {}, shouldThrow?: boolean, options?: FindOptions): Promise<IReviewer>;

    fetchByGoogleIds(params: {}, options?: FindOptions): Promise<IReviewer[]>;

    bulkCreate(body: Partial<IReviewer>[]): Promise<IReviewer[]>;
}
