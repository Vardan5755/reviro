import { Service } from "@common/service/Service";
import {
    IReviewer
} from "@modules/user-management-service/services/io/IReviewer";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { FindOptions } from "sequelize";

export interface ReviewerManagementService extends Service
{
    create(body: {}): Promise<IReviewer>;

    update(body: {}): Promise<IReviewer>;

    fetchById(params: {}, options?: FindOptions): Promise<IReviewer>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<IReviewer>>;

    fetchByEmail(params: {}, shouldThrow?: boolean): Promise<IReviewer>;

    fetchByGoogleId(params: {}, shouldThrow?: boolean): Promise<IReviewer>;
}
