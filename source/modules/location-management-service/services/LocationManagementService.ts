import { Service } from "../../../common/service/Service";
import { ILocation } from "./io/ILocation";
import { FindOptions } from "sequelize";

export interface LocationManagementService extends Service
{
    create(body: {}): Promise<ILocation>;

    bulkCreate(body: {}[], options?: FindOptions): Promise<ILocation>;

    update(body: {}): Promise<ILocation>;

    fetchById(params: {}): Promise<ILocation>;

    fetchAll(options?: FindOptions): Promise<ILocation[]>;
}
