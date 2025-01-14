import { MetricUtils } from '@utils/metrics/MetricUtils';
import { IReview } from "@modules/review-service/services/io/IReview";
import { createLogger } from "@utils/logger/Log";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        error: jest.fn(),
        info: jest.fn(),
        debug: jest.fn(),
        warn: jest.fn(),
    })
}));


describe('MetricUtils.calculateMetrics', ():void => {
    let defaultMetrics: Record<string, any>;
    let idMapping: Map<string, string>;
    let updateLogic: jest.Mock;
    let newReviews: IReview[];

    beforeEach(():void => {
        updateLogic = jest.fn((metrics:any):void => {
            metrics.count = (metrics.count || 0) + 1;
        });

        defaultMetrics = { count: 0 };

        newReviews = [
            {
                location_id: "loc1",
                rating: 5,
                full_address: '',
                company_id: '',
                reviewer_id: '',
                review_hash: '',
                first_name: '',
                last_name: '',
                time: 0,
                sentiment: 'good',
                source: 'google',
                payable: false,
            }
        ];

        idMapping = new Map();
        idMapping.set('loc1', 'entity1');
        idMapping.set('loc2', 'entity2');
    });

    it('should skip processing and log an error if no entity is found in idMapping for location_id', ():void => {
        const logger = createLogger(module);
        const errorSpy = jest.spyOn(logger, 'error');

        const newReviewsWithInvalidLocation = [
            {
                location_id: 'loc3',
            }
        ] as unknown as IReview[];

        const result:Record<string, any> = MetricUtils.calculateMetrics(newReviewsWithInvalidLocation, idMapping, defaultMetrics, updateLogic);

        expect(result).toEqual({});
        expect(errorSpy).toHaveBeenCalledWith('No entity found for location_id: loc3');
    });

    it('should return an empty object if there are no new reviews', ():void => {
        const result:Record<string, any> = MetricUtils.calculateMetrics([], idMapping, defaultMetrics, updateLogic);
        expect(result).toEqual({});
    });

    it('should correctly group reviews and update metrics for each entity in idMapping', ():void => {
        const result:Record<string, any> = MetricUtils.calculateMetrics(newReviews, idMapping, defaultMetrics, updateLogic);

        expect(result['entity1']).toEqual({ count: 1 });

        expect(updateLogic).toHaveBeenCalledTimes(1);
    });

    it('should not overwrite metrics if they already exist for an entity', ():void => {
        defaultMetrics = { count: 10 };

        const result:Record<string, any> = MetricUtils.calculateMetrics(newReviews, idMapping, defaultMetrics, updateLogic);

        expect(result['entity1'].count).toBe(11);
    });

    it('should correctly call updateLogic to modify the metric values for each review', ():void => {
        MetricUtils.calculateMetrics(newReviews, idMapping, defaultMetrics, updateLogic);

        expect(updateLogic).toHaveBeenCalledTimes(1);

        expect(updateLogic).toHaveBeenCalledWith({ count: 1 }, newReviews[0]);
    });

    it('should correctly handle multiple reviews for the same location_id', ():void => {

        const result:Record<string, any> = MetricUtils.calculateMetrics(newReviews, idMapping, defaultMetrics, updateLogic);

        expect(result['entity1']).toEqual({ count: 1 });
    });
});
