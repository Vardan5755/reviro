import { Service } from "@common/service/Service";
import { FindOptions } from "sequelize";
import { IReview } from "./io/IReview";

export interface ReviewManagementService extends Service
{
    create(body: {}): Promise<IReview>;

    update(body: {}): Promise<IReview>;

    fetchById(params: {}): Promise<IReview>;

    fetchAll(options?: FindOptions): Promise<IReview[]>;

    syncPlaceDetails(): Promise<IReview[]>;
}
