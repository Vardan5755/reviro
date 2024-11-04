import { Service } from "../../../common/service/Service";
import { INgo } from "./io/INgo";

export interface NgoManagementService extends Service
{
    create(body: {}): Promise<INgo>;

    update(body: {}): Promise<INgo>;

    fetchById(params: {}): Promise<INgo>;

    fetchByCompanyId(params: {}): Promise<INgo[]>;

    fetchByLocationId(params: {}): Promise<INgo[]>;

    fetchAll(): Promise<INgo[]>;
}
