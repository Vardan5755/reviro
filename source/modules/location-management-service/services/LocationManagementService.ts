import { Service } from "../../../common/service/Service";
import { ILocation } from "./io/ILocation";

export interface LocationManagementService extends Service
{
    create(body: {}): Promise<ILocation>;

    update(body: {}): Promise<ILocation>;

    fetchById(params: {}): Promise<ILocation>;

    fetchAll(): Promise<ILocation[]>;

    fetchSpecifiedFields(...attributes: string[]): Promise<Array<Partial<ILocation>>>;
}
