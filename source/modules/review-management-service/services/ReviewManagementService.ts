import { Service } from "../../../common/service/Service";
import { IReview } from "./io/IReview";
import { FindOptions } from "sequelize";

export interface ReviewManagementService extends Service
{
    create(body: {}): Promise<IReview>;

    update(body: {}): Promise<IReview>;

    fetchById(params: {}): Promise<IReview>;

    fetchAll(options?: FindOptions): Promise<IReview[]>;

    syncPlaceDetails(): Promise<IReview[]>;
}
