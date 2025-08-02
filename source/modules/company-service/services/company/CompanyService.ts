import {IById, IOldestDate} from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { ICompany } from "@modules/company-service/services/io/ICompany";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

export interface CompanyService extends Service
{
    create(body: Partial<ICompany>, options?: FindOptions): Promise<ICompany>;

    createSelf(body: Partial<ICompany>, options?: FindOptions): Promise<ICompany>;

    update(body: Partial<ICompany>, options?: FindOptions): Promise<ICompany>;

    fetchById(params: Partial<IById>, options?: FindOptions): Promise<ICompany>;

    fetchByStripeId(params: Partial<IById>, options?: FindOptions, shouldThrow?: boolean): Promise<ICompany>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<ICompany>>;

    fetchOldestReviewDateByCustomerId(params: Partial<IById>, options?: FindOptions): Promise<IOldestDate>;

    addPaymentMethod(params: Partial<ICompany>, options?: FindOptions): Promise<ICompany>;
}
