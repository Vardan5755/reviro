import { IById } from "@common/io/ICustomService";
import { Service } from "@common/service/Service";
import { IAdversusPayload, IAdversusResponse } from "@modules/user-service/services/io/IAdversus";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";
import { IServiceData } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";

export interface CustomerService extends Service
{
    create(body: Partial<ICustomer>, options?: FindOptions, checkDuplicateEmail?: boolean): Promise<ICustomer>;

    update(body: Partial<ICustomer>, options?: FindOptions): Promise<ICustomer>;

    fetchById(params: Partial<IById>, options?: FindOptions): Promise<ICustomer>;

    fetchCurrentStateByEmail(params: Partial<IById>, shouldThrow?: boolean): Promise<Partial<ICustomer>>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<ICustomer>>;

    fetchByEmail(params: {}, shouldThrow?: boolean, options?: FindOptions): Promise<ICustomer>;

    fetchByGoogleId(params: {}, shouldThrow?: boolean): Promise<ICustomer>;

    onboard(params: {}, options?: FindOptions, service_data?: IServiceData): Promise<ICustomer>;

    selfOnboard(params: {}): Promise<Partial<ICustomer>>;

    resendOnboardingEmail(params: Partial<IById>, options?: FindOptions): Promise<ICustomer>;

    buildSelfOnboardingURL(body: Partial<IAdversusPayload>): Promise<IAdversusResponse>;
}
