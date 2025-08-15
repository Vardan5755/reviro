import { IById } from "@common/io/ICustomService";
import { JobStarter } from "@common/io/JobStarter";
import { Service } from "@common/service/Service";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";
import { IReview } from "./io/IReview";

export interface ReviewService extends Service, JobStarter
{
    create(body: Partial<IReview>): Promise<IReview>;

    update(body: Partial<IReview>): Promise<IReview>;

    fetchById(params: Partial<IById>): Promise<IReview>;

    fetchByHeroboardId(params: Partial<IById>): Promise<IPaginatedResult<IReview>>;

    fetchAll(params: {}, options?: FindOptions): Promise<IPaginatedResult<IReview>>;

    bulkInsertReviews(body: {}[], options?: FindOptions): Promise<IReview[]>;

    initiateFetchReviewsJob(locations?: ILocation[]): Promise<void>;

    fetchAllWithoutFilters(params: {}, options?: FindOptions): Promise<IPaginatedResult<IReview>>;
}
